import { useState, useSyncExternalStore } from 'react';
import { getActiveSession, subscribeActiveSession } from '../../session/sessionController';
import { Footer } from '../components/Footer';
import { HelpModal } from '../components/HelpModal';
import { ModeIcon } from '../components/ModeIcon';
import { OfflinePanel } from '../components/OfflinePanel';
import { navigate } from '../router';
import { RUBRIQUES } from '../rubriques';
import { APP_VERSION } from '../version';

interface HomeScreenProps {
  theme: 'sombre' | 'clair';
  onToggleTheme: () => void;
}

export function HomeScreen({ theme, onToggleTheme }: HomeScreenProps) {
  const session = useSyncExternalStore(subscribeActiveSession, getActiveSession);
  const sessionLive = session !== null && session.engine.getStatus() !== 'idle';
  const [help, setHelp] = useState(false);

  return (
    <div className="page">
      <div className="en-tete">
        <h1>EPS TIMER</h1>
        <p>Version {APP_VERSION}</p>
      </div>

      {sessionLive && session && (
        <div className="section section-effort">
          <h2>Séance en cours : {session.meta.title}</h2>
          <button type="button" className="bouton bouton-primaire" onClick={() => navigate('#/seance')}>
            Revenir à la séance
          </button>
        </div>
      )}

      <div className="grille-modes">
        {RUBRIQUES.map((m) => (
          <button
            key={m.title}
            type="button"
            className={`carte-mode carte-mode-${m.couleur}`}
            onClick={() => navigate(m.route)}
          >
            <span className="carte-mode-tuile">
              <ModeIcon name={m.icone} />
            </span>
            <strong>{m.title}</strong>
            <span className="carte-mode-texte">{m.soon ? 'Bientôt. ' : ''}{m.text}</span>
          </button>
        ))}
      </div>

      <div className="grille-acces">
        <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/programmes')}>
          Mes programmes
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/bibliotheque')}>
          Bibliothèque
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/sons')}>
          Réglages sonores
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={() => setHelp(true)}>
          Aide
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={onToggleTheme}>
          {theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        </button>
      </div>

      <OfflinePanel sessionLive={sessionLive} />

      <Footer />
      {help && <HelpModal onClose={() => setHelp(false)} />}
    </div>
  );
}
