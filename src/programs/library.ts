import type { AmrapModel, CollectifModel, EmomModel, PyramidModel, FreeflowModel, HiitModel, IntervalModel, Program, ProgramCategory, Sequence, StepKind } from './types';

/**
 * Bibliothèque préchargée : programmes types pour l'EPS au collège et au lycée.
 * En lecture seule ; on peut les démarrer tels quels, les ouvrir dans l'éditeur
 * ou en copier un dans « Mes programmes » pour l'adapter.
 * Les identifiants sont fixes (préfixe « lib- »).
 */

export interface LibraryEntry {
  program: Program;
  /** Une phrase d'explication pour l'enseignant. */
  description: string;
}

const STAMP = '2026-11-30T00:00:00.000Z';

function seq(id: string, name: string, workSec: number, recoverSec: number): Sequence {
  return { id, name, kind: 'work', workSec, recoverSec };
}

function interval(id: string, name: string, category: ProgramCategory, data: IntervalModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category, mode: 'interval', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

function hiit(id: string, name: string, category: ProgramCategory, data: HiitModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category, mode: 'hiit', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

function freeflow(id: string, name: string, category: ProgramCategory, data: FreeflowModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category, mode: 'freeflow', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

/** n séquences identiques (identifiants distincts). */
function repeatSeq(prefix: string, n: number, name: string, workSec: number, recoverSec: number): Sequence[] {
  const list: Sequence[] = [];
  for (let i = 1; i <= n; i++) list.push(seq(`${prefix}${i}`, name, workSec, recoverSec));
  return list;
}

function emom(id: string, name: string, data: EmomModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category: 'hiit', mode: 'emom', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

function amrap(id: string, name: string, data: AmrapModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category: 'hiit', mode: 'amrap', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

function pyramid(id: string, name: string, category: ProgramCategory, data: PyramidModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category, mode: 'pyramid', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

function collectif(id: string, name: string, data: CollectifModel, description: string): LibraryEntry {
  return { program: { id, schemaVersion: 1, name, category: 'autre', mode: 'collectif', data, createdAt: STAMP, updatedAt: STAMP }, description };
}

function names(prefix: string, list: string[]) {
  return list.map((name, i) => ({ id: `${prefix}${i + 1}`, name }));
}

function step(id: string, name: string, kind: StepKind, durationSec: number) {
  return { id, name, kind, durationSec };
}

function stations(prefix: string, names: string[]) {
  return names.map((name, i) => ({ id: `${prefix}${i + 1}`, name }));
}

export const LIBRARY: LibraryEntry[] = [
  // ------------------------------------------------------------ Athlétisme
  interval(
    'lib-vma-30-30',
    'VMA courte 30-30',
    'athletisme',
    { prepareSec: 15, layout: 'repeat', repeatCount: 2, cycles: [{ id: 'c1', sequences: repeatSeq('s', 8, 'Course', 30, 30) }], betweenCyclesSec: 180, finalRecoverySec: 0 },
    '2 séries de 8 × (30 s de course, 30 s de récupération), 3 min entre les séries.',
  ),
  interval(
    'lib-vma-45-15',
    'VMA 45-15',
    'athletisme',
    { prepareSec: 15, layout: 'repeat', repeatCount: 2, cycles: [{ id: 'c1', sequences: repeatSeq('s', 6, 'Course', 45, 15) }], betweenCyclesSec: 180, finalRecoverySec: 0 },
    '2 séries de 6 × (45 s de course, 15 s de récupération), 3 min entre les séries.',
  ),
  interval(
    'lib-pyramide',
    'Pyramide 30-45-60-45-30',
    'athletisme',
    {
      prepareSec: 15,
      layout: 'repeat',
      repeatCount: 2,
      cycles: [{ id: 'c1', sequences: [seq('s1', 'Course', 30, 30), seq('s2', 'Course', 45, 45), seq('s3', 'Course', 60, 60), seq('s4', 'Course', 45, 45), seq('s5', 'Course', 30, 30)] }],
      betweenCyclesSec: 180,
      finalRecoverySec: 0,
    },
    'Course de 30 s, 45 s, 60 s, 45 s, 30 s, récupération égale à l’effort ; 2 fois, 3 min entre les deux.',
  ),
  interval(
    'lib-course-duree',
    'Course en durée 3 × 6 min',
    'athletisme',
    { prepareSec: 15, layout: 'repeat', repeatCount: 3, cycles: [{ id: 'c1', sequences: [seq('s1', 'Course', 360, 120)] }], betweenCyclesSec: 0, finalRecoverySec: 0 },
    '3 blocs de 6 min de course régulière, 2 min de récupération marchée entre les blocs.',
  ),
  {
    program: {
      id: 'lib-cooper',
      schemaVersion: 1,
      name: 'Course 12 min (minuteur seul)',
      category: 'athletisme',
      mode: 'timer',
      data: { hours: 0, minutes: 12, seconds: 0, prepareSec: 10, repeatCount: 1, restBetweenSec: 30, countdownFrom: 10 },
      createdAt: STAMP,
      updatedAt: STAMP,
    },
    description: 'Minuteur de 12 min avec les 10 dernières secondes bipées. Pour le test avec les annonces chaque minute : Tests physiques, « Cooper (12 min) ».',
  },
  // ------------------------------------------------------------ Laser Run
  freeflow(
    'lib-laser-run',
    'Laser Run : 4 tours',
    'laser-run',
    {
      prepareSec: 10,
      steps: [step('e1', 'Course', 'work', 90), step('e2', 'Transition', 'transition', 10), step('e3', 'Tir', 'station', 50), step('e4', 'Transition', 'transition', 10)],
      rounds: 4,
      restBetweenRoundsSec: 0,
    },
    '4 tours : course 1 min 30, transition, tir 50 s, transition.',
  ),
  freeflow(
    'lib-laser-run-decouverte',
    'Laser Run découverte',
    'laser-run',
    {
      prepareSec: 10,
      steps: [step('e1', 'Course', 'work', 60), step('e2', 'Tir', 'station', 60), step('e3', 'Récupération', 'recover', 30)],
      rounds: 3,
      restBetweenRoundsSec: 0,
    },
    '3 tours : course 1 min, tir 1 min, récupération 30 s.',
  ),
  // ------------------------------------------------------------ Tabata
  {
    program: {
      id: 'lib-tabata-4min',
      schemaVersion: 1,
      name: 'Tabata classique 4 min',
      category: 'tabata',
      mode: 'tabata',
      data: { prepareSec: 10, workSec: 20, restSec: 10, reps: 8, sets: 1, restBetweenSetsSec: 60 },
      createdAt: STAMP,
      updatedAt: STAMP,
    },
    description: '8 × (20 s d’effort, 10 s de récupération).',
  },
  {
    program: {
      id: 'lib-tabata-3-series',
      schemaVersion: 1,
      name: 'Tabata 3 séries',
      category: 'tabata',
      mode: 'tabata',
      data: { prepareSec: 10, workSec: 20, restSec: 10, reps: 8, sets: 3, restBetweenSetsSec: 60 },
      createdAt: STAMP,
      updatedAt: STAMP,
    },
    description: '3 séries de 8 × (20 s, 10 s), 1 min entre les séries.',
  },
  // ------------------------------------------------------------ HIIT / circuit
  hiit(
    'lib-circuit-renfo',
    'Circuit renforcement 6 ateliers',
    'hiit',
    {
      prepareSec: 10,
      stations: stations('a', ['Gainage', 'Squats', 'Pompes', 'Fentes', 'Chaise', 'Abdominaux']),
      workSec: 30,
      restSec: 15,
      rounds: 2,
      restBetweenRoundsSec: 90,
    },
    '6 ateliers de 30 s, 15 s pour changer d’atelier, 2 tours, 1 min 30 entre les tours.',
  ),
  hiit(
    'lib-circuit-cardio',
    'Circuit cardio 5 ateliers',
    'hiit',
    {
      prepareSec: 10,
      stations: stations('a', ['Jumping jacks', 'Montées de genoux', 'Corde à sauter', 'Talons-fesses', 'Burpees']),
      workSec: 40,
      restSec: 20,
      rounds: 3,
      restBetweenRoundsSec: 60,
    },
    '5 ateliers de 40 s, 20 s de récupération, 3 tours, 1 min entre les tours.',
  ),
  // ------------------------------------------------------------ Musculation
  interval(
    'lib-muscu-series',
    'Musculation 4 séries de 45 s',
    'musculation',
    { prepareSec: 10, layout: 'repeat', repeatCount: 4, cycles: [{ id: 'c1', sequences: [seq('s1', 'Série', 45, 90)] }], betweenCyclesSec: 0, finalRecoverySec: 0 },
    '4 séries de 45 s, 1 min 30 de récupération entre les séries.',
  ),
  hiit(
    'lib-muscu-ateliers',
    'Musculation en ateliers',
    'musculation',
    {
      prepareSec: 10,
      stations: stations('a', ['Atelier 1', 'Atelier 2', 'Atelier 3', 'Atelier 4']),
      workSec: 45,
      restSec: 30,
      rounds: 3,
      restBetweenRoundsSec: 120,
    },
    '4 ateliers de 45 s (à renommer), 30 s pour tourner, 3 tours, 2 min entre les tours.',
  ),
  emom(
    'lib-emom-10',
    'EMOM 10 min : 2 exercices',
    { prepareSec: 10, intervalSec: 60, rounds: 10, workSec: 0, exercises: names('x', ['10 burpees', '15 squats']), countdownFrom: 3 },
    '10 minutes : une minute pour faire 10 burpees (le reste en repos), puis 15 squats, et on recommence.',
  ),
  emom(
    'lib-emom-20',
    'EMOM 20 min : 4 exercices',
    { prepareSec: 10, intervalSec: 60, rounds: 20, workSec: 0, exercises: names('x', ['Pompes', 'Squats', 'Gainage', 'Corde à sauter']), countdownFrom: 3 },
    '20 minutes : un exercice par minute, quatre exercices qui tournent (à adapter à la classe).',
  ),
  amrap(
    'lib-amrap-12',
    'AMRAP 12 min',
    { prepareSec: 10, durationSec: 12 * 60, blocks: 1, restBetweenSec: 120, note: '5 pompes · 10 squats · 15 abdos', countdownFrom: 5 },
    '12 minutes pour faire un maximum de tours de : 5 pompes, 10 squats, 15 abdos. Le compteur de tours est sur l’écran de séance.',
  ),
  pyramid(
    'lib-pyramide-demi-fond',
    'Pyramide demi-fond 30-45-60-45-30',
    'athletisme',
    { prepareSec: 10, shape: 'updown', baseSec: 30, stepSec: 15, levels: 3, peakTwice: false, recoveryMode: 'ratio', recoverSec: 30, recoverPercent: 50, cycles: 1, restBetweenCyclesSec: 120, countdownFrom: 3 },
    'Efforts de 30, 45, 60, 45 puis 30 s à allure VMA ; la récupération dure la moitié de l’effort.',
  ),
  pyramid(
    'lib-pyramide-montante',
    'Pyramide montante 1-2-3-4 min',
    'athletisme',
    { prepareSec: 10, shape: 'up', baseSec: 60, stepSec: 60, levels: 4, peakTwice: false, recoveryMode: 'fixed', recoverSec: 60, recoverPercent: 50, cycles: 1, restBetweenCyclesSec: 0, countdownFrom: 3 },
    'Efforts de 1, 2, 3 puis 4 minutes, avec 1 minute de récupération entre chaque.',
  ),
  pyramid(
    'lib-pyramide-fitness',
    'Pyramide fitness 20-40-60 s ×2',
    'hiit',
    { prepareSec: 10, shape: 'updown', baseSec: 20, stepSec: 20, levels: 3, peakTwice: false, recoveryMode: 'equal', recoverSec: 20, recoverPercent: 100, cycles: 2, restBetweenCyclesSec: 90, countdownFrom: 3 },
    'Efforts de 20, 40, 60, 40 puis 20 s, récupération égale à l’effort, pyramide jouée deux fois avec 1 min 30 entre les deux.',
  ),
  // ------------------------------------------------------------ Autre
  collectif(
    'lib-collectif-match',
    'Match 4 × 5 min',
    { prepareSec: 10, periods: 4, playSec: 300, recoverSec: 120, changeSec: 0, rotationOn: false, rolesOn: false, rotation: [], roleA: '', roleB: '', countdownFrom: 3 },
    '4 périodes de 5 min de jeu, 2 min de pause entre les périodes.',
  ),
  collectif(
    'lib-collectif-rotation',
    'Rotation de 4 terrains',
    {
      prepareSec: 10,
      periods: 4,
      playSec: 240,
      recoverSec: 0,
      changeSec: 30,
      rotationOn: true,
      rolesOn: false,
      rotation: names('x', ['Terrain A', 'Terrain B', 'Terrain C', 'Terrain D']),
      roleA: '',
      roleB: '',
      countdownFrom: 3,
    },
    '4 périodes de 4 min, une par terrain (à renommer), 30 s pour changer de terrain ; le terrain suivant est annoncé pendant le changement.',
  ),
  collectif(
    'lib-collectif-attaque-defense',
    'Attaque / défense 6 × 3 min',
    { activity: 'situation', prepareSec: 10, periods: 6, playSec: 180, recoverSec: 45, changeSec: 0, rotationOn: false, rolesOn: true, rotation: [], roleA: 'Attaque', roleB: 'Défense', countdownFrom: 3 },
    '6 situations de 3 min, 45 s de pause ; les équipes inversent leur rôle (attaque / défense) à chaque situation.',
  ),
  freeflow(
    'lib-retour-calme',
    'Retour au calme : étirements',
    'autre',
    {
      prepareSec: 5,
      steps: [
        step('e1', 'Mollets', 'recover', 30),
        step('e2', 'Quadriceps', 'recover', 30),
        step('e3', 'Ischio-jambiers', 'recover', 30),
        step('e4', 'Adducteurs', 'recover', 30),
        step('e5', 'Fessiers', 'recover', 30),
        step('e6', 'Dos', 'recover', 30),
      ],
      rounds: 1,
      restBetweenRoundsSec: 0,
    },
    '6 étirements de 30 s, enchaînés.',
  ),
];
