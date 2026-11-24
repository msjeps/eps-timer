import { useEffect, useState } from 'react';
import type { EngineSnapshot, SequenceEngine } from '../engine/sequenceEngine';

/**
 * Lit l'état du moteur pour l'affichage SANS redessiner à chaque image :
 * React ne se met à jour que si une information visible change (seconde
 * affichée, phase, état). Essentiel pour les tablettes lentes (P22T).
 */
export function viewKey(s: EngineSnapshot): string {
  return [
    s.status,
    s.pausedFrom ?? '',
    s.runId,
    s.index,
    Math.ceil(s.phaseRemainingMs / 1000),
    Math.ceil(s.totalRemainingMs / 1000),
  ].join('|');
}

export function useEngineView(engine: SequenceEngine): EngineSnapshot {
  const [snap, setSnap] = useState<EngineSnapshot>(() => engine.getSnapshot());
  useEffect(() => {
    let key = viewKey(engine.getSnapshot());
    setSnap(engine.getSnapshot());
    return engine.subscribe(() => {
      const next = engine.getSnapshot();
      const k = viewKey(next);
      if (k !== key) {
        key = k;
        setSnap(next);
      }
    });
  }, [engine]);
  return snap;
}
