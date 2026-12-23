import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { compileEmom, validateEmom } from '../../programs/compile';
import { defaultEmom, newId } from '../../programs/defaults';
import { isEmom } from '../../programs/shape';
import { LIMITS, type EmomModel } from '../../programs/types';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ItemTools } from '../components/ItemTools';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TimeChoice } from '../components/TimeChoice';
import { TopBar } from '../components/TopBar';
import { UndoBar } from '../components/UndoBar';
import { openPreview, startProgram } from '../launch';
import { insertAfter, moveItem, removeItem, replaceItem, useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';

const ROUTE = '#/emom';

/** Mode EMOM (« every minute on the minute ») : un intervalle fixe, répété, avec des exercices qui tournent. */
export function EmomScreen() {
  const draft = useDraft(KEYS.draftEmom, isEmom, defaultEmom);
  const m = draft.model;
  const prog = useEditorProgram('emom', m);
  const update = (patch: Partial<EmomModel>) => draft.set({ ...m, ...patch });
  const ex = m.exercises;
  const errors = validateEmom(m);
  const unit = m.intervalSec === 60 ? 'minute' : 'intervalle';
  const title = prog.link ? prog.link.name : `EMOM ${m.rounds} × ${m.intervalSec === 60 ? '1 min' : `${m.intervalSec} s`}`;
  const timeline = errors.length === 0 ? compileEmom(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="EMOM" />
      <ProgramBar mode="emom" model={m} prog={prog} />
      <StepChooser />

      <p className="definition">
        <strong>EMOM : Every Minute On the Minute</strong> (« chaque minute, à la minute »). Technique de CrossFit et de cross-training : un nombre
        défini de répétitions à faire dans un temps donné ; le temps qui reste est dédié au repos. Plus on va vite, plus on récupère.
      </p>

      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Intervalles" />Intervalles</h2>
        <DurationField
          id="intervalle"
          label="Durée d'un intervalle"
          seconds={m.intervalSec}
          maxSeconds={LIMITS.maxPhaseSec}
          onChange={(v) => update({ intervalSec: Math.max(1, v), workSec: Math.min(m.workSec, v) })}
        />
        <div className="champ">
          <label htmlFor="intervalles">Nombre d'intervalles</label>
          <Stepper id="intervalles" value={m.rounds} min={1} max={LIMITS.maxEmomRounds} label="le nombre d'intervalles" onChange={(v) => update({ rounds: v })} />
        </div>
        <DurationField
          id="travail"
          label="Temps de travail dans l'intervalle"
          seconds={m.workSec}
          maxSeconds={m.intervalSec}
          onChange={(v) => update({ workSec: v })}
        />
        <p className="aide">
          {m.workSec === 0 || m.workSec >= m.intervalSec
            ? `Toute la ${unit} est du travail : le signal d'un nouvel intervalle sonne au bout de chaque ${unit}.`
            : `Travail pendant ${m.workSec} s, repos jusqu'à la fin de la ${unit}.`}{' '}
          Mettez 00:00 pour garder tout l'intervalle.
        </p>
      </div>

      <div className="section">
        <h2 className="titre-carte">
          <TuileTitre t="Exercices qui tournent" />
          Exercices qui tournent
          <span className="sous-titre">{ex.length === 0 ? 'aucun' : `${ex.length} au total`}</span>
        </h2>
        <p className="aide">
          Le premier exercice est pour la 1<sup>re</sup> {unit}, le deuxième pour la 2<sup>e</sup>, puis on recommence. Une ligne laissée sans nom garde sa place (l'écran affiche alors le numéro). Sans exercice, l'écran affiche « {unit === 'minute' ? 'Minute' : 'Intervalle'} 1 »,
          « {unit === 'minute' ? 'Minute' : 'Intervalle'} 2 »…
        </p>
        <ol className="liste-etapes" aria-label="Exercices">
          {ex.map((x, i) => (
            <li key={x.id} className="carte-etape carte-exercice">
              <div className="carte-etape-tete">
                <span className="carte-etape-numero">{unit === 'minute' ? 'Min' : 'Int.'} {i + 1}</span>
                <input
                  type="text"
                  className="champ-nom"
                  aria-label={`Nom : exercice ${i + 1}`}
                  maxLength={40}
                  value={x.name}
                  placeholder="Nom (ex. 10 burpees)"
                  onChange={(e) => update({ exercises: replaceItem(ex, i, { ...x, name: e.target.value }) })}
                />
              </div>
              <ItemTools
                what={`l'exercice ${i + 1}`}
                canUp={i > 0}
                canDown={i < ex.length - 1}
                canDuplicate={ex.length < LIMITS.maxEmomExercises}
                canDelete
                onUp={() => update({ exercises: moveItem(ex, i, i - 1) })}
                onDown={() => update({ exercises: moveItem(ex, i, i + 1) })}
                onDuplicate={() => update({ exercises: insertAfter(ex, i, { ...x, id: newId('x') }) })}
                onDelete={() => draft.setUndoable({ ...m, exercises: removeItem(ex, i) }, `Exercice ${i + 1} supprimé.`)}
              />
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="bouton bouton-discret bouton-ajout"
          disabled={ex.length >= LIMITS.maxEmomExercises}
          onClick={() => update({ exercises: [...ex, { id: newId('x'), name: '' }] })}
        >
          + Ajouter un exercice
        </button>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Signaux" />Signaux</h2>
        <div className="champ">
          <label htmlFor="bips">Bips avant la fin de chaque intervalle</label>
          <Stepper id="bips" value={m.countdownFrom} min={0} max={LIMITS.maxCountdown} label="le nombre de bips" onChange={(v) => update({ countdownFrom: v })} />
          <span className="aide">{m.countdownFrom === 0 ? 'Aucun bip.' : `Un bip par seconde pendant les ${m.countdownFrom} dernières secondes.`}</span>
        </div>
        <DurationField id="prepa" label="Décompte avant le premier intervalle" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
        <TimeChoice countUp={m.countUp} onChange={(countUp) => update({ countUp })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample
        what="l'EMOM"
        onReset={() => {
          prog.detach();
          draft.set(defaultEmom());
        }}
      />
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
