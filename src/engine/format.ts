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

/**
 * Lit une durée tapée au clavier, en secondes (null si illisible).
 * Accepte « 1:30 », « 1.30 », « 1,30 », « 1 30 », « 1m30 », « 90 » (secondes)
 * et, sans séparateur, 3 ou 4 chiffres = minutes + secondes (« 130 » = 1:30),
 * comme sur un four à micro-ondes : le clavier numérique des tablettes n'a pas « : ».
 */
export function parseDurationInput(raw: string): number | null {
  const t = raw.trim().toLowerCase().replace(/s$/, '');
  if (t === '') return null;
  const hms = /^(\d{1,2})\s*[:.,\s]\s*(\d{1,2})\s*[:.,\s]\s*(\d{1,2})$/.exec(t);
  if (hms) {
    const m = parseInt(hms[2] ?? '0', 10);
    const s = parseInt(hms[3] ?? '0', 10);
    if (m > 59 || s > 59) return null;
    return parseInt(hms[1] ?? '0', 10) * 3600 + m * 60 + s;
  }
  const sep = /^(\d{1,3})\s*(?::|\.|,|\s|m|min)\s*(\d{1,2})?$/.exec(t);
  if (sep) {
    const m = parseInt(sep[1] ?? '0', 10);
    const s = sep[2] === undefined ? 0 : parseInt(sep[2], 10);
    if (s > 59) return null;
    return m * 60 + s;
  }
  if (!/^\d{1,6}$/.test(t)) return null;
  if (t.length <= 2) return parseInt(t, 10);
  const s = parseInt(t.slice(-2), 10);
  const rest = t.slice(0, -2);
  if (s > 59) return null;
  if (rest.length <= 2) return parseInt(rest, 10) * 60 + s;
  // 5 ou 6 chiffres : h mm ss (« 10500 » = 1:05:00)
  const m = parseInt(rest.slice(-2), 10);
  if (m > 59) return null;
  return parseInt(rest.slice(0, -2), 10) * 3600 + m * 60 + s;
}

/** Durée d'un champ de réglage : « 00:36 », « 05:00 », « 1:05:00 » (minutes toujours sur 2 chiffres). */
export function formatDurationField(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = m < 10 ? `0${m}` : String(m);
  const ss = s < 10 ? `0${s}` : String(s);
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Durée courte pour un champ : « 0:30 », « 2:05 », « 1:00:00 ». */
export function formatDurationShort(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = s < 10 ? `0${s}` : String(s);
  if (h > 0) return `${h}:${m < 10 ? `0${m}` : m}:${ss}`;
  return `${m}:${ss}`;
}
