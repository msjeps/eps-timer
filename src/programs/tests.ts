import type { Timeline } from '../engine/timeline';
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
