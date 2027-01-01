/** Calculateur simple : deux valeurs parmi vitesse, distance et temps donnent la troisième. */

export type Inconnue = 'vitesse' | 'temps' | 'distance';

export interface Course {
  vitesseKmh: number;
  distanceM: number;
  tempsSec: number;
}

/** Au-delà, c'est une faute de frappe pour un élève à pied, à vélo ou en natation. */
export const VITESSE_SIMPLE_MAX = 100;

const positif = (n: number | null): n is number => n !== null && Number.isFinite(n) && n > 0;

/** La valeur cherchée est ignorée. null : il manque une saisie, ou la vitesse est impossible. */
export function calculer(inconnue: Inconnue, v: { vitesseKmh: number | null; distanceM: number | null; tempsSec: number | null }): Course | null {
  let { vitesseKmh, distanceM, tempsSec } = v;
  if (inconnue === 'vitesse' && positif(distanceM) && positif(tempsSec)) vitesseKmh = (distanceM / tempsSec) * 3.6;
  if (inconnue === 'temps' && positif(distanceM) && positif(vitesseKmh)) tempsSec = (distanceM / vitesseKmh) * 3.6;
  if (inconnue === 'distance' && positif(vitesseKmh) && positif(tempsSec)) distanceM = (vitesseKmh / 3.6) * tempsSec;
  if (!positif(vitesseKmh) || !positif(distanceM) || !positif(tempsSec) || vitesseKmh > VITESSE_SIMPLE_MAX) return null;
  return { vitesseKmh, distanceM, tempsSec };
}

const deux = (n: number): string => (n < 10 ? `0${n}` : String(n));

/** Allure au kilomètre, à la seconde : « 5:00 ». L'arrondi précède la découpe (jamais « 4:60 »). */
export function allureKm(vitesseKmh: number): string {
  const s = Math.round(3600 / vitesseKmh);
  return `${Math.floor(s / 60)}:${deux(s % 60)}`;
}

/** Durée au dixième : « 13,5 s », « 4 min 05,0 s », « 1 h 02 min 03,0 s ». */
export function dureeLisible(sec: number): string {
  const d = Math.round(sec * 10);
  const h = Math.floor(d / 36000);
  const m = Math.floor((d % 36000) / 600);
  const s = ((d % 600) / 10).toFixed(1).replace('.', ',');
  if (h === 0 && m === 0) return `${s} s`;
  const ss = d % 600 < 100 ? `0${s}` : s;
  return h === 0 ? `${m} min ${ss} s` : `${h} h ${deux(m)} min ${ss} s`;
}
