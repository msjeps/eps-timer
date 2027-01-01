import { useState } from 'react';
import { StartSpeed } from '../components/StartSpeed';
import { TuileTitre } from '../components/TuileTitre';
import { totalDurationMs } from '../../engine/timeline';
import { compileSteppedTest, type SteppedTest } from '../../programs/tests';
import { EditorFooter } from '../components/EditorFooter';
import { CaseConsigne } from '../components/CaseConsigne';
import { avecConsigne, type ConsigneId } from '../../programs/consignes';
import { TestFiche } from '../components/TestFiche';
import { SuiviEleves } from '../components/SuiviEleves';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';

/** Test à paliers avec bande de bips (Luc Léger, Léger-Boucher). */
export function SteppedTestScreen({ test }: { test: SteppedTest }) {
  const [depart, setDepart] = useState(test.v0);
  const [consigne, setConsigne] = useState(true);
  const idConsigne = `${test.id === 'luc-leger' ? 'LUCLEGER' : 'LEGERBOUCHER'}_${depart}` as ConsigneId;
  const bande = compileSteppedTest(test, (depart - test.v0) / test.pas + 1);
  const place = test.id === 'luc-leger' ? 'sur la ligne de départ' : 'à un plot';
  const timeline = consigne ? avecConsigne(bande, idConsigne, `Écoute la consigne, puis place-toi ${place}.`) : bande;
  const meta = { title: test.title, returnTo: test.route };
  return (
    <div className="page page-editeur">
      <TopBar title={test.title} />
      <TestFiche id={test.id} />
      <StartSpeed key={test.id} value={depart} v0={test.v0} pas={test.pas} onChange={setDepart} />
      <div className="section section-effort fiche-bloc">
        <h2 className="titre-carte"><TuileTitre t="Bande-son" />Bande-son</h2>
        <CaseConsigne id={idConsigne} coche={consigne} onChange={setConsigne} />
        <p className="aide">
          Voix de Nathalie : « Départ au signal long », décompte, bip long de départ, un bip à chaque repère, et l’annonce de chaque palier validé avec sa vitesse
          (le palier est aussi écrit à l’écran). Mettez le volume assez fort pour tout le groupe et évitez de mettre en pause pendant le test.
        </p>
      </div>
      <SuiviEleves {...(test.id === 'luc-leger' ? { libelle: 'VMA estimée à partir du test Luc Léger' } : {})} />
      <EditorFooter
        totalMs={totalDurationMs(timeline)}
        errors={[]}
        onPreview={() => openPreview(timeline, meta)}
        onStart={() => startProgram(timeline, meta)}
      />
    </div>
  );
}
