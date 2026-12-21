import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { systemClock } from '../../engine/clock';
import { formatStopwatch } from '../../engine/format';
import { Stopwatch } from '../../engine/stopwatch';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { compileTempsVma } from '../../programs/tests';
import {
  PALIER_TESTS,
  allures,
  brute3624,
  distancePour,
  ecartDistance,
  ecartTemps,
  fmt,
  fmtTemps,
  signe,
  tempsPour,
  vitesseVisee,
  vma3624,
  vitesseMoyenne5,
  vmaCooper12,
  vmaCooper6,
  vmaPalier,
  type VmaTest,
} from '../../programs/vma';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { DurationField } from '../components/DurationField';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { startProgram } from '../launch';
import { navigate } from '../router';

// ------------------------------------------------------------------ réglages mémorisés (aucune donnée d'élève)
interface VmaState {
  /** VMA saisie (texte : « 14,5 »). */
  vma: string;
  pct: number;
  distanceM: number;
  durationSec: number;
  test: VmaTest;
  /** Valeur saisie pour le test choisi (distance, plots ou palier). */
  valeur: string;
  /** Distance réellement parcourue saisie après une course sur temps. */
  reelleM: string;
}

const TESTS: VmaTest[] = ['vma', 'cooper12', 'cooper6', 'cooper5', 'test3624', 'luc-leger', 'vameval', 'leger-boucher', 'gacon', 'ift'];
const DEFAUT: VmaState = { vma: '', pct: 90, distanceM: 1000, durationSec: 360, test: 'cooper12', valeur: '', reelleM: '' };

function lire(): VmaState {
  const s = readJson<Partial<VmaState>>(KEYS.vmaCalc) ?? {};
  return {
    vma: typeof s.vma === 'string' ? s.vma.slice(0, 8) : DEFAUT.vma,
    pct: typeof s.pct === 'number' && s.pct >= 30 && s.pct <= 130 ? Math.round(s.pct) : DEFAUT.pct,
    distanceM: typeof s.distanceM === 'number' && s.distanceM >= 10 && s.distanceM <= 20000 ? Math.round(s.distanceM) : DEFAUT.distanceM,
    durationSec: typeof s.durationSec === 'number' && s.durationSec >= 5 && s.durationSec <= 3600 ? Math.round(s.durationSec) : DEFAUT.durationSec,
    test: TESTS.indexOf(s.test as VmaTest) >= 0 ? (s.test as VmaTest) : DEFAUT.test,
    valeur: typeof s.valeur === 'string' ? s.valeur.slice(0, 8) : DEFAUT.valeur,
    reelleM: typeof s.reelleM === 'string' ? s.reelleM.slice(0, 8) : DEFAUT.reelleM,
  };
}

function useVma(): [VmaState, (patch: Partial<VmaState>) => void] {
  const [state, setState] = useState<VmaState>(lire);
  const set = (patch: Partial<VmaState>) =>
    setState((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.vmaCalc, next);
      return next;
    });
  return [state, set];
}

/** « 14,5 » ou « 14.5 » → 14.5 ; texte illisible ou négatif → null. */
function nombre(texte: string): number | null {
  const n = Number(texte.trim().replace(',', '.'));
  return texte.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
}

interface ChampNombreProps {
  id: string;
  label: string;
  value: string;
  unit: string;
  placeholder?: string;
  onChange: (v: string) => void;
}

function ChampNombre({ id, label, value, unit, placeholder, onChange }: ChampNombreProps) {
  return (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      <div className="champ-nombre">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="champ-nom"
          maxLength={8}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="champ-nombre-unite">{unit}</span>
      </div>
    </div>
  );
}

function TableauAllures({ vma, pctVise }: { vma: number; pctVise?: number }) {
  return (
    <div className="section">
      <h2>
        Allures
        <span className="sous-titre">VMA {fmt(vma, 1)} km/h</span>
      </h2>
      <table className="tableau-allures">
        <thead>
          <tr>
            <th scope="col">% VMA</th>
            <th scope="col">km/h</th>
            <th scope="col">100 m</th>
            <th scope="col">Tour de 400 m</th>
            <th scope="col">En 1 min</th>
          </tr>
        </thead>
        <tbody>
          {allures(vma).map((a) => (
            <tr key={a.pct} className={a.pct === pctVise ? 'ligne-visee' : undefined}>
              <th scope="row">{a.pct} %</th>
              <td>{fmt(a.kmh, 1)}</td>
              <td>{fmt(a.sec100, 1)} s</td>
              <td>{fmtTemps(a.sec400)}</td>
              <td>{Math.round(a.m60)} m</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ 1. Calculer la VMA d'un test
const LIBELLES: Record<VmaTest, string> = {
  vma: 'Je connais la VMA',
  cooper12: 'Cooper 12 min',
  cooper6: 'Demi-Cooper 6 min',
  cooper5: 'Test de 5 min',
  test3624: 'Test 36/24',
  'luc-leger': 'Luc Léger',
  vameval: 'VAMEVAL',
  'leger-boucher': 'Léger-Boucher',
  gacon: 'Gacon 45-15',
  ift: '30-15 IFT',
};

const FORMULES: Record<VmaTest, string> = {
  vma: 'La VMA saisie (ex. 14,1) sert directement au calcul des allures, sans test.',
  cooper12: 'Formule de Cooper : VMA = (distance − 504,9) ÷ 44,73 ÷ 3,5.',
  cooper6: 'VMA = distance en 6 min ÷ 100.',
  cooper5: 'Vitesse moyenne = distance en 5 min × 0,012 (vitesse de référence, pas une VMA rigoureuse).',
  test3624: 'Vitesse brute = plots ÷ 10, multipliée par 0,87 (comme dans le tableau comparatif avec le VAMEVAL).',
  'luc-leger': 'VMA = vitesse du dernier palier validé.',
  vameval: 'VMA = vitesse du dernier palier validé.',
  'leger-boucher': 'VMA = vitesse du dernier palier atteint.',
  gacon: 'VMA = vitesse atteinte au dernier palier validé.',
  ift: 'VIFT = vitesse du dernier palier entièrement réussi (ce n’est pas une VMA pure).',
};

export function VmaCalculScreen() {
  const [s, set] = useVma();
  const palier = s.test === 'luc-leger' || s.test === 'vameval' || s.test === 'leger-boucher' || s.test === 'gacon' || s.test === 'ift' ? s.test : null;
  const n = nombre(s.valeur);
  let vma: number | null = null;
  if (palier) vma = vmaPalier(palier, Math.max(1, parseInt(s.valeur, 10) || 1));
  else if (n !== null && n > 0) vma = s.test === 'vma' ? n : s.test === 'cooper12' ? vmaCooper12(n) : s.test === 'cooper6' ? vmaCooper6(n) : s.test === 'cooper5' ? vitesseMoyenne5(n) : vma3624(n);
  const utiliser = (route: '#/vma-distance' | '#/vma-temps') => {
    if (vma !== null) set({ vma: fmt(vma, 1) });
    navigate(route);
  };

  return (
    <div className="page page-editeur">
      <TopBar title="Calculer la VMA" />
      <p className="definition">
        Saisis directement la VMA de l’élève, ou choisis le test qu’il a passé et saisis son résultat : l’appli en tire la VMA estimée, puis les allures de 65 à 120 %. Rien n’est enregistré avec un nom d’élève.
      </p>
      <div className="section section-effort">
        <h2>VMA ou test passé</h2>
        <ChoiceGroup label="Test passé" value={s.test} options={TESTS.map((t) => ({ value: t, label: LIBELLES[t] }))} onChange={(t) => set({ test: t, valeur: '' })} />
        {s.test === 'vma' ? (
          <ChampNombre id="vma-directe" label="VMA de l'élève" value={s.valeur} unit="km/h" placeholder="14,1" onChange={(v) => set({ valeur: v })} />
        ) : s.test === 'cooper12' || s.test === 'cooper6' || s.test === 'cooper5' ? (
          <ChampNombre id="dist" label={`Distance parcourue en ${s.test === 'cooper12' ? 12 : s.test === 'cooper5' ? 5 : 6} min`} value={s.valeur} unit="m" placeholder="2400" onChange={(v) => set({ valeur: v })} />
        ) : s.test === 'test3624' ? (
          <>
            <ChampNombre id="plots" label="Nombre total de plots (de 10 m, sur les 10 courses)" value={s.valeur} unit="plots" placeholder="150" onChange={(v) => set({ valeur: v })} />
            {n !== null && n > 0 && <p className="aide">Vitesse brute : {fmt(brute3624(n), 1)} km/h, avant le coefficient 0,87.</p>}
          </>
        ) : palier ? (
          <div className="champ">
            <label htmlFor="palier">Dernier palier {palier === 'leger-boucher' ? 'atteint' : palier === 'ift' ? 'réussi' : 'validé'}</label>
            <Stepper id="palier" value={Math.min(PALIER_TESTS[palier].paliers, Math.max(1, parseInt(s.valeur, 10) || 1))} min={1} max={PALIER_TESTS[palier].paliers} label="le palier" onChange={(v) => set({ valeur: String(v) })} />
            <span className="aide">Le test compte {PALIER_TESTS[palier].paliers} paliers.</span>
          </div>
        ) : null}
        <p className="aide">{FORMULES[s.test]}</p>
      </div>

      {vma !== null ? (
        <>
          <div className="resultat-vma" role="status">
            <div>{s.test === 'vma' ? 'VMA saisie' : s.test === 'ift' ? 'VIFT' : s.test === 'cooper5' ? 'Vitesse de référence' : 'VMA estimée'}</div>
            <div className="gros chiffres">{fmt(vma, 1)} km/h</div>
          </div>
          <TableauAllures vma={vma} />
          <div className="section">
            <h2>Préparer une séance avec cette VMA</h2>
            <div className="rangee-boutons">
              <button type="button" className="bouton bouton-primaire" onClick={() => utiliser('#/vma-distance')}>
                Distance à x % de la VMA
              </button>
              <button type="button" className="bouton bouton-secondaire" onClick={() => utiliser('#/vma-temps')}>
                Temps à x % de la VMA
              </button>
            </div>
          </div>
        </>
      ) : (
        <p className="aide">Saisis la VMA ou le résultat du test pour voir les allures.</p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ réglages communs aux deux séances
function Reglages({ s, set }: { s: VmaState; set: (p: Partial<VmaState>) => void }) {
  const vma = nombre(s.vma);
  return (
    <>
      <ChampNombre id="vma" label="VMA de l'élève" value={s.vma} unit="km/h" placeholder="14,5" onChange={(v) => set({ vma: v })} />
      <div className="champ">
        <label htmlFor="pct">Allure visée</label>
        <Stepper id="pct" value={s.pct} min={30} max={130} label="le pourcentage de VMA" onChange={(v) => set({ pct: v })} />
        <span className="aide">
          {s.pct} % de la VMA{vma && vma > 0 ? ` = ${fmt(vitesseVisee(vma, s.pct), 1)} km/h` : ''}
        </span>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ 2. Distance à x % de la VMA : chrono départ / arrivée
/** Un seul chronomètre pour ce calculateur : il continue si l'on quitte l'écran. */
const chrono = new Stopwatch(systemClock);

export function VmaDistanceScreen() {
  const [s, set] = useVma();
  const snap = useSyncExternalStore(chrono.subscribe, chrono.getSnapshot);
  const timeRef = useRef<HTMLDivElement>(null);
  const [vue, setVue] = useState(0);
  void vue;
  const vma = nombre(s.vma);
  const ok = vma !== null && vma > 0;
  const vise = ok ? tempsPour(s.distanceM, vitesseVisee(vma, s.pct)) : 0;

  // Le grand chiffre est redessiné à chaque image tant que le chrono tourne.
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      if (timeRef.current) timeRef.current.textContent = formatStopwatch(chrono.elapsed(), 1);
      if (chrono.getSnapshot().status === 'running') raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [snap.status]);

  const fini = snap.status === 'paused';
  const reel = fini ? chrono.elapsed() / 1000 : 0;
  const e = ok && fini && reel > 0 ? ecartDistance(vma, s.pct, s.distanceM, reel) : null;
  const action = () => {
    if (snap.status === 'idle') chrono.start();
    else if (snap.status === 'running') chrono.pause();
    setVue((v) => v + 1);
  };

  return (
    <div className="page page-editeur">
      <TopBar title="Distance à x % de la VMA" />
      <div className="section section-effort">
        <h2>Course à préparer</h2>
        <Reglages s={s} set={set} />
        <div className="champ">
          <label htmlFor="distance">Distance à parcourir</label>
          <Stepper id="distance" value={s.distanceM} min={50} max={10000} step={50} label="la distance" onChange={(v) => set({ distanceM: v })} />
          <span className="aide">{s.distanceM} m</span>
        </div>
        {ok ? (
          <div className="resultat-vma" role="status">
            <div>Temps visé</div>
            <div className="gros chiffres">{fmtTemps(vise)}</div>
            <div className="aide">Soit {fmt(tempsPour(100, vitesseVisee(vma, s.pct)), 1)} s aux 100 m.</div>
          </div>
        ) : (
          <p className="aide">Saisis la VMA de l’élève pour voir le temps visé.</p>
        )}
      </div>

      <div className="section">
        <h2>Chrono</h2>
        <div ref={timeRef} className="chrono-temps chiffres" aria-live="off">
          {formatStopwatch(snap.elapsedMs, 1)}
        </div>
        <div className="rangee-boutons">
          <button type="button" className="bouton bouton-primaire" style={{ minHeight: 72, fontSize: '1.3em' }} disabled={fini} onClick={action}>
            {snap.status === 'running' ? 'Arrivée' : 'Départ'}
          </button>
          <button
            type="button"
            className="bouton bouton-secondaire"
            style={{ minHeight: 72, fontSize: '1.3em' }}
            disabled={snap.status === 'idle'}
            onClick={() => {
              chrono.reset();
              setVue((v) => v + 1);
            }}
          >
            Recommencer
          </button>
        </div>
        {e && (
          <div className="resultat-vma" role="status">
            <div>Temps réel : {fmtTemps(reel)}</div>
            <div className="gros chiffres">{signe(e.ecartSec, 1, 's')}</div>
            <div>{e.ecartSec > 0.05 ? 'plus lent que l’allure visée' : e.ecartSec < -0.05 ? 'plus rapide que l’allure visée' : 'pile sur l’allure visée'}</div>
            <div className="aide">
              Allure réelle : {fmt(e.kmh, 1)} km/h, soit {fmt(e.pct, 0)} % de la VMA (visé : {s.pct} %, écart {signe(e.pct - s.pct, 0, 'points')}).
            </div>
          </div>
        )}
      </div>
      {ok && <TableauAllures vma={vma} pctVise={s.pct} />}
    </div>
  );
}

// ------------------------------------------------------------------ 3. Temps à x % de la VMA : distance annoncée, écart à la saisie
export function VmaTempsScreen() {
  const [s, set] = useVma();
  const vma = nombre(s.vma);
  const ok = vma !== null && vma > 0;
  const cible = ok ? distancePour(s.durationSec, vitesseVisee(vma, s.pct)) : 0;
  const reelle = nombre(s.reelleM);
  const e = ok && reelle !== null && reelle > 0 ? ecartTemps(vma, s.pct, s.durationSec, reelle) : null;

  return (
    <div className="page page-editeur">
      <TopBar title="Temps à x % de la VMA" />
      <div className="section section-effort">
        <h2>Course à préparer</h2>
        <Reglages s={s} set={set} />
        <DurationField id="duree" label="Temps de course" seconds={s.durationSec} maxSeconds={3600} onChange={(v) => set({ durationSec: Math.max(5, v) })} />
        {ok ? (
          <div className="resultat-vma" role="status">
            <div>Distance à parcourir</div>
            <div className="gros chiffres">{Math.round(cible)} m</div>
          </div>
        ) : (
          <p className="aide">Saisis la VMA de l’élève pour voir la distance à parcourir.</p>
        )}
        <button
          type="button"
          className="bouton bouton-primaire"
          style={{ minHeight: 64 }}
          disabled={!ok}
          onClick={() => ok && startProgram(compileTempsVma(s.pct, s.durationSec, cible), { title: `Temps à ${s.pct} % de la VMA`, returnTo: '#/vma-temps' })}
        >
          Lancer le chrono
        </button>
      </div>

      <div className="section">
        <h2>Après la course</h2>
        <ChampNombre id="reelle" label="Distance réellement parcourue" value={s.reelleM} unit="m" placeholder={ok ? String(Math.round(cible)) : ''} onChange={(v) => set({ reelleM: v })} />
        {e && (
          <div className="resultat-vma" role="status">
            <div>Distance visée : {Math.round(e.cibleM)} m</div>
            <div className="gros chiffres">{signe(e.ecartM, 0, 'm')}</div>
            <div>{e.ecartM > 0.5 ? 'plus loin que prévu' : e.ecartM < -0.5 ? 'plus court que prévu' : 'pile sur la distance visée'}</div>
            <div className="aide">
              Allure réelle : {fmt(e.kmh, 1)} km/h, soit {fmt(e.pct, 0)} % de la VMA (visé : {s.pct} %, écart {signe(e.pct - s.pct, 0, 'points')}).
            </div>
          </div>
        )}
      </div>
      {ok && <TableauAllures vma={vma} pctVise={s.pct} />}
    </div>
  );
}
