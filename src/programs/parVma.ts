/**
 * Fractionné par VMA : ce que chaque VMA de la classe doit parcourir.
 * Plan : docs/PLAN-GROUPES-VMA.md. Module pur (ni React ni DOM).
 */
import { distancePour, vitesseVisee } from './vma';

export const PCT_MIN = 50;
export const PCT_MAX = 150;
export const PCT_PAS = 5;
export const PCT_DEFAUT = 100;

export const isPctVma = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= PCT_MIN && v <= PCT_MAX;

/** VMA de classe : au 0,5 km/h le plus proche. */
export const arrondirVma = (vma: number) => Math.round(vma * 2) / 2;

/** Distance (m, au mètre) pendant `sec` secondes à `pct` % de la VMA. */
export const distanceVma = (vma: number, pct: number, sec: number) => Math.round(distancePour(sec, vitesseVisee(vma, pct)));
