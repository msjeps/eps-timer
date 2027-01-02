import { TuileTitre } from '../components/TuileTitre';
import { useState, useSyncExternalStore } from 'react';
import { getActiveSession, subscribeActiveSession } from '../../session/sessionController';
import { Footer } from '../components/Footer';
import { GearIcon } from '../components/GearIcon';
import { HelpModal } from '../components/HelpModal';
import { ModeIcon } from '../components/ModeIcon';
import { OfflinePanel } from '../components/OfflinePanel';
import { SettingsModal } from '../components/SettingsModal';
import { navigate } from '../router';
import { noterOrigine, RUBRIQUES } from '../rubriques';
import { APP_VERSION } from '../version';
import { groupStopwatch, stopwatch } from '../stopwatches';

interface HomeScreenProps {
  theme: 'sombre' | 'clair';
  onToggleTheme: () => void;
}

export function HomeScreen({ theme, onToggleTheme }: HomeScreenProps) {
  const session = useSyncExternalStore(subscribeActiveSession, getActiveSession);
  const sessionLive = session?.isLive() === true;
  const seulEnMarche = useSyncExternalStore(stopwatch.subscribe, stopwatch.getSnapshot).status === 'running';
  const groupeEnMarche = useSyncExternalStore(groupStopwatch.subscribe, groupStopwatch.getSnapshot).status === 'running';
  const stopwatchRunning = seulEnMarche || groupeEnMarche;
  const [help, setHelp] = useState(false);
  const [settings, setSettings] = useState(false);

  return (
    <div className="page">
      <div className="en-tete">
        <h1>EPS TIMER</h1>
        <p>Version {APP_VERSION}</p>
        <button type="button" className="bouton bouton-discret bouton-icone bouton-reglages" aria-label="Réglages" onClick={() => setSettings(true)}>
          <GearIcon />
        </button>
      </div>

      {sessionLive && session && (
        <div className="section section-effort">
          <h2 className="titre-carte"><TuileTitre t="Séance en cours" />Séance en cours : {session.meta.title}</h2>
          <button type="button" className="bouton bouton-primaire" onClick={() => navigate('#/seance')}>
            Revenir à la séance
          </button>
        </div>
      )}

      <div className="grille-modes grille-accueil">
        {RUBRIQUES.map((m) => (
          <button
            key={m.title}
            type="button"
            className={`carte-mode carte-mode-${m.couleur}`}
            onClick={() => {
              noterOrigine(m.route, '#/');
              navigate(m.route);
            }}
          >
            <span className="carte-mode-tuile">
              <ModeIcon name={m.icone} />
            </span>
            <strong>{m.title}</strong>
            <span className="carte-mode-texte">{m.soon ? 'Bientôt. ' : ''}{m.text}</span>
          </button>
        ))}
      </div>

      <OfflinePanel sessionLive={sessionLive} stopwatchRunning={stopwatchRunning} />

      <Footer />
      {settings && (
        <SettingsModal
          theme={theme}
          onToggleTheme={onToggleTheme}
          onHelp={() => {
            setSettings(false);
            setHelp(true);
          }}
          onClose={() => setSettings(false)}
        />
      )}
      {help && <HelpModal onClose={() => setHelp(false)} />}
    </div>
  );
}
