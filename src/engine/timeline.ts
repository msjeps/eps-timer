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

/** Intensité d'un effort, en mots (jamais la couleur seule). */
export type Intensity = 'facile' | 'modere' | 'intense' | 'maximal';

export const INTENSITY_LABELS: Record<Intensity, string> = {
  facile: 'Facile',
  modere: 'Modéré',
  intense: 'Intense',
  maximal: 'Maximal',
};

export function isIntensity(v: unknown): v is Intensity {
  return v === 'facile' || v === 'modere' || v === 'intense' || v === 'maximal';
}

/** Noms donnés au groupe (série, tour, passage…) et à l'élément (répétition, atelier, étape…) affichés pendant la séance. */
export interface PositionLabels {
  group: string;
  item: string;
  /** Complément du bouton « Recommencer … » (absent : « la série »). */
  restart?: string;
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
  /** Nom du type de temps affiché à la place du nom habituel (« Temps de match » au lieu d'« Effort »). */
  kindLabel?: string;
  label: string;
  durationMs: number;
  color: string;
  sounds: PhaseSounds;
  /** Annonce vocale facultative au début de la phase. */
  voice?: string;
  /** Intensité de l'effort (fractionné), affichée pendant la séance. */
  intensity?: Intensity;
  /** Pourcentage de la VMA visé pendant l’effort (fractionné). */
  pctVma?: number;
  /** Effort en distance (m) : la durée vaut pour la VMA la plus lente de la classe. */
  distanceM?: number;
  /** Consigne libre affichée pendant la phase (ex. contenu d'un AMRAP). */
  note?: string;
  /** Affichage seul : le gros chiffre montre le temps écoulé de la phase, le temps restant passe en petit. */
  countUp?: boolean;
  position: PhasePosition;
}

/** Bande-son enregistrée jouée pendant la séance (tests VMA) : fichier et instant de départ dans la séance. */
export interface Track {
  url: string;
  startMs: number;
  /** Départ à un palier avancé : à partir de `atMs` (séance), la lecture est avancée de `shiftMs` dans le fichier. */
  jump?: { atMs: number; shiftMs: number };
  /** Passages de la séance, [début, fin], où la bande est rendue muette. */
  mute?: [number, number][];
}

export interface Timeline {
  name: string;
  phases: Phase[];
  /** Vocabulaire du mode (absent : « Cycle » / « Répétition »). */
  labels?: PositionLabels;
  /** Compteur à pousser pendant l'effort (AMRAP : tours réalisés), un score par groupe. */
  counter?: { label: string; unit: string };
  /** Bandes-son enregistrées : les bips et annonces sont dans les fichiers, l'appli ne joue alors aucun son de synthèse. */
  tracks?: Track[];
  /** Fitness : la séance affiche aussi le temps total écoulé depuis le départ. */
  showElapsed?: boolean;
  /** Test à allure imposée : ni « Suivant » ni « Recommencer » (seule la consigne se passe). */
  fixedPace?: boolean;
  /** Test à paliers : les élèves peuvent être suivis en direct (vitesse du palier p = v0 + pas × (p − 1)). */
  suivi?: { v0: number; pas: number; surPlot?: { nominalMs: number; plotM: number } };
  /** Cooper, demi-Cooper, 5 min : les tours de chaque coureur peuvent être comptés au toucher pendant la course. */
  tours?: 'cooper5' | 'cooper6' | 'cooper12';
  /** Temps morts à la demande pendant le temps de jeu : le chronomètre s'arrête, puis reprend seul. */
  tempsMorts?: {
    parPeriode: number;
    dureeMs: number;
    equipes: [string, string];
    /** Temps mort technique du règlement, déclenché par l'arbitre (parPeriode ci-dessus vaut 0 sans temps morts d'équipe). */
    technique?: { parPeriode: number; dureeMs: number; repere: string };
  };
  /** Aucune annonce vocale pendant la séance : les bips seulement (sports collectifs). */
  noVoice?: boolean;
  /** Pas de « Fin de séance », ni dite ni écrite : le signal de fin suffit (minuteur). */
  plainEnd?: boolean;
}

export function totalDurationMs(timeline: Timeline): number {
  return timeline.phases.reduce((sum, p) => sum + p.durationMs, 0);
}

/** Phase de préparation ? (l'état du moteur vaut alors `preparing`). */
export function isPreparation(phase: Phase): boolean {
  return phase.kind === 'prepare';
}
