import { newCycle, newSequence } from '../defaults';
import type { IntervalModel } from '../types';

/** Exemple de fractionné du cahier des charges, pour les tests (l'éditeur, lui, démarre vierge). */
export function exampleInterval(): IntervalModel {
  const run = (workSec: number, recoverSec: number) => newSequence({ name: 'Course', workSec, recoverSec });
  return {
    prepareSec: 15,
    layout: 'repeat',
    repeatCount: 3,
    cycles: [newCycle([run(30, 30), run(45, 20), run(60, 60)]), newCycle([run(45, 30), run(60, 60)]), newCycle([run(60, 60)])],
    betweenCyclesSec: 120,
    finalRecoverySec: 0,
  };
}
