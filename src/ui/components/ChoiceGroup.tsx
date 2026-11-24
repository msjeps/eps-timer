interface Choice<T extends string> {
  value: T;
  label: string;
  /** Couleur du liseré (repère visuel ; le texte reste toujours affiché). */
  color?: string;
}

interface ChoiceGroupProps<T extends string> {
  label: string;
  value: T;
  options: Choice<T>[];
  onChange: (value: T) => void;
}

/**
 * Boutons de choix (remplace le <select> natif, peu fiable dans la WebView
 * des tablettes : LECONS-TECHNIQUES, LaserFit v2.5).
 */
export function ChoiceGroup<T extends string>({ label, value, options, onChange }: ChoiceGroupProps<T>) {
  return (
    <div className="choix" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'choix-option choisi' : 'choix-option'}
          style={o.color ? { borderLeftColor: o.color } : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
