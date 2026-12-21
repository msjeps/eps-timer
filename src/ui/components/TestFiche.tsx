import { TuileTitre } from './TuileTitre';
import type { ReactNode } from 'react';
import { FICHES } from '../../programs/fiches';

function Liste({ titre, items }: { titre: string; items: string[] }) {
  return (
    <div className="section section-effort fiche-bloc">
      <h2 className="titre-carte"><TuileTitre t={titre} />{titre}</h2>
      <ul className="fiche-liste">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

/** Fiche d'un test : présentation identique pour tous les tests physiques. `extra` s'insère après le déroulement. */
export function TestFiche({ id, extra }: { id: string; extra?: ReactNode }) {
  const f = FICHES[id];
  if (!f) return null;
  return (
    <>
      <p className="definition">
        <strong>{f.title}</strong> · {f.genre}
      </p>
      {(f.fiabilite || f.facilite) && (
        <div className="fiche-notes">
          {f.fiabilite && (
            <span className="fiche-note">
              Fiabilité <strong>{f.fiabilite} / 10</strong>
            </span>
          )}
          {f.facilite && (
            <span className="fiche-note">
              Facilité en EPS <strong>{f.facilite} / 10</strong>
            </span>
          )}
        </div>
      )}
      <Liste titre="Principe" items={f.principe} />
      <Liste titre="Déroulement" items={f.deroulement} />
      {extra}
      <div className="section section-effort fiche-bloc">
        <h2 className="titre-carte"><TuileTitre t="Résultat" />Résultat</h2>
        <p>{f.resultat}</p>
      </div>
      <Liste titre="Avantages" items={f.avantages} />
      <Liste titre="Inconvénients" items={f.inconvenients} />
      <Liste titre="Matériel nécessaire" items={f.materiel} />
    </>
  );
}
