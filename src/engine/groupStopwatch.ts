import type { Clock } from './clock';

/**
 * Chronomètre de groupe : un temps par coureur, arrêté en touchant sa case.
 * - « ensemble » : un seul départ pour tous ;
 * - « individuel » : premier toucher sur la case = départ, deuxième = arrivée.
 *
 * Comme pour le chronomètre, seuls les instants sont mémorisés : annuler une
 * arrivée fait repartir le temps comme s'il n'avait jamais été arrêté.
 */
export type Depart = 'ensemble' | 'individuel';

export interface Coureur {
  nom: string;
  /** Instant du départ sur l'horloge du moteur, ou null. */
  debut: number | null;
  /** Temps final (ms), ou null tant qu'il n'est pas arrivé. */
  temps: number | null;
}

export interface GroupSnapshot {
  status: 'idle' | 'running' | 'ended';
  depart: Depart;
  /** Date et heure du lancement. */
  lanceLe: number;
  coureurs: readonly Coureur[];
  /** Arrêtée par « Terminer » (et non parce que tous sont arrivés). */
  terminee: boolean;
  /** Dernière action, que « Annuler » défait. */
  derniere: Action | null;
}

export type Action = { type: 'depart' | 'arrivee'; rang: number } | { type: 'fin' };

export type Toucher = 'depart' | 'arrivee' | 'ignore' | 'arrive';

/** Deux touchers plus rapprochés sur la même case n'en font qu'un. */
export const DOUBLE_TOUCHER_MS = 1000;

export class GroupStopwatch {
  private readonly clock: Clock;
  private depart: Depart = 'ensemble';
  private lance = false;
  private lanceLe = 0;
  private terminee = false;
  private coureurs: Coureur[] = [];
  private actions: Action[] = [];
  private listeners = new Set<() => void>();
  private snapshot: GroupSnapshot;

  constructor(clock: Clock) {
    this.clock = clock;
    this.snapshot = this.compute();
  }

  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  getSnapshot = (): GroupSnapshot => this.snapshot;

  now = (): number => this.clock.now();

  /** Départ de tous, ou ouverture des cases pour des départs un par un. */
  lancer(depart: Depart, noms: readonly string[]): void {
    if (this.lance || noms.length === 0) return;
    const debut = depart === 'ensemble' ? this.clock.now() : null;
    this.depart = depart;
    this.lance = true;
    this.lanceLe = this.clock.wallNow();
    this.terminee = false;
    this.coureurs = noms.map((nom) => ({ nom, debut, temps: null }));
    this.actions = [];
    this.changed();
  }

  /** Case touchée à l'instant `at` (celui où le doigt s'est posé). */
  toucher(rang: number, at = this.clock.now()): Toucher {
    const c = this.coureurs[rang];
    if (!c || this.terminee) return 'ignore';
    if (c.debut === null) {
      this.modifier(rang, { debut: at });
      this.actions.push({ type: 'depart', rang });
      this.changed();
      return 'depart';
    }
    if (at - (c.debut + (c.temps ?? 0)) < DOUBLE_TOUCHER_MS) return 'ignore';
    if (c.temps !== null) return 'arrive';
    this.modifier(rang, { temps: at - c.debut });
    this.actions.push({ type: 'arrivee', rang });
    this.changed();
    return 'arrivee';
  }

  /** Arrivée touchée par erreur : son temps repart comme s'il n'avait pas été arrêté. */
  reprendre(rang: number): void {
    const c = this.coureurs[rang];
    if (!c || c.temps === null || this.terminee) return;
    this.modifier(rang, { temps: null });
    this.actions = this.actions.filter((a) => a.type === 'fin' || a.rang !== rang || a.type !== 'arrivee');
    this.changed();
  }

  /** Départs individuels : le coureur n'est plus parti. */
  effacer(rang: number): void {
    if (this.depart !== 'individuel' || !this.coureurs[rang] || this.terminee) return;
    this.modifier(rang, { debut: null, temps: null });
    this.actions = this.actions.filter((a) => a.type === 'fin' || a.rang !== rang);
    this.changed();
  }

  /** Fin de la course : ceux qui ne sont pas arrivés restent sans temps. */
  terminer(): void {
    if (this.snapshot.status !== 'running') return;
    this.terminee = true;
    this.actions.push({ type: 'fin' });
    this.changed();
  }

  annuler(): void {
    const a = this.actions.pop();
    if (!a) return;
    if (a.type === 'fin') this.terminee = false;
    else this.modifier(a.rang, a.type === 'depart' ? { debut: null, temps: null } : { temps: null });
    this.changed();
  }

  reset(): void {
    this.lance = false;
    this.terminee = false;
    this.coureurs = [];
    this.actions = [];
    this.changed();
  }

  serialize(): unknown {
    const now = this.clock.now();
    return {
      v: 1,
      depart: this.depart,
      lanceLe: this.lanceLe,
      terminee: this.terminee,
      savedAtWall: this.clock.wallNow(),
      // Les instants de l'horloge ne valent plus rien après fermeture : on garde l'âge du départ.
      coureurs: this.coureurs.map((c) => ({ nom: c.nom, age: c.debut === null ? null : now - c.debut, temps: c.temps })),
      actions: this.actions,
    };
  }

  restore(saved: unknown): boolean {
    const s = saved as { v?: unknown; depart?: unknown; lanceLe?: unknown; terminee?: unknown; savedAtWall?: unknown; coureurs?: unknown; actions?: unknown } | null;
    const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
    if (!s || s.v !== 1 || (s.depart !== 'ensemble' && s.depart !== 'individuel') || !num(s.lanceLe) || !num(s.savedAtWall)) return false;
    if (!Array.isArray(s.coureurs) || s.coureurs.length === 0) return false;
    const liste = s.coureurs as ({ nom?: unknown; age?: unknown; temps?: unknown } | null)[];
    if (!liste.every((c) => c && typeof c.nom === 'string' && (c.age === null || num(c.age)) && (c.temps === null || (num(c.temps) && c.age !== null)))) return false;
    // Heure de la tablette reculée : le temps passé appli fermée est inconnu, on ne l'ajoute pas.
    const absence = Math.max(0, this.clock.wallNow() - s.savedAtWall);
    const now = this.clock.now();
    this.depart = s.depart;
    this.lance = true;
    this.lanceLe = s.lanceLe;
    this.terminee = s.terminee === true;
    this.coureurs = liste.map((c) => ({ nom: c!.nom as string, debut: c!.age === null ? null : now - absence - (c!.age as number), temps: c!.temps as number | null }));
    const actions = Array.isArray(s.actions) ? (s.actions as (Action | null)[]) : [];
    const valide = (a: Action | null) => !!a && (a.type === 'fin' || ((a.type === 'depart' || a.type === 'arrivee') && !!this.coureurs[a.rang]));
    this.actions = actions.every(valide) ? (actions as Action[]) : [];
    this.changed();
    return true;
  }

  private modifier(rang: number, patch: Partial<Coureur>): void {
    this.coureurs = this.coureurs.map((c, i) => (i === rang ? { ...c, ...patch } : c));
  }

  private changed(): void {
    this.snapshot = this.compute();
    this.listeners.forEach((l) => l());
  }

  private compute(): GroupSnapshot {
    const fini = this.terminee || this.coureurs.every((c) => c.temps !== null);
    return {
      status: !this.lance ? 'idle' : fini ? 'ended' : 'running',
      depart: this.depart,
      lanceLe: this.lanceLe,
      coureurs: this.coureurs,
      terminee: this.terminee,
      derniere: this.actions[this.actions.length - 1] ?? null,
    };
  }
}
