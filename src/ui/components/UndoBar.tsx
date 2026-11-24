import { useEffect } from 'react';

interface UndoBarProps {
  message: string;
  onUndo: () => void;
  onClose: () => void;
}

/** Bandeau « Séquence supprimée – Annuler » : une suppression se rattrape d'un toucher. */
export function UndoBar({ message, onUndo, onClose }: UndoBarProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 8000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  return (
    <div className="bandeau-annuler" role="status">
      <span>{message}</span>
      <button type="button" className="bouton bouton-secondaire" onClick={onUndo}>
        Annuler
      </button>
    </div>
  );
}
