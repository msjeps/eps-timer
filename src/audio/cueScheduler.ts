import type { EngineEvent } from '../engine/events';
import type { EngineStatus } from '../engine/sequenceEngine';
import type { Timeline } from '../engine/timeline';
import { phaseCues, transitionCue, type Cue } from './cues';
import { audioReady, scheduleClip, scheduleSound, type Handle } from './player';
import type { SoundSettings } from './settings';

/** Les sons sont programmés sur l'horloge audio jusqu'à 1,5 s à l'avance. */
export const LOOKAHEAD_MS = 1500;
/** Un signal plus en retard que ça ne sonne pas (retour d'arrière-plan). */
export const MAX_LATE_MS = 300;

interface Scheduled {
  at: number;
  handles: Handle[];
}

export interface EngineState {
  status: EngineStatus;
  index: number;
  /** Échéance de la phase en cours, null si pas en cours. */
  phaseEndsAt: number | null;
}

/**
 * Programmeur de signaux d'une séance.
 * - `update` (à chaque image) : programme à l'avance les bips et changements de
 *   phase prévus, annule ceux qui ne sont plus d'actualité (pause, « Suivant »…).
 * - `onEvents` : joue tout de suite les changements de phase non prévus
 *   (départ, « Suivant », « Recommencer la série », reprise).
 * Chaque signal a une clé : il n'est jamais joué deux fois.
 */
export class CueScheduler {
  private pending = new Map<string, Scheduled>();
  private done = new Set<string>();
  private lastIndex = -1;

  constructor(
    private readonly timeline: Timeline,
    private readonly settings: () => SoundSettings,
    private readonly enabled: () => boolean,
    private readonly perfNow: () => number = () => performance.now(),
  ) {}

  update(state: EngineState): void {
    const now = this.perfNow();
    const active = (state.status === 'preparing' || state.status === 'running') && state.phaseEndsAt !== null;
    if (state.index >= 0) this.lastIndex = state.index;
    if (!active || !this.enabled()) {
      this.cancelFuture(now);
      return;
    }
    const s = this.settings();
    const cues = phaseCues(this.timeline, state.index, state.phaseEndsAt ?? now, s);
    const wanted = new Set(cues.map((c) => c.key));
    // Annule ce qui était prévu mais ne l'est plus (saut, recommencement…).
    this.pending.forEach((p, key) => {
      if (!wanted.has(key) && p.at > now) {
        p.handles.forEach((h) => h.cancel());
        this.pending.delete(key);
      }
    });
    const horizon = now + LOOKAHEAD_MS + s.latencyMs;
    for (const cue of cues) {
      if (cue.at <= horizon && !this.pending.has(cue.key) && !this.done.has(cue.key)) this.play(cue, now, s);
    }
    this.prune(now);
  }

  onEvents(events: EngineEvent[]): void {
    if (!this.enabled()) return;
    const now = this.perfNow();
    const s = this.settings();
    for (const e of events) {
      if (e.lateMs > MAX_LATE_MS) {
        if (e.type === 'phaseStart') this.lastIndex = e.index;
        continue;
      }
      let cue: Cue | null = null;
      if (e.type === 'phaseStart') {
        cue = transitionCue(this.timeline, e.index === this.lastIndex ? e.index - 1 : this.lastIndex, e.index, e.at, s);
        this.lastIndex = e.index;
      } else if (e.type === 'programEnd') {
        cue = transitionCue(this.timeline, this.lastIndex, null, e.at, s);
      }
      if (cue && !this.pending.has(cue.key) && !this.done.has(cue.key)) this.play(cue, now, s);
    }
  }

  /** Arrête tous les sons prévus et pas encore joués. */
  cancelFuture(now = this.perfNow()): void {
    this.pending.forEach((p, key) => {
      if (p.at > now) {
        p.handles.forEach((h) => h.cancel());
        this.pending.delete(key);
      }
    });
  }

  dispose(): void {
    this.cancelFuture(Number.NEGATIVE_INFINITY);
  }

  /**
   * Après une veille ou une interruption : tout ce qui était programmé est annulé,
   * pour ne rien faire sonner en retard. Les signaux encore à venir seront
   * reprogrammés au bon moment, les autres sont considérés comme passés.
   */
  flush(now = this.perfNow()): void {
    this.pending.forEach((p, key) => {
      p.handles.forEach((h) => h.cancel());
      if (p.at <= now) this.done.add(key);
    });
    this.pending.clear();
  }

  private play(cue: Cue, now: number, s: SoundSettings): void {
    const c = audioReady();
    if (!c) return;
    const late = now - cue.at;
    if (late > MAX_LATE_MS) {
      this.done.add(cue.key);
      return;
    }
    const when = Math.max(c.currentTime, c.currentTime + (cue.at - now - s.latencyMs) / 1000);
    const handles: Handle[] = [];
    let offset = 0;
    if (cue.sound) {
      const { handle, length } = scheduleSound(cue.sound.id, when, cue.sound.repeat, s.beepMs);
      handles.push(handle);
      offset = Math.min(0.8, length + 0.05);
    }
    if (cue.voice) handles.push(scheduleClip(cue.voice, when + offset));
    this.pending.set(cue.key, { at: cue.at, handles });
  }

  /** Les signaux passés quittent la liste d'attente (gardés comme « joués »). */
  private prune(now: number): void {
    this.pending.forEach((p, key) => {
      if (p.at < now - 5000) {
        this.pending.delete(key);
        this.done.add(key);
      }
    });
    if (this.done.size > 2000) this.done.clear();
  }

  /** Pour les tests. */
  get pendingKeys(): string[] {
    return [...this.pending.keys()];
  }
}
