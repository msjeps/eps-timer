import { ModeIcon } from '../components/ModeIcon';
import { TopBar } from '../components/TopBar';
import { compileCooper, compileTest3624 } from '../../programs/tests';
import { openPreview } from '../launch';
import { navigate } from '../router';
import { RUBRIQUES, type Entree } from '../rubriques';

/** Page d'une rubrique : ses modes et tests, en cartes. Les entrées annoncées sont grisées. */
export function RubriqueScreen({ route }: { route: string }) {
  const rub = RUBRIQUES.find((r) => r.route === route);
  if (!rub) return null;

  const open = (e: Entree) => {
    if (e.action === 'test3624') openPreview(compileTest3624(), { title: 'Test VMA 36/24', returnTo: '#/tests' });
    else if (e.action === 'cooper6') openPreview(compileCooper(6), { title: 'Demi-Cooper (6 min)', returnTo: '#/tests' });
    else if (e.action === 'cooper12') openPreview(compileCooper(12), { title: 'Test de Cooper (12 min)', returnTo: '#/tests' });
    else if (e.route) navigate(e.route);
  };

  return (
    <div className="page">
      <TopBar title={rub.title} />
      {rub.intro && <p className="aide rubrique-intro">{rub.intro}</p>}
      <div className="grille-modes">
        {rub.entrees.map((e) => (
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
    </div>
  );
}
