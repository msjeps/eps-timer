import type { Intensity, PhaseKind, SoundId } from '../engine/timeline';

/**
 * Modèles des programmes, tels que les éditeurs les manipulent et tels qu'ils
 * sont enregistrés. Toutes les durées sont en SECONDES (entiers).
 * Chaque modèle est transformé en ligne du temps par son compilateur.
 */

export const LIMITS = {
  /** Nombre de cycles / répétitions / séries / tours (cahier des charges : 1 à 15). */
  minCycles: 1,
  maxCycles: 15,
  /** Durée d'une phase : de 1 s à 60 min. */
  minPhaseSec: 1,
  maxPhaseSec: 60 * 60,
  /** Minuteur : jusqu'à 6 h (au-delà, c'est une erreur de saisie). */
  maxTimerSec: 6 * 3600,
  /** Répétitions du minuteur. */
  maxTimerRepeat: 99,
  /** Ateliers / étapes / séquences par cycle. */
  maxItems: 30,
  /** Bips de décompte. */
  maxCountdown: 10,
  /** EMOM : nombre d'intervalles et d'exercices qui tournent. */
  maxEmomRounds: 99,
  maxEmomExercises: 10,
  /** AMRAP : longueur de la consigne. */
  maxNoteLength: 300,
  /** Séance collective : périodes, noms qui défilent, longueur d'un rôle. */
  maxCollectifPeriods: 30,
  /** Temps morts par équipe et par période ; longueur d’un nom d’équipe. */
  maxTimeouts: 5,
  maxTeamName: 20,
  /** Longueur du repère du temps mort technique (« à 11 points »). */
  maxTechnicalNote: 30,
  maxRotation: 12,
  /** Pyramidale : nombre de paliers (de la base au sommet). */
  maxPyramidLevels: 15,
  maxRoleLength: 30,
} as const;

/** Types de phase proposés pour une séquence de fractionné. */
export type SequenceKind = Extract<PhaseKind, 'work' | 'recover' | 'rest' | 'transition'>;
/** Types d'étape proposés en enchaînement libre. */
export type StepKind = Extract<PhaseKind, 'work' | 'recover' | 'rest' | 'transition' | 'station'>;

/** Réglages communs facultatifs d'une étape. */
export interface StepStyle {
  /** Couleur personnalisée (sinon couleur par défaut du type). */
  color?: string;
  startSound?: SoundId;
  endSound?: SoundId;
  /** Annonce vocale facultative au début. */
  voice?: string;
}

// ----------------------------------------------------------------- Minuteur
export interface TimerModel {
  hours: number;
  minutes: number;
  seconds: number;
  prepareSec: number;
  /** Nombre de répétitions du minuteur (1 = pas de répétition). */
  repeatCount: number;
  /** Repos entre deux répétitions. */
  restBetweenSec: number;
  /** Bips des dernières secondes. */
  countdownFrom: number;
}

// ----------------------------------------------------------------- Tabata
export interface TabataModel {
  prepareSec: number;
  workSec: number;
  restSec: number;
  /** Répétitions par série. */
  reps: number;
  /** Nombre de séries. */
  sets: number;
  restBetweenSetsSec: number;
  /** Affichage seul : pendant l'effort, le gros chiffre montre le temps écoulé. Absent = décroissant. */
  countUp?: boolean;
}

// ----------------------------------------------------------------- Fractionné
export interface Sequence extends StepStyle {
  id: string;
  name: string;
  kind: SequenceKind;
  /** Intensité facultative (facile, modéré, intense, maximal). */
  intensity?: Intensity;
  /** Pourcentage de la VMA visé, facultatif. */
  pctVma?: number;
  /** Effort en distance (m) : `workSec` est alors ignoré. */
  workM?: number;
  workSec: number;
  /** Récupération après la séquence (0 = aucune). */
  recoverSec: number;
}

export interface IntervalCycle {
  id: string;
  name?: string;
  sequences: Sequence[];
}

export interface IntervalModel {
  prepareSec: number;
  /** A : un cycle répété / B : cycles différents. */
  layout: 'repeat' | 'distinct';
  /** Nombre de répétitions du cycle (mode A). */
  repeatCount: number;
  /** Mode A : seul le premier cycle est utilisé. Mode B : tous. */
  cycles: IntervalCycle[];
  betweenCyclesSec: number;
  /** Récupération finale facultative (0 = aucune). */
  finalRecoverySec: number;
}

// ----------------------------------------------------------------- HIIT
export interface Station extends StepStyle {
  id: string;
  name: string;
  /** Durée propre de l'atelier ; absente = durée commune. */
  workSec?: number;
}

export interface HiitModel {
  prepareSec: number;
  stations: Station[];
  /** Durée de travail commune. */
  workSec: number;
  /** Récupération entre les ateliers. */
  restSec: number;
  rounds: number;
  restBetweenRoundsSec: number;
  /** Récupération finale facultative (absente ou 0 = aucune). */
  finalRecoverySec?: number;
  /** Affichage seul : pendant l'effort, le gros chiffre montre le temps écoulé. Absent = décroissant. */
  countUp?: boolean;
}

// ----------------------------------------------------------------- EMOM
export interface EmomExercise {
  id: string;
  name: string;
}

/** EMOM (« every minute on the minute ») : un intervalle de durée fixe, répété ; l'exercice change à chaque intervalle. */
export interface EmomModel {
  prepareSec: number;
  /** Durée d'un intervalle (60 s = chaque minute). */
  intervalSec: number;
  /** Nombre d'intervalles. */
  rounds: number;
  /** Durée de travail dans l'intervalle ; 0 = tout l'intervalle est du travail. Le reste est du repos. */
  workSec: number;
  /** Exercices qui tournent d'un intervalle à l'autre (vide = « Minute 1 », « Minute 2 »…). */
  exercises: EmomExercise[];
  /** Bips des dernières secondes de chaque intervalle. */
  countdownFrom: number;
  /** Affichage seul : pendant l'effort, le gros chiffre montre le temps écoulé. Absent = décroissant. */
  countUp?: boolean;
}

// ----------------------------------------------------------------- AMRAP
/** AMRAP (« as many rounds as possible ») : un temps limité, on compte les tours réalisés. */
export interface AmrapModel {
  prepareSec: number;
  /** Durée d'un bloc AMRAP. */
  durationSec: number;
  /** Nombre de blocs (1 = un seul AMRAP). */
  blocks: number;
  restBetweenSec: number;
  /** Consigne affichée pendant le bloc (exercices du tour). */
  note: string;
  /** Bips des dernières secondes de chaque bloc. */
  countdownFrom: number;
  /** Affichage seul : le gros chiffre montre le temps écoulé (croissant) au lieu du temps restant. Absent = décroissant. */
  countUp?: boolean;
}

// ----------------------------------------------------------------- Pyramidal
/** Forme de la pyramide : montante, descendante, ou montante puis descendante. */
export type PyramidShape = 'up' | 'down' | 'updown';
/** Récupération : durée fixe, égale à l'effort, ou une part de l'effort. */
export type PyramidRecovery = 'fixed' | 'equal' | 'ratio';

/**
 * Pyramidal : des efforts dont la durée monte et/ou descend par paliers réguliers,
 * chacun suivi d'une récupération ; toute la pyramide peut être rejouée plusieurs fois.
 */
export interface PyramidModel {
  prepareSec: number;
  shape: PyramidShape;
  /** Durée de l'effort le plus court (la base). */
  baseSec: number;
  /** Ce qu'on ajoute à chaque palier. */
  stepSec: number;
  /** Nombre de paliers différents, de la base au sommet (sommet compris). */
  levels: number;
  /** Pyramide montante puis descendante : le sommet est joué deux fois de suite. */
  peakTwice: boolean;
  recoveryMode: PyramidRecovery;
  /** Récupération fixe (mode « fixed »). */
  recoverSec: number;
  /** Part de l'effort en % (mode « ratio »), de 10 à 200. */
  recoverPercent: number;
  /** Nombre de fois où la pyramide entière est rejouée. */
  cycles: number;
  /** Pause entre deux pyramides (0 = aucune). */
  restBetweenCyclesSec: number;
  /** Bips des dernières secondes de chaque effort. */
  countdownFrom: number;
  /** Affichage seul : pendant l'effort, le gros chiffre montre le temps écoulé. Absent = décroissant. */
  countUp?: boolean;
}

// ----------------------------------------------------------------- Séance collective
/**
 * Sport collectif : des périodes de jeu, avec une pause entre deux
 * périodes, des noms qui défilent (ateliers, postes, équipes, terrains) et deux rôles qui s'inversent.
 */
export interface CollectifModel {
  prepareSec: number;
  /** Nombre de périodes de jeu. */
  periods: number;
  /** Durée de jeu d'une période. */
  playSec: number;
  /** Récupération entre deux périodes (0 = aucune). */
  recoverSec: number;
  /** Ancien réglage « Changement » (programmes d'avant la 0.78) : ajouté à la pause. */
  changeSec?: number;
  /** Temps morts par équipe et par période (0 ou absent : aucun). */
  timeouts?: number;
  /** Durée d'un temps mort. */
  timeoutSec?: number;
  /** Temps morts techniques (imposés par le règlement) par période (0 ou absent : aucun). */
  technicals?: number;
  technicalSec?: number;
  /** Quand l'arbitre le déclenche, en clair (ex. « à 11 points »). */
  technicalNote?: string;
  /** Noms des deux équipes (vides = « Équipe 1 » / « Équipe 2 »). */
  teamA?: string;
  teamB?: string;
  /** Ce que l'on chronomètre (absent : match). */
  activity?: 'match' | 'situation';
  /** Rotations et rôles : affichés seulement si activés (absent, anciens programmes : activés s'ils sont remplis). */
  rotationOn?: boolean;
  rolesOn?: boolean;
  /** Noms qui défilent d'une période à l'autre (vide = « Période 1 », « Période 2 »…). */
  rotation: EmomExercise[];
  /** Deux rôles qui s'inversent à chaque période (« Attaque » / « Défense ») ; vides = pas de rôles. */
  roleA: string;
  roleB: string;
  /** Bips des dernières secondes de chaque temps de jeu. */
  countdownFrom: number;
}

// ----------------------------------------------------------------- Enchaînement libre
export interface FreeStep extends StepStyle {
  id: string;
  name: string;
  kind: StepKind;
  durationSec: number;
}

export interface FreeflowModel {
  prepareSec: number;
  steps: FreeStep[];
  /** Nombre de passages de l'enchaînement (1 par défaut). */
  rounds: number;
  restBetweenRoundsSec: number;
}

// ----------------------------------------------------------------- Programme enregistré
export type ProgramCategory = 'athletisme' | 'laser-run' | 'tabata' | 'hiit' | 'musculation' | 'autre';

interface ProgramBase {
  id: string;
  schemaVersion: 1;
  name: string;
  category: ProgramCategory;
  createdAt: string;
  updatedAt: string;
  favorite?: boolean;
}

export type Program =
  | (ProgramBase & { mode: 'timer'; data: TimerModel })
  | (ProgramBase & { mode: 'tabata'; data: TabataModel })
  | (ProgramBase & { mode: 'interval'; data: IntervalModel })
  | (ProgramBase & { mode: 'hiit'; data: HiitModel })
  | (ProgramBase & { mode: 'freeflow'; data: FreeflowModel })
  | (ProgramBase & { mode: 'emom'; data: EmomModel })
  | (ProgramBase & { mode: 'amrap'; data: AmrapModel })
  | (ProgramBase & { mode: 'pyramid'; data: PyramidModel })
  | (ProgramBase & { mode: 'collectif'; data: CollectifModel });

export type ProgramMode = Program['mode'];

/** Copie d'un élément avec un réglage de style changé (undefined = retour à l'automatique). */
export function withStyle<T extends StepStyle>(item: T, key: keyof StepStyle, value: string | undefined): T {
  const next = { ...item };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}
