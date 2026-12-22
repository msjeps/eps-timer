import { useEffect, useRef, useSyncExternalStore } from 'react';
import { checkForUpdate, getPwaView, installApp, subscribePwa } from '../../pwa/offline';
import { navigate } from '../router';
import { MenuIcon } from './MenuIcon';

interface SettingsModalProps {
  theme: 'sombre' | 'clair';
  onToggleTheme: () => void;
  onHelp: () => void;
  onClose: () => void;
}

/** Menu de la roue crantée : programmes, sons, aide, thème et mise à jour. */
export function SettingsModal({ theme, onToggleTheme, onHelp, onClose }: SettingsModalProps) {
  const pwa = useSyncExternalStore(subscribePwa, getPwaView);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modale-fond" role="presentation" onClick={onClose}>
      <div className="modale modale-liste" role="dialog" aria-modal="true" aria-labelledby="reglages-titre" onClick={(e) => e.stopPropagation()}>
        <div className="modale-entete">
          <h2 id="reglages-titre">Réglages</h2>
          <button ref={closeRef} type="button" className="bouton bouton-discret bouton-icone" aria-label="Fermer" onClick={onClose}>
            {'×'}
          </button>
        </div>
        <div className="menu-reglages">
          <button type="button" className="ligne-menu" onClick={() => navigate('#/programmes')}>
            <MenuIcon name="programmes" />
            <span>Mes programmes</span>
          </button>
          <button type="button" className="ligne-menu" onClick={() => navigate('#/bibliotheque')}>
            <MenuIcon name="bibliotheque" />
            <span>Bibliothèque</span>
          </button>
          <button type="button" className="ligne-menu" onClick={() => navigate('#/sons')}>
            <MenuIcon name="sons" />
            <span>Réglages sonores</span>
          </button>
          <button type="button" className="ligne-menu" onClick={onHelp}>
            <MenuIcon name="aide" />
            <span>Aide</span>
          </button>
          <button type="button" className="ligne-menu" onClick={onToggleTheme}>
            <MenuIcon name={theme === 'sombre' ? 'clair' : 'sombre'} />
            <span>{theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre'}</span>
          </button>
          {pwa.canInstall && (
            <button type="button" className="ligne-menu" onClick={() => void installApp()}>
              <MenuIcon name="installer" />
              <span>Installer l’application</span>
            </button>
          )}
          {pwa.offline !== 'indisponible' && !pwa.updateReady && (
            <button type="button" className="ligne-menu" disabled={pwa.check === 'recherche'} onClick={() => void checkForUpdate()}>
              <MenuIcon name="maj" />
              <span>{pwa.check === 'recherche' ? 'Recherche…' : 'Rechercher une mise à jour'}</span>
            </button>
          )}
          <p role="status">
            {pwa.check === 'a-jour' && 'L’appli est à jour.'}
            {pwa.check === 'echec' && 'Recherche impossible : pas de connexion.'}
                {pwa.check === 'telechargement' && 'Nouvelle version trouvée : téléchargement en cours, restez en Wi-Fi.'}
                {pwa.check === 'echec-telechargement' && 'Le téléchargement a échoué. Réessayez avec une meilleure connexion.'}
            {pwa.updateReady && 'Nouvelle version prête : fermez ce menu pour l’installer.'}
          </p>
        </div>
      </div>
    </div>
  );
}
