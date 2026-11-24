/**
 * Horloges du moteur.
 *
 * - `now()` : horloge MONOTONE en millisecondes (ne recule jamais, insensible au
 *   changement d'heure de la tablette). C'est elle qui sert à tous les calculs de
 *   temps pendant une séance.
 * - `wallNow()` : heure murale (Date.now). Sert uniquement à reprendre une séance
 *   après une fermeture de l'appli, car l'horloge monotone repart de zéro à
 *   chaque lancement.
 */
export interface Clock {
  now(): number;
  wallNow(): number;
}

/** Horloge réelle du navigateur. */
export const systemClock: Clock = {
  now: () => performance.now(),
  wallNow: () => Date.now(),
};

/**
 * Horloge simulée pour les tests : le temps n'avance que lorsqu'on appelle
 * `advance()`. On peut ainsi tester une séance d'une heure en quelques
 * millisecondes.
 */
export class FakeClock implements Clock {
  private t: number;
  private wall: number;

  constructor(start = 0, wallStart = 1_700_000_000_000) {
    this.t = start;
    this.wall = wallStart;
  }

  now(): number {
    return this.t;
  }

  wallNow(): number {
    return this.wall;
  }

  /** Avance les deux horloges de `ms` millisecondes. */
  advance(ms: number): void {
    if (ms < 0) throw new Error('FakeClock.advance : durée négative');
    this.t += ms;
    this.wall += ms;
  }

  /** Simule un changement d'heure de la tablette (l'horloge monotone ne bouge pas). */
  shiftWall(ms: number): void {
    this.wall += ms;
  }

  /** Simule un redémarrage de l'appli : l'horloge monotone repart à `start`. */
  restartMonotonic(start = 0): void {
    this.t = start;
  }
}
