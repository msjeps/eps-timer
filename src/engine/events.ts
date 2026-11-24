import type { Phase } from './timeline';

/**
 * Événements émis par le moteur. La couche audio (phase 4) et l'interface les
 * écoutent ; le moteur, lui, ne joue aucun son.
 *
 * Chaque événement porte :
 * - `id` : identifiant unique (`<n° de séance>-<n° d'ordre>`), jamais réutilisé ;
 * - `at` : l'instant où l'événement aurait dû se produire (horloge monotone) ;
 * - `lateMs` : son retard au moment où il est émis. Un événement très en retard
 *   (appli en arrière-plan, tablette qui rame) ne doit pas déclencher de son :
 *   c'est la couche audio qui décide du seuil.
 */
interface BaseEvent {
  id: string;
  runId: number;
  at: number;
  lateMs: number;
}

export type EngineEvent =
  | (BaseEvent & { type: 'started' })
  | (BaseEvent & { type: 'phaseStart'; index: number; phase: Phase; isLastPhase: boolean })
  | (BaseEvent & { type: 'countdown'; index: number; secondsLeft: number })
  | (BaseEvent & { type: 'phaseEnd'; index: number; phase: Phase })
  | (BaseEvent & { type: 'cycleStart'; cycle: number; cycleCount: number; isLastCycle: boolean })
  | (BaseEvent & { type: 'cycleEnd'; cycle: number; cycleCount: number })
  | (BaseEvent & { type: 'programEnd' })
  | (BaseEvent & { type: 'paused' })
  | (BaseEvent & { type: 'resumed' })
  | (BaseEvent & { type: 'skipped'; fromIndex: number })
  | (BaseEvent & { type: 'restarted'; toIndex: number })
  | (BaseEvent & { type: 'stopped' });

export type EngineEventType = EngineEvent['type'];

/** Corps d'un événement, avant que le moteur n'y ajoute id / runId / lateMs. */
export type EventDraft = EngineEvent extends infer E
  ? E extends EngineEvent
    ? Omit<E, 'id' | 'runId' | 'lateMs'>
    : never
  : never;
