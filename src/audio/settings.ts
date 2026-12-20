import { KEYS, readJson, writeJson } from '../platform/storage';
import { isLibrarySound, type LibrarySoundId } from './sounds';

/**
 * Réglages sonores : 8 événements du cahier des charges, voix, profils.
 * Enregistrés dans localStorage (petit volume) ; vérifiés à la lecture.
 */

export const SOUND_EVENTS = [
  { id: 'prepCountdown', label: 'Décompte de préparation', help: 'Bips des dernières secondes de la préparation.' },
  { id: 'lastSeconds', label: 'Dernières secondes', help: 'Bips courts avant la fin de chaque phase.' },
  { id: 'workStart', label: "Début de l'effort", help: 'Effort et atelier.' },
  { id: 'recoverStart', label: 'Début de récupération', help: 'Récupération, repos, transition.' },
  { id: 'sequenceEnd', label: "Fin d'une répétition", help: "Fin d'un effort, si aucun autre son n'est prévu à cet instant." },
  { id: 'cycleEnd', label: "Fin d'une série", help: "Fin du dernier effort d'une série, d'un tour ou d'un passage." },
  { id: 'newSet', label: "Début d'une nouvelle série", help: 'Nouvelle série, nouveau tour ou nouveau passage.' },
  { id: 'programEnd', label: 'Fin de programme', help: 'Fin de la séance.' },
] as const;

export type SoundEventId = (typeof SOUND_EVENTS)[number]['id'];

export interface EventConfig {
  enabled: boolean;
  sound: LibrarySoundId;
  /** Nombre de fois que le son est joué (1 à 3). */
  repeat: number;
}

export interface SoundSettings {
  /** Volume de l'appli, 0 à 100 (ne dépasse jamais celui de l'appareil). */
  volume: number;
  /** Nombre de dernières secondes signalées par un bip (0 à 10). */
  countdownSeconds: number;
  /** Durée d'un bip, en millisecondes. */
  beepMs: number;
  /** Avance donnée aux sons pour compenser une enceinte Bluetooth, en ms. */
  latencyMs: number;
  voiceEnabled: boolean;
  /** « Trois, deux, un » à la fin de la préparation (puis le bip de départ). */
  voiceCountdown: boolean;
  events: Record<SoundEventId, EventConfig>;
}

export type ProfileId = 'gymnase' | 'exterieur' | 'silencieux';

export const PROFILES: { id: ProfileId; label: string; help: string }[] = [
  { id: 'gymnase', label: 'Gymnase', help: 'Sons nets, volume élevé, voix.' },
  { id: 'exterieur', label: 'Extérieur / stade', help: 'Sons plus longs et répétés, volume maximum.' },
  { id: 'silencieux', label: 'Silencieux', help: 'Aucun son : affichage seulement.' },
];

export interface SoundStore {
  v: 1;
  active: ProfileId;
  profiles: Record<ProfileId, SoundSettings>;
}

const ev = (sound: LibrarySoundId, repeat = 1, enabled = true): EventConfig => ({ enabled, sound, repeat });

export function defaultProfile(id: ProfileId): SoundSettings {
  switch (id) {
    case 'gymnase':
      return {
        volume: 90,
        countdownSeconds: 3,
        beepMs: 150,
        latencyMs: 0,
        voiceEnabled: true,
        voiceCountdown: true,
        events: {
          prepCountdown: ev('bip'),
          lastSeconds: ev('bip'),
          workStart: ev('double-bip'),
          recoverStart: ev('bip-long'),
          sequenceEnd: ev('bip-long'),
          cycleEnd: ev('cloche'),
          newSet: ev('montee'),
          programEnd: ev('fanfare'),
        },
      };
    case 'exterieur':
      return {
        volume: 100,
        countdownSeconds: 5,
        beepMs: 250,
        latencyMs: 0,
        voiceEnabled: true,
        voiceCountdown: true,
        events: {
          prepCountdown: ev('bip-aigu'),
          lastSeconds: ev('bip-aigu'),
          workStart: ev('sifflet-double'),
          recoverStart: ev('sifflet'),
          sequenceEnd: ev('sifflet'),
          cycleEnd: ev('gong'),
          newSet: ev('sirene'),
          programEnd: ev('buzzer', 2),
        },
      };
    case 'silencieux':
      return {
        volume: 0,
        countdownSeconds: 0,
        beepMs: 150,
        latencyMs: 0,
        voiceEnabled: false,
        voiceCountdown: false,
        events: {
          prepCountdown: ev('bip', 1, false),
          lastSeconds: ev('bip', 1, false),
          workStart: ev('double-bip', 1, false),
          recoverStart: ev('bip-long', 1, false),
          sequenceEnd: ev('bip-long', 1, false),
          cycleEnd: ev('cloche', 1, false),
          newSet: ev('montee', 1, false),
          programEnd: ev('fanfare', 1, false),
        },
      };
  }
}

export function defaultStore(): SoundStore {
  return {
    v: 1,
    active: 'gymnase',
    profiles: { gymnase: defaultProfile('gymnase'), exterieur: defaultProfile('exterieur'), silencieux: defaultProfile('silencieux') },
  };
}

// ------------------------------------------------------------------ validation

const inRange = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export const SOUND_LIMITS = {
  volume: [0, 100],
  countdownSeconds: [0, 10],
  beepMs: [50, 500],
  latencyMs: [0, 500],
  repeat: [1, 3],
} as const;

function isEventConfig(v: unknown): v is EventConfig {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.enabled === 'boolean' && isLibrarySound(o.sound) && inRange(o.repeat, ...SOUND_LIMITS.repeat);
}

export function isSoundSettings(v: unknown): v is SoundSettings {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  const events = o.events as Record<string, unknown> | undefined;
  return (
    inRange(o.volume, ...SOUND_LIMITS.volume) &&
    inRange(o.countdownSeconds, ...SOUND_LIMITS.countdownSeconds) &&
    inRange(o.beepMs, ...SOUND_LIMITS.beepMs) &&
    inRange(o.latencyMs, ...SOUND_LIMITS.latencyMs) &&
    typeof o.voiceEnabled === 'boolean' &&
    typeof o.voiceCountdown === 'boolean' &&
    typeof events === 'object' &&
    events !== null &&
    SOUND_EVENTS.every((e) => isEventConfig(events[e.id]))
  );
}

export function isSoundStore(v: unknown): v is SoundStore {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  const p = o.profiles as Record<string, unknown> | undefined;
  return (
    o.v === 1 &&
    PROFILES.some((x) => x.id === o.active) &&
    typeof p === 'object' &&
    p !== null &&
    PROFILES.every((x) => isSoundSettings(p[x.id]))
  );
}

// ------------------------------------------------------------------ magasin partagé (UI + séance)

let store: SoundStore | null = null;
const listeners = new Set<() => void>();

export function getSoundStore(): SoundStore {
  if (!store) {
    const saved = readJson<unknown>(KEYS.soundSettings);
    store = isSoundStore(saved) ? saved : defaultStore();
  }
  return store;
}

export function getActiveSettings(): SoundSettings {
  const s = getSoundStore();
  return s.profiles[s.active];
}

export function setSoundStore(next: SoundStore): void {
  store = next;
  writeJson(KEYS.soundSettings, next);
  listeners.forEach((l) => l());
}

export function subscribeSoundStore(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Pour les tests : oublie l'état en mémoire. */
export function resetSoundStoreCache(): void {
  store = null;
}
