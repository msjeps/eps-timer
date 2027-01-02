import { TuileTitre } from '../components/TuileTitre';
import { useEffect } from 'react';
import { formatDurationLabel, formatDurationShort } from '../../engine/format';
import { INTENSITY_LABELS, totalDurationMs, type Phase } from '../../engine/timeline';
import { DEFAULT_LABELS } from '../../programs/builder';
import { useOpenInEditor } from '../components/OpenInEditor';
import { MODE_ROUTES } from '../../programs/labels';
import { TopBar } from '../components/TopBar';
import { getPendingProgram, startProgram } from '../launch';
import { SoundOffNotice } from '../components/SoundOffNotice';
import { navigate } from '../router';

/** Depuis ces écrans, on revient à des réglages modifiables. */
const MODE_EDITORS: string[] = [...Object.values(MODE_ROUTES), '#/vameval', '#/luc-leger', '#/leger-boucher'];

const EFFORT_KINDS = ['work', 'station'];

function endTimeLabel(totalMs: number): string {
  const end = new Date(Date.now() + totalMs);
  const m = end.getMinutes();
  return `${end.getHours()} h ${m < 10 ? `0${m}` : m}`;
}

/** Aperçu du déroulé complet avant de démarrer (lecture seule). */
export function PreviewScreen() {
  const pending = getPendingProgram();
  const [requestOpen, confirmOpen] = useOpenInEditor();
  // Adresse rechargée sans programme en attente : retour à l'accueil.
  useEffect(() => {
    if (!getPendingProgram()) navigate('#/');
  }, []);
  if (!pending) return null;

  const { timeline, meta, source } = pending;
  const groupLabel = timeline.labels?.group ?? 'Cycle';
  const total = totalDurationMs(timeline);
  const effort = timeline.phases.filter((p) => EFFORT_KINDS.indexOf(p.kind) >= 0).reduce((t, p) => t + p.durationMs, 0);

  // Sports collectifs : « Temps de match » ou « Temps de situation » plutôt que « Temps d'effort ».
  const effortLabel = timeline.phases.find((p) => p.kind === 'work')?.kindLabel ?? "Temps d'effort";

  let start = 0;
  let lastCycle = -1;
  const rows: { phase: Phase; startMs: number; header: string | null }[] = timeline.phases.map((phase) => {
    const { cycle, cycleCount } = phase.position;
    let header: string | null = null;
    if (cycle > 0 && cycle !== lastCycle && cycleCount > 1) header = `${groupLabel} ${cycle} / ${cycleCount}`;
    if (cycle > 0) lastCycle = cycle;
    const row = { phase, startMs: start, header };
    start += phase.durationMs;
    return row;
  });

  return (
    <div className="page page-editeur">
      <TopBar title="Aperçu du déroulé" back={meta.returnTo} />

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t={meta.title} />{meta.title}</h2>
        <div className="apercu-resume">
          <div>
            <small>Durée totale</small>
            <strong className="chiffres">{formatDurationLabel(total)}</strong>
          </div>
          <div>
            <small>{effortLabel}</small>
            <strong className="chiffres">{formatDurationLabel(effort)}</strong>
          </div>
          <div>
            <small>Phases</small>
            <strong className="chiffres">{timeline.phases.length}</strong>
          </div>
        </div>
        <p className="aide">Si vous démarrez maintenant, la séance se termine vers {endTimeLabel(total)}.</p>
      </div>

      <ol className="liste-apercu" aria-label="Déroulé de la séance">
        {rows.map(({ phase, startMs, header }) => (
          <li key={phase.id} className={header ? 'avec-entete' : undefined}>
            {header && <div className="apercu-entete">{header}</div>}
            <div className="apercu-ligne" style={{ borderLeftColor: phase.color }}>
              <span className="apercu-debut chiffres">{formatDurationShort(startMs / 1000)}</span>
              <span className="apercu-type" style={{ backgroundColor: phase.color }}>
                {phase.kindLabel ?? DEFAULT_LABELS[phase.kind]}
              </span>
              <span className="apercu-nom">
                {[phase.label !== (phase.kindLabel ?? DEFAULT_LABELS[phase.kind]) ? phase.label : '', phase.intensity ? INTENSITY_LABELS[phase.intensity].toLowerCase() : '', phase.distanceM !== undefined ? `${phase.distanceM} m` : '', phase.pctVma !== undefined ? `${phase.pctVma} % VMA` : ''].filter((t) => t !== '').join(' · ')}
              </span>
              <span className="apercu-duree chiffres">{formatDurationShort(phase.durationMs / 1000)}</span>
            </div>
          </li>
        ))}
        <li>
          <div className="apercu-ligne apercu-fin">
            <span className="apercu-debut chiffres">{formatDurationShort(total / 1000)}</span>
            <span className="apercu-nom">{timeline.plainEnd ? 'Fin' : 'Fin de séance'}</span>
          </div>
        </li>
      </ol>

      <div className="pied-editeur">
        <SoundOffNotice />
        <div className="rangee-boutons">
          <button type="button" className="bouton bouton-secondaire" onClick={() => (source ? requestOpen(source, true) : navigate(meta.returnTo))}>
            {source || MODE_EDITORS.indexOf(meta.returnTo) >= 0 ? 'Modifier' : 'Retour'}
          </button>
          <button type="button" className="bouton bouton-primaire" onClick={() => startProgram(timeline, meta)}>
            Démarrer
          </button>
        </div>
      </div>
      {confirmOpen}
    </div>
  );
}
