import { useRef, useState } from 'react';
import { nomEleve, type TestGroupe } from '../../programs/groupe';
import type { SessionController } from '../../session/sessionController';
import { noterLigne, useSuivi, useSuiviNonEnregistre } from '../suiviStore';

/** Deux touchers plus rapprochés sur le même coureur n’en font qu’un : un tour dure bien plus longtemps. */
const DOUBLE_TOUR_MS = 5000;

/** Pendant un Cooper, demi-Cooper ou 5 min : une case par coureur, à toucher à chaque tour bouclé. */
export function ToursGrille({ session, test }: { session: SessionController; test: TestGroupe }) {
  const s = useSuivi();
  const nonEnregistre = useSuiviNonEnregistre();
  const dernier = useRef<number[]>([]);
  const [historique, setHistorique] = useState<number[]>([]);
  const lignes = s.groupe[test]?.lignes ?? [];
  const tours = (rang: number) => Number(lignes[rang]?.a || 0);
  const phase = session.engine.getSnapshot();
  const avantDepart = phase.status !== 'completed' && phase.phase?.kind === 'prepare';

  const toucher = (rang: number) => {
    const maintenant = Date.now();
    if (maintenant - (dernier.current[rang] ?? 0) < DOUBLE_TOUR_MS) return;
    dernier.current[rang] = maintenant;
    noterLigne(test, rang, { a: String(tours(rang) + 1) });
    setHistorique((h) => [...h, rang]);
  };
  const annuler = () => {
    const rang = historique[historique.length - 1];
    if (rang === undefined) return;
    const n = tours(rang) - 1;
    noterLigne(test, rang, { a: n > 0 ? String(n) : '' });
    dernier.current[rang] = 0;
    setHistorique(historique.slice(0, -1));
  };
  const annule = historique[historique.length - 1];

  return (
    <div className="suivi-bloc tours-bloc" onPointerUp={(e) => e.stopPropagation()}>
      {nonEnregistre && (
        <div className="seance-bandeau" role="alert">
          Tours non enregistrés (stockage plein ou bloqué) : notez-les.
        </div>
      )}
      {/* Un ou deux coureurs : de grandes cases sur toute la largeur. */}
      <div className="suivi-grille" style={s.nombreGroupe < 3 ? { gridTemplateColumns: `repeat(${s.nombreGroupe}, minmax(0, 1fr))` } : undefined}>
        {Array.from({ length: s.nombreGroupe }, (_, i) => (
          <button key={i} type="button" className="suivi-case" disabled={avantDepart} onClick={() => toucher(i)}>
            <span className="suivi-case-nom">{nomEleve(s.noms, i)}</span>
            <strong className="chiffres">
              {tours(i)} tour{tours(i) > 1 ? 's' : ''}
            </strong>
          </button>
        ))}
      </div>
      <button type="button" className="bouton bouton-ghost tours-annuler" disabled={annule === undefined} onClick={annuler}>
        {annule === undefined ? 'Annuler le dernier tour' : `Annuler le tour de ${nomEleve(s.noms, annule)}`}
      </button>
    </div>
  );
}
