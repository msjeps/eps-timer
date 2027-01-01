import { describe, expect, it } from 'vitest';
import { allureKm, calculer, dureeLisible } from '../simple';

describe('calculateur simple', () => {
  it('deux valeurs donnent la troisième', () => {
    expect(calculer('vitesse', { vitesseKmh: null, distanceM: 1000, tempsSec: 300 })?.vitesseKmh).toBeCloseTo(12);
    expect(calculer('temps', { vitesseKmh: 12, distanceM: 1000, tempsSec: null })?.tempsSec).toBeCloseTo(300);
    expect(calculer('distance', { vitesseKmh: 12, distanceM: null, tempsSec: 360 })?.distanceM).toBeCloseTo(1200);
  });
  it('rien tant qu’il manque une valeur, ou si la vitesse est impossible', () => {
    expect(calculer('vitesse', { vitesseKmh: null, distanceM: 1000, tempsSec: 0 })).toBeNull();
    expect(calculer('temps', { vitesseKmh: null, distanceM: 1000, tempsSec: null })).toBeNull();
    expect(calculer('vitesse', { vitesseKmh: null, distanceM: 1000, tempsSec: 3 })).toBeNull();
  });
  it('allure au km et durées lisibles, sans « 60 secondes »', () => {
    expect(allureKm(12)).toBe('5:00');
    expect(allureKm(3600 / 299.6)).toBe('5:00');
    expect(dureeLisible(13.5)).toBe('13,5 s');
    expect(dureeLisible(59.97)).toBe('1 min 00,0 s');
    expect(dureeLisible(245)).toBe('4 min 05,0 s');
    expect(dureeLisible(3723)).toBe('1 h 02 min 03,0 s');
  });
});
