import { describe, expect, it } from 'vitest';
import { POURCENTAGES } from '../vma';
import { ZONES, zoneDe } from '../zones';

describe('zones de travail selon le % de VMA', () => {
  it('classe les pourcentages comme l’onglet 2 du tableur', () => {
    const couleurs: [number, string][] = [
      [60, '#e6fffa'],
      [70, '#ebf8ff'],
      [75, '#ebf8ff'],
      [80, '#f0fff4'],
      [85, '#fefcbf'],
      [90, '#fefcbf'],
      [95, '#feebc8'],
      [100, '#feebc8'],
      [105, '#fed7d7'],
      [110, '#fed7d7'],
      [120, '#fbb6ce'],
    ];
    for (const [pct, couleur] of couleurs) expect(zoneDe(pct).couleur, `${pct} %`).toBe(couleur);
  });

  it('couvre les bornes de l’appli (30 à 130 %) et au-delà', () => {
    expect(zoneDe(30)).toBe(ZONES[0]);
    expect(zoneDe(64)).toBe(ZONES[0]);
    expect(zoneDe(65)).toBe(ZONES[1]);
    expect(zoneDe(130).filiere).toBe('Anaérobie lactique');
    expect(zoneDe(131).filiere).toBe('Anaérobie alactique');
  });

  it('donne six zones au tableau des allures (65 à 120 %)', () => {
    expect(new Set(POURCENTAGES.map(zoneDe)).size).toBe(6);
  });
});
