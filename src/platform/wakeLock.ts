/**
 * Écran toujours allumé (convention du workspace) :
 * - PWA : Wake Lock API pendant toute l'ouverture de l'appli, redemandé quand le
 *   système le libère, au retour au premier plan, au toucher (certains
 *   navigateurs refusent avant un geste) et toutes les 30 s ;
 * - APK : FLAG_KEEP_SCREEN_ON natif (phase 7).
 * Absent avant Chrome 84 : on le signale à l'écran.
 */

interface WakeLockSentinelLike {
  released: boolean;
  release(): Promise<void>;
  addEventListener(type: 'release', cb: () => void): void;
}

interface NavigatorWithWakeLock {
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> };
}

/** « inconnu » tant qu'aucune réponse n'est arrivée. */
export type WakeLockState = 'inconnu' | 'actif' | 'refuse' | 'absent';

const RETRY_MS = 30_000;
const AFTER_RELEASE_MS = 1000;

let sentinel: WakeLockSentinelLike | null = null;
let pending = false;
let installed = false;
let state: WakeLockState = 'inconnu';
const listeners = new Set<() => void>();

export const getWakeLockState = (): WakeLockState => state;

export function subscribeWakeLock(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

function set(next: WakeLockState): void {
  if (next === state) return;
  state = next;
  listeners.forEach((l) => l());
}

export function wakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && !!(navigator as NavigatorWithWakeLock).wakeLock;
}

async function acquire(): Promise<void> {
  const api = (navigator as NavigatorWithWakeLock).wakeLock;
  if (!api || sentinel || pending || document.visibilityState !== 'visible') return;
  pending = true;
  try {
    const s = await api.request('screen');
    sentinel = s;
    set('actif');
    s.addEventListener('release', () => {
      if (sentinel !== s) return;
      sentinel = null;
      setTimeout(() => void acquire(), AFTER_RELEASE_MS);
    });
  } catch {
    set('refuse'); // batterie faible, pas de geste… : on réessaiera
  } finally {
    pending = false;
  }
}

/** À appeler une fois au démarrage de l'appli. */
export function installWakeLock(): void {
  if (installed) return;
  installed = true;
  if (!wakeLockSupported()) {
    set('absent');
    return;
  }
  void acquire();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void acquire();
  });
  document.addEventListener('pointerdown', () => void acquire(), { passive: true });
  setInterval(() => void acquire(), RETRY_MS);
}
