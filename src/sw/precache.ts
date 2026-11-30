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
}

export interface CacheLike {
  match(url: string): Promise<Response | undefined>;
  put(url: string, response: Response): Promise<void>;
}

export interface Env {
  cache: CacheLike;
  /** Adresse du dossier de l'appli, terminée par « / ». */
  scope: string;
  fetch(url: string, init: RequestInit): Promise<Response>;
}

export interface CacheReport {
  total: number;
  missing: number;
}

export const entryUrl = (env: Pick<Env, 'scope'>, e: PrecacheEntry): string => new URL(e.url, env.scope).href;

/** Télécharge un fichier en contournant le cache HTTP (GitHub Pages : 10 minutes). */
async function download(env: Env, e: PrecacheEntry): Promise<Response> {
  const res = await env.fetch(`${entryUrl(env, e)}?v=${e.rev}`, { cache: 'reload' });
  if (!res.ok || res.status !== 200) throw new Error(`${e.url} : réponse ${res.status}`);
  return res;
}

/** Installation : tout ou rien. Un seul fichier manquant fait échouer la mise à jour. */
export async function install(env: Env, entries: PrecacheEntry[]): Promise<void> {
  await Promise.all(entries.map(async (e) => env.cache.put(entryUrl(env, e), await download(env, e))));
}

async function missingEntries(env: Env, entries: PrecacheEntry[]): Promise<PrecacheEntry[]> {
  const found = await Promise.all(entries.map((e) => env.cache.match(entryUrl(env, e))));
  return entries.filter((_, i) => !found[i]);
}

/** La page en ligne appartient-elle encore à cette version ? (sinon : ne pas mélanger). */
function sameVersionPage(html: string, entries: PrecacheEntry[]): boolean {
  const refs = html.match(/assets\/[\w.-]+/g) ?? [];
  return refs.every((r) => entries.some((e) => e.url === r));
}

/** Vérifie le cache ; avec `repair`, retélécharge ce qui manque (sans réseau : ne casse rien). */
export async function verify(env: Env, entries: PrecacheEntry[], repair: boolean): Promise<CacheReport> {
  let missing = await missingEntries(env, entries);
  if (repair && missing.length > 0) {
    await Promise.all(
      missing.map(async (e) => {
        try {
          const res = await download(env, e);
          if (e.url === 'index.html' && !sameVersionPage(await res.clone().text(), entries)) return;
          await env.cache.put(entryUrl(env, e), res);
        } catch {
          /* hors connexion : on réessaiera */
        }
      }),
    );
    missing = await missingEntries(env, entries);
  }
  return { total: entries.length, missing: missing.length };
}

/** Réponse à une demande de la page : la copie locale d'abord, le réseau sinon. */
export async function respond(env: Env, url: string, isNavigation: boolean, network: () => Promise<Response>): Promise<Response> {
  const clean = url.split('#')[0]!.split('?')[0]!;
  const key = isNavigation && clean === env.scope ? `${env.scope}index.html` : clean;
  return (await env.cache.match(key)) ?? network();
}

/** Anciens caches de CETTE appli seulement : on ne touche jamais à ceux des voisines. */
export function obsoleteCaches(names: string[], current: string): string[] {
  return names.filter((n) => n.indexOf(CACHE_PREFIX) === 0 && n !== current);
}
