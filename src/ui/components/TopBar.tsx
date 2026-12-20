import type { ReactNode } from 'react';
import { currentRoute, navigate } from '../router';
import { BACK_OF } from '../rubriques';

interface TopBarProps {
  title: string;
  /** Destination du bouton retour (défaut : accueil). */
  back?: string;
  right?: ReactNode;
}

export function TopBar({ title, back, right }: TopBarProps) {
  return (
    <div className="barre-haut">
      <button type="button" className="bouton bouton-discret bouton-icone" aria-label="Retour" onClick={() => navigate(back ?? BACK_OF[currentRoute()] ?? '#/')}>
        {'←'}
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </div>
  );
}
