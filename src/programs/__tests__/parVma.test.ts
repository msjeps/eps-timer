import { describe, expect, it } from 'vitest';
import { compileInterval, validateInterval } from '../compile';
import { defaultInterval } from '../defaults';
import { arrondirVma, distanceVma, isPctVma, lireVmaLente, tempsVma } from '../parVma';
import { isInterval } from '../shape';
import type { IntervalModel } from '../types';

const modele = (pct?: unknown): IntervalModel => {
  const m = defaultInterval();
  m.cycles[0]!.sequences[0] = { ...m.cycles[0]!.sequences[0]!, workSec: 30, ...(pct === undefined ? {} : { pctVma: pct as number }) };
  return m;
};

describe('fractionné par VMA', () => {
  it('arrondit la VMA au demi km/h', () => {
    expect([8.4, 10.2, 10.3, 12.75].map(arrondirVma)).toEqual([8.5, 10, 10.5, 13]);
  });
  it('donne la distance au mètre (30 s à 100 %)', () => {
    expect([8.5, 9, 10, 10.5, 11, 12, 15].map((v) => distanceVma(v, 100, 30))).toEqual([71, 75, 83, 88, 92, 100, 125]);
    expect(distanceVma(12, 110, 30)).toBe(110);
  });
  it('n’accepte qu’un pourcentage entier de 50 à 150', () => {
    expect([50, 100, 150, 45, 155, 99.5, '100'].map(isPctVma)).toEqual([true, true, true, false, false, false, false]);
    expect(isInterval(modele(105))).toBe(true);
    expect(isInterval(modele(500))).toBe(false);
  });
  it('porte le pourcentage sur l’effort seulement, et ne change rien sans lui', () => {
    const sans = compileInterval(modele());
    expect(sans.phases.some((p) => p.pctVma !== undefined)).toBe(false);
    const avec = compileInterval(modele(105));
    expect(avec.phases.filter((p) => p.pctVma !== undefined).every((p) => p.kind === 'work' && p.pctVma === 105)).toBe(true);
    expect(avec.phases.map((p) => p.durationMs)).toEqual(sans.phases.map((p) => p.durationMs));
  });
});

describe('effort en distance', () => {
  const distance = (workM: number, pctVma?: number): IntervalModel => {
    const m = modele(pctVma);
    m.cycles[0]!.sequences[0] = { ...m.cycles[0]!.sequences[0]!, workSec: 0, workM };
    return m;
  };
  it('donne le temps à la seconde, au dixième sous 60 m', () => {
    expect([8.5, 10, 12, 15].map((v) => tempsVma(v, 100, 100))).toEqual([42, 36, 30, 24]);
    expect(tempsVma(15, 100, 50)).toBe(12);
    expect(tempsVma(14, 100, 30)).toBe(7.7);
  });
  it('dure le temps de la VMA la plus lente, chrono montant', () => {
    const p = compileInterval(distance(100), 'x', 10).phases.find((q) => q.kind === 'work')!;
    expect([p.durationMs, p.distanceM, p.pctVma, p.countUp]).toEqual([36_000, 100, 100, true]);
    expect(compileInterval(distance(100)).phases.find((q) => q.kind === 'work')!.durationMs).toBe(42_000);
    expect(compileInterval(distance(100, 110), 'x', 10).phases.find((q) => q.kind === 'work')!.durationMs).toBe(33_000);
  });
  it('reste valable sans durée, et refuse une distance hors limites', () => {
    expect(validateInterval(distance(100))).toEqual([]);
    expect(isInterval(distance(100))).toBe(true);
    expect(isInterval(distance(5))).toBe(false);
  });
  it('ignore une VMA enregistrée illisible', () => {
    expect([9.5, 0, '9', null].map(lireVmaLente)).toEqual([9.5, 8.5, 8.5, 8.5]);
  });
});
