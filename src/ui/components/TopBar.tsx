import type { ReactNode } from 'react';
import { navigate } from '../router';

interface TopBarProps {
  title: string;
  /** Destination du bouton retour (défaut : accueil). */
  back?: string;
  right?: ReactNode;
}

export function TopBar({ title, back = '#/', right }: TopBarProps) {
  return (
    <div className="barre-haut">
      <button type="button" className="bouton bouton-discret bouton-icone" aria-label="Retour" onClick={() => navigate(back)}>
        {'←'}
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </div>
  );
}
