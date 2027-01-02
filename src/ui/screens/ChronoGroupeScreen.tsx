import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { playTick, unlockAudio } from '../../audio/player';
import { formatElapsed, formatStopwatch } from '../../engine/format';
import type { Depart } from '../../engine/groupStopwatch';
import { XLSX_TYPE } from '../../engine/xlsx';
import { saveFile, saveTextFile } from '../../platform/files';
import { KEYS, readJson } from '../../platform/storage';
import { chronoGroupeCsv, chronoGroupeXlsx, places } from '../../programs/chronoGroupe';
import { bornerGroupe, MAX_GROUPE, MIN_GROUPE, nomEleve } from '../../programs/groupe';
import { lirePrenoms } from '../../programs/suivi';
import { exportFileName } from '../../storage/exchange';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { ConfirmModal } from '../components/Modal';
import { Stepper } from '../components/Stepper';
import { lireListe } from '../components/SuiviEleves';
import { TopBar } from '../components/TopBar';
import { TuileTitre } from '../components/TuileTitre';
import { WakeNotice } from '../components/WakeNotice';
import { groupStopwatch as chrono } from '../stopwatches';
import { reglerSuivi, useSuivi } from '../suiviStore';

/** Chronomètre par coureur : une case par coureur, à toucher à l'arrivée (et au départ s'ils partent un par un). */
export function ChronoGroupeScreen() {
  const snap = useSyncExternalStore(chrono.subscribe, chrono.getSnapshot);
  return (
    <div className="page">
      <TopBar title="Chrono par coureur" />
      <WakeNotice />
      {snap.status === 'idle' ? <Preparation /> : <Course />}
    </div>
  );
}

function Preparation() {
  const s = useSuivi();
  const fichier = useRef<HTMLInputElement>(null);
  const [depart, setDepart] = useState<Depart>('ensemble');
  const [message, setMessage] = useState('');
  const [effacer, setEffacer] = useState(false);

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
  const lancer = () => {
    chrono.lancer(
      depart,
      Array.from({ length: s.nombreGroupe }, (_, i) => nomEleve(s.noms, i)),
    );
    unlockAudio();
    window.scrollTo(0, 0);
  };

  return (
    <>
      <div className="section">
        <h2 className="titre-carte">
          <TuileTitre t="Départ" icone="drapeau" couleur="chrono" />
          Départ
        </h2>
        <div className="champ">
          <ChoiceGroup
            label="Départ"
            value={depart}
            options={[
              { value: 'ensemble', label: 'Tous ensemble' },
              { value: 'individuel', label: 'Un par un' },
            ]}
            onChange={setDepart}
          />
          <p className="aide">
            {depart === 'ensemble' ? 'Un seul départ pour tous. Touchez la case de chaque coureur à son arrivée.' : 'Touchez la case d’un coureur à son départ, puis de nouveau à son arrivée.'}
          </p>
        </div>
        <div className="champ">
          <label htmlFor="nombre-chrono">
            Nombre de coureurs (de {MIN_GROUPE} à {MAX_GROUPE})
          </label>
          <Stepper id="nombre-chrono" value={s.nombreGroupe} min={MIN_GROUPE} max={MAX_GROUPE} label="le nombre de coureurs" onChange={(nombreGroupe) => reglerSuivi({ nombreGroupe })} />
        </div>
        <button type="button" className="bouton bouton-primaire chrono-groupe-depart" onClick={lancer}>
          {depart === 'ensemble' ? 'Démarrer' : 'Afficher les cases'}
        </button>
      </div>
      <div className="section">
        <h2 className="titre-carte">
          <TuileTitre t="Prénoms" />
          Prénoms (facultatif)
        </h2>
        <p className="aide">À saisir avant le départ. Sans prénom, les cases sont numérotées. C’est la même liste que pour les tests ; elle reste sur cet appareil.</p>
        <div className="suivi-grille">
          {Array.from({ length: s.nombreGroupe }, (_, i) => (
            <input
              key={i}
              className="suivi-nom"
              type="text"
              maxLength={30}
              autoComplete="off"
              aria-label={`Prénom du coureur ${i + 1}`}
              placeholder={`Coureur ${i + 1}`}
              value={s.noms[i] ?? ''}
              onChange={(e) => reglerSuivi({ noms: s.noms.map((x, j) => (j === i ? e.target.value : x)) })}
            />
          ))}
        </div>
        <div className="rangee-boutons enroulee">
          <button type="button" className="bouton bouton-importer" onClick={() => fichier.current?.click()}>
            Importer une liste CSV
          </button>
          <button type="button" className="bouton bouton-effacer" disabled={s.noms.every((n) => n === '')} onClick={() => setEffacer(true)}>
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
      </div>
      {effacer && (
        <ConfirmModal
          title="Effacer les prénoms ?"
          confirmLabel="Effacer"
          danger
          onCancel={() => setEffacer(false)}
          onConfirm={() => {
            reglerSuivi({ noms: Array(MAX_GROUPE).fill('') });
            setMessage('');
            setEffacer(false);
          }}
        >
          <p>Ils seront aussi effacés des tests, qui utilisent la même liste. Les résultats déjà relevés sont gardés.</p>
        </ConfirmModal>
      )}
    </>
  );
}

function Course() {
  const snap = useSyncExternalStore(chrono.subscribe, chrono.getSnapshot);
  const { coureurs, depart, derniere } = snap;
  const ensemble = depart === 'ensemble';
  const enCours = snap.status === 'running';
  const tempsRef = useRef<HTMLDivElement>(null);
  const cases = useRef<(HTMLElement | null)[]>([]);
  /** Instant où le doigt s'est posé : le temps retenu, même si le toucher dure. */
  const pose = useRef<{ rang: number; at: number } | null>(null);
  const [aCorriger, setACorriger] = useState<number | null>(null);
  const [confirmer, setConfirmer] = useState<'fin' | 'nouvelle' | null>(null);
  const [activite, setActivite] = useState('');
  const [message, setMessage] = useState('');
  const [son] = useState(() => readJson<boolean>(KEYS.soundOn) !== false);

  const partis = coureurs.filter((c) => c.debut !== null).length;
  const arrives = coureurs.filter((c) => c.temps !== null).length;
  const dernierTemps = Math.max(0, ...coureurs.map((c) => c.temps ?? 0));

  // Temps écrits directement dans la page (sans React), et seulement quand le texte change.
  useEffect(() => {
    if (!enCours) return undefined;
    let raf = 0;
    const ecrire = (el: HTMLElement | null | undefined, texte: string) => {
      if (el && el.textContent !== texte) el.textContent = texte;
    };
    const draw = () => {
      const now = chrono.now();
      if (ensemble) ecrire(tempsRef.current, formatStopwatch(now - (coureurs[0]?.debut ?? now), 1));
      else coureurs.forEach((c, i) => c.debut !== null && c.temps === null && ecrire(cases.current[i], formatElapsed(now - c.debut)));
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [enCours, ensemble, coureurs]);

  const toucher = (rang: number) => {
    const at = pose.current?.rang === rang ? pose.current.at : undefined;
    pose.current = null;
    const r = chrono.toucher(rang, at);
    if (r === 'arrive') setACorriger(rang);
    if (r !== 'depart' && r !== 'arrivee') return;
    if (son) playTick();
    navigator.vibrate?.(40);
  };

  const exporter = async (ext: 'xlsx' | 'csv') => {
    const nom = exportFileName(['Chrono-coureurs', activite].filter((t) => t.trim() !== '').join(' '), new Date(), ext);
    const course = { lanceLe: snap.lanceLe, depart, activite, coureurs };
    try {
      const r = ext === 'xlsx' ? await saveFile(nom, chronoGroupeXlsx(course), XLSX_TYPE) : await saveTextFile(nom, chronoGroupeCsv(course), 'text/csv;charset=utf-8');
      if (r !== 'annule') setMessage(`Fichier créé : ${nom}`);
    } catch {
      setMessage('Export impossible sur cet appareil.');
    }
  };

  const libelleAnnuler =
    derniere === null ? 'Annuler' : derniere.type === 'fin' ? 'Annuler la fin' : `Annuler ${derniere.type === 'depart' ? 'le départ' : 'l’arrivée'} : ${coureurs[derniere.rang]?.nom ?? ''}`;
  const rangs = places(coureurs);
  const classement = coureurs.map((c, i) => ({ c, i, place: rangs[i] ?? null })).sort((a, b) => (a.place ?? Infinity) - (b.place ?? Infinity) || a.i - b.i);
  const corrige = aCorriger === null ? undefined : coureurs[aCorriger];

  return (
    <>
      {ensemble && (
        <div ref={tempsRef} className="chrono-temps chrono-groupe-temps chiffres" aria-live="off">
          {/* En course, le texte est écrit par la boucle ci-dessus. */}
          {enCours ? undefined : formatStopwatch(dernierTemps, 2)}
        </div>
      )}
      <p className="chrono-groupe-bilan chiffres" role="status">
        {!enCours && 'Course terminée : '}
        {!ensemble && enCours && `${partis - arrives} en course, `}
        {arrives} arrivé{arrives > 1 ? 's' : ''} sur {coureurs.length}
      </p>
      <div className="chrono-groupe-commandes">
        <button type="button" className="bouton bouton-discret" disabled={derniere === null} onClick={() => chrono.annuler()}>
          <span>{libelleAnnuler}</span>
        </button>
        {enCours ? (
          <button type="button" className="bouton bouton-danger" onClick={() => setConfirmer('fin')}>
            Terminer
          </button>
        ) : (
          <button type="button" className="bouton bouton-primaire" onClick={() => setConfirmer('nouvelle')}>
            Nouvelle course
          </button>
        )}
      </div>
      <div className="suivi-grille" style={coureurs.length < 3 ? { gridTemplateColumns: `repeat(${coureurs.length}, minmax(0, 1fr))` } : undefined}>
        {coureurs.map((c, i) => {
          const etat = c.temps !== null ? 'arrive' : c.debut !== null && !snap.terminee ? 'en-course' : 'pret';
          return (
            <button
              key={i}
              type="button"
              className={`case-coureur case-${etat}`}
              disabled={snap.terminee}
              onPointerDown={() => {
                pose.current = { rang: i, at: chrono.now() };
              }}
              onPointerCancel={() => {
                pose.current = null;
              }}
              onClick={() => toucher(i)}
            >
              <span className="suivi-case-nom">{c.nom}</span>
              {/* Clé par état : React ne réutilise pas un texte écrit par la boucle. */}
              <strong
                key={etat}
                className="chiffres"
                ref={(el) => {
                  cases.current[i] = el;
                }}
              >
                {c.temps !== null ? formatStopwatch(c.temps, 2) : snap.terminee ? 'sans temps' : c.debut === null ? 'Départ' : ensemble ? 'en course' : undefined}
              </strong>
            </button>
          );
        })}
      </div>
      {!enCours && (
        <div className="section">
          <h2 className="titre-carte">
            <TuileTitre t="Résultats" />
            Classement
          </h2>
          <table className="suivi-resultats">
            <thead>
              <tr>
                <th scope="col">Place</th>
                <th scope="col">Coureur</th>
                <th scope="col">Temps</th>
              </tr>
            </thead>
            <tbody>
              {classement.map(({ c, i, place }) => (
                <tr key={i}>
                  <td className="chiffres">{place ?? '–'}</td>
                  <td>{c.nom}</td>
                  <td className="chiffres">{c.temps === null ? '–' : formatStopwatch(c.temps, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="champ">
            <label htmlFor="activite-chrono">Activité (facultatif)</label>
            <input id="activite-chrono" type="text" className="champ-texte" maxLength={30} autoComplete="off" value={activite} onChange={(e) => setActivite(e.target.value)} />
          </div>
          <div className="rangee-boutons enroulee">
            <button type="button" className="bouton bouton-exporter" onClick={() => void exporter('xlsx')}>
              Exporter les temps (Excel / Sheets)
            </button>
            <button type="button" className="bouton bouton-exporter" onClick={() => void exporter('csv')}>
              Exporter les temps (CSV)
            </button>
          </div>
          {message && (
            <p className="aide" role="status">
              {message}
            </p>
          )}
        </div>
      )}
      {aCorriger !== null && corrige && corrige.temps !== null && (
        <ConfirmModal
          title={`${corrige.nom} : ${formatStopwatch(corrige.temps, 2)}`}
          confirmLabel="Annuler l’arrivée"
          cancelLabel="Garder ce temps"
          extra={
            ensemble
              ? undefined
              : {
                  label: 'Effacer départ et arrivée',
                  onClick: () => {
                    chrono.effacer(aCorriger);
                    setACorriger(null);
                  },
                }
          }
          onCancel={() => setACorriger(null)}
          onConfirm={() => {
            chrono.reprendre(aCorriger);
            setACorriger(null);
          }}
        >
          <p>« Annuler l’arrivée » fait repartir son temps comme s’il n’avait pas été arrêté.</p>
        </ConfirmModal>
      )}
      {confirmer === 'fin' && (
        <ConfirmModal
          title="Terminer la course ?"
          confirmLabel="Terminer"
          danger
          onCancel={() => setConfirmer(null)}
          onConfirm={() => {
            chrono.terminer();
            setConfirmer(null);
          }}
        >
          <p>
            {coureurs.length - arrives} coureur{coureurs.length - arrives > 1 ? 's' : ''} sans temps d’arrivée.
          </p>
        </ConfirmModal>
      )}
      {confirmer === 'nouvelle' && (
        <ConfirmModal
          title="Nouvelle course ?"
          confirmLabel="Effacer les temps"
          danger
          onCancel={() => setConfirmer(null)}
          onConfirm={() => chrono.reset()}
        >
          <p>Les temps de cette course seront effacés : exportez-les d’abord si vous en avez besoin. Les prénoms sont gardés.</p>
        </ConfirmModal>
      )}
    </>
  );
}
