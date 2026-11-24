/**
 * Écran toujours allumé (convention du workspace) :
 * - PWA : Wake Lock API pendant toute l'ouverture de l'appli, redemandé au
 *   retour au premier plan et au premier toucher (certains navigateurs
 *   refusent avant un geste) ;
 * - APK : FLAG_KEEP_SCREEN_ON natif (phase 7).
 * Absent avant Chrome 84 : on l'ignore alors silencieusement.
 */

interface WakeLockSentinelLike {
  released: boolean;
  release(): Promise<void>;
  addEventListener(type: 'release', cb: () => void): void;
}

interface NavigatorWithWakeLock {
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> };
}

let sentinel: WakeLockSentinelLike | null = null;
let installed = false;

export function wakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && !!(navigator as NavigatorWithWakeLock).wakeLock;
}

async function acquire(): Promise<void> {
  const api = (navigator as NavigatorWithWakeLock).wakeLock;
  if (!api || sentinel || document.visibilityState !== 'visible') return;
  try {
    const s = await api.request('screen');
    sentinel = s;
    s.addEventListener('release', () => {
      if (sentinel === s) sentinel = null;
    });
  } catch {
    /* refusé (pas de geste, batterie faible…) : on réessaiera */
  }
}

/** À appeler une fois au démarrage de l'appli. */
export function installWakeLock(): void {
  if (installed || !wakeLockSupported()) return;
  installed = true;
  void acquire();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void acquire();
  });
  document.addEventListener('pointerdown', () => void acquire(), { passive: true });
}
