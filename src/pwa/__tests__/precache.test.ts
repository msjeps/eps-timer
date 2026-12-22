import { describe, expect, it } from 'vitest';
import { fingerprint, install, obsoleteCaches, respond, verify, type Env, type PrecacheEntry } from '../../sw/precache';

const SCOPE = 'https://exemple.test/eps-timer/';
const FILES: Record<string, string> = {
  'index.html': '<script src="./assets/main-X.js"></script>',
  'assets/main-X.js': 'code',
  'voix/go.mp3': 'son',
};
const entry = async (url: string, body: string): Promise<PrecacheEntry> => ({
  url,
  rev: await fingerprint(new Response(body)),
  size: body.length,
});
const ENTRIES = await Promise.all(Object.keys(FILES).map((url) => entry(url, FILES[url]!)));

function fakeEnv() {
  const store = new Map<string, Response>();
  const server: Record<string, string> = { ...FILES };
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

  it('adresse inconnue sans réseau : retour à l’accueil', async () => {
    const f = fakeEnv();
    const res = await respond(f.env, `${SCOPE}inconnue`, true, () => Promise.reject(new Error('hors ligne')));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(SCOPE);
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

  it('refuse une page périmée ou étrangère : pas d’écran blanc', async () => {
    const f = fakeEnv();
    f.server['index.html'] = '<script src="./assets/main-ANCIEN.js"></script>';
    await expect(install(f.env, ENTRIES)).rejects.toThrow('index.html');
    expect(f.store.has(`${SCOPE}index.html`)).toBe(false);
    expect((await verify(f.env, ENTRIES, true)).missing).toBeGreaterThan(0);
    expect(f.store.has(`${SCOPE}index.html`)).toBe(false);
  });

  it('ne télécharge que les fichiers modifiés, avec la progression', async () => {
    const before = fakeEnv();
    await install(before.env, ENTRIES);
    const f = fakeEnv();
    f.server['assets/main-X.js'] = 'code corrigé';
    const changed = await entry('assets/main-X.js', 'code corrigé');
    const next = ENTRIES.map((e) => (e.url === changed.url ? changed : e));
    const seen: [number, number][] = [];
    await install({ ...f.env, older: [before.env.cache], progress: (d, t) => seen.push([d, t]) }, next);
    expect(f.calls.map((c) => c.url.split('?')[0])).toEqual([`${SCOPE}assets/main-X.js`]);
    expect(f.store.size).toBe(3);
    expect(seen).toEqual([[0, 12], [12, 12]]);
  });

  it('après un essai interrompu, ne reprend que ce qui manque', async () => {
    const f = fakeEnv();
    delete f.server['voix/go.mp3'];
    await expect(install(f.env, ENTRIES)).rejects.toThrow();
    f.server['voix/go.mp3'] = 'son';
    f.calls.length = 0;
    await install(f.env, ENTRIES);
    expect(f.calls).toHaveLength(1);
  });

  it('ne supprime que ses propres anciens caches', () => {
    const names = ['eps-timer-ancien', 'eps-timer-neuf', 'laserfit-v8', 'scan-eps-v3'];
    expect(obsoleteCaches(names, 'eps-timer-neuf')).toEqual(['eps-timer-ancien']);
  });
});
