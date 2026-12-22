import { TuileTitre } from '../components/TuileTitre';
import { useEffect, useState } from 'react';
import { CATEGORY_LABELS } from '../../programs/labels';
import { LIBRARY } from '../../programs/library';
import { CATEGORIES } from '../../programs/shape';
import { useOpenInEditor } from '../components/OpenInEditor';
import { SoundOffNotice } from '../components/SoundOffNotice';
import { TopBar } from '../components/TopBar';
import { copyProgram, saveProgram, startSaved, usePrograms } from '../programs';
import { navigate } from '../router';
import { programSummary } from './ProgramsScreen';

const ROUTE = '#/bibliotheque';

/** Bibliothèque préchargée : programmes types, en lecture seule. */
export function LibraryScreen() {
  const { loaded } = usePrograms();
  const [message, setMessage] = useState<string | null>(null);
  const [requestOpen, confirmOpen] = useOpenInEditor();

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(t);
  }, [message]);

  return (
    <div className="page">
      <TopBar title="Bibliothèque" />
      <SoundOffNotice />
      <p className="aide">
        Des programmes types, à lancer tels quels ou à adapter. « Modifier » ouvre le programme dans son éditeur ; « Copier » l’ajoute à Mes programmes.
      </p>

      {CATEGORIES.map((cat) => {
        const entries = LIBRARY.filter((e) => e.program.category === cat);
        if (entries.length === 0) return null;
        return (
          <div key={cat} className="section">
            <h2 className="titre-carte"><TuileTitre t={CATEGORY_LABELS[cat]} />{CATEGORY_LABELS[cat]}</h2>
            <ul className="liste-programmes">
              {entries.map(({ program: p, description }) => (
                <li key={p.id} className="carte-programme">
                  <strong className="carte-programme-nom">{p.name}</strong>
                  <span className="carte-programme-info">{programSummary(p).text}</span>
                  <p className="carte-programme-description">{description}</p>
                  <div className="rangee-boutons carte-programme-actions">
                    <button type="button" className="bouton bouton-primaire" onClick={() => startSaved(p, ROUTE)}>
                      Démarrer
                    </button>
                    <button type="button" className="bouton bouton-secondaire" onClick={() => requestOpen(p, false)}>
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="bouton bouton-discret"
                      disabled={!loaded}
                      aria-label={`Copier « ${p.name} » dans Mes programmes`}
                      onClick={async () => {
                        const ok = await saveProgram(copyProgram(p));
                        setMessage(ok ? `« ${p.name} » est copié dans Mes programmes.` : 'Enregistrement impossible : la mémoire de l’appareil est pleine ou bloquée.');
                      }}
                    >
                      Copier
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/programmes')}>
        Voir Mes programmes
      </button>

      {message && (
        <p className="message-flottant" role="status">
          {message}
        </p>
      )}
      {confirmOpen}
    </div>
  );
}
