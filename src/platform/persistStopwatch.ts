import type { Clock } from '../engine/clock';
import { readJson, remove, writeJson } from './storage';

/** Ce qu'il faut à un chronomètre pour être gardé (simple ou de groupe). */
interface Gardable {
  restore(saved: unknown): boolean;
  serialize(): unknown;
  getSnapshot(): { status: string };
  subscribe(listener: () => void): () => void;
}

/**
 * Garde un chronomètre sur l'appareil : repris au lancement, sauvegardé à chaque
 * commande et quand l'appli passe en arrière-plan (après rattrapage d'une veille).
 */
export function persistStopwatch(stopwatch: Gardable, clock: Clock, key: string): void {
  stopwatch.restore(readJson(key));
  const save = () => {
    if (stopwatch.getSnapshot().status === 'idle') remove(key);
    else writeJson(key, stopwatch.serialize());
  };
  stopwatch.subscribe(save);
  if (typeof document === 'undefined') return;
  const away = () => {
    clock.resync();
    save();
  };
  document.addEventListener('visibilitychange', away);
  window.addEventListener('pagehide', away);
  window.addEventListener('pageshow', away);
}
