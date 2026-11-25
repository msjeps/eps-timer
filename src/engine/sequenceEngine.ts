import type { Clock } from './clock';
import type { EngineEvent, EventDraft } from './events';
import { isPreparation, totalDurationMs, type Phase, type Timeline } from './timeline';

/**
 * Moteur de séance : machine à états qui déroule une ligne du temps.
 *
 * Principe : on ne décompte jamais. On mémorise l'ÉCHÉANCE de la phase en cours
 * (`phaseEndAt`, horloge monotone) et le temps restant est toujours recalculé :
 * `restant = échéance − maintenant`. Quand une phase se termine, l'échéance de la
 * suivante est calculée à partir de l'échéance précédente (pas de l'instant où
 * l'écran s'en est aperçu) : aucune dérive ne s'accumule.
 *
 * Le moteur ne possède aucune minuterie : quelqu'un doit appeler `tick()`
 * régulièrement (l'interface via requestAnimationFrame, les tests via une
 * horloge simulée). Un `tick()` tardif rattrape toutes les phases écoulées.
 *
 * Anti-doublon : les événements ne sont produits qu'à un seul endroit pour
 * chaque transition, et chaque bip de décompte n'est émis qu'une fois par
 * passage dans une phase.
 */

/** Délai pendant lequel un appui sur « Suivant » est absorbé par une transition naturelle. */
export const SKIP_GRACE_MS = 500;

export type EngineStatus = 'idle' | 'preparing' | 'running' | 'paused' | 'completed';
type ActiveStatus = 'preparing' | 'running';

export interface EngineSnapshot {
  status: EngineStatus;
  /** État avant la pause (null si pas en pause). */
  pausedFrom: ActiveStatus | null;
  runId: number;
  /** Index de la phase en cours (-1 si aucune). */
  index: number;
  phase: Phase | null;
  nextPhase: Phase | null;
  phaseCount: number;
  phaseDurationMs: number;
  phaseElapsedMs: number;
  phaseRemainingMs: number;
  /** Avancement de la phase, de 0 à 1. */
  phaseProgress: number;
  totalDurationMs: number;
  totalRemainingMs: number;
  totalElapsedMs: number;
  /** Avancement du programme, de 0 à 1. */
  programProgress: number;
}

/** État sauvegardé pour reprendre une séance après fermeture brutale de l'appli. */
export interface PersistedSession {
  v: 1;
  timelineKey: string;
  runId: number;
  status: EngineStatus;
  pausedFrom: ActiveStatus | null;
  index: number;
  /** Temps restant de la phase au moment de la sauvegarde. */
  remainingMs: number;
  /** Heure murale de la sauvegarde. */
  savedAtWall: number;
  pendingStart: boolean;
}

export interface EngineOptions {
  /** Nombre de bips de décompte par défaut si la phase n'en précise pas (défaut 3). */
  defaultCountdownFrom?: number;
}

type Listener = () => void;
type EventListener = (events: EngineEvent[]) => void;

export class SequenceEngine {
  private readonly timeline: Timeline;
  private readonly clock: Clock;
  private readonly defaultCountdownFrom: number;
  /** suffix[i] = somme des durées des phases i..fin. */
  private readonly suffix: number[];
  private readonly total: number;

  private status: EngineStatus = 'idle';
  private pausedFrom: ActiveStatus | null = null;
  private runId = 0;
  private seq = 0;
  private index = -1;
  /** Échéance de la phase en cours (valable si preparing / running). */
  private phaseEndAt = 0;
  /** Temps restant figé (valable si paused). */
  private remainingMs = 0;
  /** Prochain bip de décompte à émettre (secondes avant la fin), 0 = aucun. */
  private nextCountdown = 0;
  /** Phase entrée pendant une pause : son signal de début sera émis à la reprise. */
  private pendingStart = false;
  /** Cycle de la dernière phase effectivement démarrée (pour détecter les changements de cycle). */
  private lastStartedCycle = 0;

  private listeners = new Set<Listener>();
  private eventListeners = new Set<EventListener>();
  private snapshot: EngineSnapshot;

  constructor(timeline: Timeline, clock: Clock, options: EngineOptions = {}) {
    this.timeline = timeline;
    this.clock = clock;
    this.defaultCountdownFrom = options.defaultCountdownFrom ?? 3;
    const phases = timeline.phases;
    this.suffix = new Array<number>(phases.length + 1).fill(0);
    for (let i = phases.length - 1; i >= 0; i--) {
      this.suffix[i] = (this.suffix[i + 1] ?? 0) + (phases[i]?.durationMs ?? 0);
    }
    this.total = totalDurationMs(timeline);
    this.snapshot = this.computeSnapshot(clock.now());
  }

  // ---------------------------------------------------------------- abonnements

  /** Abonnement aux changements d'état (compatible useSyncExternalStore). */
  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Abonnement aux événements (sons, annonces). */
  onEvents(listener: EventListener): () => void {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  // ---------------------------------------------------------------- commandes

  /** Démarre (ou redémarre après la fin) le programme depuis le début. */
  start(): EngineEvent[] {
    if (this.status !== 'idle' && this.status !== 'completed') return [];
    const now = this.clock.now();
    this.runId += 1;
    this.seq = 0;
    this.lastStartedCycle = 0;
    this.pendingStart = false;
    this.pausedFrom = null;
    const out: EngineEvent[] = [this.make({ type: 'started', at: now }, now)];
    if (this.timeline.phases.length === 0) {
      this.index = -1;
      this.status = 'completed';
      out.push(this.make({ type: 'programEnd', at: now }, now));
    } else {
      this.enterPhase(0, now, now, out, false);
    }
    return this.publish(out);
  }

  /** Met en pause : le temps restant exact est conservé. */
  pause(): EngineEvent[] {
    const out = this.advance(this.clock.now());
    if (this.status !== 'preparing' && this.status !== 'running') return this.publish(out);
    const now = this.clock.now();
    this.remainingMs = Math.max(0, this.phaseEndAt - now);
    this.pausedFrom = this.status;
    this.status = 'paused';
    out.push(this.make({ type: 'paused', at: now }, now));
    return this.publish(out);
  }

  /** Reprend là où la pause a eu lieu (la phase ne redémarre pas). */
  resume(): EngineEvent[] {
    if (this.status !== 'paused' || this.pausedFrom === null) return [];
    const now = this.clock.now();
    this.phaseEndAt = now + this.remainingMs;
    this.status = this.pausedFrom;
    this.pausedFrom = null;
    const out: EngineEvent[] = [this.make({ type: 'resumed', at: now }, now)];
    if (this.pendingStart) {
      this.pendingStart = false;
      this.emitPhaseStart(this.index, now, now, out);
    }
    return this.publish(out);
  }

  /**
   * Passe à la phase suivante. Seul le signal de DÉBUT de la nouvelle phase est
   * émis (ni fin de l'ancienne, ni ses bips restants). En pause, on change de
   * phase mais on reste en pause.
   */
  skip(): EngineEvent[] {
    const now = this.clock.now();
    const out = this.advance(now);
    if (this.status !== 'preparing' && this.status !== 'running' && this.status !== 'paused') {
      return this.publish(out);
    }
    // Anti-doublon : si la phase vient de changer d'elle-même (moins de
    // SKIP_GRACE_MS avant l'appui), l'appui sur « Suivant » visait cette
    // transition : on ne saute pas une phase de plus.
    const justChanged = out.some((e) => e.type === 'phaseStart' && now - e.at < SKIP_GRACE_MS);
    if (justChanged) return this.publish(out);
    const from = this.index;
    out.push(this.make({ type: 'skipped', at: now, fromIndex: from }, now));
    const next = from + 1;
    if (next >= this.timeline.phases.length) {
      this.finish(now, now, out);
    } else {
      this.enterPhase(next, now, now, out, this.status === 'paused');
    }
    return this.publish(out);
  }

  /** Recommence la série / le cycle / le tour en cours depuis sa première phase. */
  restartGroup(): EngineEvent[] {
    const now = this.clock.now();
    const out = this.advance(now);
    const phase = this.currentPhase();
    if (!phase || (this.status !== 'preparing' && this.status !== 'running' && this.status !== 'paused')) {
      return this.publish(out);
    }
    const target = phase.position.groupStart;
    out.push(this.make({ type: 'restarted', at: now, toIndex: target }, now));
    this.lastStartedCycle = 0; // force l'annonce du cycle
    this.enterPhase(target, now, now, out, this.status === 'paused');
    return this.publish(out);
  }

  /** Arrête définitivement la séance (la confirmation est gérée par l'interface). */
  stop(): EngineEvent[] {
    if (this.status === 'idle') return [];
    const now = this.clock.now();
    const out: EngineEvent[] = [this.make({ type: 'stopped', at: now }, now)];
    this.status = 'idle';
    this.pausedFrom = null;
    this.pendingStart = false;
    this.index = -1;
    return this.publish(out);
  }

  /**
   * Fait avancer le moteur jusqu'à maintenant. À appeler souvent (chaque image).
   * Rattrape toutes les échéances dépassées, dans l'ordre, sans retard cumulé.
   */
  tick(): EngineEvent[] {
    const out = this.advance(this.clock.now());
    if (out.length === 0) {
      // Rien de nouveau, mais le temps affiché a changé : on prévient l'interface.
      if (this.status === 'preparing' || this.status === 'running') this.notify();
      return out;
    }
    return this.publish(out);
  }

  // ---------------------------------------------------------------- lecture

  getStatus(): EngineStatus {
    return this.status;
  }

  getTimeline(): Timeline {
    return this.timeline;
  }

  /**
   * Instantané de l'état, recalculé à chaque tick ou commande. Renvoie le même
   * objet entre deux mises à jour (exigence de useSyncExternalStore).
   */
  getSnapshot = (): EngineSnapshot => this.snapshot;

  /** Instantané recalculé à l'instant présent (sans attendre le prochain tick). */
  peek(): EngineSnapshot {
    return this.computeSnapshot(this.clock.now());
  }

  /**
   * Échéance de la phase en cours (horloge monotone), ou null hors
   * préparation / course. Sert à la couche audio pour programmer les sons à l'avance.
   */
  phaseEndsAt(): number | null {
    if (this.status !== 'preparing' && this.status !== 'running') return null;
    return this.phaseEndAt;
  }

  /** Prochaine échéance (horloge monotone) : utile pour programmer un réveil précis. */
  nextDeadline(): number | null {
    if (this.status !== 'preparing' && this.status !== 'running') return null;
    if (this.nextCountdown > 0) return this.phaseEndAt - this.nextCountdown * 1000;
    return this.phaseEndAt;
  }

  // ---------------------------------------------------------------- sauvegarde

  /** Clé simple qui identifie la ligne du temps (nombre de phases + durée totale). */
  static timelineKey(timeline: Timeline): string {
    return `${timeline.phases.length}:${totalDurationMs(timeline)}:${timeline.phases.map((p) => p.id).join(',')}`;
  }

  serialize(): PersistedSession {
    const now = this.clock.now();
    let remaining = 0;
    if (this.status === 'paused') remaining = this.remainingMs;
    else if (this.status === 'preparing' || this.status === 'running') remaining = this.phaseEndAt - now;
    return {
      v: 1,
      timelineKey: SequenceEngine.timelineKey(this.timeline),
      runId: this.runId,
      status: this.status,
      pausedFrom: this.pausedFrom,
      index: this.index,
      remainingMs: remaining,
      savedAtWall: this.clock.wallNow(),
      pendingStart: this.pendingStart,
    };
  }

  /**
   * Reprend une séance sauvegardée (après fermeture de l'appli).
   * - En pause : reprend en pause, à l'identique.
   * - En cours : le temps passé appli fermée est décompté (heure murale), puis
   *   le moteur rattrape les phases écoulées au prochain tick (événements « en retard »).
   * - Si l'heure de la tablette a reculé, on ne peut pas savoir combien de temps
   *   s'est écoulé : la séance reprend EN PAUSE au point de la sauvegarde.
   * Renvoie false si la sauvegarde ne correspond pas à ce programme.
   */
  restore(saved: PersistedSession): boolean {
    if (saved.v !== 1 || saved.timelineKey !== SequenceEngine.timelineKey(this.timeline)) return false;
    const n = this.timeline.phases.length;
    const active = saved.status === 'preparing' || saved.status === 'running';
    if ((active || saved.status === 'paused') && (saved.index < 0 || saved.index >= n)) return false;

    const now = this.clock.now();
    const wall = this.clock.wallNow();
    this.runId = saved.runId;
    this.seq = 0;
    this.index = saved.index;
    this.pendingStart = saved.pendingStart;
    const phase = this.currentPhase();
    this.lastStartedCycle = phase ? phase.position.cycle : 0;

    if (saved.status === 'idle' || saved.status === 'completed') {
      this.status = saved.status;
      this.pausedFrom = null;
    } else if (saved.status === 'paused' || wall < saved.savedAtWall) {
      this.status = 'paused';
      this.pausedFrom = saved.pausedFrom ?? (phase && isPreparation(phase) ? 'preparing' : 'running');
      this.remainingMs = Math.max(0, saved.remainingMs);
      this.nextCountdown = this.countdownFor(phase, this.remainingMs);
    } else {
      const remaining = saved.remainingMs - (wall - saved.savedAtWall);
      this.status = saved.status;
      this.pausedFrom = null;
      this.phaseEndAt = now + remaining;
      // Les bips dont l'heure est passée pendant la fermeture ne sont pas rejoués.
      this.nextCountdown = remaining > 0 ? this.countdownFor(phase, remaining) : 0;
    }
    this.notify();
    return true;
  }

  // ---------------------------------------------------------------- interne

  private currentPhase(): Phase | null {
    return this.index >= 0 ? (this.timeline.phases[this.index] ?? null) : null;
  }

  /** Nombre de bips de décompte possibles pour un temps restant donné. */
  private countdownFor(phase: Phase | null, remainingMs: number): number {
    if (!phase) return 0;
    const from = phase.sounds.countdownFrom ?? this.defaultCountdownFrom;
    // Un bip à k secondes de la fin n'a de sens que s'il tombe après le début.
    const max = Math.ceil(remainingMs / 1000) - 1;
    return Math.max(0, Math.min(from, max));
  }

  /**
   * Traite toutes les échéances atteintes à l'instant `now`. Cœur du moteur.
   */
  private advance(now: number): EngineEvent[] {
    const out: EngineEvent[] = [];
    // Garde-fou : au plus un passage par phase + une marge.
    let guard = this.timeline.phases.length * 2 + 10;
    while ((this.status === 'preparing' || this.status === 'running') && guard-- > 0) {
      // 1) bips de décompte dus
      while (this.nextCountdown > 0) {
        const at = this.phaseEndAt - this.nextCountdown * 1000;
        if (now < at) break;
        out.push(this.make({ type: 'countdown', at, index: this.index, secondsLeft: this.nextCountdown }, now));
        this.nextCountdown -= 1;
      }
      // 2) fin de phase due ?
      if (now < this.phaseEndAt) break;
      const at = this.phaseEndAt;
      const phase = this.currentPhase();
      if (!phase) break;
      out.push(this.make({ type: 'phaseEnd', at, index: this.index, phase }, now));
      const next = this.timeline.phases[this.index + 1];
      const cycle = phase.position.cycle;
      if (cycle > 0 && (!next || next.position.cycle !== cycle)) {
        out.push(this.make({ type: 'cycleEnd', at, cycle, cycleCount: phase.position.cycleCount }, now));
      }
      if (!next) {
        this.finish(at, now, out);
        break;
      }
      this.enterPhase(this.index + 1, at, now, out, false);
    }
    return out;
  }

  /** Entre dans la phase `index`, commencée à l'instant `startAt`. */
  private enterPhase(index: number, startAt: number, now: number, out: EngineEvent[], paused: boolean): void {
    const phase = this.timeline.phases[index];
    if (!phase) return;
    this.index = index;
    const active: ActiveStatus = isPreparation(phase) ? 'preparing' : 'running';
    if (paused) {
      this.status = 'paused';
      this.pausedFrom = active;
      this.remainingMs = phase.durationMs;
      this.pendingStart = true;
      this.nextCountdown = this.countdownFor(phase, phase.durationMs);
      return;
    }
    this.status = active;
    this.pendingStart = false;
    this.phaseEndAt = startAt + phase.durationMs;
    this.nextCountdown = this.countdownFor(phase, phase.durationMs);
    this.emitPhaseStart(index, startAt, now, out);
  }

  private emitPhaseStart(index: number, at: number, now: number, out: EngineEvent[]): void {
    const phase = this.timeline.phases[index];
    if (!phase) return;
    const { cycle, cycleCount } = phase.position;
    if (cycle > 0 && cycle !== this.lastStartedCycle) {
      out.push(this.make({ type: 'cycleStart', at, cycle, cycleCount, isLastCycle: cycle === cycleCount }, now));
    }
    if (cycle > 0) this.lastStartedCycle = cycle;
    out.push(
      this.make(
        { type: 'phaseStart', at, index, phase, isLastPhase: index === this.timeline.phases.length - 1 },
        now,
      ),
    );
  }

  private finish(at: number, now: number, out: EngineEvent[]): void {
    this.status = 'completed';
    this.pausedFrom = null;
    this.pendingStart = false;
    this.nextCountdown = 0;
    this.index = this.timeline.phases.length - 1;
    out.push(this.make({ type: 'programEnd', at }, now));
  }

  private make(draft: EventDraft, now: number): EngineEvent {
    this.seq += 1;
    return {
      ...draft,
      id: `${this.runId}-${this.seq}`,
      runId: this.runId,
      lateMs: Math.max(0, now - draft.at),
    } as EngineEvent;
  }

  private publish(events: EngineEvent[]): EngineEvent[] {
    if (events.length > 0) for (const l of this.eventListeners) l(events);
    this.notify();
    return events;
  }

  private notify(): void {
    this.snapshot = this.computeSnapshot(this.clock.now());
    for (const l of this.listeners) l();
  }

  private computeSnapshot(now: number): EngineSnapshot {
    const phases = this.timeline.phases;
    const phase = this.currentPhase();
    let remaining = 0;
    let duration = 0;
    if (phase) {
      duration = phase.durationMs;
      if (this.status === 'paused') remaining = this.remainingMs;
      else if (this.status === 'preparing' || this.status === 'running') {
        remaining = Math.min(duration, Math.max(0, this.phaseEndAt - now));
      }
    }
    let totalRemaining: number;
    if (this.status === 'idle') totalRemaining = this.total;
    else if (this.status === 'completed') totalRemaining = 0;
    else totalRemaining = remaining + (this.suffix[this.index + 1] ?? 0);

    const elapsed = duration - remaining;
    return {
      status: this.status,
      pausedFrom: this.pausedFrom,
      runId: this.runId,
      index: this.status === 'idle' ? -1 : this.index,
      phase: this.status === 'idle' ? null : phase,
      nextPhase: this.status === 'idle' ? (phases[0] ?? null) : (phases[this.index + 1] ?? null),
      phaseCount: phases.length,
      phaseDurationMs: duration,
      phaseElapsedMs: this.status === 'completed' ? duration : elapsed,
      phaseRemainingMs: this.status === 'completed' ? 0 : remaining,
      phaseProgress: this.status === 'completed' ? 1 : duration > 0 ? elapsed / duration : 0,
      totalDurationMs: this.total,
      totalRemainingMs: totalRemaining,
      totalElapsedMs: this.total - totalRemaining,
      programProgress: this.total > 0 ? (this.total - totalRemaining) / this.total : this.status === 'completed' ? 1 : 0,
    };
  }
}
