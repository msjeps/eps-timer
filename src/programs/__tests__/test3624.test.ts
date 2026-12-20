import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { compileTest3624 } from '../tests';

describe('test VMA 36/24', () => {
  const t = compileTest3624();
  it('10 courses de 36 s, 9 marches de 24 s, pas de marche après la dernière', () => {
    const run = t.phases.filter((p) => p.kind === 'work');
    const walk = t.phases.filter((p) => p.kind === 'recover');
    expect(run).toHaveLength(10);
    expect(run.every((p) => p.durationMs === 36_000)).toBe(true);
    expect(walk).toHaveLength(9);
    expect(walk.every((p) => p.durationMs === 24_000)).toBe(true);
    expect(t.phases[t.phases.length - 1]?.kind).toBe('work');
  });
  it('durée : 10 s de préparation + 10 × 36 s + 9 × 24 s', () => {
    expect(totalDurationMs(t)).toBe((10 + 360 + 216) * 1000);
  });
  it('numérote les courses de 1 à 10', () => {
    expect(t.phases.filter((p) => p.kind === 'work').map((p) => p.position.rep)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(t.labels).toEqual({ group: 'Test', item: 'Course' });
  });
});
