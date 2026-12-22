/// <reference lib="webworker" />
/** Service worker d'EPS TIMER : branchement navigateur de precache.ts. */
import { CACHE_PREFIX, install, obsoleteCaches, respond, verify, type Env, type PrecacheEntry } from './precache';

declare const self: ServiceWorkerGlobalScope;
/** Remplacés à la construction (scripts/vite-sw.ts). */
declare const __PRECACHE_MANIFEST__: PrecacheEntry[];
declare const __BUILD_ID__: string;

const ENTRIES = __PRECACHE_MANIFEST__;
const CACHE_NAME = CACHE_PREFIX + __BUILD_ID__;

async function env(): Promise<Env> {
  const cache = await caches.open(CACHE_NAME);
  return { cache, scope: self.registration.scope, fetch: (u, i) => fetch(u, i) };
}

/** Comme env(), avec les fichiers des versions précédentes (à recopier s'ils n'ont pas changé). */
async function fillingEnv(progress: Env['progress']): Promise<Env> {
  const older = await Promise.all(obsoleteCaches(await caches.keys(), CACHE_NAME).map((n) => caches.open(n)));
  return { ...(await env()), older, progress };
}

/** Prévient les pages d'EPS TIMER (pas celles des autres applis de la même adresse). */
function tellPages(done: number, total: number): void {
  void self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((pages) =>
    pages
      .filter((p) => p.url.indexOf(self.registration.scope) === 0)
      .forEach((p) => p.postMessage({ type: 'PROGRESS', done, total })),
  );
}

// Pas de skipWaiting automatique : une nouvelle version n'interrompt jamais une séance.
self.addEventListener('install', (event) => {
  event.waitUntil(fillingEnv(tellPages).then((e) => install(e, ENTRIES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(obsoleteCaches(names, CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.url.indexOf(self.registration.scope) !== 0) return;
  event.respondWith(env().then((e) => respond(e, req.url, req.mode === 'navigate', () => fetch(req))));
});

self.addEventListener('message', (event) => {
  const data = event.data as { type?: string; repair?: boolean } | null;
  if (data?.type === 'SKIP_WAITING') void self.skipWaiting();
  const port = event.ports[0];
  if (data?.type === 'VERIFY' && port) {
    event.waitUntil(
      fillingEnv((done, total) => port.postMessage({ type: 'PROGRESS', done, total }))
        .then((e) => verify(e, ENTRIES, data.repair === true))
        .then((report) => port.postMessage(report)),
    );
  }
});
