/**
 * Tests à paliers suivis en direct : une case par élève, touchée au décrochage.
 * VMA = vitesse du dernier palier validé + part courue du palier suivant.
 * Module pur (ni React ni DOM).
 */
import { dateHeure, duree, xlsx } from '../engine/xlsx';

export const MIN_SUIVIS = 1;
export const MAX_SUIVIS = 18;

export const bornerNombre = (n: number) => Math.min(MAX_SUIVIS, Math.max(MIN_SUIVIS, Math.round(n)));

/** Paliers d'un test : vitesse du palier p = v0 + pas × (p − 1). */
export interface PaliersSuivis {
  v0: number;
  pas: number;
  /** Paliers finissant sur un plot (Léger-Boucher) : la part se compte sur la durée nominale. */
  surPlot?: { nominalMs: number; plotM: number };
}

export interface Arret {
  /** Dernier palier validé (0 : aucun). */
  palier: number;
  /** Temps couru dans le palier non terminé (ms). */
  ms: number;
  vma: number;
}

export interface Passation {
  id: number;
  test: string;
  noms: string[];
  /** Clé : rang de l'élève dans `noms`. */
  arrets: Record<number, Arret>;
}

/** Arrêt pendant le palier `palier` après `ms` sur `dureeMs`. */
export function arretPendant(p: PaliersSuivis, palier: number, ms: number, dureeMs: number): Arret {
  let part = dureeMs > 0 ? ms / dureeMs : 0;
  if (p.surPlot) {
    // Tableau Léger-Boucher : temps couru / 2 min. Au-delà du dernier plot avant la fin, la valeur
    // ne monte plus (le palier n'est validé qu'au plot). Au palier 1, le premier plot vaut 7 km/h.
    const intervalle = (p.surPlot.plotM * 3_600) / (p.v0 + p.pas * (palier - 1));
    const plafond = dureeMs > p.surPlot.nominalMs + 1 ? dureeMs - intervalle : dureeMs;
    part = (Math.min(ms, plafond) - (palier === 1 ? intervalle : 0)) / p.surPlot.nominalMs;
  }
  part = Math.min(1, Math.max(0, part));
  return { palier: palier - 1, ms: Math.round(ms), vma: p.v0 + p.pas * (palier - 2 + part) };
}

/** Élève allé au bout de la bande : dernier palier validé. */
export function arretApresFin(p: PaliersSuivis, dernier: number): Arret {
  return { palier: dernier, ms: 0, vma: p.v0 + p.pas * (dernier - 1) };
}

/** Cases affichées : une par élève, avec son prénom ou, à défaut, son numéro. */
export function casesSuivies(noms: readonly string[], nombre: number): string[] {
  return Array.from({ length: bornerNombre(nombre) }, (_, i) => noms[i]?.trim() || `Coureur ${i + 1}`);
}

const sansAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Prénoms d'une liste CSV : colonne « Prénom » si elle existe, sinon la première. */
export function lirePrenoms(texte: string): string[] {
  const lignes = texte.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');
  if (lignes.length === 0) return [];
  const sep = [';', '\t', ','].find((s) => lignes[0]!.includes(s)) ?? ';';
  const rangees = lignes.map((l) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1').trim()));
  const entete = rangees[0]!.map(sansAccents);
  let colonne = entete.findIndex((c) => c.startsWith('prenom'));
  const avecEntete = colonne >= 0 || entete.some((c) => c === 'nom' || c === 'eleve' || c === 'eleves' || c === 'coureur' || c === 'coureurs');
  if (colonne < 0) colonne = 0;
  return rangees.slice(avecEntete ? 1 : 0).map((r) => (r[colonne] ?? '').slice(0, 30)).filter(Boolean);
}

/** Texte libre dans une cellule : sans séparateur ni formule que le tableur exécuterait. */
export function cell(text: string): string {
  const clean = text.replace(/[;\r\n\t"]+/g, ' ').trim();
  return /^[=+\-@]/.test(clean) ? `'${clean}` : clean;
}

const deux = (n: number) => String(n).padStart(2, '0');
export const dateFr = (ms: number) => {
  const d = new Date(ms);
  return `${deux(d.getDate())}/${deux(d.getMonth() + 1)}/${d.getFullYear()} ${deux(d.getHours())}:${deux(d.getMinutes())}`;
};
const minSec = (ms: number) => `${Math.floor(ms / 60000)}:${deux(Math.floor(ms / 1000) % 60)}`;
export const vmaFr = (v: number) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

/** Ce que mesure un test suivi, d'après son titre : le Gacon donne une VMI, le 30-15 une VIFT. */
export type Mesure = 'VMA' | 'VMI' | 'VIFT';
export const mesureDe = (test: string): Mesure => (test.indexOf('IFT') >= 0 ? 'VIFT' : test.indexOf('Gacon') >= 0 ? 'VMI' : 'VMA');

/** Mesure commune à toutes les passations, ou null si elles en mêlent plusieurs. */
export function mesureUnique(passations: readonly Passation[]): Mesure | null {
  const m = passations.length > 0 ? mesureDe(passations[0]!.test) : 'VMA';
  return passations.every((p) => mesureDe(p.test) === m) ? m : null;
}

/** En-tête de la vitesse : le Luc Léger (navettes) donne une VMA estimée. */
const enTeteVitesse = (passations: readonly Passation[]) =>
  passations.length > 0 && passations.every((p) => p.test === 'Luc Léger')
    ? 'VMA estimée (test Luc Léger)'
    : (mesureUnique(passations) ?? 'VMA / VMI / VIFT');

const colonnes = (passations: readonly Passation[]) => [
  'Date',
  'Test',
  'Coureur',
  'Dernier palier validé',
  'Temps dans le palier suivant',
  `${enTeteVitesse(passations)} (km/h)`,
];

/** CSV pour Excel français ; les élèves non relevés restent dans la liste, cases vides. */
export function suiviCsv(passations: readonly Passation[]): string {
  const rows = [colonnes(passations)];
  for (const p of passations) {
    p.noms.forEach((nom, i) => {
      const a = p.arrets[i];
      rows.push([dateFr(p.id), p.test, cell(nom), a ? String(a.palier) : '', a ? minSec(a.ms) : '', a ? vmaFr(a.vma) : '']);
    });
  }
  return `\uFEFF${rows.map((r) => r.join(';')).join('\r\n')}\r\n`;
}

/** Mêmes colonnes que le CSV, avec de vrais nombres, durées et dates. */
export function suiviXlsx(passations: readonly Passation[]): Uint8Array<ArrayBuffer> {
  const lignes = passations.flatMap((p) =>
    p.noms.map((nom, i) => {
      const a = p.arrets[i];
      return [
        dateHeure(new Date(p.id)),
        p.test,
        nom,
        a ? a.palier : null,
        a ? duree(Math.floor(a.ms / 1000) * 1000) : null,
        a ? { n: Math.round(a.vma * 10) / 10, format: 'dixieme' as const } : null,
      ];
    }),
  );
  return xlsx(mesureUnique(passations) ?? 'Suivi', [colonnes(passations).map((titre) => ({ titre })), ...lignes], [17, 16, 18, 22, 28, 12]);
}
