/**
 * Côté page : enregistre le service worker, dit si l'appli est prête hors
 * connexion, propose les mises à jour et l'installation. Aucune dépendance à React.
 */
import type { CacheReport } from '../sw/precache';

export type OfflineState =
  | 'indisponible' // navigateur sans service worker, développement, APK
  | 'preparation'
  | 'prete'
  | 'incomplete'; // fichiers effacés ou installation échouée

export type UpdateCheck = 'idle' | 'recherche' | 'a-jour' | 'echec';

export interface PwaView {
  offline: OfflineState;
  updateReady: boolean;
  check: UpdateCheck;
  canInstall: boolean;
}

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

const CHECK_EVERY_MS = 60 * 60 * 1000;

let view: PwaView = { offline: 'indisponible', updateReady: false, check: 'idle', canInstall: false };
const listeners = new Set<() => void>();
let registration: ServiceWorkerRegistration | null = null;
let installEvent: InstallPromptEvent | null = null;
let reloadRequested = false;

function set(patch: Partial<PwaView>): void {
  view = { ...view, ...patch };
  listeners.forEach((l) => l());
}

export const getPwaView = (): PwaView => view;

export function subscribePwa(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Dans l'APK (phase 7), les fichiers sont déjà sur la tablette : pas de service worker. */
function isNativeApp(): boolean {
  const c = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return c?.isNativePlatform?.() === true;
}

function ask(worker: ServiceWorker, repair: boolean): Promise<CacheReport | null> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const t = setTimeout(() => resolve(null), 20_000);
    channel.port1.onmessage = (e: MessageEvent<CacheReport>) => {
      clearTimeout(t);
      resolve(e.data);
    };
    worker.postMessage({ type: 'VERIFY', repair }, [channel.port2]);
  });
}

/** Contrôle réel du cache (et réparation si le réseau est là). */
export async function verifyOffline(): Promise<void> {
  const worker = registration?.active;
  if (!worker || worker.state !== 'activated') return;
  const report = await ask(worker, navigator.onLine);
  if (report) set({ offline: report.missing === 0 ? 'prete' : 'incomplete' });
}

function watch(worker: ServiceWorker): void {
  const onState = () => {
    // « installed » alors qu'une version tourne déjà = mise à jour en attente.
    if (worker.state === 'installed' && navigator.serviceWorker.controller) set({ updateReady: true, check: 'idle' });
    if (worker.state === 'activated') void verifyOffline();
    if (worker.state === 'redundant' && !registration?.active) set({ offline: 'incomplete' });
  };
  worker.addEventListener('statechange', onState);
  onState();
}

async function register(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    registration = reg;
    reg.addEventListener('updatefound', () => reg.installing && watch(reg.installing));
    if (reg.waiting) watch(reg.waiting);
    if (reg.installing) watch(reg.installing);
    if (reg.active) watch(reg.active);
  } catch {
    // Hors connexion, une installation précédente reste en service.
    const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    if (reg?.active) {
      registration = reg;
      await verifyOffline();
    } else set({ offline: 'incomplete' });
  }
}

/** À appeler une fois au démarrage. */
export function startPwa(production: boolean): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e as InstallPromptEvent;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    set({ canInstall: false });
  });
  if (!production || !('serviceWorker' in navigator) || isNativeApp()) return;

  set({ offline: 'preparation' });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadRequested) window.location.reload();
  });
  const lookAgain = () => {
    // Jamais installée, ou première installation échouée : on recommence.
    if (!registration || !(registration.active || registration.installing || registration.waiting)) {
      if (navigator.onLine) set({ offline: 'preparation' });
      void register();
      return;
    }
    if (navigator.onLine) void registration.update().catch(() => undefined);
    void verifyOffline();
  };
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && lookAgain());
  window.addEventListener('online', lookAgain);
  setInterval(lookAgain, CHECK_EVERY_MS);
  void register();
}

/** Bouton « Rechercher une mise à jour ». */
export async function checkForUpdate(): Promise<void> {
  set({ check: 'recherche' });
  try {
    if (!registration || !navigator.onLine) throw new Error('hors connexion');
    await registration.update();
    await verifyOffline();
    // Une version trouvée s'installe puis passe « en attente » (voir watch).
    set({ check: registration.installing || registration.waiting ? 'idle' : 'a-jour' });
  } catch {
    set({ check: 'echec' });
  }
}

/** Active la version en attente puis recharge. Jamais appelé pendant une séance. */
export function applyUpdate(): void {
  const waiting = registration?.waiting;
  if (!waiting) {
    window.location.reload();
    return;
  }
  reloadRequested = true;
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

export async function installApp(): Promise<void> {
  const e = installEvent;
  if (!e) return;
  installEvent = null; // utilisable une seule fois
  set({ canInstall: false });
  await e.prompt();
}
