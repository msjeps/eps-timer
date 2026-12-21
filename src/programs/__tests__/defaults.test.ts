import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { compileFreeflow, compileHiit, compileInterval, compileTabata, validateFreeflow, validateHiit, validateInterval, validateTabata } from '../compile';
import { defaultFreeflow, defaultHiit, defaultInterval, defaultTabata, newId } from '../defaults';
import { isFreeflow, isHiit, isInterval, isTabata } from '../shape';
import { exampleInterval } from './fixtures';

/** Exemples du cahier des charges, tels que les éditeurs les proposent. */
describe('exemples de départ des éditeurs', () => {
  it('Tabata 20/10 × 8 × 3, récupération 60 s entre séries : 13 min 40 s', () => {
    const m = defaultTabata();
    expect(validateTabata(m)).toEqual([]);
    expect(totalDurationMs(compileTabata(m)) / 1000).toBe(10 + 3 * (8 * 20 + 7 * 10) + 2 * 60);
  });

  it('Fractionné, cycles différents (exemple du cahier des charges) : 10 min 35 s', () => {
    const m = { ...exampleInterval(), layout: 'distinct' as const };
    expect(validateInterval(m)).toEqual([]);
    const t = compileInterval(m);
    expect(totalDurationMs(t) / 1000).toBe(15 + 185 + 135 + 60 + 2 * 120);
    // Cycle 2 : course 45 s, récup 30 s, course 1 min, récup 1 min.
    const c2 = t.phases.filter((p) => p.position.cycle === 2).map((p) => [p.kind, p.durationMs / 1000]);
    expect(c2).toEqual([
      ['work', 45],
      ['recover', 30],
      ['work', 60],
    ]);
  });

  it('Fractionné, cycle répété : seul le premier cycle est utilisé', () => {
    const m = exampleInterval();
    const t = compileInterval(m);
    expect(t.phases.filter((p) => p.kind === 'work')).toHaveLength(3 * m.repeatCount);
    expect(totalDurationMs(t) / 1000).toBe(15 + 3 * 185 + 2 * 120);
  });

  it('HIIT 4 ateliers (gainage 40 s, squats 30 s, burpees 30 s, corde 45 s), 3 tours', () => {
    const m = defaultHiit();
    expect(validateHiit(m)).toEqual([]);
    const t = compileHiit(m);
    expect(totalDurationMs(t) / 1000).toBe(10 + 3 * (145 + 3 * 20) + 2 * 60);
    expect(t.phases.filter((p) => p.kind === 'station').map((p) => p.label).slice(0, 4)).toEqual(['Gainage', 'Squats', 'Burpees', 'Corde à sauter']);
  });

  it('Enchaînement libre de départ : course, transition, tir, récupération × 4', () => {
    const m = defaultFreeflow();
    expect(validateFreeflow(m)).toEqual([]);
    expect(totalDurationMs(compileFreeflow(m)) / 1000).toBe(10 + 4 * 150);
  });

  it('les identifiants sont uniques et sûrs', () => {
    const ids = new Set(Array.from({ length: 500 }, () => newId('x')));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
  });
});

describe('fractionné : fin de série', () => {
  const two = (betweenCyclesSec: number) => ({
    ...defaultInterval(),
    repeatCount: 2,
    cycles: [{ id: 'c', sequences: [{ id: 's', name: '', kind: 'work' as const, workSec: 15, recoverSec: 3 }] }],
    betweenCyclesSec,
  });
  const phases = (m: ReturnType<typeof two>) => compileInterval(m).phases.slice(1).map((p) => [p.kind, p.durationMs / 1000]);

  it('la pause remplace la récupération, et rien après le dernier effort', () => {
    expect(phases(two(5))).toEqual([['work', 15], ['rest', 5], ['work', 15]]);
  });

  it('sans pause, la récupération sépare les séries', () => {
    expect(phases(two(0))).toEqual([['work', 15], ['recover', 3], ['work', 15]]);
  });
});

describe('fractionné au départ', () => {
  it('une série d’une répétition, sans durée : rien à démarrer', () => {
    const m = defaultInterval();
    expect(m.repeatCount).toBe(1);
    expect(m.cycles).toHaveLength(1);
    expect(m.cycles[0]!.sequences).toHaveLength(1);
    expect(isInterval(m)).toBe(true);
    expect(validateInterval(m)).not.toEqual([]);
  });
});

describe('contrôle de forme des brouillons relus', () => {
  it('accepte les exemples de départ (même passés par JSON)', () => {
    const json = <T,>(v: T) => JSON.parse(JSON.stringify(v)) as unknown;
    expect(isTabata(json(defaultTabata()))).toBe(true);
    expect(isInterval(json(exampleInterval()))).toBe(true);
    expect(isHiit(json(defaultHiit()))).toBe(true);
    expect(isFreeflow(json(defaultFreeflow()))).toBe(true);
  });

  it('refuse une sauvegarde abîmée', () => {
    expect(isTabata(null)).toBe(false);
    expect(isTabata({ ...defaultTabata(), workSec: 'vingt' })).toBe(false);
    expect(isTabata({ ...defaultTabata(), reps: NaN })).toBe(false);
    expect(isInterval({ ...exampleInterval(), cycles: [] })).toBe(false);
    expect(isInterval({ ...exampleInterval(), layout: 'autre' })).toBe(false);
    const bad = exampleInterval();
    (bad.cycles[0]!.sequences[0] as unknown as Record<string, unknown>).kind = 'sprint';
    expect(isInterval(bad)).toBe(false);
    expect(isHiit({ ...defaultHiit(), stations: [{ id: '<img>', name: 'x' }] })).toBe(false);
    expect(isFreeflow({ ...defaultFreeflow(), steps: [{ id: 'a', name: 'x', kind: 'work', durationSec: 30, color: 'red' }] })).toBe(false);
  });

  it('garde un brouillon de bonne forme même avec une durée à corriger', () => {
    expect(isTabata({ ...defaultTabata(), workSec: 0 })).toBe(true);
  });
});
