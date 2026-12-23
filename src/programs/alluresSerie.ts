/**
 * Allures de toute une série : à partir des VMA relevées pendant les tests suivis.
 * Module pur (ni React ni DOM).
 */
import { dateHeure, duree, xlsx, type Cellule } from '../engine/xlsx';
import { cell, dateFr, vmaFr, type Passation } from './suivi';
import { distancePour, fmt, POURCENTAGES, tempsPour, vitesseVisee } from './vma';

export type Mesure = 'temps' | 'distance' | 'vitesse';

export interface ReglagesAllures {
  /** Pourcentages de VMA, croissants. */
  pcts: number[];
  mesure: Mesure;
  /** Distance courue (mesure « temps »). */
  distanceM: number;
  /** Temps de course (mesure « distance »). */
  dureeSec: number;
}

export const ALLURES_DEFAUT: ReglagesAllures = { pcts: [90, 100, 110], mesure: 'temps', distanceM: 200, dureeSec: 30 };

const entre = (v: unknown, min: number, max: number, defaut: number) => (typeof v === 'number' && v >= min && v <= max ? Math.round(v) : defaut);

/** Réglages relus sur l'appareil : toute valeur inattendue est remplacée. */
export function lireReglagesAllures(s: Partial<ReglagesAllures> | null): ReglagesAllures {
  return {
    pcts: Array.isArray(s?.pcts) ? POURCENTAGES.filter((p) => s.pcts!.indexOf(p) >= 0) : ALLURES_DEFAUT.pcts,
    mesure: s?.mesure === 'distance' || s?.mesure === 'vitesse' ? s.mesure : 'temps',
    distanceM: entre(s?.distanceM, 50, 5000, ALLURES_DEFAUT.distanceM),
    dureeSec: entre(s?.dureeSec, 5, 3600, ALLURES_DEFAUT.dureeSec),
  };
}

export interface LigneAllures {
  /** Date du passage (identifiant de la passation). */
  date: number;
  test: string;
  nom: string;
  /** VMA arrondie au dixième, comme affichée : les allures se recalculent à la main. */
  vma: number;
  /** Dans l'ordre de `pcts` : secondes, mètres ou km/h selon la mesure. */
  valeurs: number[];
}

/** Un élève relevé = une ligne, dans l'ordre des passages ; deux passages du même élève restent séparés. */
export function lignesAllures(passations: readonly Passation[], r: ReglagesAllures): LigneAllures[] {
  return [...passations]
    .sort((a, b) => a.id - b.id)
    .flatMap((p) =>
      p.noms.flatMap((nom, i) => {
        const a = p.arrets[i];
        if (!a) return [];
        const vma = Math.round(a.vma * 10) / 10;
        const valeurs = r.pcts.map((pct) => {
          const kmh = vitesseVisee(vma, pct);
          return r.mesure === 'temps' ? tempsPour(r.distanceM, kmh) : r.mesure === 'distance' ? distancePour(r.dureeSec, kmh) : kmh;
        });
        return [{ date: p.id, test: p.test, nom, vma, valeurs }];
      }),
    );
}

/** « 30 s », « 1 min », « 1 min 30 s ». */
export function dureeCourte(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m === 0 ? `${s} s` : s === 0 ? `${m} min` : `${m} min ${s} s`;
}

/** Ce que contiennent les colonnes de pourcentages. */
export function titreMesure(r: ReglagesAllures): string {
  return r.mesure === 'temps' ? `Temps sur ${r.distanceM} m` : r.mesure === 'distance' ? `Distance en ${dureeCourte(r.dureeSec)}` : 'Vitesse (km/h)';
}

const unite = (m: Mesure) => (m === 'temps' ? 's' : m === 'distance' ? 'm' : 'km/h');

function titres(r: ReglagesAllures): string[] {
  const quoi = r.mesure === 'temps' ? `${r.distanceM} m` : r.mesure === 'distance' ? dureeCourte(r.dureeSec) : '';
  return ['Date', 'Test', 'Élève', 'VMA (km/h)', ...r.pcts.map((p) => `${p} %${quoi && ` ${quoi}`} (${unite(r.mesure)})`)];
}

/** Valeur écrite dans le CSV : les temps sont en secondes, qu'aucun tableur ne prend pour des minutes. */
const texte = (v: number, m: Mesure) => (m === 'distance' ? String(Math.round(v)) : fmt(v, 1));

export function alluresCsv(passations: readonly Passation[], r: ReglagesAllures): string {
  const rows = [titres(r), ...lignesAllures(passations, r).map((l) => [dateFr(l.date), l.test, cell(l.nom), vmaFr(l.vma), ...l.valeurs.map((v) => texte(v, r.mesure))])];
  return `\uFEFF${rows.map((row) => row.join(';')).join('\r\n')}\r\n`;
}

export function alluresXlsx(passations: readonly Passation[], r: ReglagesAllures): Uint8Array<ArrayBuffer> {
  const valeur = (v: number): Cellule =>
    r.mesure === 'temps' ? duree(Math.round(v * 10) * 100, 'dixiemes') : r.mesure === 'distance' ? Math.round(v) : { n: Math.round(v * 10) / 10, format: 'dixieme' };
  const lignes = lignesAllures(passations, r).map((l): Cellule[] => [dateHeure(new Date(l.date)), l.test, l.nom, { n: l.vma, format: 'dixieme' }, ...l.valeurs.map(valeur)]);
  // En Excel, un temps s'affiche en minutes:secondes : le titre ne dit donc pas « (s) ».
  const entetes = titres(r).map((t) => ({ titre: r.mesure === 'temps' ? t.replace(/ \(s\)$/, '') : t }));
  return xlsx('Allures', [entetes, ...lignes], [17, 16, 18, 12, ...r.pcts.map(() => (r.mesure === 'vitesse' ? 13 : 16))]);
}
