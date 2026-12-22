import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CATEGORY_LABELS } from '../../programs/labels';
import { CATEGORIES, MAX_NAME } from '../../programs/shape';
import type { ProgramCategory } from '../../programs/types';
import { usePrograms } from '../programs';
import { ChoiceGroup } from './ChoiceGroup';

interface ProgramFormProps {
  title: string;
  confirmLabel: string;
  initialName: string;
  initialCategory: ProgramCategory;
  /** Programme renommé : son propre nom ne compte pas comme déjà pris. */
  exceptId?: string;
  onSubmit: (name: string, category: ProgramCategory) => void;
  onCancel: () => void;
}

/** Fenêtre « nom + catégorie » (enregistrer, renommer, copier). */
export function ProgramForm({ title, confirmLabel, initialName, initialCategory, exceptId, onSubmit, onCancel }: ProgramFormProps) {
  const { programs } = usePrograms();
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<ProgramCategory>(initialCategory);
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = name.trim();
  const taken = programs.some((p) => p.id !== exceptId && p.name.toLocaleLowerCase('fr') === trimmed.toLocaleLowerCase('fr'));

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (trimmed) onSubmit(trimmed, category);
  };

  return (
    <div className="modale-fond" role="presentation" onClick={onCancel}>
      <form className="modale" role="dialog" aria-modal="true" aria-labelledby="form-programme-titre" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2 id="form-programme-titre">{title}</h2>
        <div className="champ">
          <label htmlFor="nom-programme">Nom du programme</label>
          <input
            ref={inputRef}
            id="nom-programme"
            className="champ-nom"
            type="text"
            maxLength={MAX_NAME}
            value={name}
            autoComplete="off"
            onChange={(e) => setName(e.target.value)}
          />
          {taken && (
            <span className="texte-erreur" role="status">
              Un programme porte déjà ce nom.
            </span>
          )}
        </div>
        <div className="champ">
          <span className="etiquette">Catégorie</span>
          <ChoiceGroup label="Catégorie" value={category} options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))} onChange={setCategory} />
        </div>
        <div className="rangee-boutons">
          <button type="button" className="bouton bouton-discret" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className="bouton bouton-primaire" disabled={!trimmed}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
