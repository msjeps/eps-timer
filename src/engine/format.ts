/**
 * Mise en forme des temps pour l'affichage.
 *
 * - Compte à rebours : arrondi à la seconde SUPÉRIEURE. On voit « 00:01 »
 *   jusqu'au dernier instant et « 00:00 » signifie « terminé ».
 * - Temps écoulé / chronomètre : arrondi à l'INFÉRIEUR.
 */

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

function hms(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Temps restant, ex. 28 400 ms → « 00:29 ». */
export function formatCountdown(ms: number): string {
  return hms(Math.max(0, Math.ceil(ms / 1000)));
}

/** Temps écoulé, ex. 2 900 ms → « 00:02 ». */
export function formatElapsed(ms: number): string {
  return hms(Math.max(0, Math.floor(ms / 1000)));
}

/** Chronomètre avec dixièmes ou centièmes, ex. « 01:02.3 » / « 01:02.34 ». */
export function formatStopwatch(ms: number, decimals: 1 | 2 = 2): string {
  const safe = Math.max(0, ms);
  const totalSeconds = Math.floor(safe / 1000);
  const unit = decimals === 1 ? 100 : 10;
  const fraction = Math.floor((safe % 1000) / unit);
  return `${hms(totalSeconds)}.${pad(fraction, decimals)}`;
}

/** Texte de durée lisible pour les éditeurs, ex. 90 000 → « 1 min 30 s ». */
export function formatDurationLabel(ms: number): string {
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts: string[] = [];
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (s || parts.length === 0) parts.push(`${s} s`);
  return parts.join(' ');
}
