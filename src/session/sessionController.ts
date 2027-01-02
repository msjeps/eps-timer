import { TrackPlayer, type TrackState } from '../audio/trackPlayer';
import { onAudioInterrupted } from '../audio/player';
import { CueScheduler } from '../audio/cueScheduler';
import { getActiveSettings } from '../audio/settings';
import { systemClock, type Clock } from '../engine/clock';
import type { EngineEvent } from '../engine/events';
import { SequenceEngine, type PersistedSession } from '../engine/sequenceEngine';
import type { Timeline } from '../engine/timeline';
import { KEYS, readJson, remove, writeJson } from '../platform/storage';
import { readBook, TECHNIQUE, timeoutTimeline, usedTimeouts, withTimeout, type ActiveTimeout, type Team, type TimeoutBook } from './timeouts';

/**
 * Pilote d'une séance : relie le moteur au navigateur.
 * - fait avancer le moteur (requestAnimationFrame + réveil calé sur la
 *   prochaine échéance, utile quand l'affichage est ralenti) ;
 * - joue les sons ;
 * - sauvegarde la séance en continu pour la reprendre après une fermeture
 *   brutale (changement de phase, commandes, visibilitychange, 15 s).
 */

export interface SessionMeta {
  /** Titre affiché (nom du programme). */
  title: string;
  /** Écran où revenir à la fin (ex. « #/minuteur »). */
  returnTo: string;
}

interface StoredSession {
  v: 1;
  meta: SessionMeta;
  timeline: Timeline;
  engine: PersistedSession;
  /** Score de chaque bloc (AMRAP : tours réalisés). */
  counts?: number[];
  /** Heure de lancement : identifie la passation d'un test suivi. */
  debut?: number;
  /** Temps morts pris, par période. */
  timeouts?: TimeoutBook;
}

const SAVE_EVERY_MS = 15_000;
/** Rythme d'avancement du temps mort (le temps affiché vient toujours de l'échéance). */
const TIMEOUT_TICK_MS = 100;

const hasScores = (counts: number[]) => counts.some((n) => n > 0);

export class SessionController {
  readonly engine: SequenceEngine;
  readonly meta: SessionMeta;
  private readonly timeline: Timeline;
  private raf = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private saveTimer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;
  private soundEnabled = true;
  private readonly offEvents: () => void;
  private readonly cues: CueScheduler;
  private readonly trackPlayer: TrackPlayer | null;
  private readonly onVisibility = () => {
    this.save(); // recale d'abord l'horloge après une veille
    if (document.visibilityState === 'visible') {
      this.tickTimeout();
      this.pump();
    }
  };
  private readonly onPageHide = () => this.save();
  private readonly clock: Clock;
  private readonly offClock: () => void;
  private readonly offAudio: () => void;
  /** En attente de la bande-son : le chronomètre n'est pas encore parti. */
  private waiting = false;
  private readonly trackListeners = new Set<() => void>();
  /** Nombre de phases franchies lors du dernier rattrapage (bandeau d'information). */
  lastCatchUp = 0;
  /** Score de chaque bloc : counts[0] = bloc 1. Sauvegardé avec la séance. */
  counts: number[] = [];
  /** Heure de lancement (renouvelée par « Recommencer »). */
  debut = 0;
  /** Temps morts pris : quota par équipe et par période. */
  timeouts: TimeoutBook = [];
  private timeout: {
    engine: SequenceEngine;
    cues: CueScheduler;
    view: ActiveTimeout;
    /** Le match tournait au moment de la demande (« Annuler » le relance alors). */
    wasRunning: boolean;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;
  private readonly timeoutListeners = new Set<() => void>();

  constructor(timeline: Timeline, meta: SessionMeta, clock: Clock = systemClock) {
    this.timeline = timeline;
    this.meta = meta;
    this.clock = clock;
    this.engine = new SequenceEngine(timeline, clock);
    this.trackPlayer = timeline.tracks && timeline.tracks.length > 0 ? new TrackPlayer(timeline.tracks) : null;
    // Avec une bande-son enregistrée, les bips sont dans le fichier : aucun son de synthèse en plus.
    this.cues = new CueScheduler(timeline, getActiveSettings, () => this.soundEnabled && !this.trackPlayer, () => clock.now());
    this.offEvents = this.engine.onEvents((events) => this.handleEvents(events));
    // Veille rattrapée ou son interrompu : rien de ce qui était prévu ne doit sonner en retard.
    this.offClock = clock.onJump(() => this.flushCues());
    this.offAudio = onAudioInterrupted(() => this.flushCues());
    this.trackPlayer?.subscribe(() => this.trackListeners.forEach((l) => l()));
    if (this.trackPlayer) this.bindMediaControls(true);
    window.addEventListener('pageshow', this.onVisibility);
    window.addEventListener('focus', this.onVisibility);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.onPageHide);
    this.saveTimer = setInterval(() => this.save(), SAVE_EVERY_MS);
  }

  /**
   * Boutons de l'écran verrouillé et des casques Bluetooth : lecture et pause
   * agissent sur la séance. Avancer ou reculer dans la bande est neutralisé.
   */
  private bindMediaControls(on: boolean): void {
    const media = typeof navigator === 'undefined' ? undefined : navigator.mediaSession;
    if (!media) return;
    const actions: [MediaSessionAction, () => void][] = [
      ['play', () => this.engine.getStatus() === 'paused' && this.resume()],
      ['pause', () => this.pause()],
      ['seekbackward', () => undefined],
      ['seekforward', () => undefined],
      ['seekto', () => undefined],
    ];
    for (const [action, handler] of actions) {
      try {
        media.setActionHandler(action, on ? handler : null);
      } catch {
        // commande inconnue de ce navigateur
      }
    }
    if (typeof MediaMetadata === 'function') media.metadata = on ? new MediaMetadata({ title: this.meta.title, artist: 'EPS TIMER' }) : null;
  }

  private flushCues(): void {
    this.cues.flush();
    this.timeout?.cues.flush();
  }

  setSound(enabled: boolean): void {
    this.soundEnabled = enabled;
    this.updateCues();
    this.tickTimeout();
  }

  /** Programme / annule les sons à venir selon l'état du moteur. */
  private updateCues(): void {
    if (this.disposed) return;
    this.cues.update({ status: this.engine.getStatus(), index: this.engine.getSnapshot().index, phaseEndsAt: this.engine.phaseEndsAt() });
    this.trackPlayer?.sync(this.engine.getStatus(), this.engine.getSnapshot().totalElapsedMs, !this.soundEnabled);
  }

  /** Relance la boucle d'animation (après start, resume, restauration…). */
  pump(): void {
    if (this.disposed) return;
    if (this.raf) cancelAnimationFrame(this.raf);
    const loop = () => {
      this.raf = 0;
      if (this.disposed) return;
      this.engine.tick();
      this.updateCues();
      const status = this.engine.getStatus();
      if (status === 'preparing' || status === 'running') {
        this.raf = requestAnimationFrame(loop);
        this.armTimer();
      }
    };
    this.raf = requestAnimationFrame(loop);
    this.armTimer();
  }

  /**
   * Réveil de secours : quand l'onglet est masqué, requestAnimationFrame
   * s'arrête. Un setTimeout calé sur la prochaine échéance fait avancer le
   * moteur (sans garantie de précision : les navigateurs le ralentissent).
   */
  private armTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const deadline = this.engine.nextDeadline();
    if (deadline === null) return;
    const delay = Math.max(0, deadline - this.clock.now()) + 5;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.disposed) return;
      this.engine.tick();
      this.updateCues();
      this.armTimer();
    }, delay);
  }

  private handleEvents(events: EngineEvent[]): void {
    const changedPhase = events.some((e) => e.type === 'phaseStart' || e.type === 'programEnd');
    const catchUp = events.filter((e) => e.type === 'phaseStart' && e.lateMs > 1000).length;
    if (catchUp > 0) this.lastCatchUp = catchUp;
    if (this.soundEnabled) this.cues.onEvents(events);
    if (changedPhase || events.some((e) => e.type !== 'countdown')) this.save();
    const status = this.engine.getStatus();
    if (status === 'preparing' || status === 'running') {
      if (!this.raf) this.pump();
    }
  }

  /** Démarre. Avec une bande-son, seulement quand elle est chargée (sinon le test serait muet). */
  start(): void {
    this.counts = []; // « Recommencer » : les scores repartent de zéro.
    this.closeTimeout();
    this.timeouts = [];
    this.debut = Date.now();
    if (!this.trackPlayer) {
      this.run();
      return;
    }
    this.waiting = true;
    void this.trackPlayer.load().then((ok) => {
      if (this.disposed || !this.waiting || !ok) return;
      this.run();
    });
    this.trackListeners.forEach((l) => l());
  }

  /** Démarre sans attendre la bande-son (choix de l'utilisateur quand elle manque). */
  run(): void {
    this.waiting = false;
    this.engine.start();
    this.pump();
    this.trackListeners.forEach((l) => l());
  }

  isWaiting(): boolean {
    return this.waiting;
  }

  trackState = (): TrackState | null => this.trackPlayer?.state() ?? null;

  subscribeTracks = (l: () => void): (() => void) => {
    this.trackListeners.add(l);
    return () => this.trackListeners.delete(l);
  };

  /** Séance finie dont les scores n'ont pas été validés avec « Terminer ». */
  hasPendingScores(): boolean {
    return this.engine.getStatus() === 'completed' && hasScores(this.counts);
  }

  /** Séance à ne pas écraser sans prévenir : en préparation, en cours ou en pause. */
  isLive(): boolean {
    const s = this.engine.getStatus();
    return this.waiting || s === 'preparing' || s === 'running' || s === 'paused';
  }

  pause(): void {
    this.engine.pause();
    this.updateCues();
  }

  resume(): void {
    // Pendant un temps mort, « Reprendre » veut dire : reprendre le jeu maintenant.
    if (this.timeout) {
      this.endTimeout();
      return;
    }
    this.engine.resume();
    this.updateCues();
    this.pump();
  }

  skip(): void {
    if (this.timeout) return;
    this.engine.skip();
    this.updateCues();
    this.pump();
  }

  /** Ajoute (ou retire) des tours au bloc `block` (à partir de 1) ; jamais en dessous de zéro. */
  addToCounter(block: number, delta: number): void {
    if (!this.timeline.counter || block < 1) return;
    while (this.counts.length < block) this.counts.push(0);
    this.counts[block - 1] = Math.max(0, (this.counts[block - 1] ?? 0) + delta);
    this.save();
  }

  getCount(block: number): number {
    return this.counts[block - 1] ?? 0;
  }

  restartGroup(): void {
    if (this.timeout) return;
    // Recommencer la période : ses temps morts sont rendus.
    const period = this.engine.getSnapshot().phase?.position.rep ?? 0;
    if (period > 0 && this.timeouts[period - 1]) this.timeouts[period - 1] = [0, 0, 0];
    // Recommencer le bloc : son score repart de zéro.
    const block = this.engine.getSnapshot().phase?.position.cycle ?? 0;
    if (this.timeline.counter && block > 0 && this.counts[block - 1]) this.counts[block - 1] = 0;
    this.engine.restartGroup();
    this.updateCues();
    this.pump();
  }

  // ---------------------------------------------------------------- temps morts

  /** Demande un temps mort : le match s'arrête, le temps mort démarre. */
  startTimeout(team: Team): void {
    const rules = this.timeline.tempsMorts;
    if (!rules || this.timeout) return;
    const rule = team === TECHNIQUE ? rules.technique : rules;
    if (!rule) return;
    const wasRunning = this.engine.getStatus() === 'running';
    this.pause(); // avance d'abord le moteur : la période vient peut-être de finir
    const s = this.engine.peek();
    const period = s.phase?.position.rep ?? 0;
    if (s.status !== 'paused' || s.phase?.kind !== 'work' || usedTimeouts(this.timeouts, period, team) >= rule.parPeriode) {
      if (wasRunning && this.engine.getStatus() === 'paused') this.resume();
      return;
    }
    this.timeouts = withTimeout(this.timeouts, period, team, 1);
    const timeline = timeoutTimeline(rule.dureeMs, s.phase.sounds.countdownFrom ?? 3);
    const engine = new SequenceEngine(timeline, this.clock);
    const cues = new CueScheduler(timeline, getActiveSettings, () => this.soundEnabled, () => this.clock.now());
    engine.onEvents((events) => {
      if (this.soundEnabled) cues.onEvents(events);
    });
    this.timeout = { engine, cues, wasRunning, timer: null, view: { team, period, remainingSec: Math.ceil(rule.dureeMs / 1000) } };
    engine.start();
    this.save();
    this.notifyTimeout();
    this.tickTimeout();
  }

  /** « Reprendre le jeu » avant la fin (avec le signal de reprise), ou fin normale. */
  private endTimeout(): void {
    const t = this.timeout;
    if (!t) return;
    // Avant la fin : les bips prévus sont annulés et le signal de reprise sonne tout de suite.
    if (t.engine.getSnapshot().index === 0) {
      t.cues.cancelFuture();
      t.engine.skip();
    }
    // À la fin normale, le signal déjà programmé finit de sonner : on ne l'annule pas.
    this.closeTimeout(false);
    this.resume();
  }

  /** Toucher par erreur : le temps mort est rendu à l'équipe. */
  cancelTimeout(): void {
    const t = this.timeout;
    if (!t) return;
    this.timeouts = withTimeout(this.timeouts, t.view.period, t.view.team, -1);
    this.closeTimeout();
    if (t.wasRunning) this.resume();
    this.save();
  }

  private closeTimeout(silence = true): void {
    const t = this.timeout;
    if (!t) return;
    if (t.timer) clearTimeout(t.timer);
    if (silence) t.cues.dispose();
    this.timeout = null;
    this.notifyTimeout();
  }

  private tickTimeout(): void {
    const t = this.timeout;
    if (!t || this.disposed) return;
    if (t.timer) clearTimeout(t.timer);
    t.timer = null;
    t.engine.tick();
    const s = t.engine.getSnapshot();
    t.cues.update({ status: s.status, index: s.index, phaseEndsAt: t.engine.phaseEndsAt() });
    if (s.index > 0 || s.status === 'completed') {
      this.endTimeout();
      return;
    }
    const remainingSec = Math.ceil(s.phaseRemainingMs / 1000);
    if (remainingSec !== t.view.remainingSec) {
      t.view = { ...t.view, remainingSec };
      this.notifyTimeout();
    }
    t.timer = setTimeout(() => this.tickTimeout(), TIMEOUT_TICK_MS);
  }

  getTimeout = (): ActiveTimeout | null => this.timeout?.view ?? null;

  subscribeTimeout = (l: () => void): (() => void) => {
    this.timeoutListeners.add(l);
    return () => this.timeoutListeners.delete(l);
  };

  private notifyTimeout(): void {
    this.timeoutListeners.forEach((l) => l());
  }

  /** Arrête et oublie la séance. */
  stop(): void {
    this.closeTimeout();
    this.waiting = false;
    this.engine.stop();
    this.cues.dispose();
    this.trackPlayer?.dispose();
    this.clearSaved();
  }

  /** Enregistre l'état pour une reprise après fermeture. */
  save(): void {
    if (this.disposed) return;
    this.clock.resync();
    const status = this.engine.getStatus();
    // Séance finie avec des scores : on les garde jusqu'à « Terminer ».
    if (status === 'idle' || (status === 'completed' && !hasScores(this.counts))) {
      this.clearSaved();
      return;
    }
    const stored: StoredSession = { v: 1, meta: this.meta, timeline: this.timeline, engine: this.engine.serialize(), counts: this.counts, debut: this.debut, timeouts: this.timeouts };
    writeJson(KEYS.session, stored);
  }

  clearSaved(): void {
    remove(KEYS.session);
  }

  dispose(): void {
    this.closeTimeout();
    this.disposed = true;
    if (this.trackPlayer) this.bindMediaControls(false);
    this.cues.dispose();
    this.trackPlayer?.dispose();
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.timer) clearTimeout(this.timer);
    if (this.saveTimer) clearInterval(this.saveTimer);
    this.offEvents();
    this.offClock();
    this.offAudio();
    window.removeEventListener('pageshow', this.onVisibility);
    window.removeEventListener('focus', this.onVisibility);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pagehide', this.onPageHide);
  }

  /** Séance interrompue trouvée au lancement de l'appli (ou null). */
  static findInterrupted(): StoredSession | null {
    const stored = readJson<StoredSession>(KEYS.session);
    if (!stored || stored.v !== 1 || !stored.timeline || !Array.isArray(stored.timeline.phases) || !stored.engine) {
      return null;
    }
    const s = stored.engine.status;
    if (s === 'completed') return Array.isArray(stored.counts) && hasScores(stored.counts) ? stored : null;
    return s === 'preparing' || s === 'running' || s === 'paused' ? stored : null;
  }

  /** Temps qui resterait à la reprise, temps de fermeture décompté (null : inutilisable). */
  static remainingAfterRestore(stored: StoredSession, clock: Clock = systemClock): number | null {
    const engine = new SequenceEngine(stored.timeline, clock);
    if (!engine.restore(stored.engine)) return null;
    engine.tick();
    return engine.getStatus() === 'completed' ? 0 : engine.getSnapshot().totalRemainingMs;
  }

  /** Recrée une séance à partir d'une sauvegarde. Renvoie null si elle est inutilisable. */
  static restore(stored: StoredSession, clock: Clock = systemClock): SessionController | null {
    const c = new SessionController(stored.timeline, stored.meta, clock);
    if (!c.engine.restore(stored.engine)) {
      c.dispose();
      remove(KEYS.session);
      return null;
    }
    if (Array.isArray(stored.counts)) c.counts = stored.counts.filter((n) => typeof n === 'number' && n >= 0);
    c.debut = stored.debut ?? Date.now();
    c.timeouts = readBook(stored.timeouts);
    c.engine.tick();
    c.pump();
    return c;
  }
}

// ------------------------------------------------------------------ séance active (une seule à la fois)

let active: SessionController | null = null;
const listeners = new Set<() => void>();

export function getActiveSession(): SessionController | null {
  return active;
}

export function setActiveSession(next: SessionController | null): void {
  if (active && active !== next) active.dispose();
  active = next;
  for (const l of listeners) l();
}

export function subscribeActiveSession(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export type { StoredSession };
