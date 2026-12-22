import type { EngineStatus } from '../engine/sequenceEngine';
import type { Track } from '../engine/timeline';

/**
 * Lecture de bandes-son enregistrées (tests VMA : bips et annonces déjà dans le fichier).
 * Chaque bande démarre à un instant de la séance (`startMs`). Le fichier est lu en entier
 * depuis le cache hors ligne puis joué depuis une copie en mémoire : le saut à une position
 * (reprise, pause) ne dépend alors pas des requêtes « Range » du réseau.
 * La bande suit le moteur : pause avec lui, et se recale si l'écart dépasse 0,35 s.
 *
 * iPhone et iPad n'autorisent un élément audio que s'il a été lancé dans un toucher :
 * le lecteur doit donc être créé dans le geste « Démarrer », où chaque élément joue
 * un court silence.
 */
const MAX_DRIFT_S = 0.35;
const LOAD_TIMEOUT_MS = 10_000;
/** Délai entre deux essais (chargement ou lecture refusée). */
const RETRY_MS = 3000;
const PLAY_RETRY_MS = 1000;

/** 5 ms de silence (WAV). */
const SILENCE = 'data:audio/wav;base64,UklGRkwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

/** « bloquee » : l'appareil refuse la lecture tant que l'écran n'est pas touché. */
export type TrackState = 'chargement' | 'prete' | 'echec' | 'bloquee';

/** Position voulue dans le fichier (s) et passage muet, à l'instant `elapsedMs` de la séance. */
export function trackPosition(track: Track, elapsedMs: number): { seconds: number; silent: boolean } {
  const shift = track.jump && elapsedMs >= track.jump.atMs ? track.jump.shiftMs : 0;
  return {
    seconds: (elapsedMs - track.startMs + shift) / 1000,
    silent: (track.mute ?? []).some(([from, to]) => elapsedMs >= from && elapsedMs < to),
  };
}

class OneTrack {
  private readonly audio = new Audio();
  private url: string | null = null;
  private loading: Promise<boolean> | null = null;
  private failedAt = 0;
  private refusedAt = 0;
  private disposed = false;
  state: TrackState = 'chargement';

  constructor(
    private readonly track: Track,
    private readonly changed: () => void,
  ) {
    this.audio.preload = 'auto';
    this.audio.src = SILENCE;
    // Déblocage : à appeler sans attendre, pendant le toucher.
    this.audio.play()?.then(
      () => {
        if (this.audio.src.indexOf('data:') === 0) this.audio.pause();
      },
      () => undefined,
    );
  }

  private set(state: TrackState): void {
    if (state === this.state) return;
    this.state = state;
    this.changed();
  }

  /** Charge la bande ; renvoie false si elle est inutilisable. */
  load(): Promise<boolean> {
    if (this.url && this.state !== 'echec') return Promise.resolve(true);
    if (this.loading) return this.loading;
    this.set('chargement');
    this.loading = this.fetchAndOpen().then(
      () => {
        this.loading = null;
        this.set('prete');
        return true;
      },
      () => {
        this.loading = null;
        this.failedAt = Date.now();
        this.set('echec');
        return false;
      },
    );
    return this.loading;
  }

  private async fetchAndOpen(): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('trop long')), LOAD_TIMEOUT_MS);
    });
    const open = async () => {
      const r = await fetch(this.track.url);
      // Un serveur ou un cache périmé peut répondre la page de l'appli à la place du son.
      if (!r.ok || (r.headers.get('content-type') ?? '').indexOf('text/html') >= 0) throw new Error('introuvable');
      const blob = await r.blob();
      if (this.disposed) return;
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(blob);
      await new Promise<void>((resolve, reject) => {
        this.audio.onloadedmetadata = () => resolve();
        this.audio.onerror = () => reject(new Error('illisible'));
        this.audio.src = this.url as string;
        this.audio.load();
      });
    };
    try {
      await Promise.race([open(), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  sync(running: boolean, elapsedMs: number, muted: boolean): void {
    if (this.state === 'echec' && Date.now() - this.failedAt >= RETRY_MS) void this.load();
    if (this.state !== 'prete' && this.state !== 'bloquee') return;
    const a = this.audio;
    const { seconds: want, silent } = trackPosition(this.track, elapsedMs);
    a.muted = muted || silent;
    const dur = Number.isFinite(a.duration) ? a.duration : Infinity;
    if (!running || want < 0 || want >= dur) {
      if (!a.paused) a.pause();
      if (want < 0 && a.currentTime !== 0) a.currentTime = 0;
      return;
    }
    if (a.paused) {
      if (Date.now() - this.refusedAt < PLAY_RETRY_MS) return;
      a.currentTime = want;
      a.play()?.then(
        () => this.set('prete'),
        (e: unknown) => {
          this.refusedAt = Date.now();
          if ((e as { name?: string } | null)?.name === 'NotAllowedError') this.set('bloquee');
        },
      );
    } else if (Math.abs(a.currentTime - want) > MAX_DRIFT_S) {
      a.currentTime = want;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.audio.onloadedmetadata = null;
    this.audio.onerror = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }
}

export class TrackPlayer {
  private readonly tracks: OneTrack[];
  private readonly listeners = new Set<() => void>();

  constructor(tracks: Track[]) {
    this.tracks = tracks.map((t) => new OneTrack(t, () => this.listeners.forEach((l) => l())));
  }

  subscribe(l: () => void): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /** La pire situation parmi les bandes. */
  state(): TrackState {
    const all = this.tracks.map((t) => t.state);
    return all.includes('echec') ? 'echec' : all.includes('bloquee') ? 'bloquee' : all.includes('chargement') ? 'chargement' : 'prete';
  }

  /** Charge toutes les bandes ; false si l'une manque. */
  load(): Promise<boolean> {
    return Promise.all(this.tracks.map((t) => t.load())).then((r) => r.every(Boolean));
  }

  sync(status: EngineStatus, elapsedMs: number, muted: boolean): void {
    const running = status === 'preparing' || status === 'running';
    for (const t of this.tracks) t.sync(running, elapsedMs, muted);
  }

  dispose(): void {
    this.tracks.forEach((t) => t.dispose());
  }
}
