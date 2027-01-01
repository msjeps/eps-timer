import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { formatStopwatch } from '../../engine/format';
import { lapsCsv, lapsXlsx } from '../../engine/lapsCsv';
import { XLSX_TYPE } from '../../engine/xlsx';
import { saveFile, saveTextFile } from '../../platform/files';
import { fullscreenSupported, toggleFullscreen } from '../../platform/fullscreen';
import { exportFileName } from '../../storage/exchange';
import { FullscreenIcon } from '../components/FullscreenIcon';
import { ConfirmModal } from '../components/Modal';
import { TopBar } from '../components/TopBar';
import { WakeNotice } from '../components/WakeNotice';
import { stopwatch } from '../stopwatches';

/** Durée pendant laquelle un « Stop » peut être annulé. */
const UNDO_STOP_MS = 10_000;

export function StopwatchScreen() {
  const snap = useSyncExternalStore(stopwatch.subscribe, stopwatch.getSnapshot);
  const timeRef = useRef<HTMLDivElement>(null);
  const lapRef = useRef<HTMLDivElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Pour le fichier exporté seulement : jamais enregistrés sur l'appareil.
  const [activity, setActivity] = useState('');
  const [who, setWho] = useState('');
  const stopped = snap.status === 'stopped';
  const [canUndo, setCanUndo] = useState(false);
  useEffect(() => {
    if (!canUndo) return undefined;
    const t = setTimeout(() => setCanUndo(false), UNDO_STOP_MS);
    return () => clearTimeout(t);
  }, [canUndo]);
  const undoable = stopped && canUndo;
  const active = snap.status === 'running' || snap.status === 'paused';

  const exportLaps = async (ext: 'xlsx' | 'csv') => {
    const now = new Date();
    const name = exportFileName(['Chronometre', activity, who].filter((t) => t.trim() !== '').join(' '), now, ext);
    try {
      const info = { date: now, activity, name: who };
      const r =
        ext === 'xlsx'
          ? await saveFile(name, lapsXlsx(snap.laps, stopwatch.elapsed(), info), XLSX_TYPE)
          : await saveTextFile(name, lapsCsv(snap.laps, stopwatch.elapsed(), info), 'text/csv;charset=utf-8');
      if (r !== 'annule') setMessage(`Fichier créé : ${name}`);
    } catch {
      setMessage('Export impossible sur cet appareil.');
    }
  };

  // Le grand chiffre est mis à jour directement (sans React) à chaque image :
  // React ne redessine l'écran que lors d'une commande.
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const elapsed = stopwatch.elapsed();
      if (timeRef.current) timeRef.current.textContent = formatStopwatch(elapsed, 2);
      if (lapRef.current) {
        const { status, currentLapStartMs } = stopwatch.getSnapshot();
        lapRef.current.textContent =
          status === 'stopped' ? 'Chronomètre arrêté' : `Tour en cours : ${formatStopwatch(elapsed - currentLapStartMs, 1)}`;
      }
      if (stopwatch.getSnapshot().status === 'running') raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [snap.status, snap.laps]);

  // Raccourcis clavier (ordinateur + vidéoprojecteur) : espace = départ/pause, T = tour.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || document.querySelector('.modale-fond')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) mainAction();
      } else if ((e.key === 't' || e.key === 'T') && !e.repeat) {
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
      <WakeNotice />
      <div>
        <div ref={timeRef} className="chrono-temps chiffres" aria-live="off">
          {formatStopwatch(snap.elapsedMs, 2)}
        </div>
        <div ref={lapRef} className="chrono-tour-en-cours chiffres">
          {stopped ? 'Chronomètre arrêté' : `Tour en cours : ${formatStopwatch(snap.currentLapMs, 1)}`}
        </div>
        <div className="chrono-commandes">
          <button type="button" className="bouton bouton-primaire chrono-depart" disabled={stopped && !undoable} onClick={undoable ? () => stopwatch.undoStop() : mainAction}>
            {undoable ? 'Annuler le stop' : snap.status === 'running' ? 'Pause' : snap.status === 'paused' ? 'Reprendre' : 'Démarrer'}
          </button>
          <button
            type="button"
            className="bouton bouton-secondaire chrono-tour"
            disabled={snap.status !== 'running'}
            onClick={() => stopwatch.lap()}
          >
            Tour
          </button>
          <button
            type="button"
            className="bouton bouton-danger chrono-stop"
            disabled={!active}
            onClick={() => {
              stopwatch.stop();
              setCanUndo(true);
            }}
          >
            Stop
          </button>
          <button
            type="button"
            className="bouton bouton-discret chrono-raz"
            disabled={snap.status === 'idle'}
            onClick={() => {
              setMessage(null);
              if (active || snap.laps.length > 0) setConfirmReset(true);
              else stopwatch.reset();
            }}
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
                  <span>{l.partial ? 'Reste' : `n° ${l.number}`}</span>
                  <span>{formatStopwatch(l.lapMs, 2)}</span>
                  <span>{formatStopwatch(l.totalMs, 2)}</span>
                </li>
              ))}
            </ol>
          </>
        )}
        {stopped && (
          <div className="chrono-export">
            <div className="chrono-export-champs">
              <label>
                Activité (facultatif)
                <input type="text" className="champ-texte" maxLength={30} autoComplete="off" value={activity} onChange={(e) => setActivity(e.target.value)} />
              </label>
              <label>
                Nom ou groupe (facultatif)
                <input type="text" className="champ-texte" maxLength={30} autoComplete="off" value={who} onChange={(e) => setWho(e.target.value)} />
              </label>
            </div>
            <div className="rangee-boutons enroulee">
              <button type="button" className="bouton bouton-exporter" onClick={() => void exportLaps('xlsx')}>
                Exporter les temps (Excel / Sheets)
              </button>
              <button type="button" className="bouton bouton-exporter" onClick={() => void exportLaps('csv')}>
                Exporter les temps (CSV)
              </button>
            </div>
            {message && <p className="aide" role="status">{message}</p>}
          </div>
        )}
        {snap.laps.length > 0 && (
          <button type="button" className="bouton bouton-effacer" style={{ marginTop: 12 }} onClick={() => setConfirmClear(true)}>
            Effacer les tours
          </button>
        )}
      </div>
      {confirmClear && (
        <ConfirmModal
          title="Effacer les tours ?"
          confirmLabel="Effacer"
          danger
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            stopwatch.clearLaps();
            setMessage(null);
            setConfirmClear(false);
          }}
        >
          <p>Les {snap.laps.length} tours enregistrés seront effacés. Le temps total est conservé.</p>
        </ConfirmModal>
      )}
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
          <p>
            Le temps{snap.laps.length > 0 ? ` et les ${snap.laps.length} tours enregistrés` : ''} seront effacés.
          </p>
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
