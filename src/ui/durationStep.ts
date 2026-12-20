import { useSyncExternalStore } from 'react';
import { KEYS, readJson, writeJson } from '../platform/storage';

/** Pas des boutons − / + des durées (secondes), commun à tous les écrans et mémorisé. */
export const DURATION_STEPS = [1, 5, 15] as const;
export type DurationStep = (typeof DURATION_STEPS)[number];

function isStep(v: unknown): v is DurationStep {
  return v === 1 || v === 5 || v === 15;
}

let current: DurationStep = (() => {
  const saved = readJson<unknown>(KEYS.durationStep);
  return isStep(saved) ? saved : 1;
})();
const listeners = new Set<() => void>();

export function setDurationStep(step: DurationStep): void {
  if (step === current) return;
  current = step;
  writeJson(KEYS.durationStep, step);
  listeners.forEach((l) => l());
}

export function useDurationStep(): DurationStep {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}

/** Valeur voisine : arrondie au pas (36 s + pas de 5 → 40 s), jamais au-delà des bornes. */
export function nextDuration(value: number, direction: 1 | -1, step: number, min: number, max: number): number {
  let next: number;
  if (step <= 1) next = value + direction;
  else if (direction === 1) next = value - (value % step) + step;
  else next = value % step === 0 ? value - step : value - (value % step);
  return Math.min(max, Math.max(min, next));
}

/** Pas appliqué pendant un appui long : accélère après quelques répétitions. */
export function repeatStep(repeats: number, step: number): number {
  const wanted = repeats < 8 ? 1 : repeats < 20 ? 5 : repeats < 40 ? 15 : 30;
  return Math.max(step, wanted);
}
