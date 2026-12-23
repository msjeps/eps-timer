import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { compileTabata, validateTabata } from '../../programs/compile';
import { defaultTabata } from '../../programs/defaults';
import { isTabata } from '../../programs/shape';
import { LIMITS, type TabataModel } from '../../programs/types';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TimeChoice } from '../components/TimeChoice';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';
import { useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';

const ROUTE = '#/tabata';

/** Mode 3 : Tabata (effort / récupération, répétitions, séries). */
export function TabataScreen() {
  const draft = useDraft(KEYS.draftTabata, isTabata, defaultTabata);
  const m = draft.model;
  const prog = useEditorProgram('tabata', m);
  const update = (patch: Partial<TabataModel>) => draft.set({ ...m, ...patch });
  const errors = validateTabata(m);
  const title = prog.link ? prog.link.name : `Tabata ${m.workSec}/${m.restSec}`;
  const timeline = errors.length === 0 ? compileTabata(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="Tabata" />
      <ProgramBar mode="tabata" model={m} prog={prog} />
      <StepChooser />

      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Effort et récupération" />Effort et récupération</h2>
        <DurationField id="effort" label="Effort" seconds={m.workSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ workSec: v })} />
        <DurationField id="recup" label="Récupération" seconds={m.restSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ restSec: v })} />
        <p className="aide">Pas de récupération après le dernier effort d'une série.</p>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Répétitions et séries" />Répétitions et séries</h2>
        <div className="champ">
          <label htmlFor="reps">Répétitions par série</label>
          <Stepper id="reps" value={m.reps} min={1} max={LIMITS.maxItems} label="le nombre de répétitions" onChange={(v) => update({ reps: v })} />
        </div>
        <div className="champ">
          <label htmlFor="series">Nombre de séries</label>
          <Stepper id="series" value={m.sets} min={LIMITS.minCycles} max={LIMITS.maxCycles} label="le nombre de séries" onChange={(v) => update({ sets: v })} />
        </div>
        {m.sets > 1 && (
          <DurationField
            id="entre-series"
            label="Récupération entre les séries"
            seconds={m.restBetweenSetsSec}
            maxSeconds={LIMITS.maxPhaseSec}
            onChange={(v) => update({ restBetweenSetsSec: v })}
          />
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Préparation" />Préparation</h2>
        <DurationField id="prepa" label="Décompte avant le premier effort" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
        <TimeChoice countUp={m.countUp} onChange={(countUp) => update({ countUp })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample what="le Tabata" onReset={() => {
          prog.detach();
          draft.set(defaultTabata());
        }} />
      <EditorFooter
        totalMs={timeline ? totalDurationMs(timeline) : 0}
        errors={errors}
        onPreview={() => timeline && openPreview(timeline, meta)}
        onStart={() => timeline && startProgram(timeline, meta)}
      />
    </div>
  );
}
