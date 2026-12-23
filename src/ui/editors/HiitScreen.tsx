import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { DEFAULT_PHASE_COLORS } from '../../programs/builder';
import { compileHiit, validateHiit } from '../../programs/compile';
import { defaultHiit, newId } from '../../programs/defaults';
import { isHiit } from '../../programs/shape';
import { LIMITS, withStyle, type HiitModel, type Station } from '../../programs/types';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TimeChoice } from '../components/TimeChoice';
import { TopBar } from '../components/TopBar';
import { UndoBar } from '../components/UndoBar';
import { openPreview, startProgram } from '../launch';
import { insertAfter, moveItem, removeItem, replaceItem, useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';
import { StepCard } from './StepCard';

const ROUTE = '#/hiit';

/** Mode 5 : HIIT / circuit d'ateliers. */
export function HiitScreen() {
  const draft = useDraft(KEYS.draftHiit, isHiit, defaultHiit);
  const m = draft.model;
  const prog = useEditorProgram('hiit', m);
  const update = (patch: Partial<HiitModel>) => draft.set({ ...m, ...patch });
  const st = m.stations;
  const setStations = (stations: Station[]) => update({ stations });
  const setStation = (i: number, next: Station) => setStations(replaceItem(st, i, next));

  const errors = validateHiit(m);
  const title = prog.link ? prog.link.name : `HIIT, ${st.length} atelier${st.length > 1 ? 's' : ''}`;
  const timeline = errors.length === 0 ? compileHiit(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="HIIT / Circuit" />
      <ProgramBar mode="hiit" model={m} prog={prog} />
      <StepChooser />

      <div className="section section-effort">
        <h2 className="titre-carte">
          <TuileTitre t="Ateliers" />
          Ateliers
          <span className="sous-titre">{st.length} au total</span>
        </h2>
        <DurationField id="travail" label="Durée de travail commune" seconds={m.workSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ workSec: v })} />
        <p className="aide">Chaque atelier peut avoir sa propre durée : il suffit de la modifier sur sa carte.</p>
        <ol className="liste-etapes" aria-label="Ateliers">
          {st.map((s, i) => {
            const own = s.workSec !== undefined;
            return (
              <StepCard
                key={s.id}
                id={s.id}
                heading={`Atelier ${i + 1}`}
                what={`l'atelier ${i + 1}`}
                name={s.name}
                namePlaceholder="Nom (ex. gainage)"
                onName={(name) => setStation(i, { ...s, name })}
                durations={[
                  {
                    key: 'duree',
                    label: own ? 'Durée propre' : 'Durée commune',
                    seconds: s.workSec ?? m.workSec,
                    min: LIMITS.minPhaseSec,
                    max: LIMITS.maxPhaseSec,
                    onChange: (workSec) => setStation(i, { ...s, workSec }),
                  },
                ]}
                after={
                  own ? (
                    <button
                      type="button"
                      className="bouton-outil bouton-lien"
                      onClick={() => {
                        const next: Station = { ...s };
                        delete next.workSec;
                        setStation(i, next);
                      }}
                    >
                      Reprendre la durée commune
                    </button>
                  ) : null
                }
                sounds={s}
                onSound={(key, v) => setStation(i, withStyle(s, key, v))}
                color={s.color}
                autoColor={DEFAULT_PHASE_COLORS.station}
                onColor={(color) => {
                  const next: Station = { ...s };
                  if (color === undefined) delete next.color;
                  else next.color = color;
                  setStation(i, next);
                }}
                index={i}
                count={st.length}
                maxCount={LIMITS.maxItems}
                onMove={(to) => setStations(moveItem(st, i, to))}
                onDuplicate={() => setStations(insertAfter(st, i, { ...s, id: newId('a') }))}
                onDelete={() => draft.setUndoable({ ...m, stations: removeItem(st, i) }, `Atelier ${i + 1} supprimé.`)}
              />
            );
          })}
        </ol>
        <button
          type="button"
          className="bouton bouton-discret bouton-ajout"
          disabled={st.length >= LIMITS.maxItems}
          onClick={() => setStations([...st, { id: newId('a'), name: `Atelier ${st.length + 1}` }])}
        >
          + Ajouter un atelier
        </button>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Récupérations et tours" />Récupérations et tours</h2>
        <DurationField id="recup" label="Récupération entre les ateliers" seconds={m.restSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ restSec: v })} />
        <div className="champ">
          <label htmlFor="tours">Nombre de tours</label>
          <Stepper id="tours" value={m.rounds} min={LIMITS.minCycles} max={LIMITS.maxCycles} label="le nombre de tours" onChange={(v) => update({ rounds: v })} />
        </div>
        {m.rounds > 1 && (
          <DurationField
            id="entre-tours"
            label="Pause entre les tours"
            seconds={m.restBetweenRoundsSec}
            maxSeconds={LIMITS.maxPhaseSec}
            onChange={(v) => update({ restBetweenRoundsSec: v })}
          />
        )}
        <DurationField
          id="recup-finale"
          label="Récupération finale (facultative)"
          seconds={m.finalRecoverySec ?? 0}
          maxSeconds={LIMITS.maxPhaseSec}
          onChange={(v) => update({ finalRecoverySec: v })}
        />
        <p className="aide">Étirements, marche, hydratation… après le dernier tour. À 00:00 : aucune.</p>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Préparation" />Préparation</h2>
        <DurationField id="prepa" label="Décompte avant le premier atelier" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
        <TimeChoice countUp={m.countUp} onChange={(countUp) => update({ countUp })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample what="le circuit" onReset={() => {
          prog.detach();
          draft.set(defaultHiit());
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
