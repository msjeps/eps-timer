/**
 * Sons PROVISOIRES de la phase 2 (remplacés par la bibliothèque complète en
 * phase 4) : quelques bips synthétisés, pour que le minuteur soit utilisable
 * sur le terrain dès maintenant.
 *
 * Règles du workspace : un seul AudioContext pour toute l'appli, débloqué au
 * premier geste (bouton « Démarrer »).
 */

type Ctx = AudioContext;
interface WindowWithWebkitAudio {
  webkitAudioContext?: typeof AudioContext;
}

let ctx: Ctx | null = null;

function context(): Ctx | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as WindowWithWebkitAudio).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** À appeler dans un gestionnaire de clic : autorise le son pour la suite. */
export function unlockAudio(): void {
  const c = context();
  if (c && c.state === 'suspended') void c.resume();
}

export interface Tone {
  freq: number;
  /** Durée en secondes. */
  duration: number;
  type?: OscillatorType;
  /** Décalage en secondes par rapport à maintenant. */
  delay?: number;
  volume?: number;
}

export function playTones(tones: Tone[]): void {
  const c = context();
  if (!c) return;
  const t0 = c.currentTime + 0.01;
  for (const tone of tones) {
    const start = t0 + (tone.delay ?? 0);
    const end = start + tone.duration;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = tone.type ?? 'square';
    osc.frequency.setValueAtTime(tone.freq, start);
    const v = tone.volume ?? 0.35;
    // Enveloppe courte pour éviter les « clics ».
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(v, start + 0.01);
    gain.gain.setValueAtTime(v, Math.max(start + 0.01, end - 0.03));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}
