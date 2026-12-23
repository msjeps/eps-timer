import { useState } from 'react';
import { XLSX_TYPE } from '../../engine/xlsx';
import { nomExport, saveFile, saveTextFile } from '../../platform/files';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { alluresCsv, alluresXlsx, lignesAllures, lireReglagesAllures, titreMesure, type ReglagesAllures } from '../../programs/alluresSerie';
import { dateFr, vmaFr, type Passation } from '../../programs/suivi';
import { fmt, fmtTemps, POURCENTAGES } from '../../programs/vma';
import { ChoiceGroup } from './ChoiceGroup';
import { DurationField } from './DurationField';
import { Stepper } from './Stepper';

/** Sous les résultats d'un test suivi : les allures de tous les élèves relevés, à exporter. */
export function AlluresSerie({ passations }: { passations: readonly Passation[] }) {
  const [r, setR] = useState<ReglagesAllures>(() => lireReglagesAllures(readJson(KEYS.allures)));
  const [ecartees, setEcartees] = useState<number[]>([]);
  const set = (patch: Partial<ReglagesAllures>) =>
    setR((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.allures, next);
      return next;
    });
  const series = [...passations].sort((a, b) => a.id - b.id);
  const choisies = series.filter((p) => ecartees.indexOf(p.id) < 0);
  const lignes = lignesAllures(choisies, r);
  const pret = lignes.length > 0 && r.pcts.length > 0;
  const affiche = (v: number) => (r.mesure === 'temps' ? fmtTemps(Math.round(v * 10) / 10) : r.mesure === 'distance' ? `${Math.round(v)} m` : fmt(v, 1));
  const exporter = (ext: 'xlsx' | 'csv') => {
    const nom = nomExport('EPS-TIMER_Allures', ext);
    if (ext === 'xlsx') void saveFile(nom, alluresXlsx(choisies, r), XLSX_TYPE);
    else void saveTextFile(nom, alluresCsv(choisies, r), 'text/csv;charset=utf-8');
  };

  return (
    <div className="allures-serie">
      <h3>Allures des élèves</h3>
      {series.length > 1 && (
        <div className="champ">
          <span className="champ-titre">Séries à prendre</span>
          {series.map((p) => (
            <label key={p.id} className="ligne-case">
              <input type="checkbox" checked={ecartees.indexOf(p.id) < 0} onChange={(e) => setEcartees(e.target.checked ? ecartees.filter((x) => x !== p.id) : [...ecartees, p.id])} />
              <span>
                {p.test}, {dateFr(p.id)}
              </span>
            </label>
          ))}
        </div>
      )}
      <div className="champ">
        <span className="champ-titre">Pourcentages de VMA</span>
        <div className="allures-pcts">
          {POURCENTAGES.map((pct) => (
            <label key={pct} className="ligne-case">
              <input type="checkbox" checked={r.pcts.indexOf(pct) >= 0} onChange={(e) => set({ pcts: POURCENTAGES.filter((x) => (x === pct ? e.target.checked : r.pcts.indexOf(x) >= 0)) })} />
              <span>{pct} %</span>
            </label>
          ))}
        </div>
      </div>
      <div className="champ">
        <span className="champ-titre">Afficher</span>
        <ChoiceGroup
          label="Afficher"
          value={r.mesure}
          options={[
            { value: 'temps', label: 'Temps sur une distance' },
            { value: 'distance', label: 'Distance en un temps' },
            { value: 'vitesse', label: 'Vitesse (km/h)' },
          ]}
          onChange={(mesure) => set({ mesure })}
        />
      </div>
      {r.mesure === 'temps' && (
        <div className="champ">
          <label htmlFor="allures-distance">Distance (m)</label>
          <Stepper id="allures-distance" value={r.distanceM} min={50} max={5000} step={50} label="la distance" onChange={(distanceM) => set({ distanceM })} />
        </div>
      )}
      {r.mesure === 'distance' && <DurationField id="allures-duree" label="Temps de course" seconds={r.dureeSec} maxSeconds={3600} onChange={(v) => set({ dureeSec: Math.max(5, v) })} />}
      {pret ? (
        <>
          <div className="allures-defile">
            <table className="tableau-allures">
              <caption>{titreMesure(r)}</caption>
              <thead>
                <tr>
                  <th scope="col">Élève</th>
                  <th scope="col">VMA</th>
                  {r.pcts.map((p) => (
                    <th key={p} scope="col">
                      {p} %
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lignes.map((l, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {l.nom}
                      {choisies.length > 1 && (
                        <span className="allures-origine">
                          {l.test}, {dateFr(l.date)}
                        </span>
                      )}
                    </th>
                    <td>{vmaFr(l.vma)}</td>
                    {l.valeurs.map((v, j) => (
                      <td key={r.pcts[j]}>{affiche(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rangee-boutons enroulee">
            <button type="button" className="bouton bouton-primaire" onClick={() => exporter('xlsx')}>
              Exporter les allures (Excel / Sheets)
            </button>
            <button type="button" className="bouton bouton-secondaire" onClick={() => exporter('csv')}>
              Exporter les allures (CSV)
            </button>
          </div>
        </>
      ) : (
        <p className="aide" role="status">
          {r.pcts.length === 0 ? 'Cochez au moins un pourcentage.' : choisies.length === 0 ? 'Cochez au moins une série.' : 'Aucun élève relevé dans ces séries.'}
        </p>
      )}
    </div>
  );
}
