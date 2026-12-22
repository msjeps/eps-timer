import { describe, expect, it } from 'vitest';
import { arretApresFin, arretPendant, casesSuivies, lirePrenoms, suiviCsv } from '../suivi';
import { compileSteppedTest, compileVameval, STEPPED_TESTS } from '../tests';

const LB = { v0: 8, pas: 1 };

describe('tests suivis en direct', () => {
  it('ajoute la part courue du palier suivant au dernier palier validé', () => {
    const a = arretPendant(LB, 3, 105_000, 120_000);
    expect(a.palier).toBe(2);
    expect(a.vma).toBeCloseTo(9.875);
    expect(arretPendant(LB, 1, 60_000, 120_000).vma).toBeCloseTo(7.5);
    expect(arretApresFin(LB, 17).vma).toBe(24);
  });
  it('les bandes portent leurs vitesses', () => {
    expect(compileSteppedTest(STEPPED_TESTS['luc-leger']).suivi).toEqual({ v0: 8, pas: 0.5 });
    expect(compileSteppedTest(STEPPED_TESTS['leger-boucher']).suivi).toEqual(LB);
    expect(compileVameval(false).suivi).toEqual({ v0: 8, pas: 0.5 });
  });
  it('lit la colonne Prénom d’une liste CSV', () => {
    expect(lirePrenoms('\uFEFFNom;Prénom\r\nDurand;Léa\r\nMartin;"Noé"\r\n')).toEqual(['Léa', 'Noé']);
    expect(lirePrenoms('Léa\nNoé\n\n')).toEqual(['Léa', 'Noé']);
    expect(lirePrenoms('Prenom,Classe\nAli,3B')).toEqual(['Ali']);
  });
  it('numérote les cases sans prénom', () => {
    expect(casesSuivies(['', ''])).toHaveLength(18);
    expect(casesSuivies(['Léa', '', 'Noé'])).toEqual(['Léa', 'Noé']);
  });
  it('exporte aussi les élèves non relevés et neutralise les formules', () => {
    const csv = suiviCsv([{ id: 0, test: 'Léger-Boucher', noms: ['=1+1', 'Noé'], arrets: { 0: arretPendant(LB, 3, 105_000, 120_000) } }]);
    expect(csv).toContain("'=1+1;2;1:45;9,9");
    expect(csv).toContain('Noé;;;');
  });
});
