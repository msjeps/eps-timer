import { useState } from 'react';
import { SuiviEleves } from '../components/SuiviEleves';
import { StartSpeed } from '../components/StartSpeed';
import { TuileTitre } from '../components/TuileTitre';
import { CaseConsigne } from '../components/CaseConsigne';
import { avecConsigne, type ConsigneId } from '../../programs/consignes';
import { totalDurationMs, type Timeline } from '../../engine/timeline';
import { INTERMITTENT, compileCooper, compileGacon, compileIft, compileTest3624, deroulementIft, distanceGacon, nombreFr, vitessePalier } from '../../programs/tests';
import { FICHES } from '../../programs/fiches';
import { EditorFooter } from '../components/EditorFooter';
import { TestFiche } from '../components/TestFiche';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';
import { navigate } from '../router';

export type TestId = 'test3624' | 'cooper5' | 'cooper6' | 'cooper12' | 'gacon' | 'ift';

export const TEST_ROUTES: Record<TestId, string> = {
  test3624: '#/test-3624',
  cooper5: '#/test-cooper5',
  cooper6: '#/test-cooper6',
  cooper12: '#/test-cooper12',
  gacon: '#/test-gacon',
  ift: '#/test-ift',
};

function timelineOf(id: TestId): Timeline {
  switch (id) {
    case 'test3624':
      return compileTest3624();
    case 'cooper5':
      return compileCooper(5);
    case 'cooper6':
      return compileCooper(6);
    case 'cooper12':
      return compileCooper(12);
    case 'gacon':
      return compileGacon();
    case 'ift':
      return compileIft();
  }
}

const CONSIGNE_DE: Partial<Record<TestId, ConsigneId>> = {
  cooper5: 'COOPER_5',
  cooper6: 'COOPER_6',
  cooper12: 'COOPER_12',
  gacon: 'GACON',
  ift: 'IFT3015',
};

function Paliers({ colonnes, valeur }: { colonnes: string[]; valeur: (p: number) => string[] }) {
  const lignes = Array.from({ length: INTERMITTENT.paliers }, (_, i) => i + 1);
  return (
    <table className="tableau-allures">
      <thead>
        <tr>
          <th scope="col">Palier</th>
          {colonnes.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {lignes.map((p) => (
          <tr key={p}>
            <th scope="row">{p}</th>
            {valeur(p).map((v, i) => (
              <td key={i}>{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Tableau({ id }: { id: 'gacon' | 'ift' }) {
  const ift = deroulementIft();
  return (
    <details className="fiche-bloc fiche-details">
      <summary>{id === 'gacon' ? 'Tableau des distances par palier' : 'Lignes et distances par palier'}</summary>
      {id === 'gacon' ? (
        <Paliers colonnes={['Vitesse', 'Distance en 45 s']} valeur={(p) => [`${nombreFr(vitessePalier(p), 1)} km/h`, `${nombreFr(distanceGacon(p))} m`]} />
      ) : (
        <Paliers colonnes={['Vitesse', 'En 30 s', 'De → à']} valeur={(p) => [`${nombreFr(vitessePalier(p), 1)} km/h`, `${nombreFr(ift[p - 1]!.distanceM, 1)} m`, `${ift[p - 1]!.depart} → ${ift[p - 1]!.arrivee}`]} />
      )}
    </details>
  );
}

/** Fiche d'un test lançable (Cooper, 5 min, 36/24, Gacon, 30-15 IFT) avec Aperçu et Lancer. */
export function TestScreen({ id }: { id: TestId }) {
  const [consigne, setConsigne] = useState(true);
  const [depart, setDepart] = useState<number>(INTERMITTENT.v0);
  const autreDepart = id === 'ift' && depart !== INTERMITTENT.v0;
  const idConsigne = autreDepart ? (`IFT3015_${depart}` as ConsigneId) : CONSIGNE_DE[id];
  const bande = autreDepart ? compileIft((depart - INTERMITTENT.v0) / INTERMITTENT.pas + 1) : timelineOf(id);
  const timeline = consigne && idConsigne ? avecConsigne(bande, idConsigne, 'Écoute la consigne, puis place-toi sur la ligne de départ.') : bande;
  const fiche = FICHES[id]!;
  const meta = { title: fiche.title, returnTo: TEST_ROUTES[id] };
  return (
    <div className="page page-editeur">
      <TopBar title={fiche.title} />
      <TestFiche
        id={id}
        extra={
          id === 'gacon' || id === 'ift' ? (
            <>
              {id === 'ift' && (
                <img className="schema-test" src="./schemas/30-15-ift.svg" width={720} height={420} alt="Animation du palier 1 : navettes entre les lignes A (0 m), B (20 m) et C (40 m), un bip à chaque ligne, puis marche jusqu’à la ligne A." />
              )}
              <Tableau id={id} />
            </>
          ) : undefined
        }
      />
      {id === 'ift' && <StartSpeed value={depart} v0={INTERMITTENT.v0} pas={INTERMITTENT.pas} onChange={setDepart} />}
      {timeline.tracks && timeline.tracks.length > 0 && (
        <div className="section section-effort fiche-bloc">
          <h2 className="titre-carte"><TuileTitre t="Bande-son" />Bande-son</h2>
          {idConsigne && <CaseConsigne id={idConsigne} coche={consigne} onChange={setConsigne} />}
          <p className="aide">
            Les bips et la voix sont dans la bande-son. Mettez le volume assez fort pour tout le groupe et évitez de mettre en pause pendant le test.
          </p>
        </div>
      )}
      {(id === 'gacon' || id === 'ift') && <SuiviEleves mesure={id === 'ift' ? 'VIFT' : 'VMI'} />}
      {id === 'test3624' && (
        <div className="rangee-boutons fiche-bloc">
          <button type="button" className="bouton bouton-secondaire" onClick={() => navigate('#/vma-3624')}>
            Ouvrir le calculateur 36/24
          </button>
        </div>
      )}
      <EditorFooter
        totalMs={totalDurationMs(timeline)}
        errors={[]}
        onPreview={() => openPreview(timeline, meta)}
        onStart={() => startProgram(timeline, meta)}
      />
    </div>
  );
}
