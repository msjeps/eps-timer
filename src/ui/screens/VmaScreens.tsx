import { TuileTitre } from '../components/TuileTitre';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { formatStopwatch } from '../../engine/format';
import { distanceStopwatch as chrono } from '../stopwatches';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { compileTempsVma } from '../../programs/tests';
import {
  PALIER_TESTS,
  ajusterSaisie,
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
  COEFFS_3624,
  analyse3624,
  vitesse3624,
  vitesseMoyenne5,
  vmaDepuis3624,
  vitesseMoyenne12,
  vmaCooper12,
  vmaCooper6,
  vmaEntamee,
  dureeCourse,
  vmaPlausible,
  VMA_MAX,
  VMA_MIN,
  type Allure,
  type VmaTest,
} from '../../programs/vma';
import { zoneDe, type Zone } from '../../programs/zones';
import { VITESSE_SIMPLE_MAX, allureKm, calculer, dureeLisible, type Inconnue } from '../../programs/simple';
import { ConfirmModal } from '../components/Modal';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { DurationField } from '../components/DurationField';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { startProgram } from '../launch';
import { SoundOffNotice } from '../components/SoundOffNotice';
import { navigate } from '../router';

// ------------------------------------------------------------------ réglages mémorisés (aucune donnée d'élève)
interface VmaState {
  /** VMA saisie (texte : « 14,5 »). */
  vma: string;
  pct: number;
  distanceM: number;
  durationSec: number;
  test: VmaTest;
  /** Valeur saisie pour le test choisi (VMA, distance ou palier). */
  valeur: string;
  /** Secondes courues dans le palier entamé. */
  secondes: string;
  /** Distance réellement parcourue saisie après une course sur temps. */
  reelleM: string;
}

const TESTS: VmaTest[] = ['vma', 'cooper12', 'cooper6', 'cooper5', 'luc-leger', 'vameval', 'leger-boucher'];
const DEFAUT: VmaState = { secondes: '', vma: '', pct: 90, distanceM: 1000, durationSec: 360, test: 'cooper12', valeur: '', reelleM: '' };

function lire(): VmaState {
  const s = readJson<Partial<VmaState>>(KEYS.vmaCalc) ?? {};
  return {
    vma: typeof s.vma === 'string' ? s.vma.slice(0, 8) : DEFAUT.vma,
    pct: typeof s.pct === 'number' && s.pct >= 30 && s.pct <= 130 ? Math.round(s.pct) : DEFAUT.pct,
    distanceM: typeof s.distanceM === 'number' && s.distanceM >= 10 && s.distanceM <= 20000 ? Math.round(s.distanceM) : DEFAUT.distanceM,
    durationSec: typeof s.durationSec === 'number' && s.durationSec >= 5 && s.durationSec <= 3600 ? Math.round(s.durationSec) : DEFAUT.durationSec,
    test: TESTS.indexOf(s.test as VmaTest) >= 0 ? (s.test as VmaTest) : DEFAUT.test,
    // Une valeur saisie pour un test retiré d'ici (36/24, Gacon, IFT) n'a plus de sens : elle est vidée.
    valeur: typeof s.valeur === 'string' && (s.test === undefined || TESTS.indexOf(s.test) >= 0) ? s.valeur.slice(0, 8) : DEFAUT.valeur,
    secondes: typeof s.secondes === 'string' ? s.secondes.slice(0, 8) : DEFAUT.secondes,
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
  /** Ce que les boutons − / + ajoutent ou retirent. */
  pas: number;
  /** Valeur posée par un premier appui sur un champ vide. */
  depart: number;
  onChange: (v: string) => void;
}

/** Saisie libre au clavier, plus les boutons − / + de la charte (§6). */
function ChampNombre({ id, label, value, unit, placeholder, pas, depart, onChange }: ChampNombreProps) {
  return (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      <div className="champ-nombre">
        <div className="stepper-nombre">
          <button type="button" className="stepper-btn" aria-label={`Diminuer : ${label}`} onClick={() => onChange(ajusterSaisie(value, -1, pas, depart))}>
            {'−'}
          </button>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={8}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
          <button type="button" className="stepper-btn" aria-label={`Augmenter : ${label}`} onClick={() => onChange(ajusterSaisie(value, 1, pas, depart))}>
            +
          </button>
        </div>
        <span className="champ-nombre-unite">{unit}</span>
      </div>
    </div>
  );
}

/** Les allures regroupées par zone de travail, dans l'ordre des pourcentages. */
function parZone(liste: Allure[]): [Zone, Allure[]][] {
  const groupes: [Zone, Allure[]][] = [];
  for (const a of liste) {
    const zone = zoneDe(a.pct);
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier[0] === zone) dernier[1].push(a);
    else groupes.push([zone, [a]]);
  }
  return groupes;
}

/** Repères de la zone correspondant au pourcentage choisi. */
function RepereZone({ pct }: { pct: number }) {
  const z = zoneDe(pct);
  return (
    <dl className="repere-zone" style={{ background: z.couleur }} aria-label={`Repères à ${pct} % de la VMA`}>
      <dt>Filière dominante</dt>
      <dd>{z.filiere}</dd>
      <dt>Zone travaillée</dt>
      <dd>{z.zone}</dd>
      <dt>Intensité</dt>
      <dd>{z.intensite}</dd>
      <dt>% FC max</dt>
      <dd>{z.fcm}</dd>
      <dt>À savoir</dt>
      <dd>Repères indicatifs, sans source scientifique vérifiée.</dd>
    </dl>
  );
}

function LigneAllure({ a, visee }: { a: Allure; visee?: boolean }) {
  return (
    <tr className={visee ? 'ligne-visee' : undefined}>
      <th scope="row">{a.pct} %</th>
      <td>{fmt(a.kmh, 1)}</td>
      <td>{fmt(a.sec100, 1)} s</td>
      <td>{fmtTemps(a.sec400)}</td>
      <td>{Math.round(a.m60)} m</td>
    </tr>
  );
}

/** Les zones de travail sont définies en % de VMA : un tableau de VMI n'en affiche pas. */
function TableauAllures({ vma, pctVise, mesure = 'VMA' }: { vma: number; pctVise?: number; mesure?: 'VMA' | 'VMI' | 'VIFT' }) {
  return (
    <div className="section">
      <h2 className="titre-carte">
        <TuileTitre t="Allures" />
        Allures
        <span className="sous-titre">
          {mesure} {fmt(vma, 1)} km/h
        </span>
      </h2>
      <table className="tableau-allures">
        <thead>
          <tr>
            <th scope="col">% {mesure}</th>
            <th scope="col">km/h</th>
            <th scope="col">100 m</th>
            <th scope="col">Tour de 400 m</th>
            <th scope="col">En 1 min</th>
          </tr>
        </thead>
        {mesure !== 'VMA' ? (
          <tbody>
            {allures(vma).map((a) => (
              <LigneAllure key={a.pct} a={a} />
            ))}
          </tbody>
        ) : (
          parZone(allures(vma)).map(([zone, lignes]) => (
            <tbody key={zone.zone} className="groupe-zone" style={{ background: zone.couleur }}>
              <tr className="ligne-zone">
                <th scope="rowgroup" colSpan={5}>
                  {zone.zone}
                </th>
              </tr>
              {lignes.map((a) => (
                <LigneAllure key={a.pct} a={a} visee={a.pct === pctVise} />
              ))}
            </tbody>
          ))
        )}
      </table>
      {mesure === 'VMA' && <p className="aide">Zones de travail : repères indicatifs, sans source scientifique vérifiée.</p>}
    </div>
  );
}

/** Boutons vers les deux séances construites sur une VMA. */
function PreparerSeance({ onChoisir }: { onChoisir: (route: '#/vma-distance' | '#/vma-temps') => void }) {
  return (
    <div className="section">
      <h2 className="titre-carte"><TuileTitre t="Préparer une séance avec cette VMA" />Préparer une séance avec cette VMA</h2>
      <div className="rangee-boutons">
        <button type="button" className="bouton bouton-primaire" onClick={() => onChoisir('#/vma-distance')}>
          Distance à x % de la VMA
        </button>
        <button type="button" className="bouton bouton-secondaire" onClick={() => onChoisir('#/vma-temps')}>
          Temps à x % de la VMA
        </button>
      </div>
    </div>
  );
}

function HorsBornes({ quoi = 'Valeur' }: { quoi?: string }) {
  return (
    <p className="texte-erreur" role="alert">
      {quoi} impossible : la vitesse doit être entre {VMA_MIN} et {VMA_MAX} km/h. Vérifiez la saisie.
    </p>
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
  test3624: 'VMI = vitesse moyenne active = plots ÷ 10. La VMA est estimée en divisant par le coefficient choisi. Pour saisir les 10 distances : « Calculateur 36/24 ».',
  'luc-leger': 'VMA estimée à partir du test Luc Léger : dernier palier validé + part du palier entamé. En navette, le résultat diffère d’une VMA mesurée sur piste.',
  vameval: 'VMA = dernier palier validé + part du palier entamé (palier 1 = 8 km/h, puis + 0,5 km/h par palier).',
  'leger-boucher': 'VMA = dernier palier validé + part du palier entamé (1 km/h par palier de 2 min).',
  gacon: 'VMI = dernier palier validé + part des 45 s du palier entamé.',
  ift: 'VIFT = dernier palier validé + part des 30 s du palier entamé. La VIFT publiée (Buchheit) ne compte que les paliers entiers. Ce n’est ni une VMA ni la VMI d’un autre test.',
};

type TestPalier = keyof typeof PALIER_TESTS;

function estPalier(test: string): test is TestPalier {
  return Object.prototype.hasOwnProperty.call(PALIER_TESTS, test);
}

/** Numéro de palier lu dans le texte saisi, borné au test. */
function palierSaisi(test: TestPalier, valeur: string): number {
  return Math.min(PALIER_TESTS[test].paliers, Math.max(1, parseInt(valeur, 10) || 1));
}

function ChampPalier({ test, valeur, secondes, onChange, onSecondes }: { test: TestPalier; valeur: string; secondes: string; onChange: (v: string) => void; onSecondes: (v: string) => void }) {
  const p = palierSaisi(test, valeur);
  return (
    <>
      <div className="champ">
        <label htmlFor="palier">Dernier palier validé</label>
        <Stepper id="palier" value={p} min={1} max={PALIER_TESTS[test].paliers} label="le palier" onChange={(v) => onChange(String(v))} />
        <span className="aide">Le test compte {PALIER_TESTS[test].paliers} paliers.</span>
      </div>
      {p < PALIER_TESTS[test].paliers && (
        <ChampNombre id="secondes" label={`Temps couru dans le palier entamé (sur ${Math.round(dureeCourse(test, p + 1))} s, facultatif)`} value={secondes} unit="s" placeholder="0" pas={1} depart={10} onChange={onSecondes} />
      )}
    </>
  );
}

export function VmaCalculScreen() {
  const [s, set] = useVma();
  const palier = estPalier(s.test) ? s.test : null;
  const n = nombre(s.valeur);
  let vma: number | null = null;
  if (palier) vma = vmaEntamee(palier, palierSaisi(palier, s.valeur), nombre(s.secondes) ?? 0);
  else if (n !== null && n > 0) vma = s.test === 'vma' ? n : s.test === 'cooper12' ? vmaCooper12(n) : s.test === 'cooper6' ? vmaCooper6(n) : vitesseMoyenne5(n);
  const horsBornes = vma !== null && !vmaPlausible(vma);
  if (horsBornes) vma = null;
  const utiliser = (route: '#/vma-distance' | '#/vma-temps') => {
    if (vma !== null) set({ vma: fmt(vma, 1) });
    navigate(route);
  };

  return (
    <div className="page page-editeur">
      <TopBar title="Calculer la VMA" />
      <p className="definition">
        Saisissez directement la VMA du coureur, ou choisissez le test passé et saisissez le résultat : l’appli en tire la VMA estimée, puis les allures de 65 à 120 %. Rien n’est enregistré avec un nom de coureur.
      </p>
      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="VMA ou test passé" />VMA ou test passé</h2>
        <ChoiceGroup label="Test passé" value={s.test} options={TESTS.map((t) => ({ value: t, label: LIBELLES[t] }))} onChange={(t) => set({ test: t, valeur: '', secondes: '' })} />
        {s.test === 'vma' ? (
          <ChampNombre id="vma-directe" label="VMA du coureur" value={s.valeur} unit="km/h" placeholder="14,1" pas={0.1} depart={14} onChange={(v) => set({ valeur: v })} />
        ) : s.test === 'cooper12' || s.test === 'cooper6' || s.test === 'cooper5' ? (
          <ChampNombre id="dist" label={`Distance parcourue en ${s.test === 'cooper12' ? 12 : s.test === 'cooper5' ? 5 : 6} min`} value={s.valeur} unit="m" placeholder="2400" pas={10} depart={s.test === 'cooper12' ? 2400 : s.test === 'cooper5' ? 1000 : 1200} onChange={(v) => set({ valeur: v })} />
        ) : palier ? (
          <ChampPalier test={palier} valeur={s.valeur} secondes={s.secondes} onChange={(v) => set({ valeur: v })} onSecondes={(v) => set({ secondes: v })} />
        ) : null}
        <p className="aide">{FORMULES[s.test]}</p>
      </div>

      {vma !== null ? (
        <>
          <div className="resultat-vma" role="status">
            <div>{s.test === 'vma' ? 'VMA saisie' : s.test === 'cooper5' ? 'Vitesse de référence' : s.test === 'luc-leger' ? 'VMA estimée à partir du test Luc Léger' : 'VMA estimée'}</div>
            <div className="gros chiffres">{fmt(vma, 1)} km/h</div>
            {s.test === 'cooper12' && n !== null && (
              <div>
                Vitesse moyenne tenue sur les 12 min : <strong>{fmt(vitesseMoyenne12(n), 1)} km/h</strong>
              </div>
            )}
          </div>
          {s.test === 'cooper12' && n !== null && vma < vitesseMoyenne12(n) && (
            <p className="definition" role="alert">
              Attention : la formule de Cooper donne ici moins que la vitesse moyenne tenue pendant 12 minutes. La VMA réelle du coureur est probablement plus élevée que {fmt(vma, 1)} km/h : ne réglez pas les allures sur ce seul résultat.
            </p>
          )}
          <TableauAllures vma={vma} />
          <PreparerSeance onChoisir={utiliser} />
        </>
      ) : (
        horsBornes ? <HorsBornes quoi="Résultat" /> : <p className="aide">Saisissez la VMA ou le résultat du test pour voir les allures.</p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ 1 bis. Calculer la VMI d'un test intermittent
const TESTS_VMI = ['vmi', 'test3624', 'gacon', 'ift'] as const;
type TestVmi = (typeof TESTS_VMI)[number];

interface VmiState {
  test: TestVmi;
  /** VMI, plots ou palier, selon le test. */
  valeur: string;
  /** Secondes courues dans le palier entamé. */
  secondes: string;
  /** Coefficient du 36/24 pour estimer la VMA : 100 (brut), 110 ou 115. */
  coefVma: number;
}

function lireVmi(): VmiState {
  const s = readJson<Partial<VmiState>>(KEYS.vmiCalc) ?? {};
  const connu = TESTS_VMI.indexOf(s.test as TestVmi) >= 0;
  return {
    test: connu ? (s.test as TestVmi) : 'test3624',
    valeur: connu && typeof s.valeur === 'string' ? s.valeur.slice(0, 8) : '',
    secondes: connu && typeof s.secondes === 'string' ? s.secondes.slice(0, 8) : '',
    coefVma: (COEFFS_3624 as readonly number[]).indexOf(s.coefVma as number) >= 0 ? (s.coefVma as number) : 100,
  };
}

export function VmiCalculScreen() {
  const [s, setState] = useState<VmiState>(lireVmi);
  const set = (patch: Partial<VmiState>) =>
    setState((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.vmiCalc, next);
      return next;
    });
  const palier = estPalier(s.test) ? s.test : null;
  const n = nombre(s.valeur);
  let vmi: number | null = null;
  if (palier) vmi = vmaEntamee(palier, palierSaisi(palier, s.valeur), nombre(s.secondes) ?? 0);
  else if (n !== null && n > 0) vmi = s.test === 'test3624' ? brute3624(n) : n;
  const horsBornes = vmi !== null && !vmaPlausible(vmi);
  if (horsBornes) vmi = null;
  const estimee = vmi !== null && s.test === 'test3624' && n !== null ? vma3624(n, s.coefVma) : null;
  const vmaEstimee = estimee !== null && vmaPlausible(estimee) ? estimee : null;
  const utiliser = (route: '#/vma-distance' | '#/vma-temps') => {
    if (vmaEstimee === null) return;
    writeJson(KEYS.vmaCalc, { ...(readJson<Partial<VmaState>>(KEYS.vmaCalc) ?? {}), vma: fmt(vmaEstimee, 1) });
    navigate(route);
  };

  return (
    <div className="page page-editeur">
      <TopBar title="Calculer la VMI / VIFT" />
      <p className="definition">
        Saisissez directement la VMI du coureur, ou choisissez le test intermittent passé et saisissez le résultat : l’appli en tire la VMI (ou la VIFT pour le 30-15 IFT), puis les allures de 65 à 120 %. Rien n’est enregistré avec un nom de coureur.
      </p>
      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="VMI / VIFT ou test passé" />VMI / VIFT ou test passé</h2>
        <ChoiceGroup label="Test passé" value={s.test} options={TESTS_VMI.map((t) => ({ value: t, label: t === 'vmi' ? 'Je connais la VMI' : LIBELLES[t] }))} onChange={(t) => set({ test: t, valeur: '', secondes: '' })} />
        {s.test === 'vmi' ? (
          <ChampNombre id="vmi-directe" label="VMI du coureur" value={s.valeur} unit="km/h" placeholder="15" pas={0.1} depart={15} onChange={(v) => set({ valeur: v })} />
        ) : s.test === 'test3624' ? (
          <>
            <ChampNombre id="plots" label="Nombre total de plots (de 10 m, sur les 10 courses)" value={s.valeur} unit="plots" placeholder="150" pas={1} depart={150} onChange={(v) => set({ valeur: v })} />
            <ChoiceGroup
              label="Coefficient pour estimer la VMA"
              value={String(s.coefVma)}
              options={COEFFS_3624.map((c) => ({ value: String(c), label: c === 100 ? '100 % (brut)' : `${c} %` }))}
              onChange={(c) => set({ coefVma: Number(c) })}
            />
            <p className="aide">
              La VMI est la vitesse réellement tenue pendant les courses. Par défaut (100 %), aucune correction. 110 ou 115 % supposent que cette vitesse dépasse la VMA d’autant : un paramètre expérimental, sans publication de référence.
            </p>
          </>
        ) : palier ? (
          <ChampPalier test={palier} valeur={s.valeur} secondes={s.secondes} onChange={(v) => set({ valeur: v })} onSecondes={(v) => set({ secondes: v })} />
        ) : null}
        <p className="aide">{s.test === 'vmi' ? 'La VMI saisie sert directement au calcul des allures, sans test.' : FORMULES[s.test]}</p>
      </div>

      {vmi !== null ? (
        <>
          <div className="resultat-vma" role="status">
            <div>{s.test === 'vmi' ? 'VMI saisie' : s.test === 'ift' ? 'VIFT' : 'VMI'}</div>
            <div className="gros chiffres">{fmt(vmi, 1)} km/h</div>
            {vmaEstimee !== null && (
              <div>
                VMA estimée (coefficient {s.coefVma} %) : <strong>{fmt(vmaEstimee, 1)} km/h</strong>
              </div>
            )}
          </div>
          <TableauAllures vma={vmi} mesure={s.test === 'ift' ? 'VIFT' : 'VMI'} />
          {vmaEstimee !== null && <PreparerSeance onChoisir={utiliser} />}
        </>
      ) : (
        horsBornes ? <HorsBornes quoi="Résultat" /> : <p className="aide">Saisissez la VMI ou le résultat du test pour voir les allures.</p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ réglages communs aux deux séances
function Reglages({ s, set }: { s: VmaState; set: (p: Partial<VmaState>) => void }) {
  const vma = nombre(s.vma);
  return (
    <>
      <ChampNombre id="vma" label="VMA du coureur" value={s.vma} unit="km/h" placeholder="14,5" pas={0.1} depart={14} onChange={(v) => set({ vma: v })} />
      <div className="champ">
        <label htmlFor="pct">Allure visée</label>
        <Stepper id="pct" value={s.pct} min={30} max={130} label="le pourcentage de VMA" onChange={(v) => set({ pct: v })} />
        <span className="aide">
          {s.pct} % de la VMA{vma && vma > 0 ? ` = ${fmt(vitesseVisee(vma, s.pct), 1)} km/h` : ''}
        </span>
        <RepereZone pct={s.pct} />
      </div>
    </>
  );
}

// ------------------------------------------------------------------ 2. Distance à x % de la VMA : chrono départ / arrivée
export function VmaDistanceScreen() {
  const [s, set] = useVma();
  const snap = useSyncExternalStore(chrono.subscribe, chrono.getSnapshot);
  const timeRef = useRef<HTMLDivElement>(null);
  const departA = useRef(0);
  const [vue, setVue] = useState(0);
  void vue;
  const vma = nombre(s.vma);
  const ok = vma !== null && vmaPlausible(vma);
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
    if (snap.status === 'idle') {
      departA.current = Date.now();
      chrono.start();
    } else if (snap.status === 'running') {
      // Double appui sur « Départ » : le second n'arrête pas la course.
      if (Date.now() - departA.current < 800) return;
      chrono.pause();
    }
    setVue((v) => v + 1);
  };

  return (
    <div className="page page-editeur">
      <TopBar title="Distance à x % de la VMA" />
      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Course à préparer" />Course à préparer</h2>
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
          vma !== null ? <HorsBornes quoi="VMA" /> : <p className="aide">Saisissez la VMA du coureur pour voir le temps visé.</p>
        )}
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Chrono" />Chrono</h2>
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
  const ok = vma !== null && vmaPlausible(vma);
  const cible = ok ? distancePour(s.durationSec, vitesseVisee(vma, s.pct)) : 0;
  const reelle = nombre(s.reelleM);
  const e = ok && reelle !== null && reelle > 0 ? ecartTemps(vma, s.pct, s.durationSec, reelle) : null;

  return (
    <div className="page page-editeur">
      <TopBar title="Temps à x % de la VMA" />
      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Course à préparer" />Course à préparer</h2>
        <Reglages s={s} set={set} />
        <DurationField id="duree" label="Temps de course" seconds={s.durationSec} maxSeconds={3600} onChange={(v) => set({ durationSec: Math.max(5, v) })} />
        {ok ? (
          <div className="resultat-vma" role="status">
            <div>Distance à parcourir</div>
            <div className="gros chiffres">{Math.round(cible)} m</div>
          </div>
        ) : (
          vma !== null ? <HorsBornes quoi="VMA" /> : <p className="aide">Saisissez la VMA du coureur pour voir la distance à parcourir.</p>
        )}
        <SoundOffNotice />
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
        <h2 className="titre-carte"><TuileTitre t="Après la course" />Après la course</h2>
        <ChampNombre id="reelle" label="Distance réellement parcourue" value={s.reelleM} unit="m" placeholder={ok ? String(Math.round(cible)) : ''} pas={10} depart={ok ? Math.round(cible) : 1000} onChange={(v) => set({ reelleM: v })} />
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

// ------------------------------------------------------------------ 4. Calculateur dédié au 36/24
interface State3624 {
  mode: 'detail' | 'total';
  /** Les 10 distances (m), en texte. */
  d: string[];
  total: string;
  coefficients: number[];
}

const DEFAUT_3624: State3624 = { mode: 'detail', d: Array.from({ length: 10 }, () => ''), total: '', coefficients: [100] };

function lire3624(): State3624 {
  const s = readJson<Partial<State3624>>(KEYS.vma3624) ?? {};
  return {
    mode: s.mode === 'total' ? 'total' : 'detail',
    d: Array.from({ length: 10 }, (_, i) => (Array.isArray(s.d) && typeof s.d[i] === 'string' ? (s.d[i] as string).slice(0, 8) : '')),
    total: typeof s.total === 'string' ? s.total.slice(0, 8) : '',
    coefficients: Array.isArray(s.coefficients) ? (COEFFS_3624 as readonly number[]).filter((c) => (s.coefficients as number[]).indexOf(c) >= 0) : DEFAUT_3624.coefficients,
  };
}

export function Vma3624Screen() {
  const [s, setState] = useState<State3624>(lire3624);
  const [suivant, setSuivant] = useState(false);
  const set = (patch: Partial<State3624>) =>
    setState((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.vma3624, next);
      return next;
    });
  const remplies = s.d.map(nombre).filter((x): x is number => x !== null);
  const totalSaisi = nombre(s.total);
  let totalM = 0;
  let ecartM: number | null = null;
  let ecartPct: number | null = null;
  let n = 10;
  let vitesse = 0;
  if (s.mode === 'detail') {
    const a = analyse3624(remplies);
    if (a) {
      totalM = a.totalM;
      ecartM = a.ecartM;
      ecartPct = a.ecartPct;
      n = a.n;
      vitesse = a.vitesse;
    }
  } else if (totalSaisi !== null) {
    totalM = totalSaisi;
    vitesse = vitesse3624(totalSaisi);
  }
  const ok = totalM > 0;
  const nulles = s.mode === 'detail' ? s.d.map((t, i) => (nombre(t) === 0 ? i + 1 : 0)).filter((i) => i > 0) : [];
  const saisi = s.mode === 'detail' ? s.d.some((t) => t.trim() !== '') : s.total.trim() !== '';
  const coefs = (COEFFS_3624 as readonly number[]).filter((c) => s.coefficients.indexOf(c) >= 0);
  const bascule = (c: number) => set({ coefficients: s.coefficients.indexOf(c) >= 0 ? s.coefficients.filter((x) => x !== c) : [...s.coefficients, c] });
  const utiliser = () => {
    const c = coefs[0];
    if (c === undefined) return;
    const prev = readJson<Partial<VmaState>>(KEYS.vmaCalc) ?? {};
    writeJson(KEYS.vmaCalc, { ...prev, vma: fmt(vmaDepuis3624(vitesse, c), 1), test: 'vma', valeur: fmt(vmaDepuis3624(vitesse, c), 1) });
    navigate('#/vma-calcul');
  };

  return (
    <div className="page page-editeur">
      <TopBar title="Calculateur 36/24" />
      <p className="definition">
        Saisissez les distances des 10 courses de 36 s (en mètres), ou seulement la distance totale : les indicateurs s’affichent tout de suite. Rien n’est enregistré avec un nom de coureur.
      </p>
      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Saisie" />Saisie</h2>
        <ChoiceGroup
          label="Saisie"
          value={s.mode}
          options={[
            { value: 'detail', label: 'Les 10 distances' },
            { value: 'total', label: 'Distance totale' },
          ]}
          onChange={(m) => set({ mode: m })}
        />
        {s.mode === 'detail' ? (
          <div className="grille-distances">
            {s.d.map((v, i) => (
              <ChampNombre
                key={i}
                id={`d3624-${i + 1}`}
                label={`Course ${i + 1}`}
                value={v}
                unit="m"
                placeholder="150"
                pas={10}
                depart={150}
                onChange={(t) => set({ d: s.d.map((x, j) => (j === i ? t : x)) })}
              />
            ))}
          </div>
        ) : (
          <ChampNombre id="d3624-total" label="Distance totale des 10 courses" value={s.total} unit="m" placeholder="1500" pas={10} depart={1500} onChange={(t) => set({ total: t })} />
        )}
        {nulles.length > 0 && (
          <p className="texte-erreur" role="alert">
            Course {nulles.join(', ')} : 0 m. Si la distance n’a pas été relevée, laissez la case vide : un 0 fausse les indicateurs.
          </p>
        )}
        <div className="champ">
          <span className="champ-titre">Coefficient (à cocher)</span>
          <div className="rangee-cases">
            {COEFFS_3624.map((c) => (
              <label key={c} className="ligne-case">
                <input type="checkbox" checked={s.coefficients.indexOf(c) >= 0} onChange={() => bascule(c)} />
                <span>{c} %</span>
              </label>
            ))}
          </div>
          <span className="aide">
            100 % : vitesse brute, sans correction. 110 ou 115 % supposent que la vitesse moyenne active du 36/24 dépasse la VMA d’autant : un paramètre expérimental, sans publication de référence.
          </span>
        </div>
      </div>

      {ok ? (
        <div className="section" role="status">
          <h2 className="titre-carte"><TuileTitre t="Indicateurs" />Indicateurs</h2>
          <table className="tableau-allures tableau-indicateurs">
            <tbody>
              <tr>
                <th scope="row">Distance totale{s.mode === 'detail' ? ` (${n} course${n > 1 ? 's' : ''})` : ''}</th>
                <td>{fmt(totalM, 0)} m</td>
              </tr>
              <tr>
                <th scope="row">Écart meilleure / moins bonne course</th>
                <td>{ecartM !== null ? `${fmt(ecartM, 0)} m${ecartPct !== null ? ` (${fmt(ecartPct, 1)} %)` : ''}` : s.mode === 'total' ? 'saisie détaillée nécessaire' : 'au moins 2 courses'}</td>
              </tr>
              <tr>
                <th scope="row">Vitesse moyenne active</th>
                <td>{fmt(vitesse, 1)} km/h</td>
              </tr>
              {coefs.map((c) => (
                <tr key={c}>
                  <th scope="row">Vitesse estimée (coefficient {c} %)</th>
                  <td>{vmaPlausible(vmaDepuis3624(vitesse, c)) ? `${fmt(vmaDepuis3624(vitesse, c), 1)} km/h` : 'impossible, vérifiez la saisie'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {s.mode === 'detail' && n < 10 && <p className="aide">{n} course{n > 1 ? 's' : ''} saisie{n > 1 ? 's' : ''} sur 10 : la vitesse est calculée sur ces courses seulement.</p>}
          {coefs.length === 0 && <p className="aide">Cochez un coefficient pour voir la vitesse estimée.</p>}
          <p className="aide">La vitesse moyenne active ne compte que les secondes de course (36 s), pas la marche de récupération.</p>
          {coefs.length > 0 && vmaPlausible(vmaDepuis3624(vitesse, coefs[0] as number)) && (
            <div className="rangee-boutons">
              <button type="button" className="bouton bouton-secondaire" onClick={utiliser}>
                Voir les allures avec {fmt(vmaDepuis3624(vitesse, coefs[0] as number), 1)} km/h
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="aide">Saisissez au moins une distance pour voir les indicateurs.</p>
      )}
      <div className="rangee-boutons">
        <button type="button" className="bouton bouton-discret" disabled={!saisi} onClick={() => setSuivant(true)}>
          Coureur suivant
        </button>
      </div>
      {suivant && (
        <ConfirmModal
          title="Passer au coureur suivant ?"
          confirmLabel="Effacer les distances"
          onCancel={() => setSuivant(false)}
          onConfirm={() => {
            set({ d: DEFAUT_3624.d, total: '' });
            setSuivant(false);
            window.scrollTo(0, 0);
          }}
        >
          <p>Les distances saisies sont effacées. Notez d’abord le résultat.</p>
        </ConfirmModal>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Calculateur simple (vitesse, distance, temps)
interface SimpleState {
  inconnue: Inconnue;
  vitesse: string;
  distance: string;
  minutes: string;
  secondes: string;
}

const INCONNUES: Inconnue[] = ['vitesse', 'temps', 'distance'];

function lireSimple(): SimpleState {
  const s = readJson<Partial<SimpleState>>(KEYS.simpleCalc) ?? {};
  const texte = (v: unknown) => (typeof v === 'string' ? v.slice(0, 8) : '');
  return {
    inconnue: INCONNUES.indexOf(s.inconnue as Inconnue) >= 0 ? (s.inconnue as Inconnue) : 'vitesse',
    vitesse: texte(s.vitesse),
    distance: texte(s.distance),
    minutes: texte(s.minutes),
    secondes: texte(s.secondes),
  };
}

export function CalculSimpleScreen() {
  const [s, setState] = useState<SimpleState>(lireSimple);
  const set = (patch: Partial<SimpleState>) =>
    setState((prev) => {
      const next = { ...prev, ...patch };
      writeJson(KEYS.simpleCalc, next);
      return next;
    });

  // Une case vide du temps vaut zéro ; un texte illisible bloque le calcul.
  const part = (t: string) => (t.trim() === '' ? 0 : nombre(t));
  const min = part(s.minutes);
  const sec = part(s.secondes);
  const tempsSec = min === null || sec === null ? null : min * 60 + sec;
  const valeurs = { vitesseKmh: nombre(s.vitesse), distanceM: nombre(s.distance), tempsSec };
  const r = calculer(s.inconnue, valeurs);
  const trop = (s.inconnue === 'vitesse' ? ((valeurs.distanceM ?? 0) / (tempsSec || Infinity)) * 3.6 : (valeurs.vitesseKmh ?? 0)) > VITESSE_SIMPLE_MAX;

  return (
    <div className="page page-editeur">
      <TopBar title="Calculateur simple" />
      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Je cherche" />Je cherche</h2>
        <ChoiceGroup
          label="Valeur cherchée"
          value={s.inconnue}
          options={[{ value: 'vitesse', label: 'La vitesse' }, { value: 'temps', label: 'Le temps' }, { value: 'distance', label: 'La distance' }]}
          onChange={(v) => set({ inconnue: v })}
        />
        {s.inconnue !== 'vitesse' && (
          <ChampNombre id="s-vitesse" label="Vitesse" value={s.vitesse} unit="km/h" placeholder="12" pas={0.5} depart={10} onChange={(v) => set({ vitesse: v })} />
        )}
        {s.inconnue !== 'distance' && (
          <ChampNombre id="s-distance" label="Distance" value={s.distance} unit="m" placeholder="1000" pas={50} depart={1000} onChange={(v) => set({ distance: v })} />
        )}
        {s.inconnue !== 'temps' && (
          <>
            <ChampNombre id="s-minutes" label="Temps : minutes" value={s.minutes} unit="min" placeholder="0" pas={1} depart={5} onChange={(v) => set({ minutes: v })} />
            <ChampNombre id="s-secondes" label="Temps : secondes" value={s.secondes} unit="s" placeholder="0" pas={1} depart={30} onChange={(v) => set({ secondes: v })} />
          </>
        )}
      </div>

      {r ? (
        <div className="resultat-vma" role="status">
          <div>{s.inconnue === 'vitesse' ? 'Vitesse' : s.inconnue === 'temps' ? 'Temps' : 'Distance'}</div>
          <div className="gros chiffres">
            {s.inconnue === 'vitesse' ? `${fmt(r.vitesseKmh, 1)} km/h` : s.inconnue === 'temps' ? dureeLisible(r.tempsSec) : `${fmt(r.distanceM, 0)} m`}
          </div>
          <div>
            Allure : <strong>{allureKm(r.vitesseKmh)} au km</strong>
          </div>
        </div>
      ) : trop ? (
        <p className="texte-erreur" role="alert">Résultat impossible : la vitesse dépasse {VITESSE_SIMPLE_MAX} km/h. Vérifiez la saisie.</p>
      ) : (
        <p className="aide">Saisissez les deux valeurs connues pour voir le résultat.</p>
      )}
    </div>
  );
}
