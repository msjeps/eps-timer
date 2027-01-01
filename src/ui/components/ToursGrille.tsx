import { useEffect, useRef, useState } from 'react';
import { playTick } from '../../audio/player';
import { nomEleve, type TestGroupe } from '../../programs/groupe';
import type { SessionController } from '../../session/sessionController';
import { noterLigne, useSuivi, useSuiviNonEnregistre } from '../suiviStore';

/** Deux touchers plus rapprochés sur le même coureur n’en font qu’un : un tour dure bien plus longtemps. */
const DOUBLE_TOUR_MS = 3000;
/** Durée du retour visible sur la case touchée. */
const RETOUR_MS = 900;

/** Pendant un Cooper, demi-Cooper ou 5 min : une case par coureur, à toucher à chaque tour bouclé. */
export function ToursGrille({ session, test, son }: { session: SessionController; test: TestGroupe; son: boolean }) {
  const s = useSuivi();
  const nonEnregistre = useSuiviNonEnregistre();
  const dernier = useRef<number[]>([]);
  const [historique, setHistorique] = useState<number[]>([]);
  // Case qui vient d’être touchée : « compté » ou « déjà compté », pour que rien ne reste sans réponse.
  const [retour, setRetour] = useState<{ rang: number; compte: boolean } | null>(null);
  useEffect(() => {
    if (!retour) return undefined;
    const t = setTimeout(() => setRetour(null), RETOUR_MS);
    return () => clearTimeout(t);
  }, [retour]);
  const lignes = s.groupe[test]?.lignes ?? [];
  const tours = (rang: number) => Number(lignes[rang]?.a || 0);
  const phase = session.engine.getSnapshot();
  const avantDepart = phase.status !== 'completed' && phase.phase?.kind === 'prepare';

  const toucher = (rang: number) => {
    const maintenant = Date.now();
    if (maintenant - (dernier.current[rang] ?? 0) < DOUBLE_TOUR_MS) {
      setRetour({ rang, compte: false });
      return;
    }
    dernier.current[rang] = maintenant;
    noterLigne(test, rang, { a: String(tours(rang) + 1) });
    setHistorique((h) => [...h, rang]);
    setRetour({ rang, compte: true });
    if (son) playTick();
    // Vibration en plus, sur les appareils qui l’acceptent (pas l’iPhone).
    navigator.vibrate?.(40);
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
          <button key={i} type="button" className={`suivi-case case-tour${retour?.rang === i ? (retour.compte ? ' comptee' : ' doublon') : ''}`} disabled={avantDepart} onClick={() => toucher(i)}>
            <span className="suivi-case-nom">{nomEleve(s.noms, i)}</span>
            <strong className="chiffres">
              {retour?.rang === i && !retour.compte ? 'déjà compté' : `${tours(i)} tour${tours(i) > 1 ? 's' : ''}`}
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
