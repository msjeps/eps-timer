import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { unlockAudio } from '../../audio/beeper';
import { formatCountdown, formatElapsed } from '../../engine/format';
import type { Phase, PhaseKind } from '../../engine/timeline';
import { fullscreenSupported, isFullscreen, onFullscreenChange, toggleFullscreen } from '../../platform/fullscreen';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { getActiveSession, setActiveSession, subscribeActiveSession, type SessionController } from '../../session/sessionController';
import { ConfirmModal } from '../components/Modal';
import { navigate } from '../router';
import { useEngineView } from '../useEngineView';

const KIND_LABEL: Record<PhaseKind, string> = {
  prepare: 'Préparation',
  work: 'Effort',
  station: 'Atelier',
  recover: 'Récupération',
  rest: 'Repos',
  transition: 'Transition',
  cooldown: 'Récupération finale',
};

export function SessionScreen() {
  const session = useSyncExternalStore(subscribeActiveSession, getActiveSession);
  // Arrivée sur l'écran sans séance (ex. adresse rechargée) : retour à l'accueil.
  // Seulement à l'ouverture : quand une séance se termine, c'est elle qui choisit où revenir.
  useEffect(() => {
    if (!getActiveSession()) navigate('#/');
  }, []);
  if (!session) return null;
  return <SessionView session={session} />;
}

function SessionView({ session }: { session: SessionController }) {
  const s = useEngineView(session.engine);
  const [students, setStudents] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [fullscreen, setFullscreen] = useState(isFullscreen());
  const [soundOn, setSoundOn] = useState(() => readJson<boolean>(KEYS.soundOn) !== false);
  const [banner, setBanner] = useState<string | null>(null);
  const lastTap = useRef(0);

  useEffect(() => onFullscreenChange(() => setFullscreen(isFullscreen())), []);
  useEffect(() => {
    session.setSound(soundOn);
    writeJson(KEYS.soundOn, soundOn);
  }, [session, soundOn]);

  // Bandeau après un rattrapage (appli en arrière-plan, reprise après fermeture).
  useEffect(() => {
    if (session.lastCatchUp > 0) {
      const n = session.lastCatchUp;
      session.lastCatchUp = 0;
      setBanner(`${n} phase${n > 1 ? 's' : ''} écoulée${n > 1 ? 's' : ''} pendant l’interruption.`);
      const t = setTimeout(() => setBanner(null), 6000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [session, s.index]);

  const togglePause = () => {
    unlockAudio();
    if (s.status === 'paused') session.resume();
    else if (s.status === 'preparing' || s.status === 'running') session.pause();
  };
  const skip = () => {
    unlockAudio();
    session.skip();
  };
  const restart = () => {
    unlockAudio();
    session.restartGroup();
  };
  const stop = () => {
    session.stop();
    setActiveSession(null);
    navigate(session.meta.returnTo);
  };
  const again = () => {
    unlockAudio();
    session.start();
  };
  const leave = () => {
    session.clearSaved();
    setActiveSession(null);
    navigate(session.meta.returnTo);
  };

  // Raccourcis clavier : espace = pause/reprise, flèche droite = suivant, Échap = quitter l'affichage élèves.
  const keyRef = useRef({ togglePause, skip });
  keyRef.current = { togglePause, skip };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        keyRef.current.togglePause();
      } else if (e.key === 'ArrowRight') {
        keyRef.current.skip();
      } else if (e.key === 'Escape') {
        setStudents(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Affichage élèves : deux touchers rapprochés n'importe où font revenir les commandes.
  const onPointerUp = () => {
    if (!students) return;
    const now = Date.now();
    if (now - lastTap.current < 450) {
      setStudents(false);
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  const completed = s.status === 'completed';
  const phase: Phase | null = s.phase;
  const background = completed ? 'var(--couleur-fin)' : (phase?.color ?? '#333');
  const kindLabel = phase ? KIND_LABEL[phase.kind] : '';
  const paused = s.status === 'paused';

  return (
    <div className={`seance${students ? ' eleves' : ''}`} style={{ backgroundColor: background }} onPointerUp={onPointerUp}>
      <div className="seance-haut">
        <div>
          {!completed && phase && (
            <>
              <div className="badge-phase">{paused ? `Pause · ${kindLabel}` : kindLabel}</div>
              {phase.label !== kindLabel && <div className="seance-nom-phase">{phase.label}</div>}
            </>
          )}
          {completed && <div className="badge-phase">Fin de séance</div>}
        </div>
        <div className="seance-outils">
          <button type="button" className="bouton" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn}>
            {soundOn ? 'Son : oui' : 'Son : non'}
          </button>
          {fullscreenSupported() && (
            <button type="button" className="bouton" onClick={() => void toggleFullscreen()}>
              {fullscreen ? 'Quitter plein écran' : 'Plein écran'}
            </button>
          )}
          <button type="button" className="bouton" onClick={() => setStudents(true)}>
            Affichage élèves
          </button>
        </div>
      </div>

      <div className="seance-centre">
        {completed ? (
          <div className="seance-fin">
            <h2>Séance terminée</h2>
            <div className="rangee-boutons">
              <button type="button" className="bouton bouton-primaire" onClick={again}>
                Recommencer
              </button>
              <button type="button" className="bouton bouton-secondaire" onClick={leave}>
                Terminer
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="seance-temps chiffres" aria-live="off">
              {formatCountdown(s.phaseRemainingMs)}
            </div>
            <div className="seance-infos">
              <div>
                <small>Temps écoulé</small>
                <span className="chiffres">{formatElapsed(s.phaseElapsedMs)}</span>
              </div>
              {phase && phase.position.cycle > 0 && phase.position.cycleCount > 1 && (
                <div>
                  <small>Cycle</small>
                  <span className="chiffres">
                    {phase.position.cycle} / {phase.position.cycleCount}
                  </span>
                </div>
              )}
              {phase && phase.position.rep > 0 && phase.position.repCount > 1 && (
                <div>
                  <small>{phase.kind === 'station' ? 'Atelier' : 'Répétition'}</small>
                  <span className="chiffres">
                    {phase.position.rep} / {phase.position.repCount}
                  </span>
                </div>
              )}
              <div>
                <small>Total restant</small>
                <span className="chiffres">{formatCountdown(s.totalRemainingMs)}</span>
              </div>
            </div>
            <div className="seance-suivante">
              {s.nextPhase ? `Ensuite : ${s.nextPhase.label} (${formatCountdown(s.nextPhase.durationMs)})` : 'Dernière phase'}
            </div>
          </>
        )}
      </div>

      {banner && !completed && <div className="seance-bandeau">{banner}</div>}

      {!completed && (
        <div
          className="barre-progression"
          role="progressbar"
          aria-label="Progression de la phase"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(s.phaseProgress * 100)}
        >
          <div key={`${s.runId}-${s.index}`} style={{ transform: `scaleX(${s.phaseProgress})`, transition: paused ? 'none' : undefined }} />
        </div>
      )}

      {!completed && (
        <div className="seance-commandes">
          <button type="button" className="bouton bouton-primaire commande-principale" onClick={togglePause}>
            {paused ? 'Reprendre' : 'Pause'}
          </button>
          <button type="button" className="bouton bouton-ghost" onClick={skip}>
            Suivant
          </button>
          <button type="button" className="bouton bouton-ghost" onClick={restart}>
            Recommencer la série
          </button>
          <button type="button" className="bouton bouton-danger" onClick={() => setConfirmStop(true)}>
            Arrêter
          </button>
        </div>
      )}

      {students && <div className="seance-aide-eleves">Toucher deux fois l’écran pour afficher les commandes</div>}

      {confirmStop && (
        <ConfirmModal
          title="Arrêter la séance ?"
          confirmLabel="Arrêter"
          cancelLabel="Continuer"
          danger
          onCancel={() => setConfirmStop(false)}
          onConfirm={() => {
            setConfirmStop(false);
            stop();
          }}
        >
          <p>Le chronométrage s’arrête définitivement. Les réglages du programme sont conservés.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
