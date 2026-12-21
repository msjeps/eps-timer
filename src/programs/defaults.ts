import type { AmrapModel, CollectifModel, EmomModel, FreeflowModel, HiitModel, IntervalCycle, IntervalModel, Sequence, TabataModel } from './types';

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
  return { id: newId('s'), name: 'Course', kind: 'work', workSec: 30, recoverSec: 30, ...partial };
}

export function newCycle(sequences?: Sequence[]): IntervalCycle {
  return { id: newId('c'), sequences: sequences ?? [newSequence()] };
}

/** Exemple du cahier des charges (cycles différents), présenté d'abord en « cycle répété ». */
export function defaultInterval(): IntervalModel {
  const run = (workSec: number, recoverSec: number) => newSequence({ workSec, recoverSec });
  return {
    prepareSec: 15,
    layout: 'repeat',
    repeatCount: 3,
    cycles: [
      newCycle([run(30, 30), run(45, 20), run(60, 60)]),
      newCycle([run(45, 30), run(60, 60)]),
      newCycle([run(60, 60)]),
    ],
    betweenCyclesSec: 120,
    finalRecoverySec: 0,
  };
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

/** Exemple : match en 4 périodes de 5 min avec un temps mort d'1 min et 2 min de pause. Sans rotations ni rôles. */
export function defaultCollectif(): CollectifModel {
  return {
    prepareSec: 10,
    periods: 4,
    playSec: 300,
    timeouts: 1,
    timeoutSec: 60,
    recoverSec: 120,
    changeSec: 0,
    activity: 'match',
    rotationOn: false,
    rolesOn: false,
    rotation: [],
    roleA: 'Attaque',
    roleB: 'Défense',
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
