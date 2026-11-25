interface SwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

/** Interrupteur oui / non (charte §8 : 60×34, gris = désactivé). Le texte « Oui / Non » évite de compter sur la couleur seule. */
export function Switch({ id, label, checked, onChange }: SwitchProps) {
  return (
    <button id={id} type="button" role="switch" aria-checked={checked} aria-label={label} className="interrupteur" onClick={() => onChange(!checked)}>
      <span className="interrupteur-piste" aria-hidden="true">
        <span className="interrupteur-curseur" />
      </span>
      <span className="interrupteur-texte">{checked ? 'Oui' : 'Non'}</span>
    </button>
  );
}
