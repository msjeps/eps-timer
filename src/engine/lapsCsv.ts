import { formatStopwatch } from './format';
import type { Lap } from './stopwatch';
import { dateHeure, duree, xlsx, type Cellule } from './xlsx';

/**
 * Temps intermédiaires au format CSV pour Excel français : BOM, « ; », virgule
 * décimale. Le temps total est toujours écrit, même sans aucun tour.
 */
export interface LapsCsvInfo {
  date: Date;
  activity?: string;
  name?: string;
}

/** Texte libre dans une cellule : sans séparateur ni formule que le tableur exécuterait. */
function cell(text: string): string {
  const clean = text.replace(/[;\r\n\t"]+/g, ' ').trim();
  return /^[=+\-@]/.test(clean) ? `'${clean}` : clean;
}

export function lapsCsv(laps: readonly Lap[], totalMs: number, info?: LapsCsvInfo): string {
  const time = (ms: number) => formatStopwatch(ms, 2).replace('.', ',');
  const seconds = (ms: number) => (Math.floor(ms / 10) / 100).toFixed(2).replace('.', ',');
  const two = (n: number) => String(n).padStart(2, '0');
  const head = info
    ? [
        ['Date', `${two(info.date.getDate())}/${two(info.date.getMonth() + 1)}/${info.date.getFullYear()} ${two(info.date.getHours())}:${two(info.date.getMinutes())}`],
        ['Activité', cell(info.activity ?? '')],
        ['Nom', cell(info.name ?? '')],
        [],
      ]
    : [];
  const rows = [
    ...head,
    ['Tour', 'Temps du tour', 'Temps total', 'Tour en secondes', 'Total en secondes'],
    ...laps.map((l) => [l.partial ? 'Reste' : String(l.number), time(l.lapMs), time(l.totalMs), seconds(l.lapMs), seconds(l.totalMs)]),
    ['Total', '', time(totalMs), '', seconds(totalMs)],
  ];
  return `\ufeff${rows.map((r) => r.join(';')).join('\r\n')}\r\n`;
}

/** Mêmes lignes que le CSV, pour Excel et Sheets : durées et secondes sont de vrais nombres. */
export function lapsXlsx(laps: readonly Lap[], totalMs: number, info: LapsCsvInfo): Uint8Array<ArrayBuffer> {
  const centiemes = (ms: number) => Math.floor(ms / 10) * 10;
  const time = (ms: number) => duree(centiemes(ms), 'centiemes');
  const seconds = (ms: number): Cellule => ({ n: centiemes(ms) / 1000, format: 'centieme' });
  const titres = (...t: string[]) => t.map((titre) => ({ titre }));
  const lignes: Cellule[][] = [
    ['Date', dateHeure(info.date)],
    ['Activité', info.activity?.trim() ?? ''],
    ['Nom', info.name?.trim() ?? ''],
    [],
    titres('Tour', 'Temps du tour', 'Temps total', 'Tour en secondes', 'Total en secondes'),
    ...laps.map((l) => [l.partial ? 'Reste' : l.number, time(l.lapMs), time(l.totalMs), seconds(l.lapMs), seconds(l.totalMs)]),
    ['Total', null, time(totalMs), null, seconds(totalMs)],
  ];
  return xlsx('Temps', lignes, [17, 18, 16, 18, 18]);
}
