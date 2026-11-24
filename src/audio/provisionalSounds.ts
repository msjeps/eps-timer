import type { EngineEvent } from '../engine/events';
import type { PhaseKind } from '../engine/timeline';
import { playTones, type Tone } from './beeper';

/**
 * Correspondance provisoire événements → sons (phase 2). La phase 4 apportera
 * la bibliothèque, les profils, les réglages et les voix.
 */

/** Un événement plus en retard que ça ne sonne pas (retour d'arrière-plan). */
export const MAX_LATE_MS = 300;

const START: Partial<Record<PhaseKind, Tone[]>> = {
  work: [
    { freq: 1320, duration: 0.18 },
    { freq: 1320, duration: 0.35, delay: 0.25 },
  ],
  station: [
    { freq: 1320, duration: 0.18 },
    { freq: 1320, duration: 0.35, delay: 0.25 },
  ],
  recover: [{ freq: 660, duration: 0.6, type: 'triangle', volume: 0.5 }],
  rest: [{ freq: 520, duration: 0.6, type: 'triangle', volume: 0.5 }],
  cooldown: [{ freq: 520, duration: 0.6, type: 'triangle', volume: 0.5 }],
  transition: [{ freq: 990, duration: 0.25 }],
};

const COUNTDOWN: Tone[] = [{ freq: 880, duration: 0.12 }];
const END: Tone[] = [
  { freq: 1046, duration: 0.3 },
  { freq: 784, duration: 0.3, delay: 0.35 },
  { freq: 1046, duration: 0.8, delay: 0.7 },
];

/** Joue les sons d'une liste d'événements, en ignorant ceux trop en retard. */
export function playEventSounds(events: EngineEvent[]): void {
  // En cas de rattrapage, seul l'événement le plus récent compte.
  const fresh = events.filter((e) => e.lateMs <= MAX_LATE_MS);
  const end = fresh.find((e) => e.type === 'programEnd');
  if (end) {
    playTones(END);
    return;
  }
  const start = [...fresh].reverse().find((e) => e.type === 'phaseStart');
  if (start && start.type === 'phaseStart') {
    const tones = START[start.phase.kind];
    if (tones) playTones(tones);
    return;
  }
  if (fresh.some((e) => e.type === 'countdown')) playTones(COUNTDOWN);
}
