import { systemClock } from '../engine/clock';
import { GroupStopwatch } from '../engine/groupStopwatch';
import { Stopwatch } from '../engine/stopwatch';
import { persistStopwatch } from '../platform/persistStopwatch';
import { KEYS } from '../platform/storage';

/** Les chronomètres de l'appli : ils continuent si l'on quitte l'écran ou si la page est rechargée. */
function kept(key: string): Stopwatch {
  const s = new Stopwatch(systemClock);
  persistStopwatch(s, systemClock, key);
  return s;
}

/** Mode Chronomètre. */
export const stopwatch = kept(KEYS.stopwatch);
/** Calculateur « Distance à x % de la VMA ». */
export const distanceStopwatch = kept(KEYS.distanceStopwatch);
/** Chrono par coureur. */
export const groupStopwatch = new GroupStopwatch(systemClock);
persistStopwatch(groupStopwatch, systemClock, KEYS.groupStopwatch);
