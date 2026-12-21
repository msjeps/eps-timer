import { TuileTitre } from '../components/TuileTitre';
import { useState } from 'react';
import { totalDurationMs } from '../../engine/timeline';
import { compileVameval } from '../../programs/tests';
import { formatDurationLabel } from '../../engine/format';
import { EditorFooter } from '../components/EditorFooter';
import { TestFiche } from '../components/TestFiche';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';

const META = { title: 'VAMEVAL', returnTo: '#/vameval' };

/** Test VAMEVAL : bande-son enregistrée, avec ou sans la consigne parlée au début. */
export function VamevalScreen() {
  const [consigne, setConsigne] = useState(true);
  const timeline = compileVameval(consigne);

  return (
    <div className="page page-editeur">
      <TopBar title="VAMEVAL" />
      <TestFiche id="vameval" />
      <div className="section section-effort fiche-bloc">
        <h2 className="titre-carte"><TuileTitre t="Bande-son" />Bande-son</h2>
        <label className="ligne-case">
          <input type="checkbox" checked={consigne} onChange={(e) => setConsigne(e.target.checked)} />
          <span>Lire d’abord la consigne (environ 48 s)</span>
        </label>
        <p className="aide">
          Durée totale : {formatDurationLabel(totalDurationMs(timeline))}. Mets le volume de la tablette assez fort pour tout le groupe ; l’appli ne
          rajoute aucun bip, ils sont dans la bande-son. Évite de mettre en pause pendant le test.
        </p>
      </div>
      <EditorFooter
        totalMs={totalDurationMs(timeline)}
        errors={[]}
        onPreview={() => openPreview(timeline, META)}
        onStart={() => startProgram(timeline, META)}
      />
    </div>
  );
}
