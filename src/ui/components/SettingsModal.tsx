import { useEffect, useRef, useSyncExternalStore } from 'react';
import { checkForUpdate, getPwaView, installApp, subscribePwa } from '../../pwa/offline';
import { navigate } from '../router';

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
          <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/programmes')}>
            Mes programmes
          </button>
          <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/bibliotheque')}>
            Bibliothèque
          </button>
          <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/sons')}>
            Réglages sonores
          </button>
          <button type="button" className="bouton bouton-secondaire" onClick={onHelp}>
            Aide
          </button>
          <button type="button" className="bouton bouton-secondaire" onClick={onToggleTheme}>
            {theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre'}
          </button>
          {pwa.canInstall && (
            <button type="button" className="bouton bouton-secondaire" onClick={() => void installApp()}>
              Installer l’application
            </button>
          )}
          {pwa.offline !== 'indisponible' && !pwa.updateReady && (
            <button type="button" className="bouton bouton-secondaire" disabled={pwa.check === 'recherche'} onClick={() => void checkForUpdate()}>
              {pwa.check === 'recherche' ? 'Recherche…' : 'Rechercher une mise à jour'}
            </button>
          )}
          <p role="status">
            {pwa.check === 'a-jour' && 'L’appli est à jour.'}
            {pwa.check === 'echec' && 'Recherche impossible : pas de connexion.'}
            {pwa.updateReady && 'Nouvelle version prête : fermez ce menu pour l’installer.'}
          </p>
        </div>
      </div>
    </div>
  );
}
