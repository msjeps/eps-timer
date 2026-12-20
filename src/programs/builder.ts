import type { Intensity, Phase, PhaseKind, PhaseSounds, PositionLabels, Timeline } from '../engine/timeline';
import type { StepStyle } from './types';

/** Couleurs par défaut des types de phase (personnalisables par étape). */
export const DEFAULT_PHASE_COLORS: Record<PhaseKind, string> = {
  prepare: '#2D6CDF', // bleu
  work: '#E8520A', // orange outils-eps
  station: '#E8520A',
  recover: '#1E9E5A', // vert
  rest: '#6B7280', // gris
  transition: '#8E5BD0', // violet
  cooldown: '#0E8F8F', // bleu-vert
};

export const DEFAULT_LABELS: Record<PhaseKind, string> = {
  prepare: 'Préparation',
  work: 'Effort',
  station: 'Atelier',
  recover: 'Récupération',
  rest: 'Repos',
  transition: 'Transition',
  cooldown: 'Récupération finale',
};

interface AddOptions extends StepStyle {
  cycle?: number;
  cycleCount?: number;
  rep?: number;
  repCount?: number;
  /** Index de début de série ; par défaut l'index de la phase elle-même. */
  groupStart?: number;
  countdownFrom?: number;
  intensity?: Intensity;
}

/**
 * Petit assembleur de ligne du temps utilisé par tous les compilateurs.
 * Les phases de durée nulle sont ignorées (ex. récupération à 0 s).
 */
export class TimelineBuilder {
  private phases: Phase[] = [];

  constructor(
    private readonly name: string,
    private readonly labels?: PositionLabels,
  ) {}

  /** Index qu'aura la prochaine phase ajoutée. */
  get nextIndex(): number {
    return this.phases.length;
  }

  add(kind: PhaseKind, label: string | undefined, seconds: number, options: AddOptions = {}): void {
    if (!(seconds > 0)) return;
    const index = this.phases.length;
    const sounds: PhaseSounds = {};
    if (options.startSound !== undefined) sounds.start = options.startSound;
    if (options.endSound !== undefined) sounds.end = options.endSound;
    if (options.countdownFrom !== undefined) sounds.countdownFrom = options.countdownFrom;
    const phase: Phase = {
      id: `p${index}`,
      kind,
      label: label && label.trim() !== '' ? label.trim() : DEFAULT_LABELS[kind],
      durationMs: Math.round(seconds * 1000),
      color: options.color ?? DEFAULT_PHASE_COLORS[kind],
      sounds,
      position: {
        cycle: options.cycle ?? 0,
        cycleCount: options.cycleCount ?? 0,
        rep: options.rep ?? 0,
        repCount: options.repCount ?? 0,
        groupStart: options.groupStart ?? index,
      },
    };
    if (options.voice !== undefined && options.voice.trim() !== '') phase.voice = options.voice.trim();
    if (options.intensity !== undefined) phase.intensity = options.intensity;
    this.phases.push(phase);
  }

  build(): Timeline {
    return this.labels ? { name: this.name, phases: this.phases, labels: this.labels } : { name: this.name, phases: this.phases };
  }
}
