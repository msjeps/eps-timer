import { useEffect, useRef, type ReactNode } from 'react';

interface ConfirmModalProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  /** Simple message : un seul bouton (confirmLabel). */
  single?: boolean;
  /**
   * Choix obligatoire : toucher le fond ou Échap ne fait rien, et le bouton
   * pré-sélectionné est la confirmation. À utiliser quand « annuler » efface.
   */
  mustChoose?: boolean;
  /** Troisième choix facultatif. */
  extra?: { label: string; onClick: () => void } | undefined;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Modale maison (jamais de confirm() natif : bloque le plein écran et la WebView). */
export function ConfirmModal({ title, children, confirmLabel, cancelLabel = 'Annuler', danger = false, single = false, mustChoose = false, extra, onConfirm, onCancel }: ConfirmModalProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    (mustChoose ? confirmRef : cancelRef).current?.focus();
    if (mustChoose) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel, mustChoose]);

  return (
    <div className="modale-fond" role="presentation" onClick={mustChoose ? undefined : onCancel}>
      <div className="modale" role="dialog" aria-modal="true" aria-labelledby="modale-titre" onClick={(e) => e.stopPropagation()}>
        <h2 id="modale-titre">{title}</h2>
        <div>{children}</div>
        <div className="rangee-boutons">
          {!single && (
            <button ref={cancelRef} type="button" className="bouton bouton-discret" onClick={onCancel}>
              {cancelLabel}
            </button>
          )}
          {extra && (
            <button type="button" className="bouton bouton-secondaire" onClick={extra.onClick}>
              {extra.label}
            </button>
          )}
          <button ref={confirmRef} type="button" className={`bouton ${danger ? 'bouton-danger' : 'bouton-primaire'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
