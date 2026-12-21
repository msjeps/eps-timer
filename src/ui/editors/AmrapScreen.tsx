import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { compileAmrap, validateAmrap } from '../../programs/compile';
import { defaultAmrap } from '../../programs/defaults';
import { isAmrap } from '../../programs/shape';
import { LIMITS, type AmrapModel } from '../../programs/types';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';
import { useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';

const ROUTE = '#/amrap';

/** Mode AMRAP (« as many rounds as possible ») : un temps limité, on compte les tours réalisés. */
export function AmrapScreen() {
  const draft = useDraft(KEYS.draftAmrap, isAmrap, defaultAmrap);
  const m = draft.model;
  const prog = useEditorProgram('amrap', m);
  const update = (patch: Partial<AmrapModel>) => draft.set({ ...m, ...patch });
  const errors = validateAmrap(m);
  const title = prog.link ? prog.link.name : m.blocks > 1 ? `AMRAP ${m.blocks} × ${Math.round(m.durationSec / 60)} min` : `AMRAP ${Math.round(m.durationSec / 60)} min`;
  const timeline = errors.length === 0 ? compileAmrap(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="AMRAP" />
      <ProgramBar mode="amrap" model={m} prog={prog} />
      <StepChooser />

      <p className="definition">
        <strong>AMRAP : As Many Reps (ou Rounds) As Possible</strong> (« autant de répétitions ou de tours que possible »). Technique de CrossFit :
        enchaîner un cycle d'exercices le plus de fois possible dans un temps donné.
      </p>

      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Le temps" />Le temps</h2>
        <DurationField id="duree" label="Durée du bloc" seconds={m.durationSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ durationSec: v })} />
        <div className="champ">
          <label htmlFor="blocs">Nombre de blocs</label>
          <Stepper id="blocs" value={m.blocks} min={LIMITS.minCycles} max={LIMITS.maxCycles} label="le nombre de blocs" onChange={(v) => update({ blocks: v })} />
          <span className="aide">1 = un seul AMRAP. Plusieurs blocs : un score par bloc, avec un repos entre chaque.</span>
        </div>
        <div className="champ">
          <ChoiceGroup
            label="Affichage du temps"
            value={m.countUp ? 'up' : 'down'}
            options={[
              { value: 'down', label: 'Temps restant' },
              { value: 'up', label: 'Temps écoulé' },
            ]}
            onChange={(v) => update({ countUp: v === 'up' })}
          />
          <span className="aide">Le gros chiffre compte à rebours jusqu'à 00:00, ou monte depuis 00:00 ; l'autre temps reste affiché en petit.</span>
        </div>
        {m.blocks > 1 && (
          <DurationField id="repos" label="Repos entre les blocs" seconds={m.restBetweenSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ restBetweenSec: v })} />
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Le tour à répéter" />Le tour à répéter</h2>
        <div className="champ">
          <label htmlFor="consigne">Consigne affichée pendant le bloc</label>
          <textarea
            id="consigne"
            className="champ-texte"
            rows={3}
            maxLength={LIMITS.maxNoteLength}
            value={m.note}
            placeholder="Ex. 5 pompes · 10 squats · 15 abdos"
            onChange={(e) => update({ note: e.target.value })}
          />
          <span className="aide">Pendant le bloc, un bouton « +1 tour » compte les tours réalisés ; le score s'affiche à la fin.</span>
        </div>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Signaux" />Signaux</h2>
        <div className="champ">
          <label htmlFor="bips">Bips avant la fin du bloc</label>
          <Stepper id="bips" value={m.countdownFrom} min={0} max={LIMITS.maxCountdown} label="le nombre de bips" onChange={(v) => update({ countdownFrom: v })} />
        </div>
        <DurationField id="prepa" label="Décompte avant le départ" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample
        what="l'AMRAP"
        onReset={() => {
          prog.detach();
          draft.set(defaultAmrap());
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
