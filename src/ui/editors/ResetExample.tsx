import { useState } from 'react';
import { ConfirmModal } from '../components/Modal';

/** « Revenir à l'exemple » : remet l'éditeur à son programme de départ (confirmé). */
export function ResetExample({ what, onReset }: { what: string; onReset: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button type="button" className="bouton bouton-discret bouton-reinit" onClick={() => setAsk(true)}>
        Revenir à l'exemple
      </button>
      {ask && (
        <ConfirmModal
          title="Revenir à l'exemple ?"
          confirmLabel="Revenir à l'exemple"
          danger
          onCancel={() => setAsk(false)}
          onConfirm={() => {
            setAsk(false);
            onReset();
            window.scrollTo(0, 0);
          }}
        >
          <p>Tes réglages actuels pour {what} seront remplacés par l'exemple de départ.</p>
        </ConfirmModal>
      )}
    </>
  );
}
