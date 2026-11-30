import { useSyncExternalStore } from 'react';
import { applyUpdate, checkForUpdate, getPwaView, installApp, subscribePwa, type OfflineState } from '../../pwa/offline';

const TEXTS: Record<Exclude<OfflineState, 'indisponible'>, string> = {
  preparation: 'Hors connexion : préparation en cours, restez connecté au Wi-Fi.',
  prete: 'Prête à fonctionner hors connexion.',
  incomplete: 'Pas prête hors connexion : connectez la tablette au Wi-Fi et gardez cette page ouverte.',
};

/**
 * Accueil : nouvelle version, état hors connexion, installation. Pendant une
 * séance, la mise à jour est bloquée (elle recharge l'appli).
 */
export function OfflinePanel({ sessionLive }: { sessionLive: boolean }) {
  const pwa = useSyncExternalStore(subscribePwa, getPwaView);

  return (
    <>
      {pwa.updateReady && (
        <div className="section section-effort bandeau-maj" role="status">
          <h2>Nouvelle version prête</h2>
          <p>{sessionLive ? 'Terminez la séance en cours avant de mettre à jour.' : 'Vos programmes et réglages sont conservés.'}</p>
          <button type="button" className="bouton bouton-primaire" disabled={sessionLive} onClick={applyUpdate}>
            Mettre à jour
          </button>
        </div>
      )}

      {(pwa.offline !== 'indisponible' || pwa.canInstall) && (
        <div className="etat-hors-ligne">
          {pwa.offline !== 'indisponible' && (
            <p className={`etat-${pwa.offline}`} role="status">
              {TEXTS[pwa.offline]}
              {pwa.check === 'a-jour' && ' L’appli est à jour.'}
              {pwa.check === 'echec' && ' Recherche impossible : pas de connexion.'}
            </p>
          )}
          <div className="grille-acces">
            {pwa.canInstall && (
              <button type="button" className="bouton bouton-primaire" onClick={() => void installApp()}>
                Installer l’application
              </button>
            )}
            {pwa.offline !== 'indisponible' && !pwa.updateReady && (
              <button type="button" className="bouton bouton-discret" disabled={pwa.check === 'recherche'} onClick={() => void checkForUpdate()}>
                {pwa.check === 'recherche' ? 'Recherche…' : 'Rechercher une mise à jour'}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
