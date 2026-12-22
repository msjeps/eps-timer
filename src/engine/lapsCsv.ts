import { formatStopwatch } from './format';
import type { Lap } from './stopwatch';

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
