/**
 * Allures de toute une série : à partir des VMA relevées pendant les tests suivis.
 * Module pur (ni React ni DOM).
 */
import { dateHeure, duree, xlsx, type Cellule } from '../engine/xlsx';
import { cell, dateFr, vmaFr, type Passation } from './suivi';
import { distancePour, fmt, POURCENTAGES, tempsPour, vitesseVisee } from './vma';

/** Distances proposées pour les temps de passage (m). */
export const DISTANCES = [25, 50, 75, 100, 200, 400, 1000];

export interface ReglagesAllures {
  /** Pourcentages de VMA, croissants. */
  pcts: number[];
  /** Distances des temps de passage (m), croissantes. */
  distances: number[];
  vitesse: boolean;
  /** Distance parcourue en `dureeSec`. */
  distanceTemps: boolean;
  dureeSec: number;
}

export const ALLURES_DEFAUT: ReglagesAllures = { pcts: [90, 100, 110], distances: [100, 400], vitesse: true, distanceTemps: false, dureeSec: 30 };

const entre = (v: unknown, min: number, max: number, defaut: number) => (typeof v === 'number' && v >= min && v <= max ? Math.round(v) : defaut);

/** Réglages relus sur l'appareil : toute valeur inattendue est remplacée. */
export function lireReglagesAllures(s: Partial<ReglagesAllures> | null): ReglagesAllures {
  const choix = (v: unknown, proposes: number[], defaut: number[]) => (Array.isArray(v) ? proposes.filter((p) => v.indexOf(p) >= 0) : defaut);
  return {
    pcts: choix(s?.pcts, POURCENTAGES, ALLURES_DEFAUT.pcts),
    distances: choix(s?.distances, DISTANCES, ALLURES_DEFAUT.distances),
    vitesse: typeof s?.vitesse === 'boolean' ? s.vitesse : ALLURES_DEFAUT.vitesse,
    distanceTemps: typeof s?.distanceTemps === 'boolean' ? s.distanceTemps : ALLURES_DEFAUT.distanceTemps,
    dureeSec: entre(s?.dureeSec, 5, 3600, ALLURES_DEFAUT.dureeSec),
  };
}

/** Au moins un pourcentage et une chose à calculer. */
export const reglagesComplets = (r: ReglagesAllures) => r.pcts.length > 0 && (r.vitesse || r.distanceTemps || r.distances.length > 0);

export interface LigneAllures {
  /** Date du passage (identifiant de la passation). */
  date: number;
  test: string;
  nom: string;
  /** VMA arrondie au dixième, comme affichée : les allures se recalculent à la main. */
  vma: number;
  pct: number;
  kmh: number;
  /** Mètres parcourus en `dureeSec`. */
  metres: number;
  /** Secondes, dans l'ordre de `distances`. */
  temps: number[];
}

/**
 * Une ligne par pourcentage et par élève relevé, groupées par pourcentage puis dans l'ordre des passages ;
 * deux passages du même élève restent séparés.
 */
export function lignesAllures(passations: readonly Passation[], r: ReglagesAllures): LigneAllures[] {
  const eleves = [...passations]
    .sort((a, b) => a.id - b.id)
    .flatMap((p) =>
      p.noms.flatMap((nom, i) => {
        const a = p.arrets[i];
        return a ? [{ date: p.id, test: p.test, nom, vma: Math.round(a.vma * 10) / 10 }] : [];
      }),
    );
  return r.pcts.flatMap((pct) =>
    eleves.map((e) => {
      const kmh = vitesseVisee(e.vma, pct);
      return { ...e, pct, kmh, metres: distancePour(r.dureeSec, kmh), temps: r.distances.map((d) => tempsPour(d, kmh)) };
    }),
  );
}

/** « 30 s », « 1 min », « 1 min 30 s ». */
export function dureeCourte(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m === 0 ? `${s} s` : s === 0 ? `${m} min` : `${m} min ${s} s`;
}

function titres(r: ReglagesAllures, avecSecondes: boolean): string[] {
  return [
    'Date',
    'Test',
    'Coureur',
    'VMA (km/h)',
    '% VMA',
    ...(r.vitesse ? ['Vitesse (km/h)'] : []),
    ...(r.distanceTemps ? [`Distance en ${dureeCourte(r.dureeSec)} (m)`] : []),
    ...r.distances.map((d) => `${d} m${avecSecondes ? ' (s)' : ''}`),
  ];
}

/** CSV : les temps sont en secondes, qu'aucun tableur ne prend pour des minutes. */
export function alluresCsv(passations: readonly Passation[], r: ReglagesAllures): string {
  const rows = [
    titres(r, true),
    ...lignesAllures(passations, r).map((l) => [
      dateFr(l.date),
      l.test,
      cell(l.nom),
      vmaFr(l.vma),
      String(l.pct),
      ...(r.vitesse ? [fmt(l.kmh, 1)] : []),
      ...(r.distanceTemps ? [String(Math.round(l.metres))] : []),
      ...l.temps.map((t) => fmt(t, 1)),
    ]),
  ];
  return `\uFEFF${rows.map((row) => row.join(';')).join('\r\n')}\r\n`;
}

export function alluresXlsx(passations: readonly Passation[], r: ReglagesAllures): Uint8Array<ArrayBuffer> {
  const lignes = lignesAllures(passations, r).map((l): Cellule[] => [
    dateHeure(new Date(l.date)),
    l.test,
    l.nom,
    { n: l.vma, format: 'dixieme' },
    l.pct,
    ...(r.vitesse ? [{ n: Math.round(l.kmh * 10) / 10, format: 'dixieme' as const }] : []),
    ...(r.distanceTemps ? [Math.round(l.metres)] : []),
    ...l.temps.map((t) => duree(Math.round(t * 10) * 100, 'dixiemes')),
  ]);
  const entetes = titres(r, false);
  return xlsx('Allures', [entetes.map((titre) => ({ titre })), ...lignes], [17, 16, 18, 12, 8, ...entetes.slice(5).map((t) => Math.max(10, t.length + 2))]);
}
