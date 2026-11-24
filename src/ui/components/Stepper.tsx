import { useEffect, useState } from 'react';

interface StepperProps {
  id: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Nom du réglage, pour les libellés d'accessibilité (« Diminuer … »). */
  label: string;
  onChange: (value: number) => void;
}

/**
 * Stepper − / + de la charte (§6) : jamais de flèches natives sur tablette.
 * La saisie directe au clavier reste possible ; la valeur est bornée à la sortie du champ.
 */
export function Stepper({ id, value, min, max, step = 1, label, onChange }: StepperProps) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = (raw: string) => {
    const n = parseInt(raw, 10);
    const next = Number.isNaN(n) ? value : clamp(n);
    setText(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div className="stepper-nombre">
      <button
        type="button"
        className="stepper-btn"
        aria-label={`Diminuer ${label}`}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
      >
        {'−'}
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
        }}
      />
      <button
        type="button"
        className="stepper-btn"
        aria-label={`Augmenter ${label}`}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}
      >
        +
      </button>
    </div>
  );
}
