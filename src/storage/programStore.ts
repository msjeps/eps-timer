import { isProgram } from '../programs/shape';
import type { Program } from '../programs/types';

/**
 * Rangement des programmes enregistrés (« Mes programmes »).
 *
 * Deux copies, toujours écrites ensemble :
 * - la base principale (IndexedDB, demandée par le cahier des charges) ;
 * - une copie de secours dans localStorage, parce qu'IndexedDB est signalé
 *   « parfois instable » sur les tablettes (docs/CONCEPTION.md §1).
 * Les programmes pèsent quelques Ko : on enregistre la liste entière d'un
 * bloc, avec un numéro de version (rev) qui augmente à chaque écriture.
 * Au démarrage, on garde la copie la plus récente et on remet l'autre à jour.
 * Si IndexedDB ne répond pas, l'appli continue avec la copie de secours.
 *
 * Un enregistrement n'est pas « écrire ma liste », c'est « appliquer mon
 * changement à la dernière liste enregistrée » : il attend la fin du
 * chargement, et relit les copies (un autre onglet a pu écrire entre-temps).
 *
 * Ce module ne dépend ni de React ni du navigateur : les deux copies sont
 * des « supports » fournis de l'extérieur (testés ici avec des supports en mémoire).
 */

export interface Snapshot {
  rev: number;
  savedAt: string;
  programs: Program[];
}

/** Un support d'enregistrement : lit et écrit un instantané complet. */
export interface SnapshotBackend {
  /** Contenu brut enregistré, ou null s'il n'y a rien. */
  read(): Promise<unknown>;
  write(snapshot: Snapshot): Promise<void>;
}

export type StoreSource = 'base' | 'secours' | 'vide';

export interface LoadReport {
  /** Copie retenue au démarrage. */
  source: StoreSource;
  /** Programmes abîmés écartés (conservés à part, jamais effacés). */
  rejected: number;
}

export interface StoreOptions {
  /** Garde de côté les programmes abîmés trouvés au chargement. */
  keepRejected?: (items: unknown[]) => void;
  /** Horloge (tests). */
  now?: () => Date;
}

/** Un changement à appliquer à la liste : ajout, remplacement ou suppression. */
type Change = (list: Program[]) => Program[];

interface Parsed {
  rev: number;
  programs: Program[];
  rejected: unknown[];
}

function parse(raw: unknown): Parsed | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.programs) || typeof o.rev !== 'number' || !Number.isFinite(o.rev)) return null;
  const programs: Program[] = [];
  const rejected: unknown[] = [];
  const seen: Record<string, true> = {};
  for (const p of o.programs) {
    if (isProgram(p) && !seen[p.id]) {
      seen[p.id] = true;
      programs.push(p);
    } else {
      rejected.push(p);
    }
  }
  return { rev: o.rev, programs, rejected };
}

async function safeRead(b: SnapshotBackend | null): Promise<{ ok: boolean; value: Parsed | null }> {
  if (!b) return { ok: false, value: null };
  try {
    return { ok: true, value: parse(await b.read()) };
  } catch {
    return { ok: false, value: null };
  }
}

export class ProgramStore {
  private programs: Program[] = [];
  private rev = 0;
  private primaryOk = true;
  private loaded = false;
  private loading: Promise<LoadReport> | null = null;
  /** Dernière liste synchronisée avec les copies (sans les changements en attente). */
  private saved: Program[] = [];
  private pending: Change[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<() => void>();

  constructor(
    private readonly primary: SnapshotBackend | null,
    private readonly mirror: SnapshotBackend,
    private readonly options: StoreOptions = {},
  ) {}

  /** Lit les deux copies et retient la plus récente (une seule fois). */
  load(): Promise<LoadReport> {
    if (!this.loading) this.loading = this.firstLoad();
    return this.loading;
  }

  private async firstLoad(): Promise<LoadReport> {
    const [p, m] = await Promise.all([safeRead(this.primary), safeRead(this.mirror)]);
    this.primaryOk = p.ok;
    const best = p.value && (!m.value || p.value.rev >= m.value.rev) ? p.value : m.value;
    const source: StoreSource = !best ? 'vide' : best === p.value ? 'base' : 'secours';
    this.programs = best ? best.programs : [];
    this.saved = this.programs;
    this.rev = best ? best.rev : 0;
    if (best && best.rejected.length > 0) this.options.keepRejected?.(best.rejected);

    // Remettre à niveau la copie en retard (ou nettoyée des programmes abîmés).
    const stale = (x: Parsed | null) => !x || x.rev !== this.rev || x.rejected.length > 0;
    if (best && (stale(p.value) || stale(m.value))) {
      const snap = this.snapshot();
      if (stale(m.value)) await this.mirror.write(snap).catch(() => undefined);
      if (this.primary && p.ok && stale(p.value)) await this.primary.write(snap).catch(() => undefined);
    }
    this.loaded = true;
    this.emit();
    return { source: this.primaryOk ? source : 'secours', rejected: best ? best.rejected.length : 0 };
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  /** false si IndexedDB ne répond pas (l'appli tourne sur la copie de secours). */
  isPrimaryOk(): boolean {
    return this.primaryOk;
  }

  list(): Program[] {
    return this.programs.slice();
  }

  get(id: string): Program | undefined {
    return this.programs.find((p) => p.id === id);
  }

  /** Ajoute ou remplace un programme (même identifiant). */
  put(program: Program): Promise<boolean> {
    return this.putMany([program]);
  }

  putMany(list: Program[]): Promise<boolean> {
    return this.commit((current) => {
      const next = current.slice();
      for (const program of list) {
        const i = next.findIndex((p) => p.id === program.id);
        if (i >= 0) next[i] = program;
        else next.push(program);
      }
      return next;
    });
  }

  remove(id: string): Promise<boolean> {
    return this.commit((current) => current.filter((p) => p.id !== id));
  }

  /** Reprend ce qu'un autre onglet a enregistré. */
  refresh(): Promise<void> {
    return this.enqueue(async () => {
      await this.pullNewer();
      this.show();
    });
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    this.listeners.forEach((l) => l());
  }

  private snapshot(): Snapshot {
    const now = this.options.now ? this.options.now() : new Date();
    return { rev: this.rev, savedAt: now.toISOString(), programs: this.saved };
  }

  /** La liste affichée = liste enregistrée + changements pas encore écrits. */
  private show(): void {
    const next = this.pending.reduce((list, change) => change(list), this.saved);
    if (next.length === this.programs.length && next.every((p, i) => p === this.programs[i])) return;
    this.programs = next;
    this.emit();
  }

  /**
   * Adopte une copie plus récente que la nôtre (écrite par un autre onglet).
   * La copie de secours répond tout de suite : la base n'est relue que si la
   * secours est absente ou en retard, pour ne pas retarder l'enregistrement
   * (un rechargement juste après « Enregistrer » le perdrait).
   */
  private async pullNewer(): Promise<void> {
    const mirror = await safeRead(this.mirror);
    let found = mirror.value;
    if ((!mirror.ok || (found?.rev ?? 0) < this.rev) && this.primaryOk) found = (await safeRead(this.primary)).value;
    if (found && found.rev > this.rev) {
      this.rev = found.rev;
      this.saved = found.programs;
      if (found.rejected.length > 0) this.options.keepRejected?.(found.rejected);
    }
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = async () => {
      await this.load();
      return task();
    };
    const result = this.queue.then(run, run);
    this.queue = result;
    return result;
  }

  /**
   * Affiche le changement tout de suite (si la liste est chargée), puis
   * l'applique à la dernière version enregistrée et écrit les deux copies.
   * Résultat : true si au moins une copie a été écrite.
   */
  private commit(change: Change): Promise<boolean> {
    this.pending.push(change);
    if (this.loaded) this.show();
    return this.enqueue(async () => {
      await this.pullNewer();
      this.saved = change(this.saved);
      this.pending.shift();
      this.rev += 1;
      const snap = this.snapshot();
      this.show();
      let mirrorOk = true;
      try {
        await this.mirror.write(snap);
      } catch {
        mirrorOk = false;
      }
      let primaryOk = false;
      if (this.primary) {
        try {
          await this.primary.write(snap);
          primaryOk = true;
        } catch {
          primaryOk = false;
        }
      }
      if (this.primaryOk !== primaryOk) {
        this.primaryOk = primaryOk;
        this.emit();
      }
      return mirrorOk || primaryOk;
    });
  }
}
