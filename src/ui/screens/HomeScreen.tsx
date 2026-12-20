import { useState, useSyncExternalStore } from 'react';
import { getActiveSession, subscribeActiveSession } from '../../session/sessionController';
import { Footer } from '../components/Footer';
import { HelpModal } from '../components/HelpModal';
import { ModeIcon, type ModeIconName } from '../components/ModeIcon';
import { OfflinePanel } from '../components/OfflinePanel';
import { navigate } from '../router';
import { APP_VERSION } from '../version';

interface ModeCard {
  title: string;
  text: string;
  route: string;
  /** Icône et couleur du mode (classe `carte-mode-<id>` dans theme.css). */
  id: ModeIconName;
}

const MODES: ModeCard[] = [
  { title: 'Chronomètre', text: 'Temps écoulé, tours, meilleur tour.', route: '#/chrono', id: 'chrono' },
  { title: 'Minuteur', text: 'Compte à rebours, préparation, répétitions.', route: '#/minuteur', id: 'minuteur' },
  { title: 'Tabata', text: 'Effort / récupération, répétitions et séries.', route: '#/tabata', id: 'tabata' },
  { title: 'Fractionné', text: 'Séries répétées ou séries différentes, avec intensités.', route: '#/fractionne', id: 'fractionne' },
  { title: 'HIIT / Circuit', text: 'Ateliers nommés, tours, récupérations.', route: '#/hiit', id: 'hiit' },
  { title: 'EMOM', text: 'Un exercice à chaque minute, tout au long de la séance.', route: '#/emom', id: 'emom' },
  { title: 'AMRAP', text: 'Un maximum de tours dans le temps, avec compteur.', route: '#/amrap', id: 'amrap' },
  { title: 'Enchaînement libre', text: 'Étapes libres : effort, repos, transition…', route: '#/libre', id: 'libre' },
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
            className={`carte-mode carte-mode-${m.id}`}
            onClick={() => navigate(m.route)}
          >
            <span className="carte-mode-tuile">
              <ModeIcon name={m.id} />
            </span>
            <strong>{m.title}</strong>
            <span className="carte-mode-texte">{m.text}</span>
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
