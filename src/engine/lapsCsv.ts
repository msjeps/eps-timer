import { formatStopwatch } from './format';
import type { Lap } from './stopwatch';

/**
 * Temps intermédiaires au format CSV pour Excel français : BOM, « ; », virgule
 * décimale. Le temps total est toujours écrit, même sans aucun tour.
 */
export function lapsCsv(laps: readonly Lap[], totalMs: number): string {
  const time = (ms: number) => formatStopwatch(ms, 2).replace('.', ',');
  const seconds = (ms: number) => (Math.floor(ms / 10) / 100).toFixed(2).replace('.', ',');
  const rows = [
    ['Tour', 'Temps du tour', 'Temps total', 'Tour en secondes', 'Total en secondes'],
    ...laps.map((l) => [l.partial ? 'Reste' : String(l.number), time(l.lapMs), time(l.totalMs), seconds(l.lapMs), seconds(l.totalMs)]),
    ['Total', '', time(totalMs), '', seconds(totalMs)],
  ];
  return `\ufeff${rows.map((r) => r.join(';')).join('\r\n')}\r\n`;
}
