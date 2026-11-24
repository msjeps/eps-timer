import { useSyncExternalStore } from 'react';
import { getActiveSession, subscribeActiveSession } from '../../session/sessionController';
import { Footer } from '../components/Footer';
import { navigate } from '../router';
import { APP_VERSION } from '../version';

interface ModeCard {
  title: string;
  text: string;
  route?: string;
  color: string;
}

const MODES: ModeCard[] = [
  { title: 'Chronomètre', text: 'Temps écoulé, tours, meilleur tour.', route: '#/chrono', color: '#2D6CDF' },
  { title: 'Minuteur', text: 'Compte à rebours, préparation, répétitions.', route: '#/minuteur', color: '#E8520A' },
  { title: 'Tabata', text: 'Effort / récupération, répétitions et séries.', color: '#E8520A' },
  { title: 'Fractionné', text: 'Cycles répétés ou cycles différents.', color: '#1E9E5A' },
  { title: 'HIIT / Circuit', text: 'Ateliers nommés, tours, récupérations.', color: '#8E5BD0' },
  { title: 'Enchaînement libre', text: 'Étapes libres : effort, repos, transition…', color: '#0E8F8F' },
];

interface HomeScreenProps {
  theme: 'sombre' | 'clair';
  onToggleTheme: () => void;
}

export function HomeScreen({ theme, onToggleTheme }: HomeScreenProps) {
  const session = useSyncExternalStore(subscribeActiveSession, getActiveSession);
  const sessionLive = session !== null && session.engine.getStatus() !== 'idle';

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
            {!m.route && <span className="bientot">Arrive en phase 3</span>}
          </button>
        ))}
      </div>

      <div className="grille-acces">
        <button type="button" className="bouton bouton-secondaire" disabled title="Arrive en phase 5">
          Mes programmes
        </button>
        <button type="button" className="bouton bouton-secondaire" disabled title="Arrive en phase 5">
          Bibliothèque
        </button>
        <button type="button" className="bouton bouton-secondaire" disabled title="Arrive en phase 4">
          Réglages sonores
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={onToggleTheme}>
          {theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        </button>
      </div>
      <p className="aide" style={{ textAlign: 'center' }}>
        Mes programmes et Bibliothèque arrivent en phase 5, les réglages sonores en phase 4.
      </p>

      <Footer />
    </div>
  );
}
