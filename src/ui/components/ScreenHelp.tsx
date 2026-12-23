import { useState } from 'react';
import { HelpFrame } from './HelpModal';

/** Fenêtre d’aide d’un écran : quelques lignes sur ce qu’il y a à faire ici. */
export function ScreenHelpModal({ titre, lignes, onClose }: { titre: string; lignes: string[]; onClose: () => void }) {
  return (
    <HelpFrame titre={`Aide : ${titre}`} onClose={onClose}>
      {lignes.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </HelpFrame>
  );
}

/** Bouton « ? » de la barre du haut. */
export function ScreenHelp({ titre, lignes }: { titre: string; lignes: string[] }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <button type="button" className="bouton bouton-discret bouton-icone" aria-label="Aide de cet écran" onClick={() => setOuvert(true)}>
        ?
      </button>
      {ouvert && <ScreenHelpModal titre={titre} lignes={lignes} onClose={() => setOuvert(false)} />}
    </>
  );
}
