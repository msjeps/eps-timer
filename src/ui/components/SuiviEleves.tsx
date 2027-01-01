import { useRef, useState } from 'react';
import { nomExport, saveFile, saveTextFile } from '../../platform/files';
import { bornerNombre, dateFr, lirePrenoms, MAX_SUIVIS, mesureDe, mesureUnique, MIN_SUIVIS, suiviCsv, suiviXlsx, vmaFr, type Mesure } from '../../programs/suivi';
import { XLSX_TYPE } from '../../engine/xlsx';
import { MAX_GROUPE } from '../../programs/groupe';
import { reglerSuivi, useSuivi } from '../suiviStore';
import { AlluresSerie } from './AlluresSerie';
import { ConfirmModal } from './Modal';
import { Stepper } from './Stepper';
import { TuileTitre } from './TuileTitre';

/** Liste CSV d'Excel : UTF-8, sinon l'ancien codage Windows. */
export function lireListe(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const octets = reader.result as ArrayBuffer;
      try {
        resolve(new TextDecoder('utf-8', { fatal: true }).decode(octets));
      } catch {
        resolve(new TextDecoder('windows-1252').decode(octets));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** Sur l'écran d'un test à paliers : prénoms des élèves suivis et résultats relevés. */
export function SuiviEleves({ mesure = 'VMA', libelle = mesure }: { mesure?: Mesure; libelle?: string }) {
  const s = useSuivi();
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [allures, setAllures] = useState(false);
  const [aEffacer, setAEffacer] = useState<'noms' | 'resultats' | null>(null);

  const importer = async (file: File) => {
    try {
      const prenoms = lirePrenoms(await lireListe(file));
      if (prenoms.length === 0) {
        setMessage('Aucun prénom trouvé dans ce fichier.');
        return;
      }
      reglerSuivi({ nombre: bornerNombre(prenoms.length), noms: Array.from({ length: MAX_GROUPE }, (_, i) => prenoms[i] ?? '') });
      const enTrop = prenoms.length - MAX_SUIVIS;
      setMessage(enTrop > 0 ? `${MAX_SUIVIS} coureurs importés, ${enTrop} laissés de côté (${MAX_SUIVIS} au maximum).` : `${prenoms.length} coureurs importés.`);
    } catch {
      setMessage('Fichier illisible.');
    }
  };
  const seriesVma = s.passations.filter((p) => mesureDe(p.test) === 'VMA');
  const exporter = (ext: 'xlsx' | 'csv') => {
    const nom = nomExport(`EPS-TIMER_${mesureUnique(s.passations) ?? 'Suivi'}`, ext);
    if (ext === 'xlsx') void saveFile(nom, suiviXlsx(s.passations), XLSX_TYPE);
    else void saveTextFile(nom, suiviCsv(s.passations), 'text/csv;charset=utf-8');
  };

  return (
    <div className="section fiche-bloc">
      <h2 className="titre-carte">
        <TuileTitre t="Élèves" />
        Suivi du ou des coureurs
      </h2>
      <p className="aide">
        Touchez la case d’un coureur au moment où il décroche : sa {libelle} est calculée. En cas d’erreur, touchez de nouveau sa case, puis « Annuler l’arrêt ». Sans
        prénom, les cases sont numérotées. Les prénoms restent sur cet appareil. À la fin du test, les résultats s’affichent ici, en dessous, avec les boutons
        d’export.
      </p>
      <label className="ligne-case">
        <input type="checkbox" checked={s.actif} onChange={(e) => reglerSuivi({ actif: e.target.checked })} />
        <span>Afficher une case par coureur pendant le test</span>
      </label>
      {s.actif && (
        <>
          <div className="champ">
            <label htmlFor="nombre-eleves">Nombre de coureurs (de {MIN_SUIVIS} à {MAX_SUIVIS})</label>
            <Stepper id="nombre-eleves" value={s.nombre} min={MIN_SUIVIS} max={MAX_SUIVIS} label="le nombre de coureurs" onChange={(nombre) => reglerSuivi({ nombre })} />
          </div>
          <div className="suivi-grille">
            {s.noms.slice(0, s.nombre).map((n, i) => (
              <input
                key={i}
                className="suivi-nom"
                type="text"
                maxLength={30}
                autoComplete="off"
                aria-label={`Prénom du coureur ${i + 1}`}
                placeholder={`Coureur ${i + 1}`}
                value={n}
                onChange={(e) => reglerSuivi({ noms: s.noms.map((x, j) => (j === i ? e.target.value : x)) })}
              />
            ))}
          </div>
          <div className="rangee-boutons">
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
        </>
      )}
      {s.passations.length > 0 && (
        <>
          {s.passations.map((p) => (
            <table className="suivi-resultats" key={p.id}>
              <caption>
                {p.test}, {dateFr(p.id)}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Coureur</th>
                  <th scope="col">Palier validé</th>
                  <th scope="col">{p.test === 'Luc Léger' ? 'VMA estimée' : mesureDe(p.test)} (km/h)</th>
                </tr>
              </thead>
              <tbody>
                {p.noms.map((nom, i) => (
                  <tr key={i}>
                    <td>{nom}</td>
                    <td className="chiffres">{p.arrets[i]?.palier ?? '–'}</td>
                    <td className="chiffres">{p.arrets[i] ? vmaFr(p.arrets[i]!.vma) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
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
          {seriesVma.length > 0 && (
            <>
              <div className="rangee-boutons">
                <button type="button" className="bouton bouton-secondaire" aria-expanded={allures} onClick={() => setAllures(!allures)}>
                  {allures ? 'Masquer les allures' : 'Calculer les allures'}
                </button>
              </div>
              {allures && <AlluresSerie passations={seriesVma} />}
            </>
          )}
          {seriesVma.length < s.passations.length && (
            <p className="aide">Les allures se calculent à partir d’une VMA : les séries en VMI (Gacon) et en VIFT (30-15 IFT) n’y sont pas reprises.</p>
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
            reglerSuivi(aEffacer === 'noms' ? { noms: Array(MAX_GROUPE).fill('') } : { passations: [] });
            setMessage('');
            setAEffacer(null);
          }}
        >
          <p>{aEffacer === 'noms' ? 'Les résultats déjà relevés sont gardés.' : 'Tous les temps relevés seront perdus. Exportez-les d’abord si vous en avez besoin.'}</p>
        </ConfirmModal>
      )}
    </div>
  );
}
