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
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<() => void>();

  constructor(
    private readonly primary: SnapshotBackend | null,
    private readonly mirror: SnapshotBackend,
    private readonly options: StoreOptions = {},
  ) {}

  /** Lit les deux copies et retient la plus récente. */
  async load(): Promise<LoadReport> {
    const [p, m] = await Promise.all([safeRead(this.primary), safeRead(this.mirror)]);
    this.primaryOk = p.ok;
    const best = p.value && (!m.value || p.value.rev >= m.value.rev) ? p.value : m.value;
    const source: StoreSource = !best ? 'vide' : best === p.value ? 'base' : 'secours';
    this.programs = best ? best.programs : [];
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
    const next = this.programs.slice();
    for (const program of list) {
      const i = next.findIndex((p) => p.id === program.id);
      if (i >= 0) next[i] = program;
      else next.push(program);
    }
    return this.commit(next);
  }

  remove(id: string): Promise<boolean> {
    return this.commit(this.programs.filter((p) => p.id !== id));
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
    return { rev: this.rev, savedAt: now.toISOString(), programs: this.programs };
  }

  /**
   * Met la liste à jour tout de suite (l'écran suit), puis écrit les deux
   * copies, une écriture après l'autre. Résultat : true si au moins une
   * copie a été écrite.
   */
  private commit(next: Program[]): Promise<boolean> {
    this.programs = next;
    this.rev += 1;
    const snap = this.snapshot();
    this.emit();
    const run = async () => {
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
    };
    const result = this.queue.then(run, run);
    this.queue = result;
    return result;
  }
}
