import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { systemClock } from '../../engine/clock';
import { formatStopwatch } from '../../engine/format';
import { Stopwatch } from '../../engine/stopwatch';
import { fullscreenSupported, toggleFullscreen } from '../../platform/fullscreen';
import { FullscreenIcon } from '../components/FullscreenIcon';
import { ConfirmModal } from '../components/Modal';
import { TopBar } from '../components/TopBar';

/** Un seul chronomètre pour l'appli : il continue si l'on quitte l'écran. */
const stopwatch = new Stopwatch(systemClock);

export function StopwatchScreen() {
  const snap = useSyncExternalStore(stopwatch.subscribe, stopwatch.getSnapshot);
  const timeRef = useRef<HTMLDivElement>(null);
  const lapRef = useRef<HTMLDivElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Le grand chiffre est mis à jour directement (sans React) à chaque image :
  // React ne redessine l'écran que lors d'une commande.
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const elapsed = stopwatch.elapsed();
      if (timeRef.current) timeRef.current.textContent = formatStopwatch(elapsed, 2);
      if (lapRef.current) {
        lapRef.current.textContent = `Tour en cours : ${formatStopwatch(elapsed - stopwatch.getSnapshot().currentLapStartMs, 1)}`;
      }
      if (stopwatch.getSnapshot().status === 'running') raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [snap.status, snap.laps]);

  // Raccourcis clavier (ordinateur + vidéoprojecteur) : espace = départ/pause, T = tour.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        mainAction();
      } else if (e.key === 't' || e.key === 'T') {
        stopwatch.lap();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const laps = [...snap.laps].reverse();

  return (
    <div className="page chrono-ecran">
      <TopBar
        title="Chronomètre"
        right={
          fullscreenSupported() ? (
            <button type="button" className="bouton bouton-discret bouton-icone" aria-label="Plein écran" onClick={() => void toggleFullscreen()}>
              <FullscreenIcon />
            </button>
          ) : null
        }
      />
      <div>
        <div ref={timeRef} className="chrono-temps chiffres" aria-live="off">
          {formatStopwatch(snap.elapsedMs, 2)}
        </div>
        <div ref={lapRef} className="chrono-tour-en-cours chiffres">
          Tour en cours : {formatStopwatch(snap.currentLapMs, 1)}
        </div>
        <div className="rangee-boutons">
          <button type="button" className="bouton bouton-primaire" style={{ minHeight: 72, fontSize: '1.3em' }} onClick={mainAction}>
            {snap.status === 'idle' ? 'Démarrer' : snap.status === 'running' ? 'Pause' : 'Reprendre'}
          </button>
          <button
            type="button"
            className="bouton bouton-secondaire"
            style={{ minHeight: 72, fontSize: '1.3em' }}
            disabled={snap.status !== 'running'}
            onClick={() => stopwatch.lap()}
          >
            Tour
          </button>
          <button
            type="button"
            className="bouton bouton-danger"
            style={{ minHeight: 72, fontSize: '1.3em' }}
            disabled={snap.status === 'idle'}
            onClick={() => (snap.laps.length > 0 ? setConfirmReset(true) : stopwatch.reset())}
          >
            Réinitialiser
          </button>
        </div>
        {snap.laps.length > 0 && (
          <div className="chrono-resume">
            <div>
              Dernier tour
              <strong className="chiffres">{snap.lastLap ? formatStopwatch(snap.lastLap.lapMs, 2) : '—'}</strong>
            </div>
            <div>
              Meilleur tour {snap.bestLap ? `(n° ${snap.bestLap.number})` : ''}
              <strong className="chiffres">{snap.bestLap ? formatStopwatch(snap.bestLap.lapMs, 2) : '—'}</strong>
            </div>
          </div>
        )}
      </div>
      <div>
        {snap.laps.length > 0 && (
          <>
            <div className="liste-tours entete-tours" aria-hidden="true">
              <span>Tour</span>
              <span>Temps du tour</span>
              <span>Temps total</span>
            </div>
            <ol className="liste-tours" aria-label="Temps intermédiaires">
              {laps.map((l) => (
                <li key={l.number} className={snap.bestLap?.number === l.number && snap.laps.length > 1 ? 'meilleur' : ''}>
                  <span>n° {l.number}</span>
                  <span>{formatStopwatch(l.lapMs, 2)}</span>
                  <span>{formatStopwatch(l.totalMs, 2)}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="bouton bouton-discret" style={{ marginTop: 12 }} onClick={() => stopwatch.clearLaps()}>
              Effacer les tours
            </button>
          </>
        )}
      </div>
      {confirmReset && (
        <ConfirmModal
          title="Réinitialiser le chronomètre ?"
          confirmLabel="Réinitialiser"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            stopwatch.reset();
            setConfirmReset(false);
          }}
        >
          <p>Le temps et les {snap.laps.length} tours enregistrés seront effacés.</p>
        </ConfirmModal>
      )}
    </div>
  );
}

function mainAction(): void {
  const s = stopwatch.getSnapshot().status;
  if (s === 'idle') stopwatch.start();
  else if (s === 'running') stopwatch.pause();
  else stopwatch.resume();
}
