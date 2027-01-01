import { useState } from 'react';
import { XLSX_TYPE } from '../../engine/xlsx';
import { nomExport, saveFile, saveTextFile } from '../../platform/files';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { alluresCsv, alluresXlsx, DISTANCES, dureeCourte, lignesAllures, lireReglagesAllures, reglagesComplets, type ReglagesAllures } from '../../programs/alluresSerie';
import { dateFr, vmaFr, type Passation } from '../../programs/suivi';
import { fmt, fmtTemps, POURCENTAGES } from '../../programs/vma';
import { DurationField } from './DurationField';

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
  const pret = lignes.length > 0 && reglagesComplets(r);
  const plusieurs = choisies.length > 1;
  const exporter = (ext: 'xlsx' | 'csv') => {
    const nom = nomExport('EPS-TIMER_Allures', ext);
    if (ext === 'xlsx') void saveFile(nom, alluresXlsx(choisies, r), XLSX_TYPE);
    else void saveTextFile(nom, alluresCsv(choisies, r), 'text/csv;charset=utf-8');
  };

  return (
    <div className="allures-serie">
      <h3>Allures des coureurs</h3>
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
        <span className="champ-titre">Temps de passage</span>
        <div className="allures-pcts">
          {DISTANCES.map((d) => (
            <label key={d} className="ligne-case">
              <input type="checkbox" checked={r.distances.indexOf(d) >= 0} onChange={(e) => set({ distances: DISTANCES.filter((x) => (x === d ? e.target.checked : r.distances.indexOf(x) >= 0)) })} />
              <span>{d} m</span>
            </label>
          ))}
        </div>
      </div>
      <div className="champ">
        <span className="champ-titre">Aussi</span>
        <label className="ligne-case">
          <input type="checkbox" checked={r.vitesse} onChange={(e) => set({ vitesse: e.target.checked })} />
          <span>Vitesse (km/h)</span>
        </label>
        <label className="ligne-case">
          <input type="checkbox" checked={r.distanceTemps} onChange={(e) => set({ distanceTemps: e.target.checked })} />
          <span>Distance parcourue en un temps donné</span>
        </label>
      </div>
      {r.distanceTemps && <DurationField id="allures-duree" label="Temps de course" seconds={r.dureeSec} maxSeconds={3600} onChange={(v) => set({ dureeSec: Math.max(5, v) })} />}
      {pret ? (
        <>
          {r.pcts.map((pct) => (
            <div key={pct} className="allures-defile">
              <table className="tableau-allures">
                <caption>{pct} % de la VMA</caption>
                <thead>
                  <tr>
                    <th scope="col">Coureur</th>
                    <th scope="col">VMA</th>
                    {r.vitesse && <th scope="col">km/h</th>}
                    {r.distanceTemps && <th scope="col">En {dureeCourte(r.dureeSec)}</th>}
                    {r.distances.map((d) => (
                      <th key={d} scope="col">
                        {d} m
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lignes
                    .filter((l) => l.pct === pct)
                    .map((l, i) => (
                      <tr key={i}>
                        <th scope="row">
                          {l.nom}
                          {plusieurs && (
                            <span className="allures-origine">
                              {l.test}, {dateFr(l.date)}
                            </span>
                          )}
                        </th>
                        <td>{vmaFr(l.vma)}</td>
                        {r.vitesse && <td>{fmt(l.kmh, 1)}</td>}
                        {r.distanceTemps && <td>{Math.round(l.metres)} m</td>}
                        {l.temps.map((t, j) => (
                          <td key={r.distances[j]}>{fmtTemps(Math.round(t * 10) / 10)}</td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ))}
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
          {r.pcts.length === 0 ? 'Cochez au moins un pourcentage.' : !reglagesComplets(r) ? 'Cochez une distance, la vitesse ou la distance parcourue.' : choisies.length === 0 ? 'Cochez au moins une série.' : 'Aucun coureur relevé dans ces séries.'}
        </p>
      )}
    </div>
  );
}
