import { TuileTitre } from './TuileTitre';
import type { ReactNode } from 'react';
import { FICHES } from '../../programs/fiches';
import { SCHEMAS } from '../../programs/schemas';
import { AnimationTest } from './AnimationTest';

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

/** Fiche d'un test : présentation identique pour tous les tests physiques. L'animation et `extra` s'insèrent après le déroulement. */
export function TestFiche({ id, extra }: { id: string; extra?: ReactNode }) {
  const f = FICHES[id];
  if (!f) return null;
  const schema = SCHEMAS[id];
  return (
    <>
      <p className="definition">
        <strong>{f.title}</strong> · {f.genre}
      </p>
      <Liste titre="Principe" items={f.principe} />
      <Liste titre="Déroulement" items={f.deroulement} />
      {schema && <AnimationTest key={id} src={schema.src} alt={schema.alt} />}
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
