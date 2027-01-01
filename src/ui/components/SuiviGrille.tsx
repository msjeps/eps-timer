import { useState } from 'react';
import { arretApresFin, arretPendant, casesSuivies, vmaFr } from '../../programs/suivi';
import type { SessionController } from '../../session/sessionController';
import { noterArret, useSuivi, useSuiviNonEnregistre } from '../suiviStore';
import { ConfirmModal } from './Modal';

/** Pendant un test à paliers : une case par élève, à toucher au décrochage. */
export function SuiviGrille({ session }: { session: SessionController }) {
  const s = useSuivi();
  const nonEnregistre = useSuiviNonEnregistre();
  const [aAnnuler, setAAnnuler] = useState<number | null>(null);
  const passation = s.passations.find((p) => p.id === session.debut);
  const noms = passation?.noms ?? casesSuivies(s.noms, s.nombre);
  const timeline = session.engine.getTimeline();
  const paliers = timeline.suivi!;
  const test = session.meta.title;

  const toucher = (rang: number) => {
    if (passation?.arrets[rang]) {
      setAAnnuler(rang);
      return;
    }
    session.engine.tick();
    const e = session.engine.getSnapshot();
    const phase = e.phase;
    const dernier = Math.max(...timeline.phases.map((p) => p.position.cycle));
    let arret = null;
    if (e.status === 'completed' || phase?.kind === 'cooldown') arret = arretApresFin(paliers, dernier);
    // Récupération d'un test intermittent : le palier qui vient de finir est validé.
    else if (phase?.kind === 'recover') arret = arretApresFin(paliers, phase.position.cycle);
    else if (phase?.kind === 'work') arret = arretPendant(paliers, phase.position.cycle, e.phaseElapsedMs, phase.durationMs);
    if (arret) noterArret(session.debut, test, noms, rang, arret);
  };
  const parti = session.engine.getSnapshot();
  const avantDepart = parti.status !== 'completed' && parti.phase?.kind === 'prepare';

  return (
    <div className="suivi-bloc" onPointerUp={(e) => e.stopPropagation()}>
      {nonEnregistre && (
        <div className="seance-bandeau" role="alert">
          Résultats non enregistrés (stockage plein ou bloqué) : notez-les.
        </div>
      )}
      <div className="suivi-grille" style={noms.length < 3 ? { gridTemplateColumns: `repeat(${noms.length}, minmax(0, 1fr))` } : undefined}>
        {noms.map((nom, i) => {
          const a = passation?.arrets[i];
          return (
            <button key={i} type="button" className={`suivi-case${a ? ' arrete' : ''}`} disabled={avantDepart} onClick={() => toucher(i)}>
              <span className="suivi-case-nom">{nom}</span>
              {a && <strong className="chiffres">{vmaFr(a.vma)} km/h</strong>}
            </button>
          );
        })}
      </div>
      {aAnnuler !== null && (
        <ConfirmModal
          title={`Annuler l’arrêt de ${noms[aAnnuler]} ?`}
          confirmLabel="Annuler l’arrêt"
          cancelLabel="Garder"
          danger
          onCancel={() => setAAnnuler(null)}
          onConfirm={() => {
            noterArret(session.debut, test, noms, aAnnuler, null);
            setAAnnuler(null);
          }}
        >
          <p>Sa case redevient libre : touchez-la de nouveau au bon moment.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
