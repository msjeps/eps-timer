/** Classement et export du chronomètre par coureur. Module pur (ni React ni DOM). */
import { formatStopwatch } from '../engine/format';
import type { Coureur, Depart } from '../engine/groupStopwatch';
import { dateHeure, duree, xlsx, type Cellule } from '../engine/xlsx';
import { cell, dateFr } from './suivi';

export interface CourseGroupe {
  lanceLe: number;
  depart: Depart;
  activite: string;
  coureurs: readonly Coureur[];
}

/** Précision affichée : deux temps identiques à l'écran sont ex æquo. */
const centiemes = (ms: number) => Math.floor(ms / 10) * 10;

/** Place de chaque coureur au temps (null : pas arrivé). */
export function places(coureurs: readonly Coureur[]): (number | null)[] {
  const temps = coureurs.map((c) => (c.temps === null ? null : centiemes(c.temps)));
  return temps.map((t) => (t === null ? null : 1 + temps.filter((x) => x !== null && x < t).length));
}

const TITRES = ['Date', 'Activité', 'Départ', 'Coureur', 'Temps', 'Temps en secondes', 'Classement'];
const libelleDepart = (d: Depart) => (d === 'ensemble' ? 'Tous ensemble' : 'Un par un');

/** CSV pour Excel français, dans l'ordre de la liste ; les non-arrivés y restent, cases vides. */
export function chronoGroupeCsv(c: CourseGroupe): string {
  const rang = places(c.coureurs);
  const rows = [
    TITRES,
    ...c.coureurs.map((x, i) => [
      dateFr(c.lanceLe),
      cell(c.activite),
      libelleDepart(c.depart),
      cell(x.nom),
      x.temps === null ? '' : formatStopwatch(x.temps, 2).replace('.', ','),
      x.temps === null ? '' : (centiemes(x.temps) / 1000).toFixed(2).replace('.', ','),
      rang[i] === null ? '' : String(rang[i]),
    ]),
  ];
  return `\uFEFF${rows.map((r) => r.join(';')).join('\r\n')}\r\n`;
}

/** Mêmes colonnes que le CSV, avec de vrais nombres, durées et dates. */
export function chronoGroupeXlsx(c: CourseGroupe): Uint8Array<ArrayBuffer> {
  const rang = places(c.coureurs);
  const lignes = c.coureurs.map((x, i): Cellule[] => [
    dateHeure(new Date(c.lanceLe)),
    c.activite.trim(),
    libelleDepart(c.depart),
    x.nom,
    x.temps === null ? null : duree(centiemes(x.temps), 'centiemes'),
    x.temps === null ? null : { n: centiemes(x.temps) / 1000, format: 'centieme' },
    rang[i]!,
  ]);
  return xlsx('Temps', [TITRES.map((titre) => ({ titre })), ...lignes], [17, 18, 15, 18, 12, 19, 12]);
}
