import { describe, expect, it } from 'vitest';
import { ajusterSaisie, allures, brute3624, distancePour, ecartDistance, ecartTemps, fmt, fmtTemps, signe, tempsPour, vitesseVisee, vma3624, analyse3624, vitesse3624, vmaDepuis3624, vitesseMoyenne5, vmaCooper12,
  vitesseMoyenne12, vmaCooper6, vmaPalier, vmaEntamee } from '../vma';

describe('VMA à partir d’un test', () => {
  it('Cooper 12 min : 2400 m ≈ 12,1 km/h, proche de distance ÷ 200', () => {
    expect(vmaCooper12(2400)).toBeCloseTo(12.1, 1);
    expect(Math.abs(vmaCooper12(3000) - 3000 / 200)).toBeLessThan(1);
  });
  it('demi-Cooper : distance ÷ 100', () => {
    expect(vmaCooper6(1500)).toBe(15);
  });
  it('36/24 : plots ÷ 10 puis ÷ coefficient (100 % par défaut)', () => {
    expect(brute3624(150)).toBe(15);
    expect(vma3624(150)).toBe(15);
    expect(vma3624(150, 115)).toBeCloseTo(13.043, 3);
    expect(vma3624(150, 110)).toBeCloseTo(13.636, 3);
  });
  it('Cooper : sous 2 324 m environ, la formule passe sous la vitesse moyenne tenue', () => {
    expect(vitesseMoyenne12(2000)).toBe(10);
    expect(vmaCooper12(2000)).toBeLessThan(vitesseMoyenne12(2000));
    expect(vmaCooper12(2800)).toBeGreaterThan(vitesseMoyenne12(2800));
  });
  it('paliers : vitesse du dernier palier validé, bornée', () => {
    expect(vmaPalier('vameval', 1)).toBe(8);
    expect(vmaPalier('vameval', 5)).toBe(10);
    expect(vmaPalier('luc-leger', 26)).toBe(20.5);
    expect(vmaPalier('leger-boucher', 17)).toBe(24);
    expect(vmaPalier('leger-boucher', 99)).toBe(24);
  });
  it('distances négatives ou faibles ne donnent jamais de VMA négative', () => {
    expect(vmaCooper12(100)).toBe(0);
    expect(vmaCooper6(-5)).toBe(0);
  });
});

describe('allures', () => {
  it('90 % de 15 km/h = 13,5 km/h ; 1000 m en 266,7 s', () => {
    expect(vitesseVisee(15, 90)).toBeCloseTo(13.5, 5);
    expect(tempsPour(1000, 13.5)).toBeCloseTo(266.67, 1);
    expect(distancePour(360, 13.5)).toBeCloseTo(1350, 5);
  });
  it('tableau : de 65 à 120 % de 5 en 5, VMA décimale acceptée', () => {
    const t = allures(14.1);
    expect(t.map((a) => a.pct)).toEqual([65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120]);
    expect(t.find((a) => a.pct === 90)!.kmh).toBeCloseTo(12.69, 5);
    expect(t.find((a) => a.pct === 120)!.kmh).toBeCloseTo(16.92, 5);
  });
  it('tableau : 100 % de 18 km/h = 20 s aux 100 m', () => {
    const a = allures(18).find((x) => x.pct === 100)!;
    expect(a.kmh).toBe(18);
    expect(a.sec100).toBeCloseTo(20, 5);
    expect(a.sec400).toBeCloseTo(80, 5);
    expect(a.m60).toBeCloseTo(300, 5);
  });
  it('écart sur distance : plus lent que visé = écart positif', () => {
    const e = ecartDistance(15, 90, 1000, 280);
    expect(e.ecartSec).toBeCloseTo(280 - 266.67, 1);
    expect(e.kmh).toBeCloseTo(12.857, 2);
    expect(e.pct).toBeCloseTo(85.7, 1);
  });
  it('écart sur temps : plus loin que visé = écart positif', () => {
    const e = ecartTemps(15, 90, 360, 1400);
    expect(e.cibleM).toBeCloseTo(1350, 5);
    expect(e.ecartM).toBeCloseTo(50, 5);
    expect(e.pct).toBeCloseTo(93.3, 1);
  });
  it('affichage à la française', () => {
    expect(fmt(14.25, 1)).toBe('14,3');
    expect(fmtTemps(45.2)).toBe('45,2 s');
    expect(fmtTemps(266.7)).toBe('4 min 26,7 s');
    expect(signe(2.34, 1, 's')).toBe('+2,3 s');
    expect(signe(-1.5, 1, 's')).toBe('−1,5 s');
    expect(signe(0.01, 1, 's')).toBe('0,0 s');
  });
});

describe('test de 5 min, Gacon, IFT', () => {
  it('5 min : distance × 0,012', () => {
    expect(vitesseMoyenne5(1000)).toBeCloseTo(12, 6);
    expect(vitesseMoyenne5(-3)).toBe(0);
  });
  it('Gacon et IFT : 29 paliers de 8 à 22 km/h', () => {
    expect(vmaPalier('gacon', 1)).toBe(8);
    expect(vmaPalier('gacon', 29)).toBe(22);
    expect(vmaPalier('ift', 99)).toBe(22);
  });
});

describe('calculateur 36/24', () => {
  it('10 courses : total, écart, vitesse moyenne active', () => {
    const a = analyse3624([150, 148, 152, 149, 151, 150, 147, 150, 153, 150]);
    expect(a?.n).toBe(10);
    expect(a?.totalM).toBe(1500);
    expect(a?.ecartM).toBe(6);
    expect(a?.ecartPct).toBeCloseTo((6 / 153) * 100, 6);
    expect(a?.vitesse).toBeCloseTo(15, 6);
  });
  it('une seule course : pas d’écart ; aucune course : rien', () => {
    expect(analyse3624([150])?.ecartM).toBeNull();
    expect(analyse3624([])).toBeNull();
  });
  it('distance totale ÷ 100 = vitesse en km/h, coefficients 100 / 110 / 115 %', () => {
    expect(vitesse3624(1500)).toBeCloseTo(15, 6);
    expect(vmaDepuis3624(15, 100)).toBe(15);
    expect(vmaDepuis3624(15, 115)).toBeCloseTo(13.043, 3);
    expect(vmaDepuis3624(15, 110)).toBeCloseTo(13.636, 3);
  });
});

describe('ajusterSaisie (boutons − / +)', () => {
  it('ajoute ou retire le pas, à la française, sans erreur d’arrondi', () => {
    expect(ajusterSaisie('14,2', 1, 0.1, 14)).toBe('14,3');
    expect(ajusterSaisie('14.5', -1, 0.1, 14)).toBe('14,4');
    expect(ajusterSaisie('2400', 1, 10, 1000)).toBe('2410');
  });

  it('champ vide ou illisible : pose la valeur de départ', () => {
    expect(ajusterSaisie('', 1, 10, 2400)).toBe('2400');
    expect(ajusterSaisie('abc', -1, 1, 150)).toBe('150');
  });

  it('ne descend jamais sous zéro', () => {
    expect(ajusterSaisie('5', -1, 10, 100)).toBe('0');
  });
});

describe('palier entamé', () => {
  it('ajoute la part courue du palier suivant, comme le suivi en direct', () => {
    expect(vmaEntamee('vameval', 8, 30)).toBeCloseTo(11.75, 6);
    expect(vmaEntamee('vameval', 8, 0)).toBe(11.5);
    expect(vmaEntamee('gacon', 8, 22.5)).toBeCloseTo(11.75, 6);
    expect(vmaEntamee('ift', 8, 15)).toBeCloseTo(11.75, 6);
    expect(vmaEntamee('ift', 29, 15)).toBe(22);
    expect(vmaEntamee('leger-boucher', 4, 60)).toBeCloseTo(11.5, 6);
  });
});
