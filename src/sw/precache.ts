/**
 * Cache hors ligne : logique pure (cache et réseau injectés, testable sans navigateur).
 *
 * L'origine apps.outils-eps.fr est partagée avec les autres applis : certaines
 * effacent TOUS les caches quand elles se mettent à jour. D'où la vérification
 * (et la réparation) fichier par fichier.
 */

export const CACHE_PREFIX = 'eps-timer-';

export interface PrecacheEntry {
  /** Chemin relatif au dossier de l'appli (« index.html », « voix/go.mp3 »). */
  url: string;
  /** Empreinte du contenu au moment de la construction. */
  rev: string;
  /** Taille en octets (pour la progression). */
  size: number;
}

export interface CacheLike {
  match(url: string): Promise<Response | undefined>;
  put(url: string, response: Response): Promise<void>;
}

export interface Env {
  cache: CacheLike;
  /** Caches des versions précédentes : leurs fichiers inchangés sont recopiés. */
  older?: CacheLike[];
  /** Adresse du dossier de l'appli, terminée par « / ». */
  scope: string;
  fetch(url: string, init: RequestInit): Promise<Response>;
  /** Octets téléchargés, sur le total à télécharger. */
  progress?: ((done: number, total: number) => void) | undefined;
}

export interface CacheReport {
  total: number;
  missing: number;
}

export const entryUrl = (env: Pick<Env, 'scope'>, e: PrecacheEntry): string => new URL(e.url, env.scope).href;

/** Même empreinte qu'à la construction (scripts/vite-sw.ts) : SHA-256 tronqué. */
export async function fingerprint(res: Response): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer());
  return Array.from(new Uint8Array(digest, 0, 6), (b) => (b < 16 ? '0' : '') + b.toString(16)).join('');
}

/**
 * Télécharge un fichier en contournant le cache HTTP (GitHub Pages : 10 minutes).
 * Le contenu doit être celui de CETTE version : une page périmée ou celle d'un
 * portail Wi-Fi est refusée (sinon : écran blanc ou fichier inutilisable).
 */
async function download(env: Env, e: PrecacheEntry): Promise<Response> {
  const res = await env.fetch(`${entryUrl(env, e)}?v=${e.rev}`, { cache: 'reload' });
  if (!res.ok || res.status !== 200) throw new Error(`${e.url} : réponse ${res.status}`);
  if ((await fingerprint(res)) !== e.rev) throw new Error(`${e.url} : contenu inattendu`);
  return res;
}

/** Le fichier est-il déjà sur l'appareil, identique ? Si oui, il est rangé dans le cache courant. */
async function reuse(env: Env, e: PrecacheEntry): Promise<boolean> {
  const url = entryUrl(env, e);
  for (const cache of [env.cache, ...(env.older ?? [])]) {
    const found = await cache.match(url);
    if (found && (await fingerprint(found)) === e.rev) {
      if (cache !== env.cache) await env.cache.put(url, found);
      return true;
    }
  }
  return false;
}

/** Télécharge peu de fichiers à la fois, en comptant les octets reçus. */
async function fetchAll(env: Env, entries: PrecacheEntry[]): Promise<void> {
  const total = entries.reduce((sum, e) => sum + e.size, 0);
  const queue = entries.slice();
  let done = 0;
  let failure: unknown = null;
  if (total > 0) env.progress?.(0, total);
  const worker = async () => {
    for (let e = queue.shift(); e && !failure; e = queue.shift()) {
      try {
        await env.cache.put(entryUrl(env, e), await download(env, e));
        done += e.size;
        env.progress?.(done, total);
      } catch (error) {
        failure = error;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (failure) throw failure;
}

/**
 * Installation : tout ou rien. Un seul fichier manquant fait échouer la mise à
 * jour. Seuls les fichiers modifiés sont téléchargés ; ceux déjà reçus lors
 * d'un essai interrompu ne le sont pas à nouveau.
 */
export async function install(env: Env, entries: PrecacheEntry[]): Promise<void> {
  const wanted: PrecacheEntry[] = [];
  for (const e of entries) if (!(await reuse(env, e))) wanted.push(e);
  await fetchAll(env, wanted);
}

async function missingEntries(env: Env, entries: PrecacheEntry[]): Promise<PrecacheEntry[]> {
  const found = await Promise.all(entries.map((e) => env.cache.match(entryUrl(env, e))));
  return entries.filter((_, i) => !found[i]);
}

/** Vérifie le cache ; avec `repair`, retélécharge ce qui manque (sans réseau : ne casse rien). */
export async function verify(env: Env, entries: PrecacheEntry[], repair: boolean): Promise<CacheReport> {
  let missing = await missingEntries(env, entries);
  if (repair && missing.length > 0) {
    await install(env, missing).catch(() => undefined); // hors connexion : on réessaiera
    missing = await missingEntries(env, entries);
  }
  return { total: entries.length, missing: missing.length };
}

/** Réponse à une demande de la page : la copie locale d'abord, le réseau sinon. */
export async function respond(env: Env, url: string, isNavigation: boolean, network: () => Promise<Response>): Promise<Response> {
  const clean = url.split('#')[0]!.split('?')[0]!;
  const key = isNavigation && clean === env.scope ? `${env.scope}index.html` : clean;
  const local = await env.cache.match(key);
  if (local) return local;
  // Adresse inconnue dans l'appli, sans réseau : retour à l'accueil plutôt qu'une page d'erreur.
  return isNavigation ? network().catch(() => Response.redirect(env.scope, 302)) : network();
}

/** Anciens caches de CETTE appli seulement : on ne touche jamais à ceux des voisines. */
export function obsoleteCaches(names: string[], current: string): string[] {
  return names.filter((n) => n.indexOf(CACHE_PREFIX) === 0 && n !== current);
}
