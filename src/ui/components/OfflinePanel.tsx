import { TuileTitre } from './TuileTitre';
import { useEffect, useSyncExternalStore } from 'react';
import { isAppleTouch } from '../../platform/device';
import { isInstalled } from '../../platform/fullscreen';
import { applyUpdate, getPwaView, subscribePwa, verifyOffline, type OfflineState, type Progress } from '../../pwa/offline';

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
        </div>
      )}

      {apple && !installed && (
        <div className="section section-alerte installation-apple">
          <h2 className="titre-carte"><TuileTitre t="Installer sur iPhone ou iPad" icone="installer" couleur="chrono" />Installer sur iPhone ou iPad</h2>
          <p>Sans installation, Safari peut effacer vos programmes si vous ne revenez pas pendant 7 jours : exportez-les (« Mes programmes » → « Exporter tout »).</p>
          <ol>
            <li>Partager, puis « Sur l’écran d’accueil ».</li>
            <li>Ouvrez l’icône une première fois en Wi-Fi et attendez « Prête à fonctionner hors connexion ».</li>
            <li>Vos programmes ne suivent pas tout seuls : importez dans l’icône le fichier exporté.</li>
          </ol>
        </div>
      )}
    </>
  );
}
