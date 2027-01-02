import { describe, expect, it } from 'vitest';
import { basculerVma, CLASSE_VIDE, classeDepuis, lireClasse, nombreCoureurs, VMA_CHOIX, vmaLenteDe } from '../classe';
import type { Passation } from '../suivi';

const passation = (id: number, test: string, noms: string[], vmas: number[]): Passation => ({
  id,
  test,
  noms,
  arrets: Object.fromEntries(vmas.map((vma, i) => [i, { palier: 0, ms: 0, vma }])),
});

describe('VMA de la classe', () => {
  it('regroupe les coureurs par VMA au demi km/h, du plus lent au plus rapide', () => {
    const c = classeDepuis([passation(1, 'VAMEVAL', ['Lina', 'Noé', 'Sam'], [12.1, 8.4, 11.9])]);
    expect(c.lignes).toEqual([
      { vma: 8.5, noms: ['Noé'] },
      { vma: 12, noms: ['Lina', 'Sam'] },
    ]);
    expect([vmaLenteDe(c), nombreCoureurs(c)]).toEqual([8.5, 3]);
    expect(c.source).toContain('VAMEVAL');
  });
  it('garde le passage le plus récent d’un prénom, pas d’un coureur sans prénom', () => {
    const c = classeDepuis([passation(2, 'VAMEVAL', ['Lina', 'Coureur 2'], [12, 10]), passation(1, 'VAMEVAL', ['Lina', 'Coureur 2'], [10, 9])]);
    expect(c.lignes.map((l) => [l.vma, l.noms.length])).toEqual([
      [9, 1],
      [10, 1],
      [12, 1],
    ]);
  });
  it('écarte VMI, VIFT et vitesse moyenne du test de 5 min', () => {
    expect(classeDepuis([passation(1, 'Gacon 45-15', ['A'], [15]), passation(2, '30-15 IFT', ['B'], [17]), passation(3, 'Test de 5 min', ['C'], [13])]).lignes).toEqual([]);
  });
  it('ajoute et retire une VMA à la main, 16 au plus', () => {
    const pleine = VMA_CHOIX.reduce(basculerVma, CLASSE_VIDE);
    expect(pleine.lignes).toHaveLength(16);
    expect(basculerVma(pleine, 7).lignes).toHaveLength(15);
  });
  it('relit une sauvegarde abîmée sans planter', () => {
    expect(lireClasse('n’importe quoi').lignes).toEqual([]);
    expect(lireClasse({ lignes: [{ vma: 'x', noms: [] }, { vma: 10, noms: ['A', 3] }] }).lignes).toEqual([{ vma: 10, noms: ['A'] }]);
  });
});
