import { CONSIGNES, type ConsigneId } from '../../programs/consignes';

/** Case « écouter la consigne » des tests à bande-son. */
export function CaseConsigne({ id, coche, onChange }: { id: ConsigneId; coche: boolean; onChange: (coche: boolean) => void }) {
  return (
    <label className="ligne-case">
      <input type="checkbox" checked={coche} onChange={(e) => onChange(e.target.checked)} />
      <span>Écouter la consigne avant de démarrer le test (environ {Math.round(CONSIGNES[id])} s)</span>
    </label>
  );
}
