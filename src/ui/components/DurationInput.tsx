import { useEffect, useState } from 'react';
import { formatDurationShort, parseDurationInput } from '../../engine/format';

interface DurationInputProps {
  id: string;
  label: string;
  /** Durée en secondes. */
  seconds: number;
  min: number;
  max: number;
  /** Texte affiché quand la durée vaut 0 (ex. « Aucune »). */
  zeroLabel?: string;
  onChange: (seconds: number) => void;
}

/** Pas des boutons − / + : fin pour les durées courtes, plus large ensuite. */
function stepFor(sec: number): number {
  if (sec < 60) return 5;
  if (sec < 300) return 15;
  return 30;
}

/**
 * Durée compacte pour les listes (séquences, ateliers, étapes) :
 * − / + (5 s, puis 15 s au-delà d'une minute, 30 s au-delà de 5 min) et saisie
 * directe (« 1:30 », « 130 », « 90 »). Toujours bornée entre min et max.
 */
export function DurationInput({ id, label, seconds, min, max, zeroLabel, onChange }: DurationInputProps) {
  const shown = seconds === 0 && zeroLabel ? zeroLabel : formatDurationShort(seconds);
  const [text, setText] = useState(shown);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(shown);
  }, [shown, editing]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = () => {
    setEditing(false);
    const parsed = parseDurationInput(text);
    const next = parsed === null ? seconds : clamp(parsed);
    setText(next === 0 && zeroLabel ? zeroLabel : formatDurationShort(next));
    if (next !== seconds) onChange(next);
  };
  const down = () => {
    const step = stepFor(Math.max(0, seconds - 1));
    onChange(clamp(seconds % step === 0 ? seconds - step : seconds - (seconds % step)));
  };
  const up = () => {
    const step = stepFor(seconds);
    onChange(clamp(seconds - (seconds % step) + step));
  };

  return (
    <div className="duree-compacte">
      <label htmlFor={id}>{label}</label>
      <div className="stepper-nombre">
        <button type="button" className="stepper-btn" aria-label={`Diminuer : ${label}`} disabled={seconds <= min} onClick={down}>
          {'−'}
        </button>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          onFocus={(e) => {
            setEditing(true);
            e.target.select();
          }}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
        />
        <button type="button" className="stepper-btn" aria-label={`Augmenter : ${label}`} disabled={seconds >= max} onClick={up}>
          +
        </button>
      </div>
    </div>
  );
}
