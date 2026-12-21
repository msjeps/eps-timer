import type { Timeline, Track } from '../engine/timeline';
import { TimelineBuilder } from './builder';

/**
 * Test VMA 36/24 (dit aussi test de Pradet) : 10 courses de 36 s, chacune suivie de 24 s de marche
 * pour se replacer à un plot. Pas de récupération après la dernière course (le test s'arrête).
 * Plots tous les 10 m ; l'observateur compte les plots franchis à chaque course ; VMA ≈ total de plots ÷ 10.
 */
export const TEST_3624 = { prepareSec: 10, runSec: 36, walkSec: 24, runs: 10, plotM: 10 } as const;

export function compileTest3624(): Timeline {
  const t = TEST_3624;
  const b = new TimelineBuilder('Test VMA 36/24', { group: 'Test', item: 'Course' });
  b.add('prepare', 'Placez-vous sur un plot', t.prepareSec, { note: 'Plots tous les 10 m. L’observateur ne compte pas le plot de départ.' });
  for (let r = 1; r <= t.runs; r++) {
    const pos = { cycle: 1, cycleCount: 1, rep: r, repCount: t.runs, groupStart: b.nextIndex };
    b.add('work', 'Cours le plus vite possible', t.runSec, { ...pos, countdownFrom: 3, note: 'Observateur : compte les plots franchis.' });
    if (r < t.runs) b.add('recover', 'Marche, replace-toi à un plot', t.walkSec, { ...pos, countdownFrom: 3 });
  }
  return b.build();
}

/**
 * VAMEVAL : bande-son enregistrée (bips tous les 20 m, annonces des paliers par la voix de Nathalie).
 * Fichier du test : le signal de départ sonne à 9 s ; 2 min à 8 km/h (palier 1), puis +0,5 km/h chaque
 * minute jusqu'au palier 25 (20 km/h), puis 40 s de fin de bande. La consigne (47,79 s) est facultative
 * et passe avant le test. Les bips sont dans les fichiers : l'appli n'en ajoute aucun.
 */
export const VAMEVAL = {
  consigneSec: 47.79,
  departSec: 9,
  paliers: 25,
  finSec: 40,
  consigneUrl: './tests-vma/VAMEVAL_1_consigne.m4a',
  testUrl: './tests-vma/VAMEVAL_2_test.m4a',
} as const;

export function vamevalSpeed(palier: number): number {
  return 8 + 0.5 * (palier - 1);
}

export function formatKmh(v: number): string {
  return `${String(v).replace('.', ',')} km/h`;
}

export function compileVameval(withConsigne: boolean): Timeline {
  const v = VAMEVAL;
  const tracks: Track[] = [{ url: v.testUrl, startMs: withConsigne ? Math.round(v.consigneSec * 1000) : 0 }];
  if (withConsigne) tracks.unshift({ url: v.consigneUrl, startMs: 0 });
  const b = new TimelineBuilder('VAMEVAL', { group: 'Palier', item: 'Minute' }, undefined, tracks);
  if (withConsigne) b.add('prepare', 'Consigne', v.consigneSec, { note: 'Écoute la consigne, puis place-toi à un plot.' });
  b.add('prepare', 'Décompte', v.departSec, { note: 'Départ au signal long.' });
  for (let p = 1; p <= v.paliers; p++) {
    const sec = p === 1 ? 120 : 60;
    const label = p === 1 ? `Échauffement, palier 1 : ${formatKmh(vamevalSpeed(p))}` : `Palier ${p} : ${formatKmh(vamevalSpeed(p))}`;
    b.add('work', label, sec, { cycle: p, cycleCount: v.paliers, rep: 1, repCount: 1, note: 'Un bip tous les 20 m : sois au plot à chaque bip.' });
  }
  b.add('cooldown', 'Fin du test', v.finSec);
  return b.build();
}

// ---------------------------------------------------------------- Tests à paliers, bande avec la voix de Nathalie
export type SteppedTestId = 'luc-leger' | 'leger-boucher';

export interface SteppedTest {
  id: SteppedTestId;
  title: string;
  /** Vitesse du palier 1, pas entre deux paliers (km/h), nombre de paliers, durée d'un palier (s). */
  v0: number;
  pas: number;
  paliers: number;
  palierSec: number;
  /** Distance entre deux bips (m). */
  plotM: number;
  trackUrl: string;
  route: string;
  description: string;
  rule: string;
}

/** Valeurs tirées de `TESTS VMA/INTERVALLES ENTRE BIPS SELON TESTS.xlsx` ; bandes : `TESTS VMA/generer-bandes-voix.py`. */
export const STEPPED_TESTS: Record<SteppedTestId, SteppedTest> = {
  'luc-leger': {
    id: 'luc-leger',
    title: 'Luc Léger',
    v0: 8,
    pas: 0.5,
    paliers: 26,
    palierSec: 60,
    plotM: 20,
    trackUrl: './tests-vma/LUCLEGER_test.m4a',
    route: '#/luc-leger',
    description: 'Navette de 20 m : 8 km/h au palier 1, puis +0,5 km/h chaque minute, jusqu’à 20,5 km/h (26 paliers).',
    rule: 'À chaque bip, l’élève doit être à l’une des deux lignes. Le test s’arrête quand il ne peut plus suivre le rythme ; on note son dernier palier validé (VMA = vitesse de ce palier).',
  },
  'leger-boucher': {
    id: 'leger-boucher',
    title: 'Léger-Boucher',
    v0: 8,
    pas: 1,
    paliers: 17,
    palierSec: 120,
    plotM: 50,
    trackUrl: './tests-vma/LEGERBOUCHER_test.m4a',
    route: '#/leger-boucher',
    description: 'Piste avec des plots tous les 50 m : 8 km/h au palier 1, puis +1 km/h toutes les 2 minutes, jusqu’à 24 km/h (17 paliers).',
    rule: 'À chaque bip, l’élève doit être à un plot. Le test s’arrête quand il ne peut plus suivre le rythme ; on note son dernier palier atteint.',
  },
};

export function compileSteppedTest(t: SteppedTest): Timeline {
  const b = new TimelineBuilder(t.title, { group: 'Palier', item: 'Minute' }, undefined, [{ url: t.trackUrl, startMs: 0 }]);
  b.add('prepare', 'Décompte', 10, { note: 'Départ au bip long, après le décompte.' });
  for (let p = 1; p <= t.paliers; p++) {
    const v = t.v0 + t.pas * (p - 1);
    b.add('work', `Palier ${p} : ${formatKmh(v)}`, t.palierSec, {
      cycle: p,
      cycleCount: t.paliers,
      rep: 1,
      repCount: 1,
      note: `Un bip tous les ${t.plotM} m. La voix annonce chaque palier validé.`,
    });
  }
  b.add('cooldown', 'Fin du test', 10);
  return b.build();
}

// ---------------------------------------------------------------- Cooper et demi-Cooper
/** Cooper (12 min) et demi-Cooper (6 min) : courir la plus grande distance possible, sans bande-son. */
export function compileCooper(minutes: 6 | 12): Timeline {
  const name = minutes === 12 ? 'Test de Cooper (12 min)' : 'Demi-Cooper (6 min)';
  // Bande-son : « Départ au signal long », décompte, puis la voix annonce les minutes écoulées (sans bip) ; 5 bips avant la fin.
  const tracks: Track[] = [{ url: `./tests-vma/COOPER_${minutes}_test.m4a`, startMs: 0 }];
  const b = new TimelineBuilder(name, { group: 'Test', item: 'Minute' }, undefined, tracks);
  b.add('prepare', 'Préparation', 10, { note: 'Place-toi sur la ligne de départ.' });
  b.add('work', 'Cours le plus loin possible', minutes * 60, {
    cycle: 1,
    cycleCount: 1,
    rep: 1,
    repCount: 1,
    countdownFrom: 5,
    note: 'La voix annonce les minutes écoulées. Relève la distance parcourue à la fin du temps.',
  });
  b.add('cooldown', 'Fin du test', 3);
  return b.build();
}

// ---------------------------------------------------------------- Calculateur de VMA : temps à x % de la VMA
/** Course sur un temps donné : 5 s de préparation puis le temps de travail, la distance à parcourir est annoncée. */
export function compileTempsVma(pct: number, sec: number, cibleM: number): Timeline {
  const b = new TimelineBuilder(`Temps à ${pct} % de la VMA`, { group: 'Test', item: 'Course' });
  b.add('prepare', 'Préparation', 5, { note: 'Place-toi sur la ligne de départ.' });
  b.add('work', `Cours à ${pct} % de ta VMA`, sec, {
    cycle: 1,
    cycleCount: 1,
    rep: 1,
    repCount: 1,
    countdownFrom: 5,
    note: `Distance à parcourir : ${Math.round(cibleM)} m.`,
  });
  return b.build();
}
