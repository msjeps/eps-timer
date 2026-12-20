import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { STEPPED_TESTS, compileCooper, compileSteppedTest, compileTest3624, compileVameval, vamevalSpeed } from '../tests';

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

describe('VAMEVAL (bande-son)', () => {
  it('sans consigne : décompte de 9 s, palier 1 de 2 min, 24 paliers d’1 min, 40 s de fin = durée du fichier (1609 s)', () => {
    const t = compileVameval(false);
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work).toHaveLength(25);
    expect(work[0]?.durationMs).toBe(120_000);
    expect(work.slice(1).every((p) => p.durationMs === 60_000)).toBe(true);
    expect(totalDurationMs(t)).toBe(1_609_000);
    expect(t.tracks).toEqual([{ url: './tests-vma/VAMEVAL_2_test.m4a', startMs: 0 }]);
  });
  it('vitesses : 8 km/h au palier 1, +0,5 km/h par palier, 20 km/h au palier 25', () => {
    const w = compileVameval(false).phases.filter((p) => p.kind === 'work');
    expect(w[0]?.label).toContain('8 km/h');
    expect(w[1]?.label).toBe('Palier 2 : 8,5 km/h');
    expect(w[24]?.label).toBe('Palier 25 : 20 km/h');
    expect(vamevalSpeed(25)).toBe(20);
  });
  it('avec consigne : elle passe d’abord, le fichier du test démarre après elle', () => {
    const t = compileVameval(true);
    expect(t.phases[0]?.label).toBe('Consigne');
    expect(totalDurationMs(t)).toBe(1_609_000 + 47_790);
    expect(t.tracks).toEqual([
      { url: './tests-vma/VAMEVAL_1_consigne.m4a', startMs: 0 },
      { url: './tests-vma/VAMEVAL_2_test.m4a', startMs: 47_790 },
    ]);
  });
  it('le palier 1 commence au signal de départ (9 s après le début du fichier)', () => {
    const t = compileVameval(false);
    let start = 0;
    for (const p of t.phases) {
      if (p.kind === 'work') break;
      start += p.durationMs;
    }
    expect(start).toBe(9_000);
  });
});

describe('Luc Léger, Léger-Boucher, Cooper', () => {
  it('Luc Léger : 26 paliers d’1 min de 8 à 20,5 km/h, durée = fichier (bande de 1579 s)', () => {
    const t = compileSteppedTest(STEPPED_TESTS['luc-leger']);
    const w = t.phases.filter((p) => p.kind === 'work');
    expect(w).toHaveLength(26);
    expect(w[0]?.label).toBe('Palier 1 : 8 km/h');
    expect(w[25]?.label).toBe('Palier 26 : 20,5 km/h');
    expect(totalDurationMs(t)).toBe(1_580_000);
    expect(t.tracks).toEqual([{ url: './tests-vma/LUCLEGER_test.m4a', startMs: 0 }]);
  });
  it('Léger-Boucher : 17 paliers de 2 min de 8 à 24 km/h, durée = fichier (bande de 2059 s)', () => {
    const t = compileSteppedTest(STEPPED_TESTS['leger-boucher']);
    const w = t.phases.filter((p) => p.kind === 'work');
    expect(w).toHaveLength(17);
    expect(w.every((p) => p.durationMs === 120_000)).toBe(true);
    expect(w[16]?.label).toBe('Palier 17 : 24 km/h');
    expect(totalDurationMs(t)).toBe(2_060_000);
  });
  it('Cooper 12 min et demi-Cooper 6 min : préparation 10 s, un seul effort, 3 s de fin', () => {
    expect(totalDurationMs(compileCooper(12))).toBe((10 + 720 + 3) * 1000);
    expect(totalDurationMs(compileCooper(6))).toBe((10 + 360 + 3) * 1000);
    expect(compileCooper(6).phases.filter((p) => p.kind === 'work')).toHaveLength(1);
    expect(compileCooper(6).tracks).toEqual([{ url: './tests-vma/COOPER_6_test.m4a', startMs: 0 }]);
    expect(compileCooper(12).tracks).toEqual([{ url: './tests-vma/COOPER_12_test.m4a', startMs: 0 }]);
  });
});
