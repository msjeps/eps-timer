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
