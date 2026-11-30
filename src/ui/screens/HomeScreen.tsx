import { useState, useSyncExternalStore } from 'react';
import { getActiveSession, subscribeActiveSession } from '../../session/sessionController';
import { Footer } from '../components/Footer';
import { HelpModal } from '../components/HelpModal';
import { OfflinePanel } from '../components/OfflinePanel';
import { navigate } from '../router';
import { APP_VERSION } from '../version';

interface ModeCard {
  title: string;
  text: string;
  route?: string;
  color: string;
}

const MODES: ModeCard[] = [
  { title: 'Chronomètre', text: 'Temps écoulé, tours, meilleur tour.', route: '#/chrono', color: 'var(--couleur-mode-chrono)' },
  { title: 'Minuteur', text: 'Compte à rebours, préparation, répétitions.', route: '#/minuteur', color: 'var(--couleur-mode-minuteur)' },
  { title: 'Tabata', text: 'Effort / récupération, répétitions et séries.', route: '#/tabata', color: 'var(--couleur-mode-tabata)' },
  { title: 'Fractionné', text: 'Cycles répétés ou cycles différents.', route: '#/fractionne', color: 'var(--couleur-mode-fractionne)' },
  { title: 'HIIT / Circuit', text: 'Ateliers nommés, tours, récupérations.', route: '#/hiit', color: 'var(--couleur-mode-hiit)' },
  { title: 'Enchaînement libre', text: 'Étapes libres : effort, repos, transition…', route: '#/libre', color: 'var(--couleur-mode-libre)' },
];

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
        {MODES.map((m) => (
          <button
            key={m.title}
            type="button"
            className="carte-mode"
            style={{ borderLeftColor: m.color }}
            disabled={!m.route}
            onClick={() => m.route && navigate(m.route)}
          >
            <strong>{m.title}</strong>
            <span>{m.text}</span>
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
