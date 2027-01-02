import type { Timeline } from '../engine/timeline';

/**
 * Temps morts (séance collective) : le match est en pause, un second moteur
 * compte le temps mort. Quota par équipe ET par période (mi-temps) ; le temps
 * mort technique a son propre quota par période.
 */

/** 0 et 1 : les équipes. */
export type Team = 0 | 1 | typeof TECHNIQUE;
export const TECHNIQUE = 2;

/** used[période - 1] = [temps morts pris par l'équipe 1, par l'équipe 2, techniques]. */
export type TimeoutBook = [number, number, number][];

export interface ActiveTimeout {
  team: Team;
  period: number;
  remainingSec: number;
}

export function usedTimeouts(book: TimeoutBook, period: number, team: Team): number {
  return book[period - 1]?.[team] ?? 0;
}

/** Nouveau registre avec un temps mort de plus (delta = 1) ou de moins (-1). */
export function withTimeout(book: TimeoutBook, period: number, team: Team, delta: number): TimeoutBook {
  const next: TimeoutBook = [];
  for (let i = 0; i < Math.max(book.length, period); i++) next.push([book[i]?.[0] ?? 0, book[i]?.[1] ?? 0, book[i]?.[2] ?? 0]);
  const row = next[period - 1] as [number, number, number];
  row[team] = Math.max(0, row[team] + delta);
  return next;
}

/** Registre relu d'une sauvegarde (valeurs abîmées ignorées). */
export function readBook(v: unknown): TimeoutBook {
  if (!Array.isArray(v)) return [];
  const count = (n: unknown) => (typeof n === 'number' && n >= 0 ? n : 0);
  return v.map((row) => (Array.isArray(row) ? [count(row[0]), count(row[1]), count(row[2])] : [0, 0, 0]) as [number, number, number]);
}

/**
 * Le temps mort vu comme une petite séance : le temps mort, puis une étape
 * « jeu » dont le signal de début annonce la reprise (bips de fin compris).
 */
export function timeoutTimeline(dureeMs: number, countdownFrom: number): Timeline {
  const position = { cycle: 0, cycleCount: 0, rep: 0, repCount: 0, groupStart: 0 };
  return {
    name: 'Temps mort',
    noVoice: true,
    phases: [
      { id: 'temps-mort', kind: 'rest', label: 'Temps mort', durationMs: dureeMs, color: '#000000', sounds: { countdownFrom }, position },
      { id: 'reprise', kind: 'work', label: 'Reprise', durationMs: 60_000, color: '#000000', sounds: {}, position },
    ],
  };
}
