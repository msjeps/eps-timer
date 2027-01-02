import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { unlockAudio } from '../../audio/player';
import { formatCountdown, formatElapsed } from '../../engine/format';
import type { EngineSnapshot } from '../../engine/sequenceEngine';
import { INTENSITY_LABELS, type Phase, type PhaseKind } from '../../engine/timeline';
import { fullscreenSupported, isFullscreen, isInstalled, onFullscreenChange, toggleFullscreen } from '../../platform/fullscreen';
import { FullscreenIcon } from '../components/FullscreenIcon';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { getActiveSession, setActiveSession, subscribeActiveSession, type SessionController } from '../../session/sessionController';
import { ConfirmModal } from '../components/Modal';
import { ScreenHelpModal } from '../components/ScreenHelp';
import { aidePause } from '../aides';
import { navigate } from '../router';
import { screenColor } from '../screenColors';
import { useEngineView } from '../useEngineView';
import { useFitText } from '../useFitText';
import { WakeNotice } from '../components/WakeNotice';
import { SuiviGrille } from '../components/SuiviGrille';
import { ToursGrille } from '../components/ToursGrille';
import { TempsMorts } from '../components/TempsMorts';
import { GrilleVma } from '../components/GrilleVma';
import { casesVma, effortAffiche } from '../../programs/grilleVma';
import { chargerClasse } from '../classeStore';
import { TECHNIQUE } from '../../session/timeouts';
import { useSuivi } from '../suiviStore';

/** Deux appuis plus rapprochés que ça sur « Suivant » ou « Recommencer » n’en font qu’un. */
const DOUBLE_TAP_MS = 500;

const KIND_LABEL: Record<PhaseKind, string> = {
  prepare: 'Préparation',
  work: 'Effort',
  station: 'Atelier',
  recover: 'Récupération',
  rest: 'Repos',
  transition: 'Transition',
  cooldown: 'Récupération finale',
};

/** Le gros temps : sous une minute, les secondes seules (deux chiffres beaucoup plus grands). */
function timeText(s: EngineSnapshot): string {
  if (s.phase?.countUp) return formatElapsed(s.phaseElapsedMs);
  const seconds = Math.ceil(s.phaseRemainingMs / 1000);
  return seconds < 60 ? String(Math.max(0, seconds)) : formatCountdown(s.phaseRemainingMs);
}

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
  const tracks = useSyncExternalStore(session.subscribeTracks, session.trackState);
  const waiting = useSyncExternalStore(session.subscribeTracks, () => session.isWaiting());
  const timeout = useSyncExternalStore(session.subscribeTimeout, session.getTimeout);
  // Plein écran : plus aucun bouton, temps encore plus grand (vidéoprojecteur, tablette posée).
  const [bigScreen, setBigScreen] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [aide, setAide] = useState(false);
  const [soundOn, setSoundOn] = useState(() => readJson<boolean>(KEYS.soundOn) !== false);
  const [banner, setBanner] = useState<string | null>(null);
  const [classe] = useState(chargerClasse);
  const [, refreshCounter] = useState(0);
  const lastTap = useRef(0);
  const lastJump = useRef(0);
  const { actif: suiviActif, passations, compterTours } = useSuivi();
  // « Suivant » / « Recommencer » en attente de confirmation.
  const [confirmJump, setConfirmJump] = useState<'skip' | 'restart' | null>(null);

  // Si le navigateur quitte le plein écran (bouton retour, Échap), les commandes reviennent.
  useEffect(() => onFullscreenChange(() => {
    if (!isFullscreen()) setBigScreen(false);
  }), []);

  const enterBigScreen = () => {
    setBigScreen(true);
    if (fullscreenSupported() && !isFullscreen()) void toggleFullscreen();
  };
  const exitBigScreen = () => {
    setBigScreen(false);
    if (isFullscreen()) void toggleFullscreen();
  };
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
    if (session.getTimeout() || s.status === 'paused') session.resume();
    else if (s.status === 'preparing' || s.status === 'running') session.pause();
  };
  const doJump = (kind: 'skip' | 'restart') => {
    unlockAudio();
    if (kind === 'skip') session.skip();
    else session.restartGroup();
  };
  // Un saut fausse un test (bande-son recalée) ou efface un score : on demande confirmation.
  const jump = (kind: 'skip' | 'restart') => {
    const now = Date.now();
    if (now - lastJump.current < DOUBLE_TAP_MS) return;
    // Allure imposée : rien à sauter ni à refaire, sauf la consigne.
    if (session.engine.getTimeline().fixedPace && !(kind === 'skip' && session.engine.getSnapshot().phase?.label === 'Consigne')) return;
    lastJump.current = now;
    const tl = session.engine.getTimeline();
    const current = session.engine.getSnapshot().phase;
    const isTest = (tl.tracks?.length ?? 0) > 0 || tl.labels?.group === 'Test';
    const losesScore = kind === 'restart' && tl.counter !== undefined && session.getCount(current?.position.cycle ?? 0) > 0;
    if ((isTest && current?.kind !== 'prepare') || losesScore) setConfirmJump(kind);
    else doJump(kind);
  };
  const skip = () => jump('skip');
  const restart = () => jump('restart');
  const startSilent = () => {
    unlockAudio();
    session.run();
  };
  const retry = () => {
    unlockAudio();
    session.start();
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

  // Raccourcis clavier : espace = pause/reprise, flèche droite = suivant, Échap = quitter le plein écran.
  const keyRef = useRef({ togglePause, skip, exitBigScreen });
  keyRef.current = { togglePause, skip, exitBigScreen };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Fenêtre ouverte : le clavier sert à la fenêtre, pas à la séance derrière.
      if (document.querySelector('.modale-fond')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        keyRef.current.togglePause();
      } else if (e.key === 'ArrowRight' && !e.repeat) {
        keyRef.current.skip();
      } else if (e.key === 'Escape') {
        keyRef.current.exitBigScreen();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Plein écran : deux touchers rapprochés n'importe où font revenir les commandes.
  const onPointerUp = (e: React.PointerEvent) => {
    if (!bigScreen) return;
    // Toucher une case « Temps mort » ne compte pas pour sortir du plein écran.
    if ((e.target as HTMLElement).closest('.temps-morts')) return;
    const now = Date.now();
    if (now - lastTap.current < 450) {
      exitBigScreen();
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  // Pendant un temps mort, le gros chiffre est celui du temps mort.
  const timeoutText = timeout ? (timeout.remainingSec < 60 ? String(timeout.remainingSec) : formatCountdown(timeout.remainingSec * 1000)) : null;
  // Longueur du gros temps, calculée ici : les hooks précèdent tout retour anticipé.
  const fitTime = useFitText((timeoutText ?? timeText(s)).length);

  if (waiting) {
    return (
      <div className="seance seance-attente" style={{ backgroundColor: 'var(--couleur-seance)' }}>
        <div className="seance-attente-bloc" role="status">
          {tracks === 'echec' ? (
            <>
              <h2>Bande-son introuvable</h2>
              <p>Le chronomètre n’est pas parti. Connectez l’appareil au Wi-Fi puis réessayez, ou lancez sans les bips.</p>
              <button type="button" className="bouton bouton-primaire" onClick={retry}>
                Réessayer
              </button>
              <button type="button" className="bouton bouton-ghost" onClick={startSilent}>
                Lancer sans son
              </button>
            </>
          ) : (
            <h2>Chargement de la bande-son…</h2>
          )}
          <button type="button" className="bouton bouton-ghost" onClick={stop}>
            Annuler
          </button>
        </div>
      </div>
    );
  }

  const trackMessage =
    tracks === 'echec' ? 'Bande-son introuvable : aucun bip.' : tracks === 'bloquee' && soundOn ? 'Son bloqué : touchez l’écran.' : null;
  const completed = s.status === 'completed';
  const phase: Phase | null = s.phase;
  // Le fond prend la couleur de la phase (bleu préparation, orange effort, vert récupération…) : lisible de loin.
  const phaseColor = phase ? screenColor(phase.color) : 'var(--couleur-seance)';
  const kindLabel = phase ? (phase.kindLabel ?? KIND_LABEL[phase.kind]) : '';
  // Le match est bien en pause pendant un temps mort, mais l'écran montre le temps mort.
  const paused = s.status === 'paused' && !timeout;
  const rules = session.engine.getTimeline().tempsMorts;
  const technique = timeout?.team === TECHNIQUE;
  // Sous le badge : le nom de l'équipe, ou le repère du temps mort technique.
  const equipe = !timeout || !rules ? '' : timeout.team === TECHNIQUE ? (rules.technique?.repere ?? '') : rules.equipes[timeout.team];
  // En pause, le fond devient presque noir : visible de loin, même sans lire.
  const background = completed ? 'var(--couleur-fin)' : timeout ? `var(--couleur-equipe-${timeout.team + 1})` : paused ? 'var(--couleur-seance)' : phaseColor;
  const bigTime = timeoutText ?? timeText(s);
  const timeline = session.engine.getTimeline();
  const fixedPace = timeline.fixedPace === true;
  // Tests à paliers et fitness : temps depuis le signal de départ, préparation non comprise.
  const paliers = timeline.labels?.group === 'Palier';
  const totalElapsedMs =
    paliers || timeline.showElapsed
      ? Math.max(0, s.totalElapsedMs - timeline.phases.reduce((t, p) => t + (p.kind === 'prepare' ? p.durationMs : 0), 0))
      : null;
  const labels = timeline.labels ?? { group: 'Cycle', item: 'Répétition' };
  // Compteur (AMRAP) : un score par bloc, poussé pendant l'effort.
  const counter = timeline.counter;
  // « la série » seulement quand il y en a plusieurs.
  const restartWhat = labels.restart ?? ((phase?.position.cycleCount ?? 0) > 1 ? 'la série' : '');
  const restartLabel = restartWhat === '' ? 'Recommencer' : `Recommencer ${restartWhat}`;
  const block = phase?.position.cycle ?? 0;
  const suivi = timeline.suivi !== undefined && suiviActif;
  const passation = suivi ? passations.find((p) => p.id === session.debut) : undefined;
  const releves = passation ? Object.keys(passation.arrets).length : 0;
  const tousReleves = passation !== undefined && releves === passation.noms.length;
  const ouResultats = 'à voir et à exporter sur l’écran du test, en bas, sous « Suivi du ou des coureurs »';
  const testTours = compterTours ? timeline.tours : undefined;
  const counting = counter !== undefined && phase !== null && phase.kind === 'work' && block > 0;
  // Fractionné par VMA : l’effort en cours ou à venir, et ses valeurs pour chaque VMA de la classe.
  const effort = completed || classe.lignes.length === 0 ? null : effortAffiche(timeline.phases, s.index);
  const grille = effort ? casesVma(effort, classe) : null;
  const addRound = (delta: number, target = block) => {
    session.addToCounter(target, delta);
    refreshCounter((n) => n + 1);
  };

  return (
    <div className={`seance${bigScreen ? ' grand-ecran' : ''}${counting ? ' avec-compteur' : ''}${suivi || testTours ? ' avec-suivi' : ''}${grille ? ' avec-vma' : ''}`} style={{ backgroundColor: background }} onPointerUp={onPointerUp}>
      <div className="seance-haut">
        <div>
          {!completed && phase && (
            <>
              <div className={`badge-phase${paused ? ' en-pause' : ''}`}>{timeout ? (technique ? 'Temps mort technique' : 'Temps mort') : paused ? 'Pause' : kindLabel}</div>
              {timeout && <div className="seance-nom-phase">{equipe}</div>}
              {!timeout && (paused || phase.label !== kindLabel) && (
                <div className="seance-nom-phase">{paused && phase.label !== kindLabel ? `${kindLabel} · ${phase.label}` : phase.label}</div>
              )}
              {phase.note && <div className="seance-note">{phase.note}</div>}
              {phase.intensity && <div className="seance-intensite">Intensité : {INTENSITY_LABELS[phase.intensity].toLowerCase()}</div>}
              {phase.pctVma !== undefined && (
                <div className="seance-intensite">
                  {phase.distanceM !== undefined ? `${phase.distanceM} m à ` : ''}
                  {phase.pctVma} % de la VMA
                </div>
              )}
            </>
          )}
        </div>
        {!completed && (
        <div className="seance-outils">
          <button type="button" className="bouton" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn}>
            {soundOn ? 'Son : actif' : 'Son : inactif'}
          </button>
          <button type="button" className="bouton bouton-avec-icone" onClick={enterBigScreen}>
            <FullscreenIcon />
            <span>Plein écran</span>
          </button>
          {paused && (
            <button type="button" className="bouton" aria-label="Aide de cet écran" onClick={() => setAide(true)}>
              ?
            </button>
          )}
        </div>
        )}
      </div>

      {/* Lecteurs d'écran : la phase est annoncée à chaque changement, pas chaque seconde. */}
      <div className="lecteur-seul" role="status">
        {completed ? 'Terminé' : timeout ? `${technique ? 'Temps mort technique' : 'Temps mort'} ${equipe}` : paused ? 'Pause' : phase ? (phase.label === kindLabel ? kindLabel : `${kindLabel} : ${phase.label}`) : ''}
      </div>

      <div className="seance-centre">
        {completed ? (
          <div className="seance-fin">
            <h2 className="seance-termine">Terminé</h2>
            {counter && session.counts.length > 0 && (
              <ul className="seance-scores" aria-label="Scores">
                {session.counts.map((n, i) => (
                  <li key={i}>
                    <button type="button" className="bouton bouton-ghost" aria-label={`Retirer un ${counter.unit} au bloc ${i + 1}`} onClick={() => addRound(-1, i + 1)}>
                      {'−1'}
                    </button>
                    <span>
                      {timeline.labels?.group ?? 'Bloc'} {i + 1} : <strong className="chiffres">{n}</strong> {counter.unit}
                      {n > 1 ? 's' : ''}
                    </span>
                    <button type="button" className="bouton bouton-ghost" aria-label={`Ajouter un ${counter.unit} au bloc ${i + 1}`} onClick={() => addRound(1, i + 1)}>
                      {'+1'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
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
            <div className="seance-zone-temps" ref={fitTime}>
              <div className="seance-temps chiffres" aria-live="off">
                {bigTime}
              </div>
            </div>
            {grille && <GrilleVma cases={grille} ecouleS={phase?.kind === 'work' && phase.distanceM !== undefined ? s.phaseElapsedMs / 1000 : null} />}
            {rules && phase?.kind === 'work' && (
              <TempsMorts
                rules={rules}
                book={session.timeouts}
                period={phase.position.rep}
                active={timeout}
                onStart={(team) => {
                  unlockAudio();
                  session.startTimeout(team);
                }}
              />
            )}
            <div className="seance-infos">
              {timeout && (
                <div>
                  <small>Jeu : reste</small>
                  <span className="chiffres">{formatCountdown(s.phaseRemainingMs)}</span>
                </div>
              )}
              <div>
                <small>{phase?.countUp ? 'Temps restant' : !paliers ? 'Temps écoulé' : 'Écoulé (palier)'}</small>
                <span className="chiffres">{phase?.countUp ? formatCountdown(s.phaseRemainingMs) : formatElapsed(s.phaseElapsedMs)}</span>
              </div>
              {phase && phase.position.cycle > 0 && phase.position.cycleCount > 1 && (
                <div>
                  <small>{labels.group}</small>
                  <span className="chiffres">
                    {phase.position.cycle} / {phase.position.cycleCount}
                  </span>
                </div>
              )}
              {phase && phase.position.rep > 0 && phase.position.repCount > 1 && (
                <div>
                  <small>{labels.item}</small>
                  <span className="chiffres">
                    {phase.position.rep} / {phase.position.repCount}
                  </span>
                </div>
              )}
              {counting && (
                <div>
                  <small>{counter?.label}</small>
                  <span className="chiffres">{session.getCount(block)}</span>
                </div>
              )}
              {totalElapsedMs !== null && (
                <div>
                  <small>Total écoulé</small>
                  <span className="chiffres">{formatElapsed(totalElapsedMs)}</span>
                </div>
              )}
              <div>
                <small>Total restant</small>
                <span className="chiffres">{formatCountdown(s.totalRemainingMs)}</span>
              </div>
            </div>
            {counting && (
              <div className="seance-compteur">
                <button type="button" className="bouton bouton-ghost" aria-label={`Retirer un ${counter?.unit}`} onClick={() => addRound(-1)}>
                  {'−1'}
                </button>
                <button type="button" className="bouton bouton-primaire seance-compteur-plus" onClick={() => addRound(1)}>
                  {`+1 ${counter?.unit}`}
                </button>
              </div>
            )}
            <div className="seance-suivante">
              {s.nextPhase ? `Ensuite : ${s.nextPhase.label} (${formatCountdown(s.nextPhase.durationMs)})` : 'Dernière phase'}
            </div>
          </>
        )}
      </div>

      {suivi && <SuiviGrille session={session} />}
      {testTours && <ToursGrille session={session} test={testTours} son={soundOn} />}

      <div className="seance-alertes">
        {tousReleves && (
          <div className="seance-bandeau" role="status">
            Tous les coureurs sont relevés. Résultats {ouResultats}
            {completed ? '.' : ' : touchez « Arrêter ».'}
          </div>
        )}
        {banner && !completed && <div className="seance-bandeau">{banner}</div>}
        {trackMessage && !completed && (
          <div className="seance-bandeau" role="alert">
            {trackMessage}
          </div>
        )}
        {!completed && <WakeNotice />}
        {bigScreen && <div className="seance-aide-grand-ecran">Toucher deux fois l’écran pour afficher les commandes</div>}
      </div>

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
        timeout ? (
        <div className="seance-commandes trois">
          <button type="button" className="bouton bouton-primaire commande-principale" onClick={togglePause}>
            Reprendre le jeu
          </button>
          <button type="button" className="bouton bouton-ghost" onClick={() => session.cancelTimeout()}>
            Annuler le temps mort
          </button>
          <button type="button" className="bouton bouton-danger" onClick={() => setConfirmStop(true)}>
            Arrêter
          </button>
        </div>
        ) : (
        <div className={`seance-commandes${fixedPace ? (phase?.label === 'Consigne' ? ' trois' : ' deux') : ''}`}>
          <button type="button" className="bouton bouton-primaire commande-principale" onClick={togglePause}>
            {paused ? 'Reprendre' : 'Pause'}
          </button>
          {(!fixedPace || phase?.label === 'Consigne') && (
            <button type="button" className="bouton bouton-ghost" onClick={skip}>
              {phase?.label === 'Consigne' ? 'Passer la consigne' : 'Suivant'}
            </button>
          )}
          {!fixedPace && (
            <button type="button" className="bouton bouton-ghost" onClick={restart}>
              {restartLabel}
            </button>
          )}
          <button type="button" className="bouton bouton-danger" onClick={() => setConfirmStop(true)}>
            Arrêter
          </button>
        </div>
        )
      )}

      {bigScreen && !fullscreenSupported() && !isInstalled() && (
        <div className="seance-astuce">Pour masquer la barre d’adresse : Partager, puis « Sur l’écran d’accueil », et ouvrez EPS TIMER depuis son icône.</div>
      )}

      {confirmJump && !completed && (
        <ConfirmModal
          title={confirmJump === 'skip' ? 'Passer à la phase suivante ?' : `${restartLabel} ?`}
          confirmLabel={confirmJump === 'skip' ? 'Passer' : 'Recommencer'}
          cancelLabel="Continuer"
          danger
          onCancel={() => setConfirmJump(null)}
          onConfirm={() => {
            doJump(confirmJump);
            setConfirmJump(null);
          }}
        >
          <p>{counter ? 'Le score de ce bloc repart de zéro.' : 'Le déroulement du test sera modifié pour tout le groupe.'}</p>
        </ConfirmModal>
      )}

      {aide && paused && <ScreenHelpModal titre="séance en pause" lignes={aidePause(fixedPace, suivi)} onClose={() => setAide(false)} />}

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
          {releves > 0 && (
            <p>
              <strong>
                {tousReleves ? 'Tous les temps sont' : 'Les temps relevés sont'} {ouResultats}.
              </strong>
            </p>
          )}
        </ConfirmModal>
      )}
    </div>
  );
}
