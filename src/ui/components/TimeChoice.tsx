import { ChoiceGroup } from './ChoiceGroup';

/** Gros chiffre de la séance : compte à rebours, ou temps qui monte (efforts seulement). */
export function TimeChoice({ countUp, onChange }: { countUp: boolean | undefined; onChange: (countUp: boolean) => void }) {
  return (
    <div className="champ">
      <label>Affichage du temps pendant l’effort</label>
      <ChoiceGroup
        label="Affichage du temps"
        value={countUp ? 'up' : 'down'}
        options={[
          { value: 'down', label: 'Temps restant' },
          { value: 'up', label: 'Temps écoulé' },
        ]}
        onChange={(v) => onChange(v === 'up')}
      />
      <span className="aide">Le gros chiffre descend jusqu’à 00:00, ou monte depuis 00:00 ; l’autre temps reste affiché en petit.</span>
    </div>
  );
}
