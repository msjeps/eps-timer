import { describe, expect, it } from 'vitest';
import { decouper } from '../surlignage';

const colores = (t: string) => decouper(t).filter((m) => m.genre).map((m) => `${m.genre}:${m.texte}`);

describe('couleurs des aides', () => {
  it('distingue les rubriques des fonctions', () => {
    expect(colores('Chronométrer : Chronomètre et Chrono par coureur.')).toEqual([
      'rubrique:Chronométrer',
      'fonction:Chronomètre',
      'fonction:Chrono par coureur',
    ]);
  });
  it('prend le nom le plus long', () => {
    expect(colores('Calculateur 36/24, demi-Cooper, Calculer la VMA')).toEqual([
      'fonction:Calculateur 36/24',
      'fonction:demi-Cooper',
      'fonction:Calculer la VMA',
    ]);
  });
  it('laisse les boutons et ne perd aucun texte', () => {
    const t = '« Tester » le son, puis « Calculer les allures ».';
    expect(colores(t)).toEqual([]);
    expect(decouper(t).map((m) => m.texte).join('')).toBe(t);
  });
});
