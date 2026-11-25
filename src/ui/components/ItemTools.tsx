import type { ReactNode } from 'react';

interface ItemToolsProps {
  /** Nom de l'élément pour les libellés d'accessibilité (« la séquence 2 »). */
  what: string;
  canUp: boolean;
  canDown: boolean;
  canDuplicate: boolean;
  canDelete: boolean;
  onUp: () => void;
  onDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** Bouton supplémentaire (ex. « Couleur »). */
  extra?: ReactNode;
  /** Second bouton supplémentaire (ex. « Sons »). */
  extra2?: ReactNode;
}

/** Barre d'outils d'un élément de liste : monter, descendre, dupliquer, supprimer. */
export function ItemTools({ what, canUp, canDown, canDuplicate, canDelete, onUp, onDown, onDuplicate, onDelete, extra, extra2 }: ItemToolsProps) {
  return (
    <div className="outils-element">
      <button type="button" className="bouton-outil" aria-label={`Monter ${what}`} disabled={!canUp} onClick={onUp}>
        {'↑'}
      </button>
      <button type="button" className="bouton-outil" aria-label={`Descendre ${what}`} disabled={!canDown} onClick={onDown}>
        {'↓'}
      </button>
      {extra}
      {extra2}
      <button type="button" className="bouton-outil" aria-label={`Dupliquer ${what}`} disabled={!canDuplicate} onClick={onDuplicate}>
        Dupliquer
      </button>
      <button type="button" className="bouton-outil bouton-outil-danger" aria-label={`Supprimer ${what}`} disabled={!canDelete} onClick={onDelete}>
        Supprimer
      </button>
    </div>
  );
}
