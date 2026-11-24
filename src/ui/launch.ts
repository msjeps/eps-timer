import { unlockAudio } from '../audio/beeper';
import type { Timeline } from '../engine/timeline';
import { SessionController, setActiveSession, type SessionMeta } from '../session/sessionController';
import { navigate } from './router';

/**
 * Lancement d'une séance depuis un éditeur, directement ou après l'aperçu.
 * D4 : la ligne du temps est figée au lancement (aucune durée modifiable ensuite).
 */

export interface PendingProgram {
  timeline: Timeline;
  meta: SessionMeta;
}

let pending: PendingProgram | null = null;

export function getPendingProgram(): PendingProgram | null {
  return pending;
}

export function startProgram(timeline: Timeline, meta: SessionMeta): void {
  unlockAudio(); // geste de l'utilisateur : autorise le son
  pending = null;
  const session = new SessionController(timeline, meta);
  setActiveSession(session);
  session.start();
  navigate('#/seance');
}

export function openPreview(timeline: Timeline, meta: SessionMeta): void {
  pending = { timeline, meta };
  navigate('#/apercu');
}
