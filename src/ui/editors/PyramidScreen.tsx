import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { compilePyramid, pyramidRecovery, pyramidWorkSteps, validatePyramid } from '../../programs/compile';
import { defaultPyramid } from '../../programs/defaults';
import { isPyramid } from '../../programs/shape';
import { LIMITS, type PyramidModel, type PyramidRecovery, type PyramidShape } from '../../programs/types';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { Switch } from '../components/Switch';
import { TimeChoice } from '../components/TimeChoice';
import { TopBar } from '../components/TopBar';
import { TuileTitre } from '../components/TuileTitre';
import { openPreview, startProgram } from '../launch';
import { useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';

const ROUTE = '#/pyramidal';

const SHAPES: Array<{ value: PyramidShape; label: string }> = [
  { value: 'up', label: 'Montante' },
  { value: 'down', label: 'Descendante' },
  { value: 'updown', label: 'Montante puis descendante' },
];

const RECOVERIES: Array<{ value: PyramidRecovery; label: string }> = [
  { value: 'fixed', label: 'Durée fixe' },
  { value: 'equal', label: 'Égale à l’effort' },
  { value: 'ratio', label: 'Part de l’effort' },
];

/** Durée courte pour l'aperçu : « 45 s », « 1 min », « 1 min 15 ». */
function court(sec: number): string {
  const min = Math.floor(sec / 60);
  const s = sec % 60;
  if (min === 0) return `${s} s`;
  return s === 0 ? `${min} min` : `${min} min ${String(s).padStart(2, '0')}`;
}

/** Mode Pyramidal : efforts qui montent et/ou descendent par paliers, avec leur récupération. */
export function PyramidScreen() {
  const draft = useDraft(KEYS.draftPyramid, isPyramid, defaultPyramid);
  const m = draft.model;
  const prog = useEditorProgram('pyramid', m);
  const update = (patch: Partial<PyramidModel>) => draft.set({ ...m, ...patch });
  const errors = validatePyramid(m);
  const steps = errors.length === 0 ? pyramidWorkSteps(m) : [];
  const autoTitle = steps.length === 0 ? 'Pyramidal' : `Pyramide ${steps.length <= 9 ? steps.map(court).join(' · ') : `${steps.length} efforts`}`.slice(0, 60);
  const title = prog.link ? prog.link.name : autoTitle;
  const timeline = errors.length === 0 ? compilePyramid(m, title) : null;
  const meta = { title, returnTo: ROUTE };
  const sommet = steps.length > 0 ? Math.max(...steps) : 1;
  const showPeakChoice = m.shape === 'updown' && m.levels > 1;

  return (
    <div className="page page-editeur">
      <TopBar title="Pyramidal" />
      <ProgramBar mode="pyramid" model={m} prog={prog} />
      <StepChooser />

      <p className="definition">
        <strong>Pyramidal</strong> : des efforts de plus en plus longs, puis de plus en plus courts (ou seulement l’un des deux), chacun suivi d’une
        récupération. Exemple en demi-fond : 30 s, 45 s, 1 min, 45 s, 30 s.
      </p>

      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Efforts" />Efforts</h2>
        <div className="champ">
          <label>Forme de la pyramide</label>
          <ChoiceGroup label="Forme de la pyramide" value={m.shape} options={SHAPES} onChange={(shape) => update({ shape })} />
        </div>
        <DurationField id="base" label="Effort le plus court (la base)" seconds={m.baseSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ baseSec: Math.max(1, v) })} />
        <DurationField id="pas" label="À ajouter à chaque palier" seconds={m.stepSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ stepSec: v })} />
        <div className="champ">
          <label htmlFor="paliers">Nombre de paliers (de la base au sommet)</label>
          <Stepper id="paliers" value={m.levels} min={1} max={LIMITS.maxPyramidLevels} label="le nombre de paliers" onChange={(v) => update({ levels: v })} />
        </div>
        {showPeakChoice && (
          <div className="champ">
            <label htmlFor="sommet2">Jouer le sommet deux fois</label>
            <Switch id="sommet2" label="Jouer le sommet deux fois" checked={m.peakTwice} onChange={(v) => update({ peakTwice: v })} />
          </div>
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Récupération" />Récupération</h2>
        <div className="champ">
          <label>Après chaque effort</label>
          <ChoiceGroup label="Règle de récupération" value={m.recoveryMode} options={RECOVERIES} onChange={(recoveryMode) => update({ recoveryMode })} />
        </div>
        {m.recoveryMode === 'fixed' && (
          <DurationField id="recup" label="Durée de récupération" seconds={m.recoverSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ recoverSec: v })} />
        )}
        {m.recoveryMode === 'ratio' && (
          <div className="champ">
            <label htmlFor="pourcent">Récupération en % de l’effort</label>
            <Stepper id="pourcent" value={m.recoverPercent} min={10} max={200} step={5} label="le pourcentage de récupération" onChange={(v) => update({ recoverPercent: v })} />
            <span className="aide">{`Un effort de 60 s est suivi de ${Math.round((60 * m.recoverPercent) / 100)} s de récupération.`}</span>
          </div>
        )}
        {m.recoveryMode === 'equal' && <p className="aide">La récupération dure autant que l’effort qui vient d’être fait.</p>}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Pyramides" icone="effort" couleur="fractionne" />Pyramides</h2>
        <div className="champ">
          <label htmlFor="cycles">Nombre de pyramides</label>
          <Stepper id="cycles" value={m.cycles} min={LIMITS.minCycles} max={LIMITS.maxCycles} label="le nombre de pyramides" onChange={(v) => update({ cycles: v })} />
        </div>
        {m.cycles > 1 && (
          <DurationField id="pause" label="Pause entre deux pyramides" seconds={m.restBetweenCyclesSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ restBetweenCyclesSec: v })} />
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte">
          <TuileTitre t="Aperçu de la séance" icone="mesure" couleur="chrono" />
          Aperçu de la séance
          <span className="sous-titre">{steps.length > 0 ? `${steps.length} efforts par pyramide` : ''}</span>
        </h2>
        {steps.length === 0 ? (
          <p className="aide">Corrige les réglages pour voir les paliers.</p>
        ) : (
          <ol className="pyramide-apercu" aria-label="Paliers d’une pyramide">
            {steps.map((work, i) => (
              <li key={i} className="pyramide-ligne">
                <span className="pyramide-num">{i + 1}</span>
                <span className="pyramide-piste">
                  <span className="pyramide-barre" style={{ width: `${Math.max(4, Math.round((work / sommet) * 100))}%`, display: 'block' }} />
                </span>
                <span className="pyramide-valeurs">
                  {court(work)} · récup {court(pyramidRecovery(m, work))}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Signaux" />Signaux</h2>
        <div className="champ">
          <label htmlFor="bips">Bips avant la fin de chaque effort</label>
          <Stepper id="bips" value={m.countdownFrom} min={0} max={LIMITS.maxCountdown} label="le nombre de bips" onChange={(v) => update({ countdownFrom: v })} />
          <span className="aide">{m.countdownFrom === 0 ? 'Aucun bip.' : `Un bip par seconde pendant les ${m.countdownFrom} dernières secondes.`}</span>
        </div>
        <DurationField id="prepa" label="Décompte avant le premier effort" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
        <TimeChoice countUp={m.countUp} onChange={(countUp) => update({ countUp })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample
        what="la pyramide"
        onReset={() => {
          prog.detach();
          draft.set(defaultPyramid());
        }}
      />
      <EditorFooter
        totalMs={timeline ? totalDurationMs(timeline) : 0}
        errors={errors}
        onPreview={() => timeline && openPreview(timeline, meta)}
        onStart={() => timeline && startProgram(timeline, meta)}
      />
    </div>
  );
}
