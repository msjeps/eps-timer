import { TuileTitre } from '../components/TuileTitre';
import { useState, type ReactNode } from 'react';
import { formatDurationLabel } from '../../engine/format';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { DEFAULT_PHASE_COLORS } from '../../programs/builder';
import { compileInterval, validateInterval } from '../../programs/compile';
import { dureeEffort, PCT_DEFAUT, lireVmaLente, VMA_LENTE_MAX, VMA_LENTE_MIN } from '../../programs/parVma';
import { defaultInterval, newCycle, newId, newSequence } from '../../programs/defaults';
import { isInterval } from '../../programs/shape';
import { LIMITS, withStyle, type IntervalCycle, type IntervalModel, type Sequence } from '../../programs/types';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { DurationField } from '../components/DurationField';
import { EditorFooter } from '../components/EditorFooter';
import { ErrorList } from '../components/ErrorList';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { StepChooser } from '../components/StepChooser';
import { ItemTools } from '../components/ItemTools';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { UndoBar } from '../components/UndoBar';
import { nombreCoureurs, vmaLenteDe } from '../../programs/classe';
import { vmaFr } from '../../programs/suivi';
import { chargerClasse } from '../classeStore';
import { openPreview, startProgram } from '../launch';
import { navigate } from '../router';
import { insertAfter, moveItem, removeItem, replaceItem, useDraft } from '../useDraft';
import { SEQUENCE_KINDS } from './kinds';
import { ResetExample } from './ResetExample';
import { StepCard } from './StepCard';

const ROUTE = '#/fractionne';

/** Au moins un effort en distance ou avec un pourcentage : la classe sert. */
const enDistanceOuPct = (cycles: IntervalCycle[]) => cycles.some((c) => c.sequences.some((s) => s.kind === 'work' && (s.workM !== undefined || s.pctVma !== undefined)));

/** Durée d'une série ; sa dernière récupération ne compte que si elle est jouée. */
function cycleSeconds(c: IntervalCycle, lastRecovery: boolean, vmaLente: number): number {
  const last = c.sequences[c.sequences.length - 1];
  return c.sequences.reduce((t, s) => t + dureeEffort(s, vmaLente) + s.recoverSec, 0) - (lastRecovery || !last ? 0 : last.recoverSec);
}

function copySequence(s: Sequence): Sequence {
  return { ...s, id: newId('s') };
}

function copyCycle(c: IntervalCycle): IntervalCycle {
  return { ...c, id: newId('c'), sequences: c.sequences.map(copySequence) };
}

/** Mode 4 : fractionné personnalisé, A (un cycle répété) ou B (cycles différents). */
export function IntervalScreen() {
  const draft = useDraft(KEYS.draftInterval, isInterval, defaultInterval);
  const m = draft.model;
  const prog = useEditorProgram('interval', m);
  const update = (patch: Partial<IntervalModel>) => draft.set({ ...m, ...patch });
  const repeat = m.layout === 'repeat';
  /** Cycles affichés : le premier seulement en mode A. */
  const shown = repeat ? m.cycles.slice(0, 1) : m.cycles;
  const cycleCount = repeat ? m.repeatCount : m.cycles.length;

  const errors = validateInterval(m);
  const [classe] = useState(chargerClasse);
  const [vmaManuelle, setVmaManuelle] = useState(() => lireVmaLente(readJson(KEYS.vmaLente)));
  const vmaLente = vmaLenteDe(classe) ?? vmaManuelle;
  const parVma = enDistanceOuPct(shown);
  const enDistance = shown.some((c) => c.sequences.some((s) => s.kind === 'work' && s.workM !== undefined));
  const title = prog.link ? prog.link.name : repeat ? `Fractionné, ${m.repeatCount} série${m.repeatCount > 1 ? 's' : ''}` : `Fractionné, ${m.cycles.length} série${m.cycles.length > 1 ? 's' : ''}`;
  const timeline = errors.length === 0 ? compileInterval(m, title, vmaLente) : null;
  const meta = { title, returnTo: ROUTE };

  const setCycle = (ci: number, c: IntervalCycle) => update({ cycles: replaceItem(m.cycles, ci, c) });

  return (
    <div className="page page-editeur">
      <TopBar title="Fractionné" />
      <ProgramBar mode="interval" model={m} prog={prog} />
      <StepChooser />

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Organisation" />Organisation</h2>
        <ChoiceGroup
          label="Organisation des séries"
          value={m.layout}
          options={[
            { value: 'repeat', label: 'Une série répétée' },
            { value: 'distinct', label: 'Séries différentes' },
          ]}
          onChange={(layout) => update({ layout })}
        />
        <p className="aide">
          {repeat
            ? 'Vous construisez une série, puis vous choisissez combien de fois elle se répète.'
            : 'Chaque série a ses propres répétitions, durées et récupérations.'}
        </p>
        {repeat && (
          <div className="champ">
            <label htmlFor="repetitions">Nombre de séries</label>
            <Stepper
              id="repetitions"
              value={m.repeatCount}
              min={LIMITS.minCycles}
              max={LIMITS.maxCycles}
              label="le nombre de séries"
              onChange={(v) => update({ repeatCount: v })}
            />
          </div>
        )}
      </div>

      {repeat && m.cycles[0] && (
        <p className="resume-series" aria-live="polite">
          {m.repeatCount} série{m.repeatCount > 1 ? 's' : ''} de {m.cycles[0].sequences.length} répétition{m.cycles[0].sequences.length > 1 ? 's' : ''}
        </p>
      )}

      {parVma && (
        <div className="section">
          <h2 className="titre-carte"><TuileTitre t="La classe" />La classe</h2>
          {classe.lignes.length > 0 ? (
            <p>
              {classe.lignes.length} VMA{nombreCoureurs(classe) > 0 ? `, ${nombreCoureurs(classe)} coureurs` : ''}, de {vmaFr(classe.lignes[0]!.vma)} à {vmaFr(classe.lignes[classe.lignes.length - 1]!.vma)} km/h.
              {enDistance ? ` Les efforts en distance durent le temps de la VMA ${vmaFr(vmaLente)}.` : ''}
            </p>
          ) : (
            enDistance && (
              <div className="champ">
                <label htmlFor="vma-lente">VMA la plus lente (km/h)</label>
                <Stepper
                  id="vma-lente"
                  value={Math.round(vmaManuelle * 10)}
                  min={VMA_LENTE_MIN * 10}
                  max={VMA_LENTE_MAX * 10}
                  step={5}
                  scale={10}
                  label="la VMA la plus lente"
                  onChange={(v) => {
                    setVmaManuelle(v / 10);
                    writeJson(KEYS.vmaLente, v / 10);
                  }}
                />
                <p className="aide">En distance, chaque effort dure le temps qu’il faut à cette VMA : vérifiez-la avant chaque classe.</p>
              </div>
            )
          )}
          <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/classe-vma')}>
            VMA de la classe
          </button>
        </div>
      )}

      {shown.map((cycle, ci) => (
        <CycleEditor
          key={cycle.id}
          vmaLente={vmaLente}
          cycle={cycle}
          heading={repeat ? 'La série' : `Série ${ci + 1}`}
          lastRecovery={m.betweenCyclesSec === 0 && (repeat ? cycleCount > 1 : ci < cycleCount - 1)}
          what={repeat ? 'la série' : `la série ${ci + 1}`}
          tools={
            repeat ? null : (
              <ItemTools
                what={`la série ${ci + 1}`}
                canUp={ci > 0}
                canDown={ci < m.cycles.length - 1}
                canDuplicate={m.cycles.length < LIMITS.maxCycles}
                canDelete={m.cycles.length > 1}
                onUp={() => update({ cycles: moveItem(m.cycles, ci, ci - 1) })}
                onDown={() => update({ cycles: moveItem(m.cycles, ci, ci + 1) })}
                onDuplicate={() => update({ cycles: insertAfter(m.cycles, ci, copyCycle(cycle)) })}
                onDelete={() => draft.setUndoable({ ...m, cycles: removeItem(m.cycles, ci) }, `Série ${ci + 1} supprimée.`)}
              />
            )
          }
          onChange={(c) => setCycle(ci, c)}
          onRemoveLast={(count) =>
            draft.setUndoable(
              { ...m, cycles: replaceItem(m.cycles, ci, { ...cycle, sequences: cycle.sequences.slice(0, count) }) },
              'Répétitions retirées.',
            )
          }
          onDeleteSequence={(si) =>
            draft.setUndoable(
              { ...m, cycles: replaceItem(m.cycles, ci, { ...cycle, sequences: removeItem(cycle.sequences, si) }) },
              `Répétition ${si + 1} supprimée.`,
            )
          }
        />
      ))}

      {!repeat && (
        <button
          type="button"
          className="bouton bouton-secondaire bouton-ajout"
          disabled={m.cycles.length >= LIMITS.maxCycles}
          onClick={() => update({ cycles: [...m.cycles, newCycle()] })}
        >
          + Ajouter une série
        </button>
      )}

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Pauses" />Pauses</h2>
        {cycleCount > 1 && (
          <>
            <DurationField
              id="entre-cycles"
              label="Pause entre les séries"
              seconds={m.betweenCyclesSec}
              maxSeconds={LIMITS.maxPhaseSec}
              onChange={(v) => update({ betweenCyclesSec: v })}
            />
            <p className="aide">Elle remplace la récupération à la fin d’une série. À 00:00, c’est la récupération qui s’applique.</p>
          </>
        )}
        <p className="aide">Après le dernier effort, la séance se termine : sa récupération n’est pas jouée.</p>
        <DurationField
          id="recup-finale"
          label="Récupération finale (facultative)"
          seconds={m.finalRecoverySec}
          maxSeconds={LIMITS.maxPhaseSec}
          onChange={(v) => update({ finalRecoverySec: v })}
        />
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Préparation" />Préparation</h2>
        <DurationField id="prepa" label="Décompte avant le départ" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
      </div>

      <ErrorList errors={errors} />
      <ResetExample blank what="le fractionné" onReset={() => {
          prog.detach();
          draft.set(defaultInterval());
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

interface CycleEditorProps {
  vmaLente: number;
  cycle: IntervalCycle;
  heading: string;
  /** La récupération de la dernière répétition est-elle jouée (série suivie d'une autre, sans pause) ? */
  lastRecovery: boolean;
  what: string;
  tools: ReactNode;
  onChange: (c: IntervalCycle) => void;
  onDeleteSequence: (index: number) => void;
  /** Ne garde que les `count` premières répétitions (annulable). */
  onRemoveLast: (count: number) => void;
}

function CycleEditor({ vmaLente, cycle, lastRecovery, heading, what, tools, onChange, onDeleteSequence, onRemoveLast }: CycleEditorProps) {
  const seqs = cycle.sequences;
  const setSeqs = (sequences: Sequence[]) => onChange({ ...cycle, sequences });
  const setSeq = (i: number, patch: Partial<Sequence>) => {
    const s = seqs[i];
    if (s) setSeqs(replaceItem(seqs, i, { ...s, ...patch }));
  };
  const n = seqs.length;
  /** Ajoute des cartes (copies de la dernière) ou retire les dernières. */
  const setCount = (count: number) => {
    const last = seqs[n - 1];
    if (count < n) onRemoveLast(count);
    else setSeqs([...seqs, ...Array.from({ length: count - n }, () => (last ? copySequence(last) : newSequence()))]);
  };

  return (
    <div className="section section-effort section-cycle">
      <h2 className="titre-carte">
        <TuileTitre t={heading} />
        {heading}
        <span className="sous-titre">
          {n} répétition{n > 1 ? 's' : ''} · {formatDurationLabel(cycleSeconds(cycle, lastRecovery, vmaLente) * 1000)}
        </span>
      </h2>
      {tools}
      <div className="champ">
        <label htmlFor={`${cycle.id}-nb`}>Nombre de répétitions</label>
        <Stepper id={`${cycle.id}-nb`} value={n} min={1} max={LIMITS.maxItems} label={`le nombre de répétitions : ${what}`} onChange={setCount} />
        <p className="aide">Réglez d’abord la répétition 1 : les cartes ajoutées la recopient.</p>
      </div>
      <ol className="liste-etapes" aria-label={`Répétitions : ${what}`}>
        {seqs.map((s, i) => (
          <StepCard
            key={s.id}
            id={s.id}
            heading={`Répétition ${i + 1}`}
            what={`la répétition ${i + 1}`}
            name={s.name}
            namePlaceholder="Nom (ex. course rapide)"
            intensityOnDemand
            onName={(name) => setSeq(i, { name })}
            intensity={{
              value: s.intensity,
              onChange: (intensity) => {
                const next: Sequence = { ...s };
                if (intensity === undefined) delete next.intensity;
                else next.intensity = intensity;
                setSeqs(replaceItem(seqs, i, next));
              },
            }}
            // Une répétition est un effort. Le choix du type ne reste que pour les anciens programmes qui en ont un autre.
            {...(s.kind !== 'work' ? { kind: { value: s.kind, options: SEQUENCE_KINDS, onChange: (kind: Sequence['kind']) => setSeq(i, { kind }) } } : {})}
            {...(s.kind === 'work'
              ? {
                  effort: {
                    metres: s.workM,
                    onChange: (workM: number | undefined) => {
                      const next: Sequence = { ...s };
                      if (workM === undefined) delete next.workM;
                      else {
                        next.workM = workM;
                        next.pctVma = s.pctVma ?? PCT_DEFAUT;
                      }
                      setSeqs(replaceItem(seqs, i, next));
                    },
                  },
                  pctVma: {
                    value: s.workM === undefined ? s.pctVma : (s.pctVma ?? PCT_DEFAUT),
                    seconds: s.workSec,
                    metres: s.workM,
                    onChange: (pctVma: number | undefined) => {
                      const next: Sequence = { ...s };
                      if (pctVma === undefined) delete next.pctVma;
                      else next.pctVma = pctVma;
                      setSeqs(replaceItem(seqs, i, next));
                    },
                  },
                }
              : {})}
            durations={[
              ...(s.kind === 'work' && s.workM !== undefined
                ? []
                : [{ key: 'duree', label: 'Durée', seconds: s.workSec, min: 0, max: LIMITS.maxPhaseSec, onChange: (workSec: number) => setSeq(i, { workSec }) }]),
              {
                key: 'recup',
                label: 'Récupération après',
                seconds: s.recoverSec,
                min: 0,
                max: LIMITS.maxPhaseSec,
                zeroLabel: 'Aucune',
                onChange: (recoverSec) => setSeq(i, { recoverSec }),
              },
            ]}
            sounds={s}
            onSound={(key, v) => setSeqs(replaceItem(seqs, i, withStyle(s, key, v)))}
            color={s.color}
            autoColor={DEFAULT_PHASE_COLORS[s.kind]}
            onColor={(color) => {
              const next: Sequence = { ...s };
              if (color === undefined) delete next.color;
              else next.color = color;
              setSeqs(replaceItem(seqs, i, next));
            }}
            index={i}
            count={n}
            maxCount={LIMITS.maxItems}
            onMove={(to) => setSeqs(moveItem(seqs, i, to))}
            onDuplicate={() => setSeqs(insertAfter(seqs, i, copySequence(s)))}
            onDelete={() => onDeleteSequence(i)}
          />
        ))}
      </ol>
    </div>
  );
}
