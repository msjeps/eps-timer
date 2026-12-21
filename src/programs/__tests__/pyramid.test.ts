import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { compilePyramid, compileProgram, pyramidWorkSteps, validatePyramid, validateProgram } from '../compile';
import { defaultPyramid } from '../defaults';
import { LIBRARY } from '../library';
import { isProgram, isPyramid } from '../shape';

const base = defaultPyramid(); // 30-45-60-45-30, récupération 50 %

describe('Pyramidal', () => {
  it('montante puis descendante : 30-45-60-45-30', () => {
    expect(pyramidWorkSteps(base)).toEqual([30, 45, 60, 45, 30]);
  });

  it('sommet joué deux fois : 30-45-60-60-45-30', () => {
    expect(pyramidWorkSteps({ ...base, peakTwice: true })).toEqual([30, 45, 60, 60, 45, 30]);
  });

  it('montante et descendante', () => {
    expect(pyramidWorkSteps({ ...base, shape: 'up' })).toEqual([30, 45, 60]);
    expect(pyramidWorkSteps({ ...base, shape: 'down' })).toEqual([60, 45, 30]);
  });

  it('un seul palier : un seul effort', () => {
    expect(pyramidWorkSteps({ ...base, levels: 1 })).toEqual([30]);
    expect(validatePyramid({ ...base, levels: 1, stepSec: 0 })).toEqual([]);
  });

  it('récupération en pourcentage : efforts et récupérations alternés, rien après le dernier effort', () => {
    const t = compilePyramid(base);
    expect(t.phases.filter((p) => p.kind !== 'prepare').map((p) => [p.kind, p.durationMs / 1000])).toEqual([
      ['work', 30], ['recover', 15], ['work', 45], ['recover', 23], ['work', 60], ['recover', 30],
      ['work', 45], ['recover', 23], ['work', 30],
    ]);
    expect(t.labels?.item).toBe('Palier');
  });

  it('récupération égale à l’effort et récupération fixe', () => {
    const eq = compilePyramid({ ...base, shape: 'up', recoveryMode: 'equal' });
    expect(eq.phases.filter((p) => p.kind === 'recover').map((p) => p.durationMs / 1000)).toEqual([30, 45]);
    const fx = compilePyramid({ ...base, shape: 'up', recoveryMode: 'fixed', recoverSec: 20 });
    expect(fx.phases.filter((p) => p.kind === 'recover').map((p) => p.durationMs / 1000)).toEqual([20, 20]);
  });

  it('plusieurs pyramides : pause entre elles, ou récupération si pause à 0', () => {
    const a = compilePyramid({ ...base, shape: 'up', recoveryMode: 'fixed', recoverSec: 20, cycles: 2, restBetweenCyclesSec: 90 });
    expect(a.phases.filter((p) => p.kind !== 'prepare').map((p) => [p.kind, p.durationMs / 1000])).toEqual([
      ['work', 30], ['recover', 20], ['work', 45], ['recover', 20], ['work', 60],
      ['rest', 90],
      ['work', 30], ['recover', 20], ['work', 45], ['recover', 20], ['work', 60],
    ]);
    const b = compilePyramid({ ...base, shape: 'up', recoveryMode: 'fixed', recoverSec: 20, cycles: 2, restBetweenCyclesSec: 0 });
    expect(b.phases.filter((p) => p.kind === 'recover')).toHaveLength(5);
    expect(totalDurationMs(b)).toBe((10 + 135 + 100 + 135) * 1000);
  });

  it('refuse les réglages impossibles', () => {
    expect(validatePyramid({ ...base, baseSec: 0 })).not.toHaveLength(0);
    expect(validatePyramid({ ...base, stepSec: 0 })).not.toHaveLength(0);
    expect(validatePyramid({ ...base, levels: 16 })).not.toHaveLength(0);
    expect(validatePyramid({ ...base, levels: 15, peakTwice: true })).toEqual([]); // 30 efforts : la limite
    expect(validatePyramid({ ...base, baseSec: 3600, levels: 2 })).not.toHaveLength(0); // sommet à 1 h 01
  });

  it('forme et programme enregistré', () => {
    expect(isPyramid(base)).toBe(true);
    expect(isPyramid({ ...base, shape: 'zigzag' })).toBe(false);
    const p = { id: 'p1', schemaVersion: 1 as const, name: 'Pyramide', category: 'hiit' as const, createdAt: 'x', updatedAt: 'x', mode: 'pyramid' as const, data: base };
    expect(isProgram(p)).toBe(true);
    expect(validateProgram(p)).toEqual([]);
    expect(compileProgram(p).phases.length).toBeGreaterThan(0);
  });

  it('les programmes de la bibliothèque sont valides et compilables', () => {
    const list = LIBRARY.filter((e) => e.program.mode === 'pyramid');
    expect(list).toHaveLength(3);
    for (const e of list) {
      expect(isProgram(e.program)).toBe(true);
      expect(validateProgram(e.program)).toEqual([]);
    }
  });
});
