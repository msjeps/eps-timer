import { describe, expect, it } from 'vitest';
import { compileInterval } from '../compile';
import { defaultInterval } from '../defaults';
import { casesVma, effortAffiche, formatTemps } from '../grilleVma';

const classe = { source: '', lignes: [{ vma: 8.5, noms: ['Noé'] }, { vma: 12, noms: [] }] };

const seance = (patch: object) => {
  const m = defaultInterval();
  m.prepareSec = 10;
  m.cycles[0]!.sequences = [{ ...m.cycles[0]!.sequences[0]!, workSec: 30, recoverSec: 30, ...patch }];
  m.repeatCount = 2;
  m.betweenCyclesSec = 0;
  return compileInterval(m, 'x', 8.5).phases;
};

describe('grille des VMA en séance', () => {
  it('annonce l’effort suivant pendant la préparation et la récupération', () => {
    const phases = seance({ pctVma: 100 });
    expect([0, 1, 2].map((i) => effortAffiche(phases, i)?.id)).toEqual([phases[1]!.id, phases[1]!.id, phases[3]!.id]);
  });
  it('rien pour un effort sans pourcentage', () => {
    expect(effortAffiche(seance({}), 0)).toBeNull();
  });
  it('donne des distances en temps, des temps en distance', () => {
    expect(casesVma(effortAffiche(seance({ pctVma: 100 }), 0)!, classe).map((c) => c.valeur)).toEqual(['71 m', '100 m']);
    const d = casesVma(effortAffiche(seance({ workM: 100 }), 0)!, classe);
    expect(d.map((c) => [c.valeur, c.secondes])).toEqual([
      ['42 s', 42],
      ['30 s', 30],
    ]);
  });
  it('écrit les temps longs en minutes', () => {
    expect([7.7, 59, 72, 600].map(formatTemps)).toEqual(['7,7 s', '59 s', '1:12', '10:00']);
  });
});
