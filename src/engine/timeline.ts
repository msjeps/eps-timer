/**
 * Ligne du temps : la forme commune à tous les programmes.
 *
 * Chaque mode (minuteur, Tabata, fractionné, HIIT, enchaînement libre) possède
 * son propre éditeur, mais tous sont « compilés » en une liste plate de phases.
 * Le moteur ne connaît que cette liste.
 */

export type PhaseKind =
  | 'prepare' // préparation
  | 'work' // effort
  | 'recover' // récupération
  | 'rest' // repos (pause longue, entre séries / cycles / tours)
  | 'transition' // transition (ex. course → tir)
  | 'station' // atelier (HIIT, circuit)
  | 'cooldown'; // récupération finale

/** Identifiant d'un son de la bibliothèque (défini en phase 4). */
export type SoundId = string;

export interface PhaseSounds {
  /** Son joué au début de la phase. */
  start?: SoundId;
  /** Son joué à la fin de la phase. */
  end?: SoundId;
  /** Nombre de bips de décompte avant la fin (ex. 3 → bips à 3, 2, 1). 0 = aucun. */
  countdownFrom?: number;
}

export interface PhasePosition {
  /** Numéro du cycle / de la série / du tour (à partir de 1). */
  cycle: number;
  cycleCount: number;
  /** Numéro de la répétition / séquence / atelier dans le cycle (à partir de 1). 0 = sans objet. */
  rep: number;
  repCount: number;
  /** Index (dans la ligne du temps) de la première phase de la série en cours : sert à « Recommencer la série ». */
  groupStart: number;
}

export interface Phase {
  id: string;
  kind: PhaseKind;
  label: string;
  durationMs: number;
  color: string;
  sounds: PhaseSounds;
  /** Annonce vocale facultative au début de la phase. */
  voice?: string;
  position: PhasePosition;
}

export interface Timeline {
  name: string;
  phases: Phase[];
}

export function totalDurationMs(timeline: Timeline): number {
  return timeline.phases.reduce((sum, p) => sum + p.durationMs, 0);
}

/** Phase de préparation ? (l'état du moteur vaut alors `preparing`). */
export function isPreparation(phase: Phase): boolean {
  return phase.kind === 'prepare';
}
