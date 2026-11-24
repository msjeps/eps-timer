import { useCallback, useState } from 'react';
import { readJson, writeJson } from '../platform/storage';

export interface Draft<T> {
  model: T;
  /** Remplace le modèle (enregistré aussitôt). */
  set: (next: T) => void;
  /** Remplace le modèle en gardant l'ancien pour « Annuler » (suppressions). */
  setUndoable: (next: T, message: string) => void;
  undoMessage: string | null;
  undo: () => void;
  clearUndo: () => void;
}

/**
 * Brouillon d'éditeur : relu au démarrage (forme vérifiée, sinon exemple par
 * défaut) et enregistré à chaque modification dans localStorage.
 * La bibliothèque de programmes (IndexedDB) arrive en phase 5.
 */
export function useDraft<T>(key: string, isValidShape: (v: unknown) => v is T, makeDefault: () => T): Draft<T> {
  const [model, setModel] = useState<T>(() => {
    const saved = readJson<unknown>(key);
    return isValidShape(saved) ? saved : makeDefault();
  });
  const [undoState, setUndoState] = useState<{ previous: T; message: string } | null>(null);

  const set = useCallback(
    (next: T) => {
      setModel(next);
      writeJson(key, next);
    },
    [key],
  );
  const setUndoable = useCallback(
    (next: T, message: string) => {
      setUndoState({ previous: model, message });
      set(next);
    },
    [model, set],
  );
  const undo = useCallback(() => {
    if (undoState) set(undoState.previous);
    setUndoState(null);
  }, [undoState, set]);
  const clearUndo = useCallback(() => setUndoState(null), []);

  return { model, set, setUndoable, undoMessage: undoState?.message ?? null, undo, clearUndo };
}

/** Petites aides pour manipuler les listes sans les modifier en place. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  if (item !== undefined) copy.splice(to, 0, item);
  return copy;
}

export function replaceItem<T>(list: T[], index: number, item: T): T[] {
  const copy = list.slice();
  copy[index] = item;
  return copy;
}

export function insertAfter<T>(list: T[], index: number, item: T): T[] {
  const copy = list.slice();
  copy.splice(index + 1, 0, item);
  return copy;
}

export function removeItem<T>(list: T[], index: number): T[] {
  return list.filter((_, i) => i !== index);
}
