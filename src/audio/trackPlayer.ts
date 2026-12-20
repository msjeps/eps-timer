import type { EngineStatus } from '../engine/sequenceEngine';
import type { Track } from '../engine/timeline';

/**
 * Lecture de bandes-son enregistrées (tests VMA : bips et annonces déjà dans le fichier).
 * Chaque bande démarre à un instant de la séance (`startMs`). Le fichier est lu en entier
 * depuis le cache hors ligne puis joué depuis une copie en mémoire : le saut à une position
 * (reprise, pause) ne dépend alors pas des requêtes « Range » du réseau.
 * La bande suit le moteur : pause avec lui, et se recale si l'écart dépasse 0,35 s.
 */
const MAX_DRIFT_S = 0.35;

class OneTrack {
  private audio: HTMLAudioElement | null = null;
  private url: string | null = null;
  private loading = false;

  constructor(private readonly track: Track) {}

  load(): void {
    if (this.audio || this.loading) return;
    this.loading = true;
    fetch(this.track.url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('introuvable'))))
      .then((blob) => {
        this.url = URL.createObjectURL(blob);
        const a = new Audio(this.url);
        a.preload = 'auto';
        this.audio = a;
      })
      .catch(() => {
        this.loading = false; // nouvel essai au prochain appel
      });
  }

  sync(running: boolean, elapsedMs: number, muted: boolean): void {
    this.load();
    const a = this.audio;
    if (!a) return;
    a.muted = muted;
    const want = (elapsedMs - this.track.startMs) / 1000;
    const dur = Number.isFinite(a.duration) ? a.duration : Infinity;
    if (!running || want < 0 || want >= dur) {
      if (!a.paused) a.pause();
      if (want < 0 && a.currentTime !== 0) a.currentTime = 0;
      return;
    }
    if (a.paused) {
      a.currentTime = want;
      a.play().catch(() => undefined); // refusé sans geste de l'utilisateur : on réessaiera
    } else if (Math.abs(a.currentTime - want) > MAX_DRIFT_S) {
      a.currentTime = want;
    }
  }

  dispose(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }
}

export class TrackPlayer {
  private readonly tracks: OneTrack[];

  constructor(tracks: Track[]) {
    this.tracks = tracks.map((t) => new OneTrack(t));
    this.tracks.forEach((t) => t.load());
  }

  sync(status: EngineStatus, elapsedMs: number, muted: boolean): void {
    const running = status === 'preparing' || status === 'running';
    for (const t of this.tracks) t.sync(running, elapsedMs, muted);
  }

  dispose(): void {
    this.tracks.forEach((t) => t.dispose());
  }
}
