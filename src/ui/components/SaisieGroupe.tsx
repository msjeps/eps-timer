import { useRef, useState } from 'react';
import { XLSX_TYPE } from '../../engine/xlsx';
import { nomExport, saveFile, saveTextFile } from '../../platform/files';
import { bornerGroupe, chiffres, groupeCsv, groupeXlsx, MAX_GROUPE, MIN_GROUPE, passationGroupe, resultat, TITRES_GROUPE, type Ligne, type TestGroupe } from '../../programs/groupe';
import { lirePrenoms, vmaFr } from '../../programs/suivi';
import { effacerSerie, noterLigne, reglerSerie, reglerSuivi, useSuivi, useSuiviNonEnregistre } from '../suiviStore';
import { AlluresSerie } from './AlluresSerie';
import { ConfirmModal } from './Modal';
import { Stepper } from './Stepper';
import { lireListe } from './SuiviEleves';
import { TuileTitre } from './TuileTitre';

const COEFS = [100, 110, 115];

/** Sur la fiche d'un test sans suivi en direct : un résultat par élève, la vitesse calculée aussitôt. */
export function SaisieGroupe({ test }: { test: TestGroupe }) {
  const s = useSuivi();
  const nonEnregistre = useSuiviNonEnregistre();
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [allures, setAllures] = useState(false);
  const [aEffacer, setAEffacer] = useState<'noms' | 'resultats' | null>(null);
  const plots = test === 'test3624';
  const serie = s.groupe[test] ?? { debut: 0, coef: 100, lignes: [] };
  const nombre = s.nombreGroupe;
  const passation = passationGroupe(test, serie, s.noms, nombre, s.tourM);
  const releves = Object.keys(passation.arrets).length;
  const saisi = serie.lignes.some((l) => l && (l.a !== '' || l.b !== ''));
  const titres = TITRES_GROUPE[test];

  const importer = async (file: File) => {
    try {
      const prenoms = lirePrenoms(await lireListe(file));
      if (prenoms.length === 0) {
        setMessage('Aucun prénom trouvé dans ce fichier.');
        return;
      }
      reglerSuivi({ nombreGroupe: bornerGroupe(prenoms.length), noms: Array.from({ length: MAX_GROUPE }, (_, i) => prenoms[i] ?? '') });
      const enTrop = prenoms.length - MAX_GROUPE;
      setMessage(enTrop > 0 ? `${MAX_GROUPE} coureurs importés, ${enTrop} laissés de côté (${MAX_GROUPE} au maximum).` : `${prenoms.length} coureurs importés.`);
    } catch {
      setMessage('Fichier illisible.');
    }
  };
  const exporter = (ext: 'xlsx' | 'csv') => {
    const nom = nomExport(`EPS-TIMER_${plots ? '36-24' : test}`, ext);
    if (ext === 'xlsx') void saveFile(nom, groupeXlsx(test, serie, s.noms, nombre, s.tourM), XLSX_TYPE);
    else void saveTextFile(nom, groupeCsv(test, serie, s.noms, nombre, s.tourM), 'text/csv;charset=utf-8');
  };
  const champ = (i: number, cle: keyof Ligne, libelle: string) => (
    <input
      className="suivi-nom saisie-nombre"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={`${libelle}, coureur ${i + 1}`}
      value={serie.lignes[i]?.[cle] ?? ''}
      onChange={(e) => noterLigne(test, i, { [cle]: chiffres(e.target.value) })}
    />
  );

  return (
    <div className="section fiche-bloc">
      <h2 className="titre-carte">
        <TuileTitre t="Élèves" />
        Résultats du ou des coureurs testés
      </h2>
      <p className="aide">
        {plots ? 'Pour chaque coureur, le total des plots franchis sur les 10 courses.' : 'Pour chaque coureur, le nombre de tours complets et les mètres en plus.'} La vitesse se calcule
        aussitôt. Tout est gardé sur cet appareil jusqu’à « Effacer les résultats » : exportez avant de commencer un autre groupe.
      </p>
      {test === 'cooper5' && <p className="aide">Le test de 5 min donne une vitesse de référence : les allures calculées à partir d’elle ne valent pas des allures de VMA.</p>}
      <div className="champ">
        <label htmlFor="nombre-groupe">
          Nombre de coureurs (de {MIN_GROUPE} à {MAX_GROUPE})
        </label>
        <Stepper id="nombre-groupe" value={nombre} min={MIN_GROUPE} max={MAX_GROUPE} label="le nombre de coureurs" onChange={(nombreGroupe) => reglerSuivi({ nombreGroupe })} />
      </div>
      {plots ? (
        <div className="champ">
          <span className="champ-titre">Coefficient de la VMA estimée</span>
          <div className="allures-pcts">
            {COEFS.map((c) => (
              <label key={c} className="ligne-case">
                <input type="radio" name="coef-groupe" checked={serie.coef === c} onChange={() => reglerSerie(test, { coef: c })} />
                <span>{c} %</span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="champ">
          <label htmlFor="longueur-tour">Longueur d’un tour (m)</label>
          <Stepper id="longueur-tour" value={s.tourM} min={50} max={500} step={10} label="la longueur du tour" onChange={(tourM) => reglerSuivi({ tourM })} />
        </div>
      )}
      {!plots && (
        <>
          <label className="ligne-case">
            <input type="checkbox" checked={s.compterTours} onChange={(e) => reglerSuivi({ compterTours: e.target.checked })} />
            <span>Compter les tours pendant la course (une case par coureur, à toucher à chaque tour)</span>
          </label>
          {s.compterTours && saisi && <p className="aide">Des résultats sont déjà saisis : avant un nouveau test, exportez-les puis effacez-les, sinon les tours s’ajoutent.</p>}
        </>
      )}
      <div className={`saisie-groupe${plots ? ' saisie-plots' : ''}`}>
        <div className="saisie-ligne saisie-entete" aria-hidden="true">
          <span>Coureur</span>
          <span>{plots ? 'Plots' : 'Tours'}</span>
          {!plots && <span>+ mètres</span>}
          <span>{titres.vitesse}</span>
        </div>
        {Array.from({ length: nombre }, (_, i) => {
          const r = resultat(test, serie.lignes[i], s.tourM, serie.coef);
          return (
            <div className="saisie-ligne" key={i}>
              <input
                className="suivi-nom"
                type="text"
                maxLength={30}
                autoComplete="off"
                aria-label={`Prénom du coureur ${i + 1}`}
                placeholder={`Coureur ${i + 1}`}
                value={s.noms[i] ?? ''}
                onChange={(e) => reglerSuivi({ noms: s.noms.map((x, j) => (j === i ? e.target.value : x)) })}
              />
              {champ(i, 'a', plots ? 'Plots' : 'Tours')}
              {!plots && champ(i, 'b', 'Mètres en plus')}
              <output className="chiffres saisie-vitesse">
                {r === null ? '–' : r.vitesse === null ? 'à vérifier' : `${vmaFr(r.vitesse)} km/h`}
                {r !== null && !plots && <small>{r.valeur} m</small>}
              </output>
            </div>
          );
        })}
      </div>
      {test === 'cooper12' && Object.values(passation.arrets).some((a) => a.vma < 11.62) && (
        <p className="aide">Sous environ 2 324 m, la VMA de la formule de Cooper est plus basse que la vitesse moyenne tenue pendant les 12 minutes.</p>
      )}
      {nonEnregistre && (
        <p className="aide" role="alert">
          Attention : la saisie ne peut pas être enregistrée sur cet appareil. Exportez avant de quitter.
        </p>
      )}
      <div className="rangee-boutons enroulee">
        <button type="button" className="bouton bouton-secondaire" onClick={() => fichier.current?.click()}>
          Importer une liste CSV
        </button>
        <button type="button" className="bouton bouton-ghost" disabled={s.noms.every((n) => n === '')} onClick={() => setAEffacer('noms')}>
          Effacer les prénoms
        </button>
      </div>
      <input
        ref={fichier}
        type="file"
        accept=".csv,.txt,text/csv,text/plain"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importer(f);
          e.target.value = '';
        }}
      />
      {message && (
        <p className="aide" role="status">
          {message}
        </p>
      )}
      {saisi && (
        <>
          <div className="rangee-boutons enroulee">
            <button type="button" className="bouton bouton-primaire" onClick={() => exporter('xlsx')}>
              Exporter les résultats (Excel / Sheets)
            </button>
            <button type="button" className="bouton bouton-secondaire" onClick={() => exporter('csv')}>
              Exporter les résultats (CSV)
            </button>
            <button type="button" className="bouton bouton-ghost" onClick={() => setAEffacer('resultats')}>
              Effacer les résultats
            </button>
          </div>
          {releves > 0 && (
            <>
              <div className="rangee-boutons">
                <button type="button" className="bouton bouton-secondaire" aria-expanded={allures} onClick={() => setAllures(!allures)}>
                  {allures ? 'Masquer les allures' : 'Calculer les allures'}
                </button>
              </div>
              {allures && <AlluresSerie passations={[passation]} />}
            </>
          )}
        </>
      )}
      {aEffacer && (
        <ConfirmModal
          title={aEffacer === 'noms' ? 'Effacer les prénoms ?' : 'Effacer les résultats ?'}
          confirmLabel="Effacer"
          danger
          onCancel={() => setAEffacer(null)}
          onConfirm={() => {
            if (aEffacer === 'noms') reglerSuivi({ noms: Array(MAX_GROUPE).fill('') });
            else effacerSerie(test);
            setMessage('');
            setAEffacer(null);
          }}
        >
          <p>{aEffacer === 'noms' ? 'Les résultats saisis sont gardés.' : `Les résultats saisis pour ce test seront perdus. Exportez-les d’abord si vous en avez besoin.`}</p>
        </ConfirmModal>
      )}
    </div>
  );
}
