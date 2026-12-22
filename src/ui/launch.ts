import { unlockAudio } from '../audio/player';
import type { Timeline } from '../engine/timeline';
import type { Program } from '../programs/types';
import { SessionController, getActiveSession, setActiveSession, type SessionMeta } from '../session/sessionController';
import { navigate } from './router';

/**
 * Lancement d'une séance (éditeur, minuteur, aperçu, programme) : un seul point
 * de passage, qui demande confirmation avant d'écraser une séance en cours.
 * D4 : la ligne du temps est figée au lancement (aucune durée modifiable ensuite).
 */

export interface PendingProgram {
  timeline: Timeline;
  meta: SessionMeta;
  /** Programme enregistré prévisualisé (« Modifier » l'ouvre dans son éditeur). */
  source?: Program | undefined;
}

let pending: PendingProgram | null = null;

export function getPendingProgram(): PendingProgram | null {
  return pending;
}

// ------------------------------------------------------------------ remplacement à confirmer

let replacement: PendingProgram | null = null;
const listeners = new Set<() => void>();

export const getReplacement = (): PendingProgram | null => replacement;

export function subscribeReplacement(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

function setReplacement(next: PendingProgram | null): void {
  replacement = next;
  listeners.forEach((l) => l());
}

export function cancelReplacement(): void {
  setReplacement(null);
}

/** À appeler depuis le bouton de confirmation (geste nécessaire au son). */
export function confirmReplacement(): void {
  const next = replacement;
  if (!next) return;
  setReplacement(null);
  launch(next);
}

function launch({ timeline, meta }: PendingProgram): void {
  unlockAudio(); // geste de l'utilisateur : autorise le son
  pending = null;
  const session = new SessionController(timeline, meta);
  setActiveSession(session);
  session.start();
  navigate('#/seance');
}

export function startProgram(timeline: Timeline, meta: SessionMeta): void {
  const current = getActiveSession();
  if (current && (current.isLive() || current.hasPendingScores())) {
    setReplacement({ timeline, meta });
    return;
  }
  launch({ timeline, meta });
}

export function openPreview(timeline: Timeline, meta: SessionMeta, source?: Program): void {
  pending = { timeline, meta, source };
  navigate('#/apercu');
}
