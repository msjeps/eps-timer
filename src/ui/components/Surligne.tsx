import { cloneElement, isValidElement, type ReactNode } from 'react';
import { decouper } from '../surlignage';

/** Colore les noms des rubriques et des fonctions dans un texte d’aide, quel que soit son balisage. */
export function surligner(node: ReactNode): ReactNode {
  if (typeof node === 'string') {
    return decouper(node).map((m, i) =>
      m.genre ? (
        <strong key={i} className={`aide-${m.genre}`}>
          {m.texte}
        </strong>
      ) : (
        m.texte
      ),
    );
  }
  if (Array.isArray(node)) return node.map(surligner);
  if (isValidElement<{ children?: ReactNode }>(node) && node.props.children !== undefined) {
    return cloneElement(node, undefined, surligner(node.props.children));
  }
  return node;
}
