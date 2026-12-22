/**
 * Horloges du moteur.
 *
 * - `now()` : horloge MONOTONE en millisecondes (ne recule jamais). C'est elle
 *   qui sert à tous les calculs de temps pendant une séance.
 * - `wallNow()` : heure murale (Date.now). Sert à reprendre une séance après une
 *   fermeture de l'appli, et à mesurer une veille.
 * - `resync()` : l'horloge monotone s'arrête pendant la veille de l'appareil
 *   (écran verrouillé). Au retour, on compare avec l'heure murale et on ajoute le
 *   temps perdu à `now()`. Appelé seulement aux moments où une veille est
 *   possible (retour au premier plan, avant chaque sauvegarde).
 */
export interface Clock {
  now(): number;
  wallNow(): number;
  /** Rattrape une veille ; renvoie le temps ajouté (0 le plus souvent). */
  resync(): number;
  /** Prévient quand du temps vient d'être rattrapé. */
  onJump(listener: (ms: number) => void): () => void;
}

/** En dessous de cet écart, ce n'est pas une veille (imprécision, réglage de l'heure par le réseau). */
export const SLEEP_GAP_MS = 1000;

/** Horloge qui rattrape les veilles, à partir d'une source monotone et de l'heure murale. */
export function createClock(monotonic: () => number, wall: () => number): Clock {
  let offset = 0;
  let anchorMono = monotonic();
  let anchorWall = wall();
  const listeners = new Set<(ms: number) => void>();
  return {
    now: () => monotonic() + offset,
    wallNow: wall,
    resync: () => {
      const m = monotonic();
      const w = wall();
      const gap = w - anchorWall - (m - anchorMono);
      anchorMono = m;
      anchorWall = w;
      // Écart négatif = heure de la tablette reculée : on garde l'horloge monotone.
      if (gap <= SLEEP_GAP_MS) return 0;
      offset += gap;
      listeners.forEach((l) => l(gap));
      return gap;
    },
    onJump: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/** Horloge réelle du navigateur. */
export const systemClock: Clock = createClock(
  () => performance.now(),
  () => Date.now(),
);

/**
 * Horloge simulée pour les tests : le temps n'avance que lorsqu'on appelle
 * `advance()`. On peut ainsi tester une séance d'une heure en quelques
 * millisecondes.
 */
export class FakeClock implements Clock {
  private t: number;
  private wall: number;
  private base: Clock;

  constructor(start = 0, wallStart = 1_700_000_000_000) {
    this.t = start;
    this.wall = wallStart;
    this.base = this.makeBase();
  }

  private makeBase(): Clock {
    return createClock(
      () => this.t,
      () => this.wall,
    );
  }

  now(): number {
    return this.base.now();
  }

  wallNow(): number {
    return this.wall;
  }

  resync(): number {
    return this.base.resync();
  }

  onJump(listener: (ms: number) => void): () => void {
    return this.base.onJump(listener);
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

  /** Simule une veille : l'heure avance, l'horloge monotone reste figée. */
  sleep(ms: number): void {
    this.wall += ms;
  }

  /** Simule un redémarrage de l'appli : l'horloge monotone repart à `start`. */
  restartMonotonic(start = 0): void {
    this.t = start;
    this.base = this.makeBase();
  }
}
