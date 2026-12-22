import { useState } from 'react';
import { StartSpeed } from '../components/StartSpeed';
import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { compileSteppedTest, type SteppedTest } from '../../programs/tests';
import { EditorFooter } from '../components/EditorFooter';
import { TestFiche } from '../components/TestFiche';
import { SuiviEleves } from '../components/SuiviEleves';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';

/** Test à paliers avec bande de bips (Luc Léger, Léger-Boucher). */
export function SteppedTestScreen({ test }: { test: SteppedTest }) {
  const [depart, setDepart] = useState(test.v0);
  const timeline = compileSteppedTest(test, (depart - test.v0) / test.pas + 1);
  const meta = { title: test.title, returnTo: test.route };
  return (
    <div className="page page-editeur">
      <TopBar title={test.title} />
      <TestFiche id={test.id} />
      <StartSpeed key={test.id} value={depart} v0={test.v0} pas={test.pas} onChange={setDepart} />
      <div className="section section-effort fiche-bloc">
        <h2 className="titre-carte"><TuileTitre t="Bande-son" />Bande-son</h2>
        <p className="aide">
          Voix de Nathalie : « Départ au signal long », décompte, bip long de départ, un bip à chaque repère, et l’annonce de chaque palier validé avec sa vitesse
          (le palier est aussi écrit à l’écran). Mettez le volume assez fort pour tout le groupe et évitez de mettre en pause pendant le test.
        </p>
      </div>
      <SuiviEleves />
      <EditorFooter
        totalMs={totalDurationMs(timeline)}
        errors={[]}
        onPreview={() => openPreview(timeline, meta)}
        onStart={() => startProgram(timeline, meta)}
      />
    </div>
  );
}
