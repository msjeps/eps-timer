import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { compileCollectif, validateCollectif } from '../../programs/compile';
import { defaultCollectif, newId } from '../../programs/defaults';
import { isCollectif } from '../../programs/shape';
import { LIMITS, type CollectifModel } from '../../programs/types';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ItemTools } from '../components/ItemTools';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { UndoBar } from '../components/UndoBar';
import { openPreview, startProgram } from '../launch';
import { insertAfter, moveItem, removeItem, replaceItem, useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';

const ROUTE = '#/collectif';

/** Sport collectif : périodes de jeu, temps morts, récupération, changement, noms qui défilent, rôles qui s'inversent. */
export function CollectifScreen() {
  const draft = useDraft(KEYS.draftCollectif, isCollectif, defaultCollectif);
  const m = draft.model;
  const prog = useEditorProgram('collectif', m);
  const update = (patch: Partial<CollectifModel>) => draft.set({ ...m, ...patch });
  const rot = m.rotation;
  const errors = validateCollectif(m);
  const title = prog.link ? prog.link.name : `${m.periods} × ${Math.round((m.playSec / 60) * 10) / 10} min de jeu`;
  const timeline = errors.length === 0 ? compileCollectif(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="Séance collective" />
      <ProgramBar mode="collectif" model={m} prog={prog} />
      <StepChooser />

      <p className="definition">
        <strong>Sports collectifs</strong> : des périodes de jeu, avec des temps morts, une récupération et un changement entre deux périodes. Les noms
        (ateliers, postes, terrains, équipes) défilent à chaque période et deux rôles peuvent s’inverser. Laisse vide ce dont tu n’as pas besoin.
      </p>

      <div className="section section-effort">
        <h2>Temps de jeu</h2>
        <div className="champ">
          <label htmlFor="periodes">Nombre de périodes</label>
          <Stepper id="periodes" value={m.periods} min={1} max={LIMITS.maxCollectifPeriods} label="le nombre de périodes" onChange={(v) => update({ periods: v })} />
        </div>
        <DurationField id="jeu" label="Durée de jeu d'une période" seconds={m.playSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ playSec: Math.max(1, v) })} />
        <div className="champ">
          <label htmlFor="tm">Temps morts par période</label>
          <Stepper id="tm" value={m.timeouts} min={0} max={LIMITS.maxTimeouts} label="le nombre de temps morts" onChange={(v) => update({ timeouts: v })} />
          <span className="aide">
            {m.timeouts === 0 ? 'Aucun temps mort.' : `${m.timeouts} temps mort${m.timeouts > 1 ? 's' : ''} par période, répartis régulièrement dans le temps de jeu (pause tactique, le temps de jeu ne compte pas la pause).`}
          </span>
        </div>
        {m.timeouts > 0 && (
          <DurationField id="dtm" label="Durée d'un temps mort" seconds={m.timeoutSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ timeoutSec: Math.max(1, v) })} />
        )}
      </div>

      <div className="section">
        <h2>Entre deux périodes</h2>
        <DurationField id="recup" label="Récupération" seconds={m.recoverSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ recoverSec: v })} />
        <DurationField id="chgt" label="Changement (poste, atelier, terrain)" seconds={m.changeSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ changeSec: v })} />
        <p className="aide">Mets 00:00 pour supprimer la récupération ou le changement.</p>
      </div>

      <div className="section">
        <h2>
          Rotations
          <span className="sous-titre">{rot.length === 0 ? 'aucune' : `${rot.length} au total`}</span>
        </h2>
        <p className="aide">
          Ateliers, postes, terrains ou équipes : le premier nom est pour la 1<sup>re</sup> période, le deuxième pour la 2<sup>e</sup>, puis on recommence.
          Le nom de la période suivante est annoncé pendant la pause. Sans nom, l’écran affiche « Période 1 », « Période 2 »…
        </p>
        <ol className="liste-etapes" aria-label="Rotations">
          {rot.map((x, i) => (
            <li key={x.id} className="carte-etape carte-exercice">
              <div className="carte-etape-tete">
                <span className="carte-etape-numero">P. {i + 1}</span>
                <input
                  type="text"
                  className="champ-nom"
                  aria-label={`Nom : rotation ${i + 1}`}
                  maxLength={40}
                  value={x.name}
                  placeholder="Nom (ex. Terrain A, Atelier 2)"
                  onChange={(e) => update({ rotation: replaceItem(rot, i, { ...x, name: e.target.value }) })}
                />
              </div>
              <ItemTools
                what={`la rotation ${i + 1}`}
                canUp={i > 0}
                canDown={i < rot.length - 1}
                canDuplicate={rot.length < LIMITS.maxRotation}
                canDelete
                onUp={() => update({ rotation: moveItem(rot, i, i - 1) })}
                onDown={() => update({ rotation: moveItem(rot, i, i + 1) })}
                onDuplicate={() => update({ rotation: insertAfter(rot, i, { ...x, id: newId('x') }) })}
                onDelete={() => draft.setUndoable({ ...m, rotation: removeItem(rot, i) }, `Rotation ${i + 1} supprimée.`)}
              />
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="bouton bouton-discret bouton-ajout"
          disabled={rot.length >= LIMITS.maxRotation}
          onClick={() => update({ rotation: [...rot, { id: newId('x'), name: '' }] })}
        >
          + Ajouter un nom
        </button>
      </div>

      <div className="section">
        <h2>Rôles qui s'inversent</h2>
        <p className="aide">Deux rôles pour les deux équipes, inversés à chaque période (ex. Attaque / Défense). Laisse un champ vide pour ne pas afficher de rôles.</p>
        <div className="champ">
          <label htmlFor="role-a">Rôle de l'équipe 1 à la période 1</label>
          <input id="role-a" type="text" className="champ-texte" maxLength={LIMITS.maxRoleLength} value={m.roleA} placeholder="Attaque" onChange={(e) => update({ roleA: e.target.value })} />
        </div>
        <div className="champ">
          <label htmlFor="role-b">Rôle de l'équipe 2 à la période 1</label>
          <input id="role-b" type="text" className="champ-texte" maxLength={LIMITS.maxRoleLength} value={m.roleB} placeholder="Défense" onChange={(e) => update({ roleB: e.target.value })} />
        </div>
      </div>

      <div className="section">
        <h2>Signaux</h2>
        <div className="champ">
          <label htmlFor="bips">Bips avant la fin de chaque temps de jeu</label>
          <Stepper id="bips" value={m.countdownFrom} min={0} max={LIMITS.maxCountdown} label="le nombre de bips" onChange={(v) => update({ countdownFrom: v })} />
          <span className="aide">{m.countdownFrom === 0 ? 'Aucun bip.' : `Un bip par seconde pendant les ${m.countdownFrom} dernières secondes.`}</span>
        </div>
        <DurationField id="prepa" label="Décompte avant la première période" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample
        what="la séance collective"
        onReset={() => {
          prog.detach();
          draft.set(defaultCollectif());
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
