import type { CaseVma } from '../../programs/grilleVma';
import { vmaFr } from '../../programs/suivi';

/**
 * Une case par VMA de la classe. `ecouleS` : temps couru dans l’effort en distance
 * en cours ; la case change d’aspect quand son temps est atteint.
 */
export function GrilleVma({ cases, ecouleS }: { cases: CaseVma[]; ecouleS: number | null }) {
  return (
    <ul className={`seance-grille${cases.length > 12 ? ' dense' : ''}`} aria-label="Par VMA">
      {cases.map((c) => {
        const atteint = ecouleS !== null && c.secondes !== undefined && ecouleS >= c.secondes;
        return (
          <li key={c.vma} className={atteint ? 'atteint' : undefined}>
            <div className="case-vma-tete">
              <span>{vmaFr(c.vma)} km/h</span>
              {c.noms.length > 0 && <small aria-label={`${c.noms.length} coureur${c.noms.length > 1 ? 's' : ''}`}>×{c.noms.length}</small>}
            </div>
            <div className="case-vma-valeur chiffres">
              {atteint ? '✓ ' : ''}
              {c.valeur}
            </div>
            {c.noms.length > 0 && <div className="case-vma-noms">{c.noms.join(', ')}</div>}
          </li>
        );
      })}
    </ul>
  );
}
