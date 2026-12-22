import { useSyncExternalStore } from 'react';
import { getWakeLockState, subscribeWakeLock } from '../../platform/wakeLock';

/** Prévient quand l'appareil peut éteindre l'écran pendant une séance ou un chrono. */
export function WakeNotice() {
  const state = useSyncExternalStore(subscribeWakeLock, getWakeLockState);
  if (state !== 'refuse' && state !== 'absent') return null;
  return (
    <div className="seance-bandeau" role="alert">
      L’écran peut s’éteindre : allongez la mise en veille dans les réglages de l’appareil.
    </div>
  );
}
