import { useSyncExternalStore } from 'react';
import { getActiveSession, subscribeActiveSession } from '../../session/sessionController';
import { cancelReplacement, confirmReplacement, getReplacement, subscribeReplacement } from '../launch';
import { navigate, type Route } from '../router';
import { ConfirmModal } from './Modal';

/**
 * Présent sur tous les écrans : signale la séance qui tourne quand on l'a quittée
 * (retour arrière compris) et demande confirmation avant de la remplacer.
 */
export function SessionGuard({ route }: { route: Route }) {
  const session = useSyncExternalStore(subscribeActiveSession, getActiveSession);
  const replacement = useSyncExternalStore(subscribeReplacement, getReplacement);
  const live = session?.isLive() === true;

  return (
    <>
      {live && session && route !== '#/seance' && route !== '#/' && (
        <div className="bandeau-seance" role="status">
          <span>Séance en cours : {session.meta.title}</span>
          <button type="button" className="bouton bouton-primaire" onClick={() => navigate('#/seance')}>
            Revenir
          </button>
        </div>
      )}
      {replacement && (
        <ConfirmModal title="Remplacer la séance en cours ?" confirmLabel="Remplacer" danger onCancel={cancelReplacement} onConfirm={confirmReplacement}>
          <p>
            {session?.hasPendingScores()
              ? `Les scores de « ${session.meta.title} » n’ont pas été validés avec « Terminer ». Lancer « ${replacement.meta.title} » les efface.`
              : `« ${session?.meta.title} » n’est pas terminée. Lancer « ${replacement.meta.title} » l’arrête définitivement.`}
          </p>
        </ConfirmModal>
      )}
    </>
  );
}
