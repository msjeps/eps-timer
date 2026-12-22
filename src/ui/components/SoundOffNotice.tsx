import { useState } from 'react';
import { KEYS, readJson, writeJson } from '../../platform/storage';

/** Le son coupé en séance reste mémorisé : on le signale avant de lancer. */
export function SoundOffNotice() {
  const [off, setOff] = useState(() => readJson<boolean>(KEYS.soundOn) === false);
  if (!off) return null;
  return (
    <div className="son-coupe" role="alert">
      <strong>Le son est coupé.</strong>
      <button
        type="button"
        className="bouton bouton-secondaire"
        onClick={() => {
          writeJson(KEYS.soundOn, true);
          setOff(false);
        }}
      >
        Activer le son
      </button>
    </div>
  );
}
