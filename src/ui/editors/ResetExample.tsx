import { useState } from 'react';
import { ConfirmModal } from '../components/Modal';

/** « Revenir à l'exemple » (ou « Tout effacer » si l'éditeur démarre vierge) : remet au programme de départ, après confirmation. */
export function ResetExample({ what, onReset, blank = false }: { what: string; onReset: () => void; blank?: boolean }) {
  const action = blank ? 'Tout effacer' : "Revenir à l'exemple";
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button type="button" className={`bouton ${blank ? 'bouton-effacer' : 'bouton-discret'} bouton-reinit`} onClick={() => setAsk(true)}>
        {action}
      </button>
      {ask && (
        <ConfirmModal
          title={`${action} ?`}
          confirmLabel={action}
          danger
          onCancel={() => setAsk(false)}
          onConfirm={() => {
            setAsk(false);
            onReset();
            window.scrollTo(0, 0);
          }}
        >
          <p>{blank ? `Vos réglages actuels pour ${what} seront effacés.` : `Vos réglages actuels pour ${what} seront remplacés par l'exemple de départ.`}</p>
        </ConfirmModal>
      )}
    </>
  );
}
