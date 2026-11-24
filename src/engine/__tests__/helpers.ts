import type { EngineEvent } from '../events';
import type { Phase, PhaseKind, Timeline } from '../timeline';

interface Spec {
  kind?: PhaseKind;
  sec: number;
  cycle?: number;
  cycleCount?: number;
  groupStart?: number;
  countdownFrom?: number;
}

/** Construit une ligne du temps de test à partir d'une liste compacte. */
export function tl(specs: Spec[]): Timeline {
  const phases: Phase[] = specs.map((s, i) => ({
    id: `t${i}`,
    kind: s.kind ?? 'work',
    label: `Phase ${i}`,
    durationMs: s.sec * 1000,
    color: '#000',
    sounds: s.countdownFrom !== undefined ? { countdownFrom: s.countdownFrom } : {},
    position: {
      cycle: s.cycle ?? 0,
      cycleCount: s.cycleCount ?? 0,
      rep: 0,
      repCount: 0,
      groupStart: s.groupStart ?? i,
    },
  }));
  return { name: 'test', phases };
}

export function types(events: EngineEvent[]): string[] {
  return events.map((e) => e.type);
}

export function ofType<T extends EngineEvent['type']>(events: EngineEvent[], type: T): Extract<EngineEvent, { type: T }>[] {
  return events.filter((e): e is Extract<EngineEvent, { type: T }> => e.type === type);
}
