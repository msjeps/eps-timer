import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS } from '../../platform/storage';
import { compileCollectif, pauseSec, rolesEnabled, rotationEnabled, teamNames, validateCollectif } from '../../programs/compile';
import { defaultCollectif, newId } from '../../programs/defaults';
import { isCollectif } from '../../programs/shape';
import { LIMITS, type CollectifModel } from '../../programs/types';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ItemTools } from '../components/ItemTools';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { Switch } from '../components/Switch';
import { TopBar } from '../components/TopBar';
import { UndoBar } from '../components/UndoBar';
import { openPreview, startProgram } from '../launch';
import { insertAfter, moveItem, removeItem, replaceItem, useDraft } from '../useDraft';
import { ResetExample } from './ResetExample';

const ROUTE = '#/collectif';

/** Sport collectif : temps de match ou de situation, pauses, puis rotations et rôles en option. */
export function CollectifScreen() {
  const draft = useDraft(KEYS.draftCollectif, isCollectif, defaultCollectif);
  const m = draft.model;
  const prog = useEditorProgram('collectif', m);
  const update = (patch: Partial<CollectifModel>) => draft.set({ ...m, ...patch });
  const rot = m.rotation;
  const errors = validateCollectif(m);
  const situation = m.activity === 'situation';
  const un = situation ? 'situation' : 'période';
  const rotationOn = rotationEnabled(m);
  const rolesOn = rolesEnabled(m);
  const timeouts = m.timeouts ?? 0;
  const technicals = m.technicals ?? 0;
  const [teamA, teamB] = teamNames(m);
  const title = prog.link ? prog.link.name : `${m.periods} × ${Math.round((m.playSec / 60) * 10) / 10} min de ${situation ? 'situation' : 'match'}`;
  const timeline = errors.length === 0 ? compileCollectif(m, title) : null;
  const meta = { title, returnTo: ROUTE };

  return (
    <div className="page page-editeur">
      <TopBar title="Séance collective" />
      <ProgramBar mode="collectif" model={m} prog={prog} />
      <StepChooser />

      <p className="definition">
        <strong>Sports collectifs</strong> : réglez le temps de jeu, puis les pauses. Les rotations et les rôles sont en option.
      </p>

      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="1. Temps de jeu" />1. Temps de jeu</h2>
        <ChoiceGroup
          label="Ce que l'on chronomètre"
          value={situation ? 'situation' : 'match'}
          options={[
            { value: 'match', label: 'Temps de match' },
            { value: 'situation', label: 'Temps de situation' },
          ]}
          onChange={(v) => update({ activity: v })}
        />
        <div className="champ">
          <label htmlFor="periodes">Nombre de {un}s</label>
          <Stepper id="periodes" value={m.periods} min={1} max={LIMITS.maxCollectifPeriods} label={`le nombre de ${un}s`} onChange={(v) => update({ periods: v })} />
        </div>
        <DurationField id="jeu" label={`Durée d'une ${un}`} seconds={m.playSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ playSec: v })} />
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="2. Pauses" />2. Pauses</h2>
        <DurationField id="recup" label={`Pause entre deux ${un}s`} seconds={pauseSec(m)} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ recoverSec: v, changeSec: 0 })} />
        <p className="aide">00:00 = pas de pause. Elle sert aussi à changer de poste ou de terrain.</p>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="3. Temps morts" icone="pause" couleur="hiit" />3. Temps morts</h2>
        <div className="champ">
          <label htmlFor="tm-equipe">Temps morts d'équipe</label>
          <Switch id="tm-equipe" label="Temps morts d'équipe" checked={timeouts > 0} onChange={(v) => update({ timeouts: v ? 1 : 0 })} />
        </div>
        {timeouts > 0 && (
          <>
            <div className="champ">
              <label htmlFor="temps-morts">Nombre par équipe et par {un}</label>
              <Stepper id="temps-morts" value={timeouts} min={1} max={LIMITS.maxTimeouts} label="le nombre de temps morts" onChange={(v) => update({ timeouts: v })} />
            </div>
            <DurationField id="duree-tm" label="Durée d'un temps mort d'équipe" seconds={m.timeoutSec ?? 0} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ timeoutSec: v })} />
            <div className="champ">
              <label htmlFor="equipe-a">Nom de l'équipe 1</label>
              <input id="equipe-a" type="text" className="champ-texte" maxLength={LIMITS.maxTeamName} value={m.teamA ?? ''} placeholder="Équipe 1" onChange={(e) => update({ teamA: e.target.value })} />
            </div>
            <div className="champ">
              <label htmlFor="equipe-b">Nom de l'équipe 2</label>
              <input id="equipe-b" type="text" className="champ-texte" maxLength={LIMITS.maxTeamName} value={m.teamB ?? ''} placeholder="Équipe 2" onChange={(e) => update({ teamB: e.target.value })} />
            </div>
          </>
        )}
        <div className="champ">
          <label htmlFor="tm-technique">Temps mort technique (volley, badminton…)</label>
          <Switch id="tm-technique" label="Temps mort technique" checked={technicals > 0} onChange={(v) => update({ technicals: v ? 1 : 0 })} />
        </div>
        {technicals > 0 && (
          <>
            <div className="champ">
              <label htmlFor="nombre-tmt">Nombre par {un}</label>
              <Stepper id="nombre-tmt" value={technicals} min={1} max={LIMITS.maxTimeouts} label="le nombre de temps morts techniques" onChange={(v) => update({ technicals: v })} />
            </div>
            <DurationField id="duree-tmt" label="Durée du temps mort technique" seconds={m.technicalSec ?? 0} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ technicalSec: v })} />
            <div className="champ">
              <label htmlFor="repere-tmt">Repère pour l'arbitre (facultatif)</label>
              <input id="repere-tmt" type="text" className="champ-texte" maxLength={LIMITS.maxTechnicalNote} value={m.technicalNote ?? ''} placeholder="ex. à 11 points" onChange={(e) => update({ technicalNote: e.target.value })} />
            </div>
          </>
        )}
        {(timeouts > 0 || technicals > 0) && (
          <p className="aide">Pendant le temps de jeu, touchez la case : le chronomètre s'arrête, puis reprend seul à la fin. L'appli ne compte pas les points : le temps mort technique se touche quand le score l'impose. Les temps morts ne comptent pas dans la durée totale.</p>
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="4. Options" />4. Options</h2>
        <div className="champ">
          <label htmlFor="rotations-actives">Rotations (ateliers, terrains, équipes)</label>
          <Switch
            id="rotations-actives"
            label="Rotations"
            checked={rotationOn}
            onChange={(v) => update({ rotationOn: v, ...(v && rot.length === 0 ? { rotation: [{ id: newId('x'), name: '' }, { id: newId('x'), name: '' }] } : {}) })}
          />
        </div>
        {rotationOn && (
          <>
            <p className="aide">
              Le premier nom est pour la 1<sup>re</sup> {un}, le deuxième pour la 2<sup>e</sup>, puis on recommence. Le nom suivant est annoncé à l'écran.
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
          </>
        )}
        <div className="champ">
          <label htmlFor="roles-actifs">Rôles qui s'inversent (ex. attaque / défense)</label>
          <Switch
            id="roles-actifs"
            label="Rôles qui s'inversent"
            checked={rolesOn}
            onChange={(v) => update({ rolesOn: v, ...(v && !m.roleA && !m.roleB ? { roleA: 'Attaque', roleB: 'Défense' } : {}) })}
          />
        </div>
        {rolesOn && (
          <>
            <div className="champ">
              <label htmlFor="role-a">Rôle de {teamA} au début</label>
              <input id="role-a" type="text" className="champ-texte" maxLength={LIMITS.maxRoleLength} value={m.roleA} placeholder="Attaque" onChange={(e) => update({ roleA: e.target.value })} />
            </div>
            <div className="champ">
              <label htmlFor="role-b">Rôle de {teamB} au début</label>
              <input id="role-b" type="text" className="champ-texte" maxLength={LIMITS.maxRoleLength} value={m.roleB} placeholder="Défense" onChange={(e) => update({ roleB: e.target.value })} />
            </div>
            <p className="aide">Les rôles s'inversent à chaque {un}. Les deux champs doivent être remplis.</p>
          </>
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="5. Signaux" />5. Signaux</h2>
        <DurationField id="prepa" label="Décompte avant le départ" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
        <div className="champ">
          <label htmlFor="bips">Bips de fin</label>
          <Stepper id="bips" value={m.countdownFrom} min={0} max={LIMITS.maxCountdown} label="le nombre de bips" onChange={(v) => update({ countdownFrom: v })} />
          <span className="aide">{m.countdownFrom === 0 ? 'Aucun bip de décompte.' : `Un bip par seconde pendant les ${m.countdownFrom} dernières secondes de chaque temps.`}</span>
        </div>
      </div>

      <ErrorList errors={errors} />
      <ResetExample
        blank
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
