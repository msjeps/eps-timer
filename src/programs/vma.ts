/**
 * Calculs de VMA et d'allures (fonctions pures, sans donnée d'élève).
 *
 * Formules (à valider par l'enseignante) :
 * - Cooper 12 min : VO2max = (distance − 504,9) / 44,73 ; VMA = VO2max / 3,5 ;
 * - demi-Cooper 6 min : VMA = distance / 100 (distance en m, VMA en km/h) ;
 * - test 36/24 : vitesse brute = nombre total de plots (de 10 m) ÷ 10, puis ÷ coefficient au choix (100, 110 ou 115 %, paramètre expérimental) ;
 * - test de 5 min : distance × 0,012 ;
 * - paliers : vitesse du dernier palier validé + part courue du palier entamé ;
 * - VMA connue : saisie directement (ex. 14,1), sans test.
 */

import { arretPendant } from './suivi';
import { GACON, IFT, STEPPED_TESTS, dureePalier } from './tests';

export type VmaTest = 'vma' | 'cooper12' | 'cooper6' | 'cooper5' | 'test3624' | 'luc-leger' | 'vameval' | 'leger-boucher' | 'gacon' | 'ift';

/** Vitesse du palier n (km/h) des tests à bande-son. */
export const PALIER_TESTS: Record<'luc-leger' | 'vameval' | 'leger-boucher' | 'gacon' | 'ift', { v0: number; pas: number; paliers: number }> = {
  'luc-leger': { v0: 8, pas: 0.5, paliers: 26 },
  vameval: { v0: 8, pas: 0.5, paliers: 25 },
  'leger-boucher': { v0: 8, pas: 1, paliers: 17 },
  gacon: { v0: 8, pas: 0.5, paliers: 29 },
  ift: { v0: 8, pas: 0.5, paliers: 29 },
};

export function vmaCooper12(distanceM: number): number {
  return Math.max(0, (distanceM - 504.9) / 44.73 / 3.5);
}

/** Vitesse moyenne réellement tenue sur les 12 minutes (km/h). Au-dessus de la formule sous environ 2 324 m. */
export function vitesseMoyenne12(distanceM: number): number {
  return distanceM * 0.005;
}

export function vmaCooper6(distanceM: number): number {
  return Math.max(0, distanceM / 100);
}

/** Test de 5 min : distance (m) × 0,012 = vitesse moyenne (km/h). Vitesse de référence, pas une VMA rigoureuse. */
export function vitesseMoyenne5(distanceM: number): number {
  return Math.max(0, distanceM * 0.012);
}

/** Vitesse brute du 36/24 : plots ÷ 10 (km/h). */
export function brute3624(plots: number): number {
  return Math.max(0, plots / 10);
}

/** VMA estimée du 36/24 : vitesse brute ÷ (coefficient / 100). 100 % = résultat brut, sans correction. */
export function vma3624(plots: number, coefPct = 100): number {
  return coefPct > 0 ? brute3624(plots) / (coefPct / 100) : 0;
}

export function vmaPalier(test: keyof typeof PALIER_TESTS, palier: number): number {
  const t = PALIER_TESTS[test];
  const p = Math.min(t.paliers, Math.max(1, Math.round(palier)));
  return t.v0 + t.pas * (p - 1);
}

/** Durée de course (s) du palier `palier`. */
export function dureeCourse(test: keyof typeof PALIER_TESTS, palier: number): number {
  if (test === 'gacon') return GACON.runSec;
  if (test === 'ift') return IFT.runSec;
  if (test === 'vameval') return 60;
  return dureePalier(STEPPED_TESTS[test], vmaPalier(test, palier));
}

/** Vitesse après le palier validé `valide` et `sec` secondes courues dans le suivant (même règle que le suivi en direct). */
export function vmaEntamee(test: keyof typeof PALIER_TESTS, valide: number, sec: number): number {
  const base = vmaPalier(test, valide);
  if (!(sec > 0) || valide >= PALIER_TESTS[test].paliers) return base;
  const t = PALIER_TESTS[test];
  const surPlot = test === 'leger-boucher' ? { nominalMs: STEPPED_TESTS[test].palierSec * 1000, plotM: STEPPED_TESTS[test].plotM } : undefined;
  return arretPendant({ v0: t.v0, pas: t.pas, ...(surPlot && { surPlot }) }, valide + 1, sec * 1000, dureeCourse(test, valide + 1) * 1000).vma;
}

/** En dehors de ces bornes (km/h), la valeur est une erreur de saisie. */
export const VMA_MIN = 4;
export const VMA_MAX = 26;

export function vmaPlausible(vma: number): boolean {
  return vma >= VMA_MIN && vma <= VMA_MAX;
}

/** Vitesse visée (km/h) à `pct` % de la VMA. */
export function vitesseVisee(vma: number, pct: number): number {
  return (vma * pct) / 100;
}

/** Temps (s) pour parcourir `distanceM` à `kmh`. */
export function tempsPour(distanceM: number, kmh: number): number {
  return kmh > 0 ? distanceM / (kmh / 3.6) : 0;
}

/** Distance (m) parcourue en `sec` secondes à `kmh`. */
export function distancePour(sec: number, kmh: number): number {
  return (kmh / 3.6) * sec;
}

/** Allures de travail à plusieurs pourcentages de la VMA. */
export interface Allure {
  pct: number;
  kmh: number;
  /** Secondes pour 100 m. */
  sec100: number;
  /** Secondes pour un tour de 400 m. */
  sec400: number;
  /** Distance en 30 s, 1 min (m). */
  m30: number;
  m60: number;
}

/** De 65 à 120 % de la VMA, de 5 en 5. */
export const POURCENTAGES = [65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120];

export function allures(vma: number): Allure[] {
  return POURCENTAGES.map((pct) => {
    const kmh = vitesseVisee(vma, pct);
    return { pct, kmh, sec100: tempsPour(100, kmh), sec400: tempsPour(400, kmh), m30: distancePour(30, kmh), m60: distancePour(60, kmh) };
  });
}

export interface EcartDistance {
  /** Vitesse réellement tenue (km/h). */
  kmh: number;
  /** % de la VMA réellement couru. */
  pct: number;
  /** Temps réel − temps visé (s) : positif = plus lent que prévu. */
  ecartSec: number;
}

/** Course sur distance donnée : écart entre l'allure visée et le temps réellement mis. */
export function ecartDistance(vma: number, pctVise: number, distanceM: number, realSec: number): EcartDistance {
  const visee = tempsPour(distanceM, vitesseVisee(vma, pctVise));
  const kmh = realSec > 0 ? (distanceM / realSec) * 3.6 : 0;
  return { kmh, pct: vma > 0 ? (kmh / vma) * 100 : 0, ecartSec: realSec - visee };
}

export interface EcartTemps {
  /** Distance qu'il fallait parcourir (m). */
  cibleM: number;
  /** Distance réelle − distance visée (m) : positif = plus loin que prévu. */
  ecartM: number;
  kmh: number;
  pct: number;
}

/** Course sur temps donné : écart entre la distance visée et la distance réellement parcourue. */
export function ecartTemps(vma: number, pctVise: number, sec: number, realM: number): EcartTemps {
  const cibleM = distancePour(sec, vitesseVisee(vma, pctVise));
  const kmh = sec > 0 ? (realM / sec) * 3.6 : 0;
  return { cibleM, ecartM: realM - cibleM, kmh, pct: vma > 0 ? (kmh / vma) * 100 : 0 };
}

/** Nombre à la française : 14,2. */
export function fmt(n: number, decimals = 1): string {
  return n.toFixed(decimals).replace('.', ',');
}

/** Durée « 1:23,4 » (minutes:secondes,dixièmes) ou « 45,2 s ». */
export function fmtTemps(sec: number): string {
  const s = Math.abs(sec);
  if (s < 60) return `${fmt(s, 1)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${fmt(s - m * 60, 1).padStart(4, '0')} s`;
}

/** Texte lisible d'un écart signé : « +2,3 s », « −1,5 s ». */
export function signe(n: number, decimals: number, unit: string): string {
  const v = Math.abs(n) < 0.05 * 10 ** (1 - decimals) ? 0 : n;
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), decimals)} ${unit}`;
}

// ---------------------------------------------------------------- Calculateur dédié au 36/24
/** Coefficients proposés, 100 % (sans correction) par défaut ; 110 et 115 % : paramètre expérimental, sans publication de référence. */
export const COEFFS_3624 = [100, 110, 115] as const;
export const SEC_COURSE_3624 = 36;

export interface Analyse3624 {
  /** Nombre de courses prises en compte. */
  n: number;
  totalM: number;
  /** Écart entre la meilleure et la moins bonne course (m) et en % de la meilleure ; null si moins de 2 courses. */
  ecartM: number | null;
  ecartPct: number | null;
  /** Vitesse moyenne active (km/h), sur les secondes de course seulement. */
  vitesse: number;
}

/** Analyse de courses de 36 s, distances en mètres. */
export function analyse3624(distances: number[]): Analyse3624 | null {
  if (distances.length === 0) return null;
  const totalM = distances.reduce((a, b) => a + b, 0);
  const best = Math.max(...distances);
  const worst = Math.min(...distances);
  const avecEcart = distances.length >= 2;
  return {
    n: distances.length,
    totalM,
    ecartM: avecEcart ? best - worst : null,
    ecartPct: avecEcart && best > 0 ? ((best - worst) / best) * 100 : null,
    vitesse: totalM > 0 ? (totalM / (distances.length * SEC_COURSE_3624)) * 3.6 : 0,
  };
}

/** Vitesse moyenne active d'une distance totale sur `n` courses de 36 s. */
export function vitesse3624(totalM: number, n = 10): number {
  return totalM > 0 ? (totalM / (n * SEC_COURSE_3624)) * 3.6 : 0;
}

/** Estimation de la VMA : vitesse moyenne active ÷ (coefficient / 100). */
export function vmaDepuis3624(vitesse: number, coefPct: number): number {
  return coefPct > 0 ? vitesse / (coefPct / 100) : 0;
}

// ---------------------------------------------------------------- Saisie avec boutons − / +
/**
 * Valeur d'un champ après un appui sur − (sens = -1) ou + (sens = 1).
 * Champ vide ou illisible : on part de `depart`, sans ajouter le pas.
 */
export function ajusterSaisie(texte: string, sens: 1 | -1, pas: number, depart: number): string {
  const n = Number(texte.trim().replace(',', '.'));
  const lisible = texte.trim() !== '' && Number.isFinite(n) && n >= 0;
  const decimales = pas < 1 ? 1 : 0;
  const valeur = Math.max(0, lisible ? n + sens * pas : depart);
  return String(Number(valeur.toFixed(decimales))).replace('.', ',');
}
