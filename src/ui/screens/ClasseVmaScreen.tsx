import { useState } from 'react';
import { basculerVma, CLASSE_VIDE, classeDepuis, donneUneVma, nombreCoureurs, VMA_CHOIX, VMA_MAX_CLASSE, type Classe } from '../../programs/classe';
import { passationGroupe, type TestGroupe } from '../../programs/groupe';
import { dateFr, vmaFr, type Passation } from '../../programs/suivi';
import { chargerClasse, enregistrerClasse } from '../classeStore';
import { ConfirmModal } from '../components/Modal';
import { TopBar } from '../components/TopBar';
import { TuileTitre } from '../components/TuileTitre';
import { UndoBar } from '../components/UndoBar';
import { useSuivi } from '../suiviStore';

/** Les VMA de la classe : reprises d’un test de cet appareil, ou touchées une à une. */
export function ClasseVmaScreen() {
  const suivi = useSuivi();
  const [classe, setClasse] = useState(chargerClasse);
  const [avant, setAvant] = useState<Classe | null>(null);
  const [message, setMessage] = useState('');
  const [aConfirmer, setAConfirmer] = useState<Classe | null>(null);
  /** null : rien choisi, le test le plus récent est proposé seul. */
  const [choix, setChoix] = useState<number[] | null>(null);

  const saisies = (Object.keys(suivi.groupe) as TestGroupe[]).flatMap((t) => {
    const s = suivi.groupe[t];
    return s && s.debut ? [passationGroupe(t, s, suivi.noms, suivi.nombreGroupe, suivi.tourM)] : [];
  });
  const tests: Passation[] = [...suivi.passations, ...saisies]
    .filter((p) => donneUneVma(p.test) && Object.keys(p.arrets).length > 0)
    .sort((a, b) => b.id - a.id);
  const coches = choix ?? tests.slice(0, 1).map((p) => p.id);

  const changer = (suivante: Classe, annulable?: string) => {
    setAvant(annulable ? classe : null);
    setMessage(annulable ?? '');
    setClasse(suivante);
    enregistrerClasse(suivante);
  };
  const reprendre = () => {
    const suivante = classeDepuis(tests.filter((p) => coches.indexOf(p.id) >= 0));
    if (classe.lignes.length > 0) setAConfirmer(suivante);
    else changer(suivante);
  };
  const toucher = (vma: number) => {
    const retiree = classe.lignes.find((l) => l.vma === vma);
    changer(basculerVma(classe, vma), retiree && retiree.noms.length > 0 ? `VMA ${vmaFr(vma)} retirée avec ses coureurs.` : undefined);
  };

  const n = classe.lignes.length;
  const coureurs = nombreCoureurs(classe);
  const proposees = VMA_CHOIX.concat(classe.lignes.map((l) => l.vma).filter((v) => VMA_CHOIX.indexOf(v) < 0)).sort((a, b) => a - b);

  return (
    <div className="page">
      <TopBar title="VMA de la classe" />

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Reprendre un test" />Reprendre un test</h2>
        {tests.length === 0 ? (
          <p className="aide">Aucun test avec des résultats en VMA sur cet appareil. Choisissez les VMA ci-dessous.</p>
        ) : (
          <>
            {tests.map((p) => (
              <label key={p.id} className="ligne-case">
                <input type="checkbox" checked={coches.indexOf(p.id) >= 0} onChange={(e) => setChoix(e.target.checked ? [...coches, p.id] : coches.filter((x) => x !== p.id))} />
                <span>
                  {p.test}, {dateFr(p.id)} ({Object.keys(p.arrets).length} coureur{Object.keys(p.arrets).length > 1 ? 's' : ''})
                </span>
              </label>
            ))}
            <button type="button" className="bouton bouton-secondaire" disabled={coches.length === 0} onClick={reprendre}>
              Reprendre ces résultats
            </button>
          </>
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Choisir à la main" />Choisir à la main</h2>
        <p className="aide">Touchez les VMA présentes (km/h), {VMA_MAX_CLASSE} au plus.</p>
        <div className="grille-vma">
          {proposees.map((v) => {
            const choisie = classe.lignes.some((l) => l.vma === v);
            return (
              <button key={v} type="button" className="bouton-vma" aria-pressed={choisie} disabled={!choisie && n >= VMA_MAX_CLASSE} onClick={() => toucher(v)}>
                {String(v).replace('.', ',')}
              </button>
            );
          })}
        </div>
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Qui est à quelle VMA" />Qui est à quelle VMA</h2>
        {n === 0 ? (
          <p className="aide">Aucune VMA pour l’instant.</p>
        ) : (
          <>
            <p role="status">
              {n} VMA{coureurs > 0 ? `, ${coureurs} coureur${coureurs > 1 ? 's' : ''}` : ''}
            </p>
            {classe.source && <p className="aide">Reprise : {classe.source}</p>}
            {n > VMA_MAX_CLASSE && <p className="aide">Plus de {VMA_MAX_CLASSE} VMA : l’affichage en séance sera très serré.</p>}
            <ul className="liste-classe">
              {classe.lignes.map((l) => (
                <li key={l.vma}>
                  <strong>{vmaFr(l.vma)} km/h</strong>
                  <span>{l.noms.length > 0 ? `${l.noms.length} : ${l.noms.join(', ')}` : 'choisie à la main'}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="bouton bouton-discret" onClick={() => changer(CLASSE_VIDE, 'Classe effacée.')}>
              Effacer la classe
            </button>
          </>
        )}
      </div>

      {aConfirmer && (
        <ConfirmModal
          title="Remplacer la classe ?"
          confirmLabel="Remplacer"
          onCancel={() => setAConfirmer(null)}
          onConfirm={() => {
            changer(aConfirmer, 'Classe remplacée.');
            setAConfirmer(null);
          }}
        >
          <p>Les VMA actuelles sont remplacées par celles du test choisi.</p>
        </ConfirmModal>
      )}
      {avant && <UndoBar message={message} onUndo={() => changer(avant)} onClose={() => setAvant(null)} />}
    </div>
  );
}
