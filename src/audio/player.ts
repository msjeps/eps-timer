import { CLIPS, clipText, type ClipId } from './clips';
import { expandSound, soundLength, type LibrarySoundId, type ToneDef } from './sounds';

/**
 * Lecture des sons et des voix sur UN SEUL AudioContext (règle du workspace),
 * débloqué au premier geste. Les sons sont programmés sur l'horloge audio :
 * ils tombent à l'instant prévu même si l'écran rame.
 */

interface WindowWithWebkitAudio {
  webkitAudioContext?: typeof AudioContext;
}

const interruptions = new Set<() => void>();

/** Prévient quand le son est interrompu par le système. */
export function onAudioInterrupted(l: () => void): () => void {
  interruptions.add(l);
  return () => interruptions.delete(l);
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function context(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as WindowWithWebkitAudio).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    master = ctx.createGain();
    master.connect(ctx.destination);
    const c = ctx;
    c.onstatechange = () => {
      // Appel, verrouillage… : les sons en attente sortiraient en retard à la reprise.
      if (c.state !== 'running') interruptions.forEach((l) => l());
    };
  } catch {
    ctx = null;
    master = null;
  }
  return ctx;
}

/** Contexte prêt à jouer (débloqué par un geste). */
export function audioReady(): AudioContext | null {
  const c = context();
  return c && c.state === 'running' ? c : null;
}

/** À appeler dans un gestionnaire de clic : autorise le son pour la suite et charge les clips. */
export function unlockAudio(): void {
  context();
  reviveAudio();
  void loadClips();
}

/** Relance un son déjà débloqué : « suspended », ou « interrupted » sur iPhone et iPad. */
export function reviveAudio(): void {
  if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
  void ctx.resume().catch(() => undefined);
}

let recovery = false;

/** Après un appel ou un verrouillage : relance au retour et au premier toucher. */
export function installAudioRecovery(): void {
  if (recovery) return;
  recovery = true;
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reviveAudio());
  window.addEventListener('focus', reviveAudio);
  document.addEventListener('pointerdown', reviveAudio, { passive: true });
}

/** Ce qu'il faut pour annuler un son programmé. */
export interface Handle {
  cancel: () => void;
}

const NOOP: Handle = { cancel: () => undefined };

function scheduleTones(tones: ToneDef[], when: number): Handle {
  const c = context();
  if (!c || !master) return NOOP;
  const nodes: OscillatorNode[] = [];
  for (const tone of tones) {
    const start = when + (tone.delay ?? 0);
    const end = start + tone.duration;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = tone.type ?? 'square';
    osc.frequency.setValueAtTime(tone.freq, start);
    if (tone.freqEnd) osc.frequency.linearRampToValueAtTime(tone.freqEnd, end);
    if (tone.vibrato) {
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.frequency.value = tone.vibrato.rate;
      depth.gain.value = tone.vibrato.depth;
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(start);
      lfo.stop(end + 0.05);
      nodes.push(lfo);
    }
    const v = (tone.volume ?? 0.45) * 0.8;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(v, start + 0.01);
    if (tone.decay) {
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    } else {
      gain.gain.setValueAtTime(v, Math.max(start + 0.01, end - 0.03));
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    }
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(end + 0.05);
    nodes.push(osc);
  }
  return {
    cancel: () => {
      for (const n of nodes) {
        try {
          n.stop();
        } catch {
          /* déjà arrêté */
        }
      }
    },
  };
}

/** Programme un son de la bibliothèque à l'instant `when` (horloge audio). Renvoie sa durée (s). */
export function scheduleSound(id: LibrarySoundId, when: number, repeat: number, beepMs: number): { handle: Handle; length: number } {
  const tones = expandSound(id, repeat, beepMs);
  return { handle: scheduleTones(tones, when), length: soundLength(tones) };
}

/** Joue un son tout de suite (boutons « Écouter »). */
export function previewSound(id: LibrarySoundId, repeat = 1, beepMs = 150): void {
  const c = audioReady();
  if (c) scheduleSound(id, c.currentTime + 0.02, repeat, beepMs);
}

/** « Tic » très bref et aigu : un toucher a été pris en compte. Distinct des bips d’un test. */
export function playTick(): void {
  reviveAudio();
  const c = context();
  if (c) scheduleTones([{ freq: 2600, duration: 0.05, type: 'triangle', volume: 0.6 }], c.currentTime + 0.01);
}

// ------------------------------------------------------------------ clips de voix

const buffers = new Map<ClipId, AudioBuffer>();
const missing = new Set<ClipId>();
let loading: Promise<void> | null = null;
const clipListeners = new Set<() => void>();

function decode(c: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  // Forme à rappels : acceptée aussi par les anciennes WebView.
  return new Promise((resolve, reject) => {
    const p = c.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
    if (p && typeof p.catch === 'function') p.catch(reject);
  });
}

export function loadClips(): Promise<void> {
  if (loading) return loading;
  const c = context();
  if (!c) return Promise.resolve();
  loading = Promise.all(
    CLIPS.map(async ({ id }) => {
      try {
        const res = await fetch(`./voix/${id}.mp3`);
        const type = res.headers.get('content-type') ?? '';
        if (!res.ok || type.indexOf('text/html') >= 0) throw new Error('absent');
        buffers.set(id, await decode(c, await res.arrayBuffer()));
      } catch {
        missing.add(id);
      }
    }),
  ).then(() => clipListeners.forEach((l) => l()));
  return loading;
}

export function clipStatus(): { installed: ClipId[]; missing: ClipId[]; checked: boolean } {
  return { installed: [...buffers.keys()], missing: [...missing], checked: buffers.size + missing.size === CLIPS.length };
}

export function subscribeClips(l: () => void): () => void {
  clipListeners.add(l);
  return () => clipListeners.delete(l);
}

/** Voix de synthèse française installée sur l'appareil (jamais une voix en ligne). */
function localFrenchVoice(): SpeechSynthesisVoice | null {
  if (typeof window.speechSynthesis === 'undefined') return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang.toLowerCase().indexOf('fr') === 0 && v.localService) ?? null;
}

export function speechAvailable(): boolean {
  return localFrenchVoice() !== null;
}

/**
 * Programme une annonce : le clip si présent (précis), sinon la voix de synthèse
 * (lancée par minuterie, moins précise), sinon rien.
 */
export function scheduleClip(id: ClipId, when: number): Handle {
  const c = audioReady();
  if (!c || !master) return NOOP;
  const buffer = buffers.get(id);
  if (buffer) {
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.connect(master);
    src.start(Math.max(c.currentTime, when));
    return {
      cancel: () => {
        try {
          src.stop();
        } catch {
          /* déjà fini */
        }
      },
    };
  }
  const voice = localFrenchVoice();
  if (!voice) return NOOP;
  const t = setTimeout(() => {
    const u = new SpeechSynthesisUtterance(clipText(id));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 1.1;
    window.speechSynthesis.speak(u);
  }, Math.max(0, (when - c.currentTime) * 1000));
  return { cancel: () => clearTimeout(t) };
}

export function previewClip(id: ClipId): void {
  const c = audioReady();
  if (c) scheduleClip(id, c.currentTime + 0.02);
}
