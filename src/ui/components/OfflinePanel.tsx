import { TuileTitre } from './TuileTitre';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { isAppleTouch } from '../../platform/device';
import { isInstalled } from '../../platform/fullscreen';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { MenuIcon } from './MenuIcon';
import { applyUpdate, checkForUpdate, getPwaView, subscribePwa, verifyOffline, type OfflineState, type Progress } from '../../pwa/offline';

/** En dessous, le téléchargement est trop court pour mériter un affichage. */
const SHOW_PROGRESS_FROM = 500_000;

const megabytes = (bytes: number) => (bytes / 1_000_000).toFixed(bytes < 10_000_000 ? 1 : 0).replace('.', ',');

function Download({ progress, update }: { progress: Progress; update: boolean }) {
  return (
    <div className="telechargement">
      <p>
        {update ? 'Nouvelle version' : 'Téléchargement'} : {megabytes(progress.done)} sur {megabytes(progress.total)} Mo.{update ? ' Restez connecté au Wi-Fi.' : ''}
      </p>
      <progress value={progress.done} max={progress.total} aria-label="Téléchargement" />
    </div>
  );
}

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
  const apple = isAppleTouch();
  const installed = isInstalled();
  const [noticeClosed, setNoticeClosed] = useState(() => readJson<boolean>(KEYS.appleNoticeClosed) === true);
  const closeNotice = () => {
    writeJson(KEYS.appleNoticeClosed, true);
    setNoticeClosed(true);
  };
  // Chaque retour sur l'accueil recontrôle les fichiers : « Prête » doit être vrai.
  useEffect(() => {
    void verifyOffline();
  }, []);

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
          {pwa.progress && pwa.progress.total >= SHOW_PROGRESS_FROM && (
            <Download progress={pwa.progress} update={pwa.offline === 'prete'} />
          )}
          {apple && installed && pwa.offline !== 'prete' && (
            <p>Première ouverture de l’icône : faites-la en Wi-Fi et attendez « Prête à fonctionner hors connexion ».</p>
          )}
          {!pwa.updateReady && (
            <>
              <button type="button" className="bouton bouton-discret bouton-recherche-maj" disabled={pwa.check === 'recherche'} onClick={() => void checkForUpdate()}>
                {pwa.check === 'recherche' ? 'Recherche…' : 'Rechercher une mise à jour'}
              </button>
              <p role="status">
                {pwa.check === 'a-jour' && 'L’appli est à jour.'}
                {pwa.check === 'echec' && 'Recherche impossible : pas de connexion.'}
                {pwa.check === 'telechargement' && 'Nouvelle version trouvée : téléchargement en cours, restez en Wi-Fi.'}
                {pwa.check === 'echec-telechargement' && 'Le téléchargement a échoué. Réessayez avec une meilleure connexion.'}
              </p>
            </>
          )}
        </div>
      )}

      {apple && !installed && !noticeClosed && (
        <div className="section section-alerte installation-apple">
          <div className="installation-entete">
            <h2 className="titre-carte">
              <TuileTitre t="Installer sur iPhone ou iPad" icone="partager" couleur="chrono" />
              Installer sur iPhone ou iPad
            </h2>
            <button type="button" className="bouton bouton-discret bouton-icone" aria-label="Fermer l’encart d’installation" onClick={closeNotice}>
              {'×'}
            </button>
          </div>
          <p>Sans installation, vos programmes peuvent être effacés si vous ne revenez pas pendant 7 jours. Avec Safari comme avec Google Chrome, installez l’application sur l’écran d’accueil :</p>
          <ol>
            <li>
              Touchez « Partager »{' '}
              <span className="icone-partager">
                <MenuIcon name="partager" />
              </span>{' '}
              (parfois rangé dans « … »), puis « Sur l’écran d’accueil ».
            </li>
            <li>Ouvrez la nouvelle icône en Wi-Fi et attendez « Prête à fonctionner hors connexion ».</li>
            <li>
              Vous aviez déjà des programmes ? Dans le navigateur : Réglages → Mes programmes → « Exporter tout », et enregistrez le fichier. Puis dans la nouvelle icône : Réglages → Mes programmes → « Importer un fichier ».
            </li>
          </ol>
        </div>
      )}
    </>
  );
}
