import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { DEFAULT_PHASE_COLORS } from '../../programs/builder';
import { compileFreeflow, validateFreeflow } from '../../programs/compile';
import { defaultFreeflow, newId } from '../../programs/defaults';
import { isFreeflow } from '../../programs/shape';
import { LIMITS, withStyle, type FreeStep, type FreeflowModel } from '../../programs/types';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { UndoBar } from '../components/UndoBar';
import { openPreview, startProgram } from '../launch';
import { insertAfter, moveItem, removeItem, replaceItem, useDraft } from '../useDraft';
import { STEP_KINDS } from './kinds';
import { ResetExample } from './ResetExample';
import { StepCard } from './StepCard';

const ROUTE = '#/libre';

/** Mode 6 : enchaînement libre d'étapes, sans format imposé. */
export function FreeflowScreen() {
  const draft = useDraft(KEYS.draftFreeflow, isFreeflow, defaultFreeflow);
  const m = draft.model;
  const prog = useEditorProgram('freeflow', m);
  const update = (patch: Partial<FreeflowModel>) => draft.set({ ...m, ...patch });
  const steps = m.steps;
  const setSteps = (next: FreeStep[]) => update({ steps: next });
  const setStep = (i: number, patch: Partial<FreeStep>) => {
    const s = steps[i];
    if (s) setSteps(replaceItem(steps, i, { ...s, ...patch }));
  };

  const errors = validateFreeflow(m);
  const title = prog.link ? prog.link.name : 'Enchaînement libre';
  const timeline = errors.length === 0 ? compileFreeflow(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="Enchaînement libre" />
      <ProgramBar mode="freeflow" model={m} prog={prog} />
      <StepChooser />

      <div className="section section-effort">
        <h2 className="titre-carte">
          <TuileTitre t="Étapes" />
          Étapes
          <span className="sous-titre">{steps.length} au total</span>
        </h2>
        <ol className="liste-etapes" aria-label="Étapes">
          {steps.map((s, i) => (
            <StepCard
              key={s.id}
              id={s.id}
              heading={`Étape ${i + 1}`}
              what={`l'étape ${i + 1}`}
              name={s.name}
              namePlaceholder="Nom (ex. tir)"
              onName={(name) => setStep(i, { name })}
              kind={{ value: s.kind, options: STEP_KINDS, onChange: (kind) => setStep(i, { kind }) }}
              durations={[
                {
                  key: 'duree',
                  label: 'Durée',
                  seconds: s.durationSec,
                  min: LIMITS.minPhaseSec,
                  max: LIMITS.maxPhaseSec,
                  onChange: (durationSec) => setStep(i, { durationSec }),
                },
              ]}
              sounds={s}
              onSound={(key, v) => setSteps(replaceItem(steps, i, withStyle(s, key, v)))}
              color={s.color}
              autoColor={DEFAULT_PHASE_COLORS[s.kind]}
              onColor={(color) => {
                const next: FreeStep = { ...s };
                if (color === undefined) delete next.color;
                else next.color = color;
                setSteps(replaceItem(steps, i, next));
              }}
              index={i}
              count={steps.length}
              maxCount={LIMITS.maxItems}
              onMove={(to) => setSteps(moveItem(steps, i, to))}
              onDuplicate={() => setSteps(insertAfter(steps, i, { ...s, id: newId('e') }))}
              onDelete={() => draft.setUndoable({ ...m, steps: removeItem(steps, i) }, `Étape ${i + 1} supprimée.`)}
            />
          ))}
        </ol>
        <button
          type="button"
          className="bouton bouton-discret bouton-ajout"
          disabled={steps.length >= LIMITS.maxItems}
          onClick={() => setSteps([...steps, { id: newId('e'), name: '', kind: 'work', durationSec: 30 }])}
        >
          + Ajouter une étape
        </button>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Passages" />Passages</h2>
        <div className="champ">
          <label htmlFor="passages">Nombre de passages de l'enchaînement</label>
          <Stepper id="passages" value={m.rounds} min={LIMITS.minCycles} max={LIMITS.maxCycles} label="le nombre de passages" onChange={(v) => update({ rounds: v })} />
        </div>
        {m.rounds > 1 && (
          <DurationField
            id="entre-passages"
            label="Pause entre les passages"
            seconds={m.restBetweenRoundsSec}
            maxSeconds={LIMITS.maxPhaseSec}
            onChange={(v) => update({ restBetweenRoundsSec: v })}
          />
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Préparation" />Préparation</h2>
        <DurationField id="prepa" label="Décompte avant la première étape" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample what="l'enchaînement" onReset={() => {
          prog.detach();
          draft.set(defaultFreeflow());
        }} />
      <EditorFooter
        totalMs={timeline ? totalDurationMs(timeline) : 0}
        errors={errors}
        onPreview={() => timeline && openPreview(timeline, meta)}
        onStart={() => timeline && startProgram(timeline, meta)}
      />
      {draft.undoMessage && <UndoBar message={draft.undoMessage} onUndo={draft.undo} onClose={draft.clearUndo} />}
    </div>
  );
}
