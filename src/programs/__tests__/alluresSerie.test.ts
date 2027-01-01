import { describe, expect, it } from 'vitest';
import { ALLURES_DEFAUT, alluresCsv, alluresXlsx, lignesAllures, lireReglagesAllures, reglagesComplets } from '../alluresSerie';
import type { Passation } from '../suivi';

const arret = (vma: number) => ({ palier: 5, ms: 0, vma });
const series: Passation[] = [
  { id: 2000, test: 'Luc Léger', noms: ['Ali'], arrets: { 0: arret(10) } },
  { id: 1000, test: 'VAMEVAL', noms: ['Léa', 'Noé', '=1+1'], arrets: { 0: arret(11.96), 2: arret(14) } },
];
const reglages = { ...ALLURES_DEFAUT, pcts: [100], distances: [100, 200] };

describe('allures de toute la série', () => {
  it('réunit les séries dans l’ordre des passages, sans les coureurs non relevés, groupées par pourcentage', () => {
    const l = lignesAllures(series, { ...reglages, pcts: [90, 100] });
    expect(l.map((x) => `${x.pct} ${x.nom}`)).toEqual(['90 Léa', '90 =1+1', '90 Ali', '100 Léa', '100 =1+1', '100 Ali']);
  });
  it('calcule vitesse, distance en un temps et temps de passage à partir de la VMA affichée', () => {
    const lea = lignesAllures(series, reglages)[0]!;
    expect(lea.vma).toBe(12);
    expect(lea.kmh).toBeCloseTo(12);
    expect(lea.metres).toBeCloseTo(100); // 30 s à 12 km/h
    expect(lea.temps[0]).toBeCloseTo(30);
    expect(lea.temps[1]).toBeCloseTo(60);
  });
  it('écrit un CSV français avec tout ce qui est coché, sans formule', () => {
    const csv = alluresCsv(series, { ...reglages, distanceTemps: true });
    expect(csv.startsWith('\uFEFFDate;Test;Coureur;VMA (km/h);% VMA;Vitesse (km/h);Distance en 30 s (m);100 m (s);200 m (s)\r\n')).toBe(true);
    expect(csv).toContain(';VAMEVAL;Léa;12,0;100;12,0;100;30,0;60,0\r\n');
    expect(csv).toContain("'=1+1;14,0;");
  });
  it('produit un classeur Excel', () => {
    const texte = new TextDecoder().decode(alluresXlsx(series, reglages));
    expect(texte).toContain('200 m</t>');
    expect(texte).toContain('[mm]:ss.0');
    expect(texte).toContain('name="Allures"');
  });
  it('demande un pourcentage et au moins une mesure', () => {
    expect(reglagesComplets(reglages)).toBe(true);
    expect(reglagesComplets({ ...reglages, pcts: [] })).toBe(false);
    expect(reglagesComplets({ ...reglages, vitesse: false, distances: [] })).toBe(false);
  });
  it('remplace les réglages illisibles', () => {
    expect(lireReglagesAllures(null)).toEqual(ALLURES_DEFAUT);
    expect(lireReglagesAllures({ pcts: [110, 7, 90], distances: [1000, 3, 25], dureeSec: -3 })).toEqual({ ...ALLURES_DEFAUT, pcts: [90, 110], distances: [25, 1000] });
  });
});
