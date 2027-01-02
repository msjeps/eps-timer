import { TuileTitre } from '../components/TuileTitre';
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { formatDurationLabel } from '../../engine/format';
import { totalDurationMs } from '../../engine/timeline';
import { isAppleTouch } from '../../platform/device';
import { readFileText, saveTextFile } from '../../platform/files';
import { isInstalled } from '../../platform/fullscreen';
import { compileProgram, validateProgram } from '../../programs/compile';
import { CATEGORY_LABELS, MODE_LABELS } from '../../programs/labels';
import { CATEGORIES } from '../../programs/shape';
import type { Program, ProgramCategory } from '../../programs/types';
import { buildExport, exportFileName, ImportError, MAX_IMPORT_BYTES, planImport, readImportText, TOO_BIG, type ImportPlan } from '../../storage/exchange';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { ConfirmModal } from '../components/Modal';
import { useOpenInEditor } from '../components/OpenInEditor';
import { ProgramForm } from '../components/ProgramForm';
import { SoundOffNotice } from '../components/SoundOffNotice';
import { TopBar } from '../components/TopBar';
import { navigate } from '../router';
import { copyProgram, loadReport, previewSaved, programStore, saveProgram, startSaved, usePrograms } from '../programs';

const ROUTE = '#/programmes';
const FAILED = 'Enregistrement impossible : la mémoire de l’appareil est pleine ou bloquée.';

type Filter = 'tous' | 'favoris' | ProgramCategory;

interface Summary {
  text: string;
  ok: boolean;
}

/** Un programme modifié est un nouvel objet : son résumé est alors recalculé. */
const summaries = new WeakMap<Program, Summary>();

/** Résumé d'une ligne : mode, catégorie, durée (ou « à corriger »). Calculé une seule fois. */
export function programSummary(p: Program): Summary {
  let s = summaries.get(p);
  if (!s) {
    s = summarize(p);
    summaries.set(p, s);
  }
  return s;
}

function summarize(p: Program): Summary {
  const errors = validateProgram(p);
  const base = `${MODE_LABELS[p.mode]} · ${CATEGORY_LABELS[p.category]}`;
  if (errors.length > 0) return { text: `${base} · à corriger`, ok: false };
  // En distance, la durée dépend de la classe : le résumé gardé en mémoire ne la fige pas.
  if (p.mode === 'interval' && p.data.cycles.some((c) => c.sequences.some((q) => q.workM !== undefined))) return { text: `${base} · durée selon la classe`, ok: true };
  return { text: `${base} · ${formatDurationLabel(totalDurationMs(compileProgram(p)))}`, ok: true };
}

function sortPrograms(list: Program[]): Program[] {
  return list.slice().sort((a, b) => {
    if (!!a.favorite !== !!b.favorite) return a.favorite ? -1 : 1;
    return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base', numeric: true });
  });
}

type Dialog =
  | { kind: 'actions'; p: Program }
  | { kind: 'renommer'; p: Program }
  | { kind: 'dupliquer'; p: Program }
  | { kind: 'supprimer'; p: Program }
  | { kind: 'import'; plan: ImportPlan }
  | { kind: 'info'; title: string; text: string };

/** « Mes programmes » : liste, favoris, lancement, modification, échange entre tablettes. */
export function ProgramsScreen() {
  const { loaded, programs, primaryOk } = usePrograms();
  const [filter, setFilter] = useState<Filter>('tous');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [requestOpen, confirmOpen] = useOpenInEditor();
  const report = loadReport();

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(t);
  }, [message]);

  const usedCategories = CATEGORIES.filter((c) => programs.some((p) => p.category === c));
  const shown = sortPrograms(
    programs.filter((p) => filter === 'tous' || (filter === 'favoris' ? p.favorite : p.category === filter)),
  );
  // Filtre devenu vide (dernier programme de la catégorie supprimé) : retour à « Tous ».
  useEffect(() => {
    if (loaded && filter !== 'tous' && shown.length === 0) setFilter('tous');
  }, [loaded, filter, shown.length]);

  const update = async (p: Program, done?: string) => {
    const ok = await saveProgram({ ...p, updatedAt: new Date().toISOString() } as Program);
    setMessage(ok ? (done ?? null) : FAILED);
  };

  const exportList = async (list: Program[], subject: string) => {
    const now = new Date();
    const name = exportFileName(subject, now);
    try {
      const r = await saveTextFile(name, buildExport(list, now));
      if (r !== 'annule') setMessage(`Fichier créé : ${name}`);
    } catch {
      setMessage('Export impossible sur cet appareil.');
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = ''; // pour pouvoir choisir deux fois le même fichier
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setDialog({ kind: 'info', title: 'Import impossible', text: TOO_BIG });
      return;
    }
    try {
      const entries = readImportText(await readFileText(file));
      setDialog({ kind: 'import', plan: planImport(entries, programStore.list(), new Date()) });
    } catch (err) {
      setDialog({ kind: 'info', title: 'Import impossible', text: err instanceof ImportError ? err.message : 'Le fichier n’a pas pu être lu.' });
    }
  };

  const applyImport = async (plan: ImportPlan) => {
    setDialog(null);
    const ok = await programStore.putMany(plan.toAdd);
    const n = plan.toAdd.length;
    setMessage(ok ? `${n} programme${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''}.` : FAILED);
  };

  const filterOptions: { value: Filter; label: string }[] = [
    { value: 'tous', label: 'Tous' },
    ...(programs.some((p) => p.favorite) ? [{ value: 'favoris' as Filter, label: 'Favoris' }] : []),
    ...usedCategories.map((c) => ({ value: c as Filter, label: CATEGORY_LABELS[c] })),
  ];

  return (
    <div className="page">
      <TopBar title="Mes programmes" />
      <SoundOffNotice />

      {!primaryOk && (
        <div className="section section-alerte" role="status">
          <p>La base principale de l’appareil ne répond pas : vos programmes sont gardés dans la copie de secours. Pensez à les exporter.</p>
        </div>
      )}
      {programs.length > 0 && isAppleTouch() && !isInstalled() && (
        <div className="section section-alerte">
          <p>Safari peut effacer ces programmes après 7 jours sans visite : pensez à « Exporter tout », ou installez l’application (voir l’Aide).</p>
        </div>
      )}
      {report && report.rejected > 0 && (
        <div className="section section-alerte" role="status">
          <p>
            {report.rejected === 1 ? '1 programme abîmé a été écarté' : `${report.rejected} programmes abîmés ont été écartés`} au démarrage (il est gardé à part, rien n’est effacé).
          </p>
        </div>
      )}

      {!loaded ? (
        <p className="aide">Chargement…</p>
      ) : programs.length === 0 ? (
        <div className="section">
          <h2 className="titre-carte"><TuileTitre t="Aucun programme enregistré" />Aucun programme enregistré</h2>
          <p className="aide">
            Réglez un programme dans un mode (Tabata, Fractionné…) puis touchez « Enregistrer », ou copiez un programme de la Bibliothèque. Vous pouvez aussi importer un fichier de programmes.
          </p>
          <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/bibliotheque')}>
            Ouvrir la bibliothèque
          </button>
        </div>
      ) : (
        <>
          {filterOptions.length > 2 && <ChoiceGroup label="Afficher" value={filter} options={filterOptions} onChange={setFilter} />}
          <ul className="liste-programmes">
            {shown.map((p) => {
              const s = programSummary(p);
              return (
                <li key={p.id} className="carte-programme">
                  <div className="carte-programme-tete">
                    <div>
                      <strong className="carte-programme-nom">{p.name}</strong>
                      <span className={s.ok ? 'carte-programme-info' : 'carte-programme-info texte-erreur'}>{s.text}</span>
                    </div>
                    <button
                      type="button"
                      className={p.favorite ? 'bouton-favori actif' : 'bouton-favori'}
                      aria-pressed={!!p.favorite}
                      aria-label={p.favorite ? `Retirer « ${p.name} » des favoris` : `Mettre « ${p.name} » en favori`}
                      onClick={() => update({ ...p, favorite: !p.favorite })}
                    >
                      {p.favorite ? '★' : '☆'}
                    </button>
                  </div>
                  <div className="rangee-boutons carte-programme-actions">
                    <button type="button" className="bouton bouton-primaire" disabled={!s.ok} onClick={() => startSaved(p, ROUTE)}>
                      Démarrer
                    </button>
                    <button type="button" className="bouton bouton-secondaire" onClick={() => requestOpen(p, true)}>
                      Modifier
                    </button>
                    <button type="button" className="bouton bouton-discret" aria-label={`Autres actions pour « ${p.name} »`} onClick={() => setDialog({ kind: 'actions', p })}>
                      Plus
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Sauvegarder ou transférer" />Sauvegarder ou transférer</h2>
        <p className="aide">
          « Exporter tout » met vos programmes dans un fichier : pour les garder, ou les passer sur un autre appareil. « Importer un fichier » les reprend, sans jamais écraser un programme existant.
        </p>
        <div className="rangee-boutons rangee-echange">
          <button type="button" className="bouton bouton-exporter" disabled={programs.length === 0} onClick={() => exportList(sortPrograms(programs), 'programmes')}>
            Exporter tout
          </button>
          <button type="button" className="bouton bouton-importer" disabled={!loaded} onClick={() => fileRef.current?.click()}>
            Importer un fichier
          </button>
        </div>
        <input ref={fileRef} type="file" className="cache" aria-hidden="true" tabIndex={-1} onChange={onFile} data-testid="import-fichier" />
      </div>

      {message && (
        <p className="message-flottant" role="status">
          {message}
        </p>
      )}

      {confirmOpen}

      {dialog?.kind === 'actions' && (
        <div className="modale-fond" role="presentation" onClick={() => setDialog(null)}>
          <div className="modale" role="dialog" aria-modal="true" aria-labelledby="actions-titre" onClick={(e) => e.stopPropagation()}>
            <h2 id="actions-titre">{dialog.p.name}</h2>
            <div className="liste-actions">
              <button type="button" className="bouton bouton-secondaire" disabled={!programSummary(dialog.p).ok} onClick={() => previewSaved(dialog.p, ROUTE)}>
                Aperçu du déroulé
              </button>
              <button type="button" className="bouton bouton-secondaire" onClick={() => setDialog({ kind: 'renommer', p: dialog.p })}>
                Renommer
              </button>
              <button type="button" className="bouton bouton-secondaire" onClick={() => setDialog({ kind: 'dupliquer', p: dialog.p })}>
                Dupliquer
              </button>
              <button
                type="button"
                className="bouton bouton-exporter"
                onClick={() => {
                  const p = dialog.p;
                  setDialog(null);
                  void exportList([p], p.name);
                }}
              >
                Exporter ce programme
              </button>
              <button type="button" className="bouton bouton-danger" onClick={() => setDialog({ kind: 'supprimer', p: dialog.p })}>
                Supprimer
              </button>
              <button type="button" className="bouton bouton-discret" onClick={() => setDialog(null)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog?.kind === 'renommer' && (
        <ProgramForm
          title="Renommer le programme"
          confirmLabel="Valider"
          initialName={dialog.p.name}
          initialCategory={dialog.p.category}
          exceptId={dialog.p.id}
          onCancel={() => setDialog(null)}
          onSubmit={(name, category) => {
            const p = dialog.p;
            setDialog(null);
            void update({ ...p, name, category }, 'Programme renommé.');
          }}
        />
      )}

      {dialog?.kind === 'dupliquer' && (
        <ProgramForm
          title="Dupliquer le programme"
          confirmLabel="Dupliquer"
          initialName={`${dialog.p.name} (copie)`.slice(0, 60)}
          initialCategory={dialog.p.category}
          onCancel={() => setDialog(null)}
          onSubmit={(name, category) => {
            const copy = { ...copyProgram(dialog.p, name), category, favorite: dialog.p.favorite } as Program;
            if (!copy.favorite) delete copy.favorite;
            setDialog(null);
            void update(copy, `« ${name} » est créé.`);
          }}
        />
      )}

      {dialog?.kind === 'supprimer' && (
        <ConfirmModal
          title="Supprimer ce programme ?"
          confirmLabel="Supprimer"
          danger
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            const p = dialog.p;
            setDialog(null);
            void programStore.remove(p.id).then((ok) => setMessage(ok ? `« ${p.name} » est supprimé.` : FAILED));
          }}
        >
          <p>« {dialog.p.name} » sera supprimé de cet appareil. Exportez-le d’abord si vous voulez le garder.</p>
        </ConfirmModal>
      )}

      {dialog?.kind === 'import' &&
        (dialog.plan.toAdd.length > 0 ? (
          <ConfirmModal title="Importer ces programmes ?" confirmLabel="Importer" onCancel={() => setDialog(null)} onConfirm={() => applyImport(dialog.plan)}>
            <ImportSummary plan={dialog.plan} />
          </ConfirmModal>
        ) : (
          <InfoModal title="Rien à importer" onClose={() => setDialog(null)}>
            <ImportSummary plan={dialog.plan} />
          </InfoModal>
        ))}

      {dialog?.kind === 'info' && (
        <InfoModal title={dialog.title} onClose={() => setDialog(null)}>
          <p>{dialog.text}</p>
        </InfoModal>
      )}
    </div>
  );
}

function ImportSummary({ plan }: { plan: ImportPlan }) {
  const n = plan.toAdd.length;
  return (
    <>
      {n > 0 && (
        <>
          <p>{n === 1 ? '1 programme sera ajouté :' : `${n} programmes seront ajoutés :`}</p>
          <ul className="liste-import">
            {plan.toAdd.map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
          </ul>
        </>
      )}
      {plan.alreadyThere.length > 0 && (
        <p>
          {plan.alreadyThere.length === 1 ? 'Déjà présent à l’identique : ' : `${plan.alreadyThere.length} déjà présents à l’identique : `}
          {plan.alreadyThere.join(', ')}.
        </p>
      )}
      {plan.invalid > 0 && <p>{plan.invalid === 1 ? '1 élément illisible est ignoré.' : `${plan.invalid} éléments illisibles sont ignorés.`}</p>}
    </>
  );
}

function InfoModal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <ConfirmModal title={title} confirmLabel="OK" single onConfirm={onClose} onCancel={onClose}>
      {children}
    </ConfirmModal>
  );
}
