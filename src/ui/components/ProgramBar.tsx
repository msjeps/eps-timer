import { useEffect, useState } from 'react';
import { DEFAULT_CATEGORY, MODE_LABELS } from '../../programs/labels';
import type { Program, ProgramCategory, ProgramMode } from '../../programs/types';
import { createProgram, programStore, readLink, saveProgram, usePrograms, writeLink, type EditorLink } from '../programs';
import { ProgramForm } from './ProgramForm';

export interface EditorProgram {
  /** Programme enregistré ouvert dans l'éditeur (null : réglage libre). */
  link: EditorLink | null;
  /** Le réglage diffère de la version enregistrée. */
  dirty: boolean;
  /** Oublier le lien (ex. « Revenir à l'exemple »). */
  detach: () => void;
  setLink: (l: EditorLink | null) => void;
}

/** État « programme ouvert » d'un éditeur. */
export function useEditorProgram(mode: ProgramMode, model: Program['data']): EditorProgram {
  const { loaded, programs } = usePrograms();
  const [stored, setStored] = useState<EditorLink | null>(() => readLink(mode));
  // Programme supprimé entre-temps : le lien tombe.
  const gone = stored !== null && loaded && !programs.some((p) => p.id === stored.id);
  useEffect(() => {
    if (gone) {
      writeLink(mode, null);
      setStored(null);
    }
  }, [gone, mode]);
  // Nom et catégorie à jour (renommage depuis Mes programmes).
  const current = stored ? programs.find((p) => p.id === stored.id) : undefined;
  const link = gone || !stored ? null : current ? { ...stored, name: current.name, category: current.category } : stored;
  const setLink = (l: EditorLink | null) => {
    writeLink(mode, l);
    setStored(l);
  };
  return { link, dirty: link ? link.saved !== JSON.stringify(model) : true, detach: () => setLink(null), setLink };
}

interface ProgramBarProps {
  mode: ProgramMode;
  model: Program['data'];
  prog: EditorProgram;
}

const FAILED = 'Enregistrement impossible : la mémoire de l’appareil est pleine ou bloquée.';

/** Bandeau d'éditeur : nom du programme ouvert, enregistrer, enregistrer une copie. */
export function ProgramBar({ mode, model, prog }: ProgramBarProps) {
  const [form, setForm] = useState<'nouveau' | 'copie' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { link, dirty } = prog;

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const linkTo = (p: Program) => prog.setLink({ id: p.id, name: p.name, category: p.category, saved: JSON.stringify(p.data) });

  const save = async () => {
    if (!link) return;
    const current = programStore.get(link.id);
    if (!current) return;
    const next = { ...current, data: JSON.parse(JSON.stringify(model)), updatedAt: new Date().toISOString() } as Program;
    linkTo(next);
    setMessage((await saveProgram(next)) ? `« ${next.name} » est enregistré.` : FAILED);
  };

  const saveNew = async (name: string, category: ProgramCategory) => {
    setForm(null);
    const p = createProgram(mode, JSON.parse(JSON.stringify(model)), name, category);
    linkTo(p);
    setMessage((await saveProgram(p)) ? `« ${p.name} » est ajouté à Mes programmes.` : FAILED);
  };

  return (
    <div className="bandeau-programme">
      <p className="bandeau-programme-texte">
        {link ? (
          <>
            <strong>{link.name}</strong>
            <span className={dirty ? 'etat-programme modifie' : 'etat-programme'}>{dirty ? 'Modifications non enregistrées' : 'Enregistré'}</span>
          </>
        ) : (
          <span className="etat-programme">Réglage non enregistré dans Mes programmes</span>
        )}
      </p>
      <div className="rangee-boutons">
        {link && (
          <button type="button" className="bouton bouton-secondaire" disabled={!dirty} onClick={save}>
            Enregistrer
          </button>
        )}
        <button type="button" className={link ? 'bouton bouton-discret' : 'bouton bouton-secondaire'} onClick={() => setForm(link ? 'copie' : 'nouveau')}>
          {link ? 'Enregistrer une copie' : 'Enregistrer'}
        </button>
      </div>
      {message && (
        <p className="message-info" role="status">
          {message}
        </p>
      )}
      {form && (
        <ProgramForm
          title={form === 'copie' ? 'Enregistrer une copie' : 'Enregistrer dans Mes programmes'}
          confirmLabel="Enregistrer"
          initialName={form === 'copie' && link ? `${link.name} (copie)`.slice(0, 60) : MODE_LABELS[mode]}
          initialCategory={link ? link.category : DEFAULT_CATEGORY[mode]}
          onSubmit={saveNew}
          onCancel={() => setForm(null)}
        />
      )}
    </div>
  );
}
