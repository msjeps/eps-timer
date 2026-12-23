import type { ReactNode } from 'react';
import { currentRoute, navigate } from '../router';
import { retourDe } from '../rubriques';
import { AIDES } from '../aides';
import { ScreenHelp } from './ScreenHelp';

interface TopBarProps {
  title: string;
  /** Destination du bouton retour (défaut : accueil). */
  back?: string;
  right?: ReactNode;
}

export function TopBar({ title, back, right }: TopBarProps) {
  const aide = AIDES[currentRoute()];
  return (
    <div className="barre-haut">
      <button type="button" className="bouton bouton-discret bouton-icone" aria-label="Retour" onClick={() => navigate(back ?? retourDe(currentRoute()))}>
        {'←'}
      </button>
      <h1>{title}</h1>
      <div className="barre-haut-droite">
        {right}
        {aide && <ScreenHelp key={currentRoute()} titre={title} lignes={aide} />}
      </div>
    </div>
  );
}
