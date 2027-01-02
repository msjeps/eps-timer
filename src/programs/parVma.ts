/**
 * Fractionné par VMA : ce que chaque VMA de la classe doit parcourir.
 * Plan : docs/PLAN-GROUPES-VMA.md. Module pur (ni React ni DOM).
 */
import { distancePour, tempsPour, vitesseVisee } from './vma';
import type { Sequence } from './types';

export const PCT_MIN = 50;
export const PCT_MAX = 150;
export const PCT_PAS = 5;
export const PCT_DEFAUT = 100;

export const isPctVma = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= PCT_MIN && v <= PCT_MAX;

/** VMA de classe : au 0,5 km/h le plus proche. */
export const arrondirVma = (vma: number) => Math.round(vma * 2) / 2;

/** Distance (m, au mètre) pendant `sec` secondes à `pct` % de la VMA. */
export const distanceVma = (vma: number, pct: number, sec: number) => Math.round(distancePour(sec, vitesseVisee(vma, pct)));

/** Effort en distance : de 20 à 2000 m. */
export const DIST_MIN = 20;
export const DIST_MAX = 2000;
export const DIST_PAS = 10;
export const DIST_DEFAUT = 100;

export const isDistance = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= DIST_MIN && v <= DIST_MAX;

/**
 * VMA la plus lente de la classe (km/h) : elle fixe la durée des efforts en distance.
 * La valeur de départ est basse, pour ne couper l’effort de personne.
 */
export const VMA_LENTE_MIN = 5;
export const VMA_LENTE_MAX = 20;
export const VMA_LENTE_DEFAUT = 8.5;

export const lireVmaLente = (v: unknown) => (typeof v === 'number' && v >= VMA_LENTE_MIN && v <= VMA_LENTE_MAX ? v : VMA_LENTE_DEFAUT);

/** Temps (s) pour `metres` à `pct` % de la VMA : à la seconde, au dixième sous 60 m. */
export function tempsVma(vma: number, pct: number, metres: number): number {
  const s = tempsPour(metres, vitesseVisee(vma, pct));
  return metres < 60 ? Math.round(s * 10) / 10 : Math.round(s);
}

/** Durée jouée d’un effort (s entières) : en distance, le temps de la VMA la plus lente. */
export function dureeEffort(s: Sequence, vmaLente: number): number {
  if (s.kind !== 'work' || s.workM === undefined) return s.workSec;
  return Math.max(1, Math.ceil(tempsVma(vmaLente, s.pctVma ?? PCT_DEFAUT, s.workM)));
}
