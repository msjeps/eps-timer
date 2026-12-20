import { totalDurationMs } from '../../engine/timeline';
import { compileSteppedTest, type SteppedTest } from '../../programs/tests';
import { EditorFooter } from '../components/EditorFooter';
import { TopBar } from '../components/TopBar';
import { openPreview, startProgram } from '../launch';

/** Test à paliers avec bande de bips (Luc Léger, Léger-Boucher). */
export function SteppedTestScreen({ test }: { test: SteppedTest }) {
  const timeline = compileSteppedTest(test);
  const meta = { title: test.title, returnTo: test.route };
  return (
    <div className="page page-editeur">
      <TopBar title={test.title} />
      <p className="definition">
        <strong>{test.title}</strong> : {test.description}
      </p>
      <div className="section section-effort">
        <h2>Déroulé</h2>
        <p>{test.rule}</p>
        <p className="aide">
          Bande-son avec la voix de Nathalie : « Départ au signal long », décompte, bip long de départ, un bip à chaque plot, et l’annonce de chaque palier
          validé avec sa vitesse (le palier est aussi écrit à l’écran). L’appli n’ajoute aucun autre son. Mets le volume de la tablette assez fort pour tout le groupe et évite
          de mettre en pause pendant le test.
        </p>
      </div>
      <EditorFooter
        totalMs={totalDurationMs(timeline)}
        errors={[]}
        onPreview={() => openPreview(timeline, meta)}
        onStart={() => startProgram(timeline, meta)}
      />
    </div>
  );
}
