import { describe, expect, it } from 'vitest';
import { ALLURES_DEFAUT, alluresCsv, alluresXlsx, lignesAllures, lireReglagesAllures } from '../alluresSerie';
import type { Passation } from '../suivi';

const arret = (vma: number) => ({ palier: 5, ms: 0, vma });
const series: Passation[] = [
  { id: 2000, test: 'Luc Léger', noms: ['Ali'], arrets: { 0: arret(10) } },
  { id: 1000, test: 'VAMEVAL', noms: ['Léa', 'Noé', '=1+1'], arrets: { 0: arret(11.96), 2: arret(14) } },
];
const reglages = { ...ALLURES_DEFAUT, pcts: [100] };

describe('allures de toute la série', () => {
  it('réunit les séries dans l’ordre des passages, sans les élèves non relevés', () => {
    expect(lignesAllures(series, reglages).map((l) => l.nom)).toEqual(['Léa', '=1+1', 'Ali']);
  });
  it('calcule temps, distance ou vitesse à partir de la VMA affichée', () => {
    const lea = (r: Partial<typeof reglages>) => lignesAllures(series, { ...reglages, ...r })[0]!;
    expect(lea({}).vma).toBe(12);
    expect(lea({}).valeurs[0]).toBeCloseTo(60); // 200 m à 12 km/h
    expect(lea({ mesure: 'distance' }).valeurs[0]).toBeCloseTo(100); // 30 s à 12 km/h
    expect(lea({ mesure: 'vitesse', pcts: [50] }).valeurs[0]).toBeCloseTo(6);
  });
  it('écrit un CSV français, temps en secondes, sans formule', () => {
    const csv = alluresCsv(series, reglages);
    expect(csv.startsWith('\uFEFFDate;Test;Élève;VMA (km/h);100 % 200 m (s)\r\n')).toBe(true);
    expect(csv).toContain(';VAMEVAL;Léa;12,0;60,0\r\n');
    expect(csv).toContain("'=1+1;14,0;");
  });
  it('produit un classeur Excel', () => {
    const texte = new TextDecoder().decode(alluresXlsx(series, reglages));
    expect(texte).toContain('100 % 200 m</t>');
    expect(texte).toContain('[mm]:ss.0');
    expect(texte).toContain('name="Allures"');
  });
  it('remplace les réglages illisibles', () => {
    expect(lireReglagesAllures(null)).toEqual(ALLURES_DEFAUT);
    expect(lireReglagesAllures({ pcts: [110, 7, 90], distanceM: -3 })).toEqual({ ...ALLURES_DEFAUT, pcts: [90, 110] });
  });
});
