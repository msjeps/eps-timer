import { describe, expect, it } from 'vitest';
import { install, obsoleteCaches, respond, verify, type Env, type PrecacheEntry } from '../../sw/precache';

const SCOPE = 'https://exemple.test/eps-timer/';
const ENTRIES: PrecacheEntry[] = [
  { url: 'index.html', rev: 'a1' },
  { url: 'assets/main-X.js', rev: 'b2' },
  { url: 'voix/go.mp3', rev: 'c3' },
];

function fakeEnv() {
  const store = new Map<string, Response>();
  const server: Record<string, string> = {
    'index.html': '<script src="./assets/main-X.js"></script>',
    'assets/main-X.js': 'code',
    'voix/go.mp3': 'son',
  };
  const calls: { url: string; init: RequestInit }[] = [];
  const net = { online: true };
  const env: Env = {
    scope: SCOPE,
    cache: {
      match: async (u) => store.get(u)?.clone(),
      put: async (u, r) => void store.set(u, r),
    },
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (!net.online) throw new TypeError('hors connexion');
      const body = server[url.slice(SCOPE.length).split('?')[0]!];
      return body === undefined ? new Response('', { status: 404 }) : new Response(body);
    },
  };
  return { env, store, server, calls, net };
}

describe('cache hors ligne', () => {
  it('installe tous les fichiers sans passer par le cache HTTP', async () => {
    const f = fakeEnv();
    await install(f.env, ENTRIES);
    expect(f.store.size).toBe(3);
    expect(f.calls.every((c) => c.init.cache === 'reload' && c.url.includes('?v='))).toBe(true);
  });

  it('échoue si un seul fichier manque sur le serveur', async () => {
    const f = fakeEnv();
    delete f.server['voix/go.mp3'];
    await expect(install(f.env, ENTRIES)).rejects.toThrow('voix/go.mp3');
  });

  it('sert la copie locale sans réseau, y compris la page à la racine', async () => {
    const f = fakeEnv();
    await install(f.env, ENTRIES);
    const network = () => Promise.reject(new Error('réseau interdit'));
    expect(await (await respond(f.env, `${SCOPE}?source=pwa#/tabata`, true, network)).text()).toContain('main-X');
    expect(await (await respond(f.env, `${SCOPE}voix/go.mp3`, false, network)).text()).toBe('son');
  });

  it('laisse passer au réseau ce qui n’est pas en cache', async () => {
    const f = fakeEnv();
    const res = await respond(f.env, `${SCOPE}autre.txt`, false, async () => new Response('réseau'));
    expect(await res.text()).toBe('réseau');
  });

  it('signale les fichiers effacés puis les répare quand le réseau revient', async () => {
    const f = fakeEnv();
    await install(f.env, ENTRIES);
    f.store.clear(); // une autre appli a vidé les caches
    f.net.online = false;
    expect(await verify(f.env, ENTRIES, true)).toEqual({ total: 3, missing: 3 });
    f.net.online = true;
    expect(await verify(f.env, ENTRIES, false)).toEqual({ total: 3, missing: 3 });
    expect(await verify(f.env, ENTRIES, true)).toEqual({ total: 3, missing: 0 });
  });

  it('ne répare pas la page avec celle d’une version plus récente', async () => {
    const f = fakeEnv();
    f.server['index.html'] = '<script src="./assets/main-NOUVEAU.js"></script>';
    expect(await verify(f.env, ENTRIES, true)).toEqual({ total: 3, missing: 1 });
    expect(f.store.has(`${SCOPE}index.html`)).toBe(false);
  });

  it('ne supprime que ses propres anciens caches', () => {
    const names = ['eps-timer-ancien', 'eps-timer-neuf', 'laserfit-v8', 'scan-eps-v3'];
    expect(obsoleteCaches(names, 'eps-timer-neuf')).toEqual(['eps-timer-ancien']);
  });
});
