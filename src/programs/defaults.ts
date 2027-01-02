import type { AmrapModel, CollectifModel, EmomModel, PyramidModel, FreeflowModel, HiitModel, IntervalCycle, IntervalModel, Sequence, TabataModel } from './types';

/**
 * Programmes proposés à la première ouverture de chaque éditeur.
 * Ce sont les exemples du cahier des charges : de simples points de départ, tous modifiables.
 */

let counter = 0;
/** Identifiant court et unique (sans crypto.randomUUID, absent de Chrome 83). */
export function newId(prefix = 'i'): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function defaultTabata(): TabataModel {
  return { prepareSec: 10, workSec: 20, restSec: 10, reps: 8, sets: 3, restBetweenSetsSec: 60 };
}

export function newSequence(partial: Partial<Sequence> = {}): Sequence {
  return { id: newId('s'), name: '', kind: 'work', workSec: 0, recoverSec: 0, ...partial };
}

export function newCycle(sequences?: Sequence[]): IntervalCycle {
  return { id: newId('c'), sequences: sequences ?? [newSequence()] };
}

/** Fractionné vierge : une série d'une répétition, durées à 00:00, à régler par l'enseignante (pas d'exemple). */
export function defaultInterval(): IntervalModel {
  return { prepareSec: 15, layout: 'repeat', repeatCount: 1, cycles: [newCycle()], betweenCyclesSec: 0, finalRecoverySec: 0 };
}

/** Exemple : 10 minutes, deux exercices qui alternent chaque minute. */
export function defaultEmom(): EmomModel {
  return {
    prepareSec: 10,
    intervalSec: 60,
    rounds: 10,
    workSec: 0,
    exercises: [
      { id: newId('x'), name: '10 burpees' },
      { id: newId('x'), name: '15 squats' },
    ],
    countdownFrom: 3,
  };
}

/** Réglage de départ d'une séance collective : toutes les durées à 00:00, à régler par l'enseignante. */
export function defaultCollectif(): CollectifModel {
  return {
    prepareSec: 0,
    periods: 1,
    playSec: 0,
    recoverSec: 0,
    timeouts: 0,
    timeoutSec: 0,
    technicals: 0,
    technicalSec: 0,
    technicalNote: '',
    teamA: '',
    teamB: '',
    activity: 'match',
    rotationOn: false,
    rolesOn: false,
    rotation: [],
    roleA: 'Attaque',
    roleB: 'Défense',
    countdownFrom: 3,
  };
}

/** Exemple classique de demi-fond : 30-45-60-45-30 s, récupération égale à la moitié de l'effort. */
export function defaultPyramid(): PyramidModel {
  return {
    prepareSec: 10,
    shape: 'updown',
    baseSec: 30,
    stepSec: 15,
    levels: 3,
    peakTwice: false,
    recoveryMode: 'ratio',
    recoverSec: 30,
    recoverPercent: 50,
    cycles: 1,
    restBetweenCyclesSec: 120,
    countdownFrom: 3,
  };
}

/** Exemple : 12 minutes, un seul bloc. */
export function defaultAmrap(): AmrapModel {
  return { prepareSec: 10, durationSec: 12 * 60, blocks: 1, restBetweenSec: 120, note: '5 pompes · 10 squats · 15 abdos', countdownFrom: 5 };
}

export function defaultHiit(): HiitModel {
  return {
    prepareSec: 10,
    stations: [
      { id: newId('a'), name: 'Gainage', workSec: 40 },
      { id: newId('a'), name: 'Squats' },
      { id: newId('a'), name: 'Burpees' },
      { id: newId('a'), name: 'Corde à sauter', workSec: 45 },
    ],
    workSec: 30,
    restSec: 20,
    rounds: 3,
    restBetweenRoundsSec: 60,
  };
}

/** Exemple type Laser Run : course, transition, tir, récupération. */
export function defaultFreeflow(): FreeflowModel {
  return {
    prepareSec: 10,
    steps: [
      { id: newId('e'), name: 'Course', kind: 'work', durationSec: 60 },
      { id: newId('e'), name: 'Transition', kind: 'transition', durationSec: 10 },
      { id: newId('e'), name: 'Tir', kind: 'station', durationSec: 50 },
      { id: newId('e'), name: 'Récupération', kind: 'recover', durationSec: 30 },
    ],
    rounds: 4,
    restBetweenRoundsSec: 0,
  };
}
