import { compileGacon, compileIft } from '../tests';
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
  it('Léger-Boucher : chaque palier finit sur un plot, comme le tableau papier', () => {
    const t = compileSteppedTest(STEPPED_TESTS['leger-boucher']);
    let cumul = 0;
    const fins = t.phases.filter((p) => p.kind === 'work').map((p) => Math.round((cumul += p.durationMs) / 1000));
    // 2:15, 4:15, 6:21, 8:32, 10:32, 12:37, 14:45, 16:45, 18:49, 20:56, 22:56, 24:59, 27:05, 29:05, 31:08
    expect(fins.slice(0, 15)).toEqual([135, 255, 381, 512, 632, 757, 885, 1005, 1129, 1256, 1376, 1499, 1625, 1745, 1868]);
  });
  it('Léger-Boucher : la VMA au plot suit le tableau', () => {
    const t = compileSteppedTest(STEPPED_TESTS['leger-boucher']);
    const p = t.suivi!;
    const vma = (palier: number, plot: number) => {
      const duree = t.phases.filter((x) => x.kind === 'work')[palier - 1]!.durationMs;
      return arretPendant(p, palier, (plot * 180_000) / (7 + palier), duree).vma;
    };
    expect(vma(1, 1)).toBeCloseTo(7, 1);
    expect(vma(1, 2)).toBeCloseTo(7.19, 1);
    expect(vma(1, 5)).toBeCloseTo(7.75, 1);
    expect(vma(2, 3)).toBeCloseTo(8.5, 2);
    expect(vma(3, 6)).toBeCloseTo(9.9, 2);
    expect(vma(4, 4)).toBeCloseTo(10.55, 2);
    expect(vma(9, 5)).toBeCloseTo(15.47, 2);
  });
  it('les bandes portent leurs vitesses', () => {
    expect(compileSteppedTest(STEPPED_TESTS['luc-leger']).suivi).toEqual({ v0: 8, pas: 0.5 });
    expect(compileSteppedTest(STEPPED_TESTS['leger-boucher']).suivi).toEqual({ ...LB, surPlot: { nominalMs: 120_000, plotM: 50 } });
    expect(compileVameval(false).suivi).toEqual({ v0: 8, pas: 0.5 });
  });
  it('lit la colonne Prénom d’une liste CSV', () => {
    expect(lirePrenoms('\uFEFFNom;Prénom\r\nDurand;Léa\r\nMartin;"Noé"\r\n')).toEqual(['Léa', 'Noé']);
    expect(lirePrenoms('Léa\nNoé\n\n')).toEqual(['Léa', 'Noé']);
    expect(lirePrenoms('Prenom,Classe\nAli,3B')).toEqual(['Ali']);
  });
  it('affiche autant de cases que de coureurs, numérotées sans prénom', () => {
    expect(casesSuivies(['', ''], 6)).toHaveLength(6);
    expect(casesSuivies(['Léa', '', 'Noé', 'Ali'], 3)).toEqual(['Léa', 'Coureur 2', 'Noé']);
    expect(casesSuivies([], 1)).toHaveLength(1);
    expect(casesSuivies([], 40)).toHaveLength(18);
  });
  it('exporte aussi les coureurs non relevés et neutralise les formules', () => {
    const csv = suiviCsv([{ id: 0, test: 'Léger-Boucher', noms: ['=1+1', 'Noé'], arrets: { 0: arretPendant(LB, 3, 105_000, 120_000) } }]);
    expect(csv).toContain("'=1+1;2;1:45;9,9");
    expect(csv).toContain('Noé;;;');
  });
});

describe('suivi des tests intermittents', () => {
  const p = (test: string) => ({ id: 0, test, noms: ['A'], arrets: { 0: { palier: 8, ms: 15_000, vma: 11.75 } } });
  it('Gacon et 30-15 IFT sont suivis : 8 km/h, +0,5 par palier', () => {
    expect(compileGacon().suivi).toEqual({ v0: 8, pas: 0.5 });
    expect(compileIft(5).suivi).toEqual({ v0: 8, pas: 0.5 });
  });
  it('les exports nomment la mesure', () => {
    expect(suiviCsv([p('30-15 IFT')])).toContain('VIFT (km/h)');
    expect(suiviCsv([p('Gacon 45-15')])).toContain('VMI (km/h)');
    expect(suiviCsv([p('VAMEVAL')])).toContain('VMA (km/h)');
    expect(suiviCsv([p('VAMEVAL'), p('30-15 IFT')])).toContain('VMA / VMI / VIFT (km/h)');
  });
});
