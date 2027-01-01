/**
 * Résultats saisis à la main pour un groupe : Cooper, demi-Cooper, test de 5 min (tours + mètres)
 * et 36/24 (total des plots). Module pur (ni React ni DOM).
 */
import { dateHeure, xlsx, type Cellule } from '../engine/xlsx';
import { cell, dateFr, vmaFr, type Passation } from './suivi';
import { brute3624, vitesseMoyenne5, vma3624, vmaCooper12, vmaCooper6, vmaPlausible } from './vma';

export type TestGroupe = 'cooper12' | 'cooper6' | 'cooper5' | 'test3624';

export const MIN_GROUPE = 1;
export const MAX_GROUPE = 36;
export const TOUR_DEFAUT = 400;

export const bornerGroupe = (n: number) => Math.min(MAX_GROUPE, Math.max(MIN_GROUPE, Math.round(n)));

export const TITRES_GROUPE: Record<TestGroupe, { test: string; vitesse: string }> = {
  cooper12: { test: 'Cooper (12 min)', vitesse: 'VMA estimée' },
  cooper6: { test: 'Demi-Cooper (6 min)', vitesse: 'VMA' },
  cooper5: { test: 'Test de 5 min', vitesse: 'Vitesse moyenne' },
  test3624: { test: 'Test 36/24', vitesse: 'VMA estimée' },
};

/** Saisie d'un élève, telle que tapée : tours et mètres en plus, ou total des plots (dans `a`). */
export interface Ligne {
  a: string;
  b: string;
}

export interface SerieGroupe {
  /** Date de la première saisie. */
  debut: number;
  /** Coefficient du 36/24 (100, 110 ou 115 %). */
  coef: number;
  lignes: Ligne[];
}

export interface Resultat {
  /** Distance (m), ou nombre de plots au 36/24. */
  valeur: number;
  /** km/h, ou null si la valeur est manifestement une erreur de saisie. */
  vitesse: number | null;
}

/** Garde les chiffres seulement. */
export const chiffres = (s: string) => s.replace(/\D/g, '').slice(0, 5);

export function resultat(test: TestGroupe, l: Ligne | undefined, tourM: number, coef: number): Resultat | null {
  if (!l || (l.a === '' && (test === 'test3624' || l.b === ''))) return null;
  const a = Number(l.a || 0);
  if (test === 'test3624') return { valeur: a, vitesse: vmaPlausible(brute3624(a)) ? vma3624(a, coef) : null };
  const valeur = a * tourM + Number(l.b || 0);
  const v = test === 'cooper12' ? vmaCooper12(valeur) : test === 'cooper6' ? vmaCooper6(valeur) : vitesseMoyenne5(valeur);
  return { valeur, vitesse: vmaPlausible(v) ? v : null };
}

export const nomEleve = (noms: readonly string[], i: number) => noms[i]?.trim() || `Coureur ${i + 1}`;

/** La série sous la forme d'un test suivi, pour le calcul des allures. */
export function passationGroupe(test: TestGroupe, s: SerieGroupe, noms: readonly string[], nombre: number, tourM: number): Passation {
  const p: Passation = { id: s.debut, test: TITRES_GROUPE[test].test, noms: [], arrets: {} };
  for (let i = 0; i < nombre; i++) {
    p.noms.push(nomEleve(noms, i));
    const v = resultat(test, s.lignes[i], tourM, s.coef)?.vitesse;
    if (v != null) p.arrets[i] = { palier: 0, ms: 0, vma: v };
  }
  return p;
}

function tableau(test: TestGroupe, s: SerieGroupe, noms: readonly string[], nombre: number, tourM: number) {
  const plots = test === 'test3624';
  const titres = [
    'Date',
    'Test',
    'Coureur',
    ...(plots ? ['Plots', 'Distance (m)', 'VMI (km/h)', 'Coefficient (%)'] : ['Distance (m)']),
    `${TITRES_GROUPE[test].vitesse} (km/h)`,
  ];
  const lignes = Array.from({ length: nombre }, (_, i) => {
    const r = resultat(test, s.lignes[i], tourM, s.coef);
    const valeurs: (number | null)[] = plots
      ? [r?.valeur ?? null, r ? r.valeur * 10 : null, r?.vitesse != null ? brute3624(r.valeur) : null, r ? s.coef : null]
      : [r?.valeur ?? null];
    return { nom: nomEleve(noms, i), valeurs, vitesse: r?.vitesse ?? null };
  });
  return { titres, lignes };
}

/** CSV pour Excel français ; les élèves sans résultat restent dans la liste, cases vides. */
export function groupeCsv(test: TestGroupe, s: SerieGroupe, noms: readonly string[], nombre: number, tourM: number): string {
  const t = tableau(test, s, noms, nombre, tourM);
  const rows = [
    t.titres,
    ...t.lignes.map((l) => [
      dateFr(s.debut),
      TITRES_GROUPE[test].test,
      cell(l.nom),
      ...l.valeurs.map((v) => (v === null ? '' : String(v).replace('.', ','))),
      l.vitesse === null ? '' : vmaFr(l.vitesse),
    ]),
  ];
  return `\uFEFF${rows.map((r) => r.join(';')).join('\r\n')}\r\n`;
}

export function groupeXlsx(test: TestGroupe, s: SerieGroupe, noms: readonly string[], nombre: number, tourM: number): Uint8Array<ArrayBuffer> {
  const t = tableau(test, s, noms, nombre, tourM);
  const lignes = t.lignes.map((l): Cellule[] => [
    dateHeure(new Date(s.debut)),
    TITRES_GROUPE[test].test,
    l.nom,
    ...l.valeurs,
    l.vitesse === null ? null : { n: Math.round(l.vitesse * 10) / 10, format: 'dixieme' },
  ]);
  return xlsx('Résultats', [t.titres.map((titre) => ({ titre })), ...lignes], t.titres.map((x, i) => (i < 3 ? [17, 20, 18][i]! : Math.max(12, x.length + 2))));
}
