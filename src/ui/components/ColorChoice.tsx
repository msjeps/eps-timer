import { screenColor } from '../screenColors';

/** Couleurs proposées : toutes assez foncées pour un texte blanc lisible à 15 m. */
export const PALETTE: { value: string; name: string }[] = [
  { value: '#2D6CDF', name: 'bleu' },
  { value: '#E8520A', name: 'orange' },
  { value: '#C62828', name: 'rouge' },
  { value: '#1E9E5A', name: 'vert' },
  { value: '#0E8F8F', name: 'bleu-vert' },
  { value: '#8E5BD0', name: 'violet' },
  { value: '#AD1457', name: 'framboise' },
  { value: '#8D6E1F', name: 'ocre' },
  { value: '#6B7280', name: 'gris' },
];

interface ColorChoiceProps {
  label: string;
  /** Couleur choisie ; undefined = couleur du type de phase. */
  value: string | undefined;
  /** Couleur automatique (celle du type), montrée sur le premier bouton. */
  autoColor: string;
  onChange: (value: string | undefined) => void;
}

/** Choix de couleur par pastilles (pas de sélecteur natif, incertain dans la WebView). */
export function ColorChoice({ label, value, autoColor, onChange }: ColorChoiceProps) {
  return (
    <div className="couleurs" role="radiogroup" aria-label={label}>
      <button
        type="button"
        role="radio"
        aria-checked={value === undefined}
        className={value === undefined ? 'pastille pastille-auto choisi' : 'pastille pastille-auto'}
        style={{ backgroundColor: screenColor(autoColor) }}
        onClick={() => onChange(undefined)}
      >
        Auto
      </button>
      {PALETTE.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-checked={value === c.value}
          aria-label={c.name}
          title={c.name}
          className={value === c.value ? 'pastille choisi' : 'pastille'}
          style={{ backgroundColor: screenColor(c.value) }}
          onClick={() => onChange(c.value)}
        >
          {value === c.value ? '✓' : ''}
        </button>
      ))}
    </div>
  );
}
