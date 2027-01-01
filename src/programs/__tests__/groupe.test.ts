import { describe, expect, it } from 'vitest';
import { groupeCsv, passationGroupe, resultat, type SerieGroupe } from '../groupe';

const l = (a: string, b = '') => ({ a, b });

describe('résultats de groupe saisis à la main', () => {
  it('tours et mètres : distance et vitesse de chaque test', () => {
    expect(resultat('cooper6', l('3', '150'), 400, 100)).toEqual({ valeur: 1350, vitesse: 13.5 });
    expect(resultat('cooper5', l('2', '200'), 400, 100)?.vitesse).toBeCloseTo(12);
    expect(resultat('cooper12', l('', '2400'), 400, 100)?.vitesse).toBeCloseTo(12.1, 1);
    expect(resultat('cooper6', l('6'), 200, 100)?.valeur).toBe(1200);
  });
  it('36/24 : plots et coefficient', () => {
    expect(resultat('test3624', l('132'), 400, 100)).toEqual({ valeur: 132, vitesse: 13.2 });
    expect(resultat('test3624', l('132'), 400, 110)?.vitesse).toBeCloseTo(12);
  });
  it('rien de saisi, ou saisie impossible', () => {
    expect(resultat('cooper6', l(''), 400, 100)).toBeNull();
    expect(resultat('cooper6', undefined, 400, 100)).toBeNull();
    expect(resultat('cooper6', l('30'), 400, 100)?.vitesse).toBeNull();
  });
  it('allures et CSV : les élèves sans résultat restent listés sans vitesse', () => {
    const s: SerieGroupe = { debut: Date.UTC(2027, 0, 1, 12), coef: 100, lignes: [l('3', '150'), l(''), l('=1')] };
    const p = passationGroupe('cooper6', { ...s, lignes: s.lignes.slice(0, 2) }, ['Léa', ''], 3, 400);
    expect(p.noms).toEqual(['Léa', 'Coureur 2', 'Coureur 3']);
    expect(Object.keys(p.arrets)).toEqual(['0']);
    const csv = groupeCsv('cooper6', { ...s, lignes: s.lignes.slice(0, 2) }, ['=Léa'], 2, 400);
    expect(csv.startsWith('\uFEFFDate;Test;Coureur;Distance (m);VMA (km/h)\r\n')).toBe(true);
    expect(csv).toContain(";'=Léa;1350;13,5\r\n");
    expect(csv).toContain(';Coureur 2;;\r\n');
  });
});
