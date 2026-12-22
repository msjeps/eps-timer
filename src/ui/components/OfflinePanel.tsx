import { TuileTitre } from './TuileTitre';
import { useSyncExternalStore } from 'react';
import { applyUpdate, getPwaView, subscribePwa, type OfflineState } from '../../pwa/offline';

const TEXTS: Record<Exclude<OfflineState, 'indisponible'>, string> = {
  preparation: 'Hors connexion : préparation en cours, restez connecté au Wi-Fi.',
  prete: 'Prête à fonctionner hors connexion.',
  incomplete: 'Pas prête hors connexion : connectez la tablette au Wi-Fi et gardez cette page ouverte.',
};

/**
 * Accueil : nouvelle version et état hors connexion. Pendant une
 * séance, la mise à jour est bloquée (elle recharge l'appli).
 */
export function OfflinePanel({ sessionLive, stopwatchRunning }: { sessionLive: boolean; stopwatchRunning: boolean }) {
  const blocked = sessionLive || stopwatchRunning;
  const pwa = useSyncExternalStore(subscribePwa, getPwaView);

  return (
    <>
      {pwa.updateReady && (
        <div className="section section-effort bandeau-maj" role="status">
          <h2 className="titre-carte"><TuileTitre t="Nouvelle version prête" />Nouvelle version prête</h2>
          <p>
            {sessionLive
              ? 'Terminez la séance en cours avant de mettre à jour.'
              : stopwatchRunning
                ? 'Arrêtez le chronomètre avant de mettre à jour.'
                : 'Vos programmes et réglages sont conservés.'}
          </p>
          <button type="button" className="bouton bouton-primaire" disabled={blocked} onClick={applyUpdate}>
            Mettre à jour
          </button>
        </div>
      )}

      {pwa.offline !== 'indisponible' && (
        <div className="etat-hors-ligne">
          <p className={`etat-${pwa.offline}`} role="status">
            {TEXTS[pwa.offline]}
          </p>
        </div>
      )}
    </>
  );
}
