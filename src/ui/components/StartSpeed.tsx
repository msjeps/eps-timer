import { VITESSES_DEPART, formatKmh } from '../../programs/tests';
import { TuileTitre } from './TuileTitre';
import { ChoiceGroup } from './ChoiceGroup';

/** Choix de la vitesse de départ d'un test à paliers (vitesses présentes dans le protocole). */
export function StartSpeed({ value, v0, pas, onChange }: { value: number; v0: number; pas: number; onChange: (kmh: number) => void }) {
  const vitesses = VITESSES_DEPART.filter((v) => Number.isInteger((v - v0) / pas));
  return (
    <div className="section section-effort fiche-bloc">
      <h2 className="titre-carte"><TuileTitre t="Départ" />Vitesse de départ</h2>
      <ChoiceGroup
        label="Vitesse de départ"
        value={String(value)}
        options={vitesses.map((v) => ({ value: String(v), label: formatKmh(v) }))}
        onChange={(v) => onChange(Number(v))}
      />
      <p className="aide">
        <strong>Un départ à 9 km/h ou plus{pas === 0.5 ? ' (à partir du palier 3)' : ''} nécessite un échauffement préalable.</strong>
      </p>
      {value > v0 && <p className="aide">Les premiers paliers sont sautés. Les numéros de palier et les vitesses annoncées restent ceux du test complet.</p>}
    </div>
  );
}
