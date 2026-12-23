import { ModeIcon } from '../components/ModeIcon';
import { TopBar } from '../components/TopBar';
import { navigate } from '../router';
import { noterOrigine, RUBRIQUES, type Entree } from '../rubriques';

/** Page d'une rubrique : ses modes et tests, en cartes. Les entrées annoncées sont grisées. */
export function RubriqueScreen({ route }: { route: string }) {
  const rub = RUBRIQUES.find((r) => r.route === route);
  if (!rub) return null;

  const groupes: { titre: string; texte: string | undefined; entrees: Entree[] }[] = [];
  for (const e of rub.entrees) {
    const dernier = groupes[groupes.length - 1];
    if (e.groupe || !dernier) groupes.push({ titre: e.groupe ?? '', texte: e.groupeTexte, entrees: [e] });
    else dernier.entrees.push(e);
  }

  const open = (e: Entree) => {
    if (!e.route) return;
    noterOrigine(e.route, route);
    navigate(e.route);
  };

  return (
    <div className="page">
      <TopBar title={rub.title} />
      {rub.intro && <p className="aide rubrique-intro">{rub.intro}</p>}
      {groupes.map((g, i) => (
        <section key={g.titre ?? i}>
          {g.titre && <h2 className="titre-groupe">{g.titre}</h2>}
          {g.texte && <p className="definition">{g.texte}</p>}
          <div className="grille-modes">
            {g.entrees.map((e) => (
              <button
                key={e.title}
                type="button"
                disabled={e.soon === true}
                className={`carte-mode carte-mode-${e.couleur}${e.soon ? ' carte-bientot' : ''}`}
                onClick={() => open(e)}
              >
                <span className="carte-mode-tuile">
                  <ModeIcon name={e.icone} />
                </span>
                <strong>{e.title}</strong>
                <span className="carte-mode-texte">{e.soon ? 'Bientôt. ' : ''}{e.text}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
