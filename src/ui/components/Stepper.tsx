import { useEffect, useState } from 'react';

interface StepperProps {
  id: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Nom du réglage, pour les libellés d'accessibilité (« Diminuer … »). */
  label: string;
  /** Unité affichée : 1000 montre en secondes, avec une virgule, une valeur en ms. */
  scale?: number;
  onChange: (value: number) => void;
}

/**
 * Stepper − / + de la charte (§6) : jamais de flèches natives sur tablette.
 * La saisie directe au clavier reste possible ; la valeur est bornée à la sortie du champ.
 */
export function Stepper({ id, value, min, max, step = 1, label, scale = 1, onChange }: StepperProps) {
  const format = (n: number) => String(n / scale).replace('.', ',');
  const [text, setText] = useState(() => format(value));
  useEffect(() => setText(format(value)), [value, scale]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = (raw: string) => {
    const n = Math.round(parseFloat(raw.replace(',', '.')) * scale);
    const next = Number.isNaN(n) ? value : clamp(n);
    setText(format(next));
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
        type={scale === 1 ? 'number' : 'text'}
        inputMode={scale === 1 ? 'numeric' : 'decimal'}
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
