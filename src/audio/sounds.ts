/**
 * Bibliothèque de sons, tous SYNTHÉTISÉS (aucun fichier, aucun réseau).
 * Timbres et hauteurs très différents pour être reconnus dans un gymnase bruyant.
 */

export interface ToneDef {
  freq: number;
  /** Fréquence d'arrivée (glissando), facultative. */
  freqEnd?: number;
  /** Durée en secondes. */
  duration: number;
  type?: OscillatorType;
  /** Départ en secondes après le début du son. */
  delay?: number;
  /** Volume relatif (0 à 1). */
  volume?: number;
  /** Son qui s'éteint progressivement (gong, cloche). */
  decay?: boolean;
  /** Vibrato (sifflet). */
  vibrato?: { rate: number; depth: number };
}

export interface SoundDef {
  name: string;
  /** Sons « bip » : leur durée suit le réglage « durée des bips ». */
  isBeep?: boolean;
  tones: ToneDef[];
}

export const SOUNDS = {
  bip: { name: 'Bip court', isBeep: true, tones: [{ freq: 880, duration: 0.15 }] },
  'bip-aigu': { name: 'Bip aigu', isBeep: true, tones: [{ freq: 1568, duration: 0.15 }] },
  'bip-grave': { name: 'Bip grave', isBeep: true, tones: [{ freq: 440, duration: 0.15, type: 'square' }] },
  'bip-long': { name: 'Bip long', tones: [{ freq: 880, duration: 0.7 }] },
  'double-bip': {
    name: 'Double bip',
    tones: [
      { freq: 1320, duration: 0.15 },
      { freq: 1320, duration: 0.3, delay: 0.22 },
    ],
  },
  'triple-bip': {
    name: 'Triple bip',
    tones: [
      { freq: 1175, duration: 0.12 },
      { freq: 1175, duration: 0.12, delay: 0.18 },
      { freq: 1175, duration: 0.25, delay: 0.36 },
    ],
  },
  sifflet: {
    name: 'Sifflet',
    tones: [{ freq: 2800, duration: 0.6, type: 'sine', volume: 0.9, vibrato: { rate: 28, depth: 120 } }],
  },
  'sifflet-double': {
    name: 'Double sifflet',
    tones: [
      { freq: 2800, duration: 0.25, type: 'sine', volume: 0.9, vibrato: { rate: 28, depth: 120 } },
      { freq: 2800, duration: 0.45, type: 'sine', volume: 0.9, vibrato: { rate: 28, depth: 120 }, delay: 0.32 },
    ],
  },
  gong: {
    name: 'Gong',
    tones: [
      { freq: 196, duration: 2.2, type: 'sine', volume: 1, decay: true },
      { freq: 392, duration: 1.6, type: 'sine', volume: 0.5, decay: true },
      { freq: 523, duration: 1.0, type: 'triangle', volume: 0.3, decay: true },
    ],
  },
  cloche: {
    name: 'Cloche',
    tones: [
      { freq: 1760, duration: 1.4, type: 'sine', volume: 0.8, decay: true },
      { freq: 2637, duration: 0.9, type: 'sine', volume: 0.35, decay: true },
      { freq: 3520, duration: 0.5, type: 'sine', volume: 0.2, decay: true },
    ],
  },
  buzzer: { name: 'Buzzer', tones: [{ freq: 150, duration: 0.8, type: 'sawtooth', volume: 0.8 }] },
  sirene: {
    name: 'Sirène',
    tones: [
      { freq: 500, freqEnd: 1000, duration: 0.45, type: 'sawtooth', volume: 0.6 },
      { freq: 1000, freqEnd: 500, duration: 0.45, type: 'sawtooth', volume: 0.6, delay: 0.45 },
    ],
  },
  montee: {
    name: 'Trois notes montantes',
    tones: [
      { freq: 784, duration: 0.14 },
      { freq: 988, duration: 0.14, delay: 0.16 },
      { freq: 1319, duration: 0.3, delay: 0.32 },
    ],
  },
  descente: {
    name: 'Trois notes descendantes',
    tones: [
      { freq: 1319, duration: 0.14, type: 'triangle', volume: 0.9 },
      { freq: 988, duration: 0.14, type: 'triangle', volume: 0.9, delay: 0.16 },
      { freq: 784, duration: 0.35, type: 'triangle', volume: 0.9, delay: 0.32 },
    ],
  },
  fanfare: {
    name: 'Fanfare de fin',
    tones: [
      { freq: 1046, duration: 0.25 },
      { freq: 1046, duration: 0.12, delay: 0.3 },
      { freq: 1046, duration: 0.12, delay: 0.45 },
      { freq: 1397, duration: 0.9, delay: 0.62 },
    ],
  },
} satisfies Record<string, SoundDef>;

export type LibrarySoundId = keyof typeof SOUNDS;

export const SOUND_IDS = Object.keys(SOUNDS) as LibrarySoundId[];

export function isLibrarySound(id: unknown): id is LibrarySoundId {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(SOUNDS, id);
}

export function soundName(id: string): string {
  return isLibrarySound(id) ? SOUNDS[id].name : id;
}

/** Tons à jouer pour un son, une ou plusieurs fois, avec la durée de bip réglée. */
export function expandSound(id: LibrarySoundId, repeat: number, beepMs: number): ToneDef[] {
  const def: SoundDef = SOUNDS[id];
  const tones = def.isBeep ? def.tones.map((t) => ({ ...t, duration: beepMs / 1000 })) : def.tones;
  const length = soundLength(tones);
  const gap = 0.12;
  const out: ToneDef[] = [];
  for (let r = 0; r < Math.max(1, repeat); r++) {
    const offset = r * (length + gap);
    for (const t of tones) out.push({ ...t, delay: (t.delay ?? 0) + offset });
  }
  return out;
}

/** Durée totale (s) d'une liste de tons. */
export function soundLength(tones: ToneDef[]): number {
  return tones.reduce((m, t) => Math.max(m, (t.delay ?? 0) + t.duration), 0);
}
