import { TuileTitre } from '../components/TuileTitre';
import { useState } from 'react';
import { StartSpeed } from '../components/StartSpeed';
import { totalDurationMs } from '../../engine/timeline';
import { compileVameval } from '../../programs/tests';
import { formatDurationLabel } from '../../engine/format';
import { EditorFooter } from '../components/EditorFooter';
import { TestFiche } from '../components/TestFiche';
import { SuiviEleves } from '../components/SuiviEleves';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';

const META = { title: 'VAMEVAL', returnTo: '#/vameval' };

/** Test VAMEVAL : bande-son enregistrée, avec ou sans la consigne parlée au début. */
export function VamevalScreen() {
  const [consigne, setConsigne] = useState(true);
  const [depart, setDepart] = useState(8);
  // La consigne annonce un départ à 8 km/h : elle n'est proposée que dans ce cas.
  const timeline = compileVameval(consigne && depart === 8, (depart - 8) / 0.5 + 1);

  return (
    <div className="page page-editeur">
      <TopBar title="VAMEVAL" />
      <TestFiche id="vameval" />
      <StartSpeed value={depart} v0={8} pas={0.5} onChange={setDepart} />
      <div className="section section-effort fiche-bloc">
        <h2 className="titre-carte"><TuileTitre t="Bande-son" />Bande-son</h2>
        {depart === 8 ? (
          <label className="ligne-case">
            <input type="checkbox" checked={consigne} onChange={(e) => setConsigne(e.target.checked)} />
            <span>Écouter la consigne avant de démarrer le test (environ 48 s)</span>
          </label>
        ) : (
          <p className="aide">La consigne enregistrée annonce un départ à 8 km/h : elle n’est pas lue.</p>
        )}
        <p className="aide">
          Durée totale : {formatDurationLabel(totalDurationMs(timeline))}. Mettez le volume assez fort pour tout le groupe et évitez de mettre en pause pendant
          le test.
        </p>
      </div>
      <SuiviEleves />
      <EditorFooter
        totalMs={totalDurationMs(timeline)}
        errors={[]}
        onPreview={() => openPreview(timeline, META)}
        onStart={() => startProgram(timeline, META)}
      />
    </div>
  );
}
