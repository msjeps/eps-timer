import type { Phase, PhaseKind, Timeline } from '../engine/timeline';
import { isClipId, VOICE_NONE, type ClipId } from './clips';
import type { SoundEventId, SoundSettings } from './settings';
import { isLibrarySound, type LibrarySoundId } from './sounds';

/**
 * Planification des sons (fonctions pures, testées sans navigateur).
 *
 * Un « signal » (cue) = un instant (horloge monotone, ms) + au plus un son + au
 * plus une annonce. À chaque instant de changement de phase, UN SEUL son est
 * joué, choisi par priorité :
 *   fin de programme > nouvelle série > fin de cycle > son de début choisi pour
 *   l'étape > son de fin choisi pour l'étape > début d'effort / de récupération >
 *   fin de séquence.
 * L'annonce vocale suit le son.
 */

export interface CueSound {
  id: LibrarySoundId;
  repeat: number;
  /** Bip court (décompte) : durée = réglage « durée des bips ». */
  event: SoundEventId;
}

export interface Cue {
  /** Clé stable : sert à ne jamais programmer deux fois le même signal. */
  key: string;
  at: number;
  sound: CueSound | null;
  voice: ClipId | null;
}

const EFFORT: PhaseKind[] = ['work', 'station'];

function startEvent(kind: PhaseKind): SoundEventId | null {
  if (kind === 'prepare') return null;
  return EFFORT.indexOf(kind) >= 0 ? 'workStart' : 'recoverStart';
}

function eventSound(settings: SoundSettings, event: SoundEventId, custom?: string): CueSound | null {
  const cfg = settings.events[event];
  if (!cfg.enabled) return null;
  const id = custom !== undefined && isLibrarySound(custom) ? custom : cfg.sound;
  return { id, repeat: cfg.repeat, event };
}

/** Dernier numéro de cycle (non nul) avant la phase `index`. */
function cycleBefore(timeline: Timeline, index: number): number {
  for (let i = index - 1; i >= 0; i--) {
    const c = timeline.phases[i]?.position.cycle ?? 0;
    if (c > 0) return c;
  }
  return 0;
}

function defaultVoice(phase: Phase): ClipId | null {
  switch (phase.kind) {
    case 'prepare':
      return 'preparation';
    case 'work':
      return 'effort';
    case 'station':
      return phase.position.rep > 1 ? 'atelier-suivant' : 'effort';
    case 'recover':
    case 'cooldown':
      return 'recuperation';
    case 'rest':
      return 'repos';
    case 'transition':
      return 'transition';
  }
}

/**
 * Signal du passage de la phase `from` (-1 = départ) à la phase `to`
 * (null = fin du programme), à l'instant `at`.
 */
export function transitionCue(timeline: Timeline, from: number, to: number | null, at: number, settings: SoundSettings): Cue {
  const prev = from >= 0 ? (timeline.phases[from] ?? null) : null;
  const next = to === null ? null : (timeline.phases[to] ?? null);
  const key = `t:${Math.round(at)}:${to === null ? 'fin' : to}`;

  // ---- son
  const candidates: (() => CueSound | null)[] = [];
  if (!next) {
    candidates.push(() => eventSound(settings, 'programEnd'));
  } else {
    const c = next.position.cycle;
    if (c > 1 && c !== cycleBefore(timeline, to ?? 0)) candidates.push(() => eventSound(settings, 'newSet'));
  }
  if (prev && prev.position.cycle > 0 && (!next || next.position.cycle !== prev.position.cycle)) {
    candidates.push(() => eventSound(settings, 'cycleEnd'));
  }
  const nextEvent = next ? startEvent(next.kind) : null;
  if (next && nextEvent && next.sounds.start !== undefined) candidates.push(() => eventSound(settings, nextEvent, next.sounds.start));
  if (prev && prev.sounds.end !== undefined) candidates.push(() => eventSound(settings, 'sequenceEnd', prev.sounds.end));
  if (next && nextEvent) candidates.push(() => eventSound(settings, nextEvent));
  if (prev && EFFORT.indexOf(prev.kind) >= 0) candidates.push(() => eventSound(settings, 'sequenceEnd'));
  let sound: CueSound | null = null;
  for (const make of candidates) {
    sound = make();
    if (sound) break;
  }

  // ---- voix
  let voice: ClipId | null = null;
  if (settings.voiceEnabled && !timeline.noVoice) {
    if (!next) {
      voice = timeline.plainEnd ? null : 'fin-de-seance';
    } else if (next.voice === VOICE_NONE) {
      voice = null;
    } else if (isClipId(next.voice)) {
      voice = next.voice;
    } else if (prev?.kind === 'prepare' && settings.voiceCountdown && next.kind !== 'prepare') {
      // « trois, deux, un » puis le bip de départ : pas de « Go » (demande de Nathalie, 30/11/2026).
      voice = null;
    } else if (
      next.position.cycle > 1 &&
      next.position.cycle === next.position.cycleCount &&
      next.position.cycle !== cycleBefore(timeline, to ?? 0)
    ) {
      voice = 'derniere-serie';
    } else {
      voice = defaultVoice(next);
    }
  }
  return { key, at, sound, voice };
}

const COUNT_VOICE: Record<number, ClipId> = { 3: 'trois', 2: 'deux', 1: 'un' };

/** Bips (ou « trois, deux, un ») des dernières secondes de la phase `index`, qui finit à `endAt`. */
export function countdownCues(timeline: Timeline, index: number, endAt: number, settings: SoundSettings): Cue[] {
  const phase = timeline.phases[index];
  if (!phase) return [];
  const prep = phase.kind === 'prepare';
  const event: SoundEventId = prep ? 'prepCountdown' : 'lastSeconds';
  const durationSec = phase.durationMs / 1000;
  // « Trois, deux, un » remplace les 3 derniers bips de la préparation ; les secondes d'avant restent en bips.
  const spoken = prep && !timeline.noVoice && settings.voiceEnabled && settings.voiceCountdown;
  const from = Math.max(phase.sounds.countdownFrom ?? settings.countdownSeconds, spoken ? 3 : 0);
  const out: Cue[] = [];
  for (let k = Math.min(from, Math.ceil(durationSec) - 1); k >= 1; k--) {
    const voice = spoken ? (COUNT_VOICE[k] ?? null) : null;
    const sound = voice ? null : eventSound(settings, event);
    if (!sound && !voice) continue;
    const at = endAt - k * 1000;
    out.push({ key: `c:${index}:${Math.round(endAt)}:${k}`, at, sound: sound ? { ...sound, repeat: 1 } : null, voice });
  }
  return out;
}

/** Tous les signaux à venir pour la phase en cours (décompte + changement de phase). */
export function phaseCues(timeline: Timeline, index: number, endAt: number, settings: SoundSettings): Cue[] {
  const last = index >= timeline.phases.length - 1;
  return [...countdownCues(timeline, index, endAt, settings), transitionCue(timeline, index, last ? null : index + 1, endAt, settings)];
}
