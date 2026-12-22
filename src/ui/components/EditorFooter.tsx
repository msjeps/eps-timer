import { formatDurationLabel } from '../../engine/format';
import { SoundOffNotice } from './SoundOffNotice';

interface EditorFooterProps {
  totalMs: number;
  errors: string[];
  onPreview: () => void;
  onStart: () => void;
}

/** Bas d'éditeur, toujours visible : durée totale, aperçu du déroulé, démarrer. */
export function EditorFooter({ totalMs, errors, onPreview, onStart }: EditorFooterProps) {
  const ok = errors.length === 0;
  return (
    <div className="pied-editeur">
      <SoundOffNotice />
      <div className="pied-editeur-total" aria-live="polite">
        {ok ? (
          <>
            Durée totale <strong className="chiffres">{formatDurationLabel(totalMs)}</strong>
          </>
        ) : (
          <span className="texte-erreur">{errors.length === 1 ? '1 réglage à corriger' : `${errors.length} réglages à corriger`}</span>
        )}
      </div>
      <div className="rangee-boutons">
        <button type="button" className="bouton bouton-secondaire" disabled={!ok} onClick={onPreview}>
          Aperçu du déroulé
        </button>
        <button type="button" className="bouton bouton-primaire" disabled={!ok} onClick={onStart}>
          Démarrer
        </button>
      </div>
    </div>
  );
}
