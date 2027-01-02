import { describe, expect, it } from 'vitest';
import { compileInterval } from '../compile';
import { defaultInterval } from '../defaults';
import { arrondirVma, distanceVma, isPctVma } from '../parVma';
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
