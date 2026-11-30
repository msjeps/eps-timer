import { useEffect, useRef, type ReactNode } from 'react';

interface ConfirmModalProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  /** Simple message : un seul bouton (confirmLabel). */
  single?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Modale maison (jamais de confirm() natif : bloque le plein écran et la WebView). */
export function ConfirmModal({ title, children, confirmLabel, cancelLabel = 'Annuler', danger = false, single = false, onConfirm, onCancel }: ConfirmModalProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="modale-fond" role="presentation" onClick={onCancel}>
      <div className="modale" role="dialog" aria-modal="true" aria-labelledby="modale-titre" onClick={(e) => e.stopPropagation()}>
        <h2 id="modale-titre">{title}</h2>
        <div>{children}</div>
        <div className="rangee-boutons">
          {!single && (
            <button ref={cancelRef} type="button" className="bouton bouton-discret" onClick={onCancel}>
              {cancelLabel}
            </button>
          )}
          <button type="button" className={`bouton ${danger ? 'bouton-danger' : 'bouton-primaire'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
