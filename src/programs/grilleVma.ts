/**
 * Les cases « VMA → distance ou temps » affichées en séance. Module pur (ni React ni DOM).
 */
import type { Phase } from '../engine/timeline';
import type { Classe } from './classe';
import { distanceVma, tempsVma } from './parVma';

/**
 * L’effort dont on montre les valeurs : celui en cours ou, pendant la préparation
 * et les récupérations, le suivant. Aucun s’il n’a pas de pourcentage de VMA.
 */
export function effortAffiche(phases: readonly Phase[], index: number): Phase | null {
  for (let i = Math.max(0, index); i < phases.length; i++) {
    const p = phases[i]!;
    if (p.kind === 'work') return p.pctVma !== undefined ? p : null;
  }
  return null;
}

export interface CaseVma {
  vma: number;
  /** « 83 m », « 36 s » ou « 1:12 ». */
  valeur: string;
  /** Effort en distance : temps à réaliser (s). */
  secondes?: number;
  noms: string[];
}

export function formatTemps(s: number): string {
  if (s < 60) return `${String(s).replace('.', ',')} s`;
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function casesVma(effort: Phase, classe: Classe): CaseVma[] {
  const pct = effort.pctVma ?? 100;
  return classe.lignes.map(({ vma, noms }) => {
    if (effort.distanceM === undefined) return { vma, noms, valeur: `${distanceVma(vma, pct, effort.durationMs / 1000)} m` };
    const secondes = tempsVma(vma, pct, effort.distanceM);
    return { vma, noms, secondes, valeur: formatTemps(secondes) };
  });
}
