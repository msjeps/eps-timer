import type { Clock } from './clock';

/**
 * Chronomètre (mode 1) avec temps intermédiaires.
 *
 * Même principe que le moteur de séance : on mémorise l'instant de départ sur
 * l'horloge monotone et le temps écoulé est recalculé à chaque lecture.
 */

export type StopwatchStatus = 'idle' | 'running' | 'paused' | 'stopped';

export interface Lap {
  /** Numéro du tour, à partir de 1. */
  number: number;
  /** Durée de ce tour seul. */
  lapMs: number;
  /** Temps total au moment du tour. */
  totalMs: number;
  /** Reste entre le dernier « Tour » et « Stop » : trop court pour être un tour. */
  partial?: boolean;
}

export interface StopwatchSnapshot {
  status: StopwatchStatus;
  elapsedMs: number;
  /** Temps du tour en cours (depuis le dernier LAP). */
  currentLapMs: number;
  /** Temps total au départ du tour en cours. */
  currentLapStartMs: number;
  laps: readonly Lap[];
  lastLap: Lap | null;
  bestLap: Lap | null;
}

type Listener = () => void;

/** État sauvegardé du chronomètre (survit au rechargement et à la mise à jour). */
export interface PersistedStopwatch {
  v: 1;
  status: StopwatchStatus;
  /** Temps écoulé au moment de la sauvegarde. */
  elapsedMs: number;
  savedAtWall: number;
  laps: Lap[];
  lapOffsetMs: number;
}

export class Stopwatch {
  private readonly clock: Clock;
  private status: StopwatchStatus = 'idle';
  /** Temps accumulé avant le dernier démarrage / reprise. */
  private accumulatedMs = 0;
  private startedAt = 0;
  private laps: Lap[] = [];
  /** Temps auquel la liste des tours a été effacée (base du tour suivant). */
  private lapOffsetMs = 0;
  /** État juste avant « Stop », pour pouvoir l'annuler. */
  private beforeStop: { status: 'running' | 'paused'; accumulatedMs: number; startedAt: number; laps: Lap[] } | null = null;
  private listeners = new Set<Listener>();
  private snapshot: StopwatchSnapshot;

  constructor(clock: Clock) {
    this.clock = clock;
    this.snapshot = this.compute();
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): StopwatchSnapshot => this.snapshot;

  /** Temps écoulé à l'instant présent. */
  elapsed(): number {
    if (this.status === 'running') return this.accumulatedMs + (this.clock.now() - this.startedAt);
    return this.accumulatedMs;
  }

  start(): void {
    if (this.status !== 'idle') return;
    this.accumulatedMs = 0;
    this.laps = [];
    this.lapOffsetMs = 0;
    this.startedAt = this.clock.now();
    this.status = 'running';
    this.changed();
  }

  pause(): void {
    if (this.status !== 'running') return;
    this.accumulatedMs = this.elapsed();
    this.status = 'paused';
    this.changed();
  }

  resume(): void {
    if (this.status !== 'paused') return;
    this.startedAt = this.clock.now();
    this.status = 'running';
    this.changed();
  }

  /**
   * Arrêt définitif : le temps reste affiché pour consultation et export.
   * Si des tours ont été pris, le temps restant (1 s ou plus) devient le dernier tour.
   */
  stop(): void {
    if (this.status !== 'running' && this.status !== 'paused') return;
    this.beforeStop = { status: this.status, accumulatedMs: this.accumulatedMs, startedAt: this.startedAt, laps: this.laps };
    this.accumulatedMs = this.elapsed();
    this.status = 'stopped';
    const last = this.laps[this.laps.length - 1];
    // Moins d’une seconde après le dernier « Tour » : double appui à l’arrivée, pas un tour.
    if (last && this.accumulatedMs - last.totalMs >= 1000) {
      const lapMs = this.accumulatedMs - last.totalMs;
      // Moins de la moitié du tour le plus rapide : ce n'est pas un tour complet.
      const shortest = Math.min(...this.laps.map((l) => l.lapMs));
      const lap: Lap = { number: last.number + 1, lapMs, totalMs: this.accumulatedMs };
      this.laps = [...this.laps, lapMs < shortest / 2 ? { ...lap, partial: true } : lap];
    }
    this.changed();
  }

  /** Annule un « Stop » involontaire : le temps repart comme s'il n'avait pas été arrêté. */
  undoStop(): void {
    if (this.status !== 'stopped' || !this.beforeStop) return;
    const { status, accumulatedMs, startedAt, laps } = this.beforeStop;
    this.beforeStop = null;
    this.status = status;
    this.accumulatedMs = accumulatedMs;
    this.startedAt = startedAt;
    this.laps = laps;
    this.changed();
  }

  /** Remet à zéro (temps et tours). */
  reset(): void {
    this.status = 'idle';
    this.accumulatedMs = 0;
    this.laps = [];
    this.changed();
  }

  /** Enregistre un temps intermédiaire. Possible en marche uniquement. */
  lap(): Lap | null {
    if (this.status !== 'running') return null;
    const total = this.elapsed();
    const previous = this.laps[this.laps.length - 1];
    const lap: Lap = {
      number: this.laps.length + 1,
      lapMs: total - (previous ? previous.totalMs : this.lapOffsetMs),
      totalMs: total,
    };
    this.laps = [...this.laps, lap];
    this.changed();
    return lap;
  }

  /** Efface la liste des temps intermédiaires sans arrêter le chronomètre. */
  clearLaps(): void {
    const last = this.laps[this.laps.length - 1];
    if (!last) return;
    // Le tour en cours garde son point de départ (le dernier LAP enregistré).
    this.lapOffsetMs = last.totalMs;
    this.laps = [];
    this.changed();
  }

  serialize(): PersistedStopwatch {
    return { v: 1, status: this.status, elapsedMs: this.elapsed(), savedAtWall: this.clock.wallNow(), laps: this.laps, lapOffsetMs: this.lapOffsetMs };
  }

  /**
   * Reprend un chronomètre sauvegardé. En marche, le temps passé appli fermée est
   * ajouté ; si l'heure de la tablette a reculé, il revient en pause.
   */
  restore(saved: unknown): boolean {
    const s = saved as Partial<PersistedStopwatch> | null;
    const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
    if (!s || s.v !== 1 || !num(s.elapsedMs) || !num(s.savedAtWall) || !num(s.lapOffsetMs) || !Array.isArray(s.laps)) return false;
    if (s.status !== 'running' && s.status !== 'paused' && s.status !== 'stopped') return false;
    if (!s.laps.every((l) => l && num(l.number) && num(l.lapMs) && num(l.totalMs))) return false;
    const away = this.clock.wallNow() - s.savedAtWall;
    this.status = s.status === 'running' && away < 0 ? 'paused' : s.status;
    this.accumulatedMs = s.elapsedMs + (this.status === 'running' ? away : 0);
    this.startedAt = this.clock.now();
    this.laps = s.laps;
    this.lapOffsetMs = s.lapOffsetMs;
    this.changed();
    return true;
  }

  /** À appeler régulièrement pour rafraîchir l'affichage. */
  tick(): void {
    if (this.status === 'running') this.changed();
  }

  private changed(): void {
    if (this.status === 'idle') this.lapOffsetMs = 0;
    this.snapshot = this.compute();
    for (const l of this.listeners) l();
  }

  private compute(): StopwatchSnapshot {
    const elapsed = this.elapsed();
    const last = this.laps[this.laps.length - 1] ?? null;
    let best: Lap | null = null;
    for (const l of this.laps) if (!l.partial && (!best || l.lapMs < best.lapMs)) best = l;
    const lapBase = last ? last.totalMs : this.lapOffsetMs;
    return {
      status: this.status,
      elapsedMs: elapsed,
      currentLapMs: elapsed - lapBase,
      currentLapStartMs: lapBase,
      laps: this.laps,
      lastLap: this.laps.filter((l) => !l.partial).pop() ?? null,
      bestLap: best,
    };
  }
}
