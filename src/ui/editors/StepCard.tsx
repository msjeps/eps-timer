import { useState, type ReactNode } from 'react';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { ColorChoice } from '../components/ColorChoice';
import { StepSoundPicker, VoicePicker } from '../components/SoundPicker';
import { INTENSITY_LABELS, isIntensity, type Intensity } from '../../engine/timeline';
import type { StepStyle } from '../../programs/types';
import { DurationInput } from '../components/DurationInput';
import { ItemTools } from '../components/ItemTools';
import { Stepper } from '../components/Stepper';
import { dureeCourte } from '../../programs/alluresSerie';
import { DIST_DEFAUT, DIST_MAX, DIST_MIN, DIST_PAS, distanceVma, PCT_DEFAUT, PCT_MAX, PCT_MIN, PCT_PAS, tempsVma } from '../../programs/parVma';

export interface DurationSpec {
  key: string;
  label: string;
  seconds: number;
  min: number;
  max: number;
  zeroLabel?: string;
  onChange: (sec: number) => void;
}

interface StepCardProps<K extends string> {
  /** Identifiant unique (pour les id des champs). */
  id: string;
  /** « Séquence 2 », « Atelier 3 »… */
  heading: string;
  /** Pour les libellés d'accessibilité : « la séquence 2 ». */
  what: string;
  name: string;
  namePlaceholder: string;
  onName: (name: string) => void;
  kind?: { value: K; options: { value: K; label: string; color: string }[]; onChange: (k: K) => void };
  /** Intensité facultative (fractionné). */
  intensity?: { value: Intensity | undefined; onChange: (v: Intensity | undefined) => void };
  /** Intensité rangée derrière un bouton, comme « Couleur » et « Sons ». */
  intensityOnDemand?: boolean;
  /** Pourcentage de la VMA, facultatif (fractionné) ; `seconds` sert à l’exemple de distance. */
  pctVma?: { value: number | undefined; seconds: number; metres: number | undefined; onChange: (v: number | undefined) => void };
  /** Effort en temps (`metres` absent) ou en distance (fractionné). */
  effort?: { metres: number | undefined; onChange: (v: number | undefined) => void };
  durations: DurationSpec[];
  /** Contenu supplémentaire sous les durées (ex. « durée commune »). */
  after?: ReactNode;
  color: string | undefined;
  autoColor: string;
  onColor: (c: string | undefined) => void;
  /** Sons et annonce propres à l'étape (undefined = automatique). */
  sounds: Pick<StepStyle, 'startSound' | 'endSound' | 'voice'>;
  onSound: (key: 'startSound' | 'endSound' | 'voice', value: string | undefined) => void;
  index: number;
  count: number;
  maxCount: number;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const INTENSITY_CHOICES: { value: Intensity | ''; label: string; color?: string }[] = [
  { value: '', label: 'Non précisée' },
  { value: 'facile', label: INTENSITY_LABELS.facile, color: '#1E9E5A' },
  { value: 'modere', label: INTENSITY_LABELS.modere, color: '#D99A00' },
  { value: 'intense', label: INTENSITY_LABELS.intense, color: '#E8520A' },
  { value: 'maximal', label: INTENSITY_LABELS.maximal, color: '#C62828' },
];

/** Couleur #RRGGBB → rgba transparente (fond teinté de la carte). */
function tint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const temps = (vma: number, pct: number, metres: number) => {
  const t = tempsVma(vma, pct, metres);
  return t < 60 ? `${String(t).replace('.', ',')} s` : dureeCourte(t);
};

/** Carte d'édition d'un élément de liste (séquence, atelier, étape). */
export function StepCard<K extends string>(p: StepCardProps<K>) {
  const [showColors, setShowColors] = useState(false);
  const [showSounds, setShowSounds] = useState(false);
  const [showIntensity, setShowIntensity] = useState(false);
  const [showPct, setShowPct] = useState(false);
  const customSounds = [p.sounds.startSound, p.sounds.endSound, p.sounds.voice].filter((v) => v !== undefined).length;
  const shownColor = p.color ?? p.autoColor;
  return (
    <li className="carte-etape" style={{ borderColor: shownColor, backgroundColor: tint(shownColor, 0.2) }}>
      <div className="carte-etape-tete">
        <span className="carte-etape-numero">{p.heading}</span>
        <input
          type="text"
          className="champ-nom"
          aria-label={`Nom : ${p.what}`}
          maxLength={40}
          value={p.name}
          placeholder={p.namePlaceholder}
          onChange={(e) => p.onName(e.target.value)}
        />
      </div>
      {p.kind && <ChoiceGroup label={`Type : ${p.what}`} value={p.kind.value} options={p.kind.options} onChange={p.kind.onChange} />}
      {p.intensity && (!p.intensityOnDemand || showIntensity) && (
        <>
          <div className="etiquette-mini">Intensité</div>
          <ChoiceGroup
            label={`Intensité : ${p.what}`}
            value={p.intensity.value ?? ''}
            options={INTENSITY_CHOICES}
            onChange={(v) => p.intensity?.onChange(isIntensity(v) ? v : undefined)}
          />
        </>
      )}
      {p.effort && (
        <>
          <ChoiceGroup
            label={`Effort : ${p.what}`}
            value={p.effort.metres === undefined ? 'temps' : 'distance'}
            options={[
              { value: 'temps', label: 'En temps' },
              { value: 'distance', label: 'En distance' },
            ]}
            onChange={(v) => {
              p.effort?.onChange(v === 'distance' ? (p.effort.metres ?? DIST_DEFAUT) : undefined);
              if (v === 'distance') setShowPct(true);
            }}
          />
          {p.effort.metres !== undefined && (
            <div className="champ">
              <label htmlFor={`${p.id}-metres`}>Distance (m)</label>
              <Stepper id={`${p.id}-metres`} value={p.effort.metres} min={DIST_MIN} max={DIST_MAX} step={DIST_PAS} label={`la distance : ${p.what}`} onChange={p.effort.onChange} />
            </div>
          )}
        </>
      )}
      {p.pctVma && showPct && (
        <>
          <div className="etiquette-mini">Pourcentage de la VMA</div>
          {p.pctVma.value === undefined ? (
            <button type="button" className="bouton-outil" onClick={() => p.pctVma?.onChange(PCT_DEFAUT)}>
              Fixer un pourcentage
            </button>
          ) : (
            <>
              <Stepper id={`${p.id}-pct`} value={p.pctVma.value} min={PCT_MIN} max={PCT_MAX} step={PCT_PAS} label={`le pourcentage de VMA : ${p.what}`} onChange={p.pctVma.onChange} />
              <p className="aide">
                {p.pctVma.metres === undefined
                  ? `Soit ${distanceVma(10, p.pctVma.value, p.pctVma.seconds)} m à 10 km/h et ${distanceVma(14, p.pctVma.value, p.pctVma.seconds)} m à 14 km/h.`
                  : `Soit ${temps(10, p.pctVma.value, p.pctVma.metres)} à 10 km/h et ${temps(14, p.pctVma.value, p.pctVma.metres)} à 14 km/h.`}
              </p>
              {p.pctVma.metres === undefined && (
                <button type="button" className="bouton-outil" onClick={() => p.pctVma?.onChange(undefined)}>
                  Retirer le pourcentage
                </button>
              )}
            </>
          )}
        </>
      )}
      <div className="carte-etape-durees">
        {p.durations.map((d) => (
          <DurationInput
            key={d.key}
            id={`${p.id}-${d.key}`}
            label={d.label}
            seconds={d.seconds}
            min={d.min}
            max={d.max}
            {...(d.zeroLabel !== undefined ? { zeroLabel: d.zeroLabel } : {})}
            onChange={d.onChange}
          />
        ))}
      </div>
      {p.after}
      {showSounds && (
        <div className="sons-etape">
          <StepSoundPicker id={`${p.id}-son-debut`} label="Son de début" value={p.sounds.startSound} onChange={(v) => p.onSound('startSound', v)} />
          <StepSoundPicker id={`${p.id}-son-fin`} label="Son de fin" value={p.sounds.endSound} onChange={(v) => p.onSound('endSound', v)} />
          <VoicePicker id={`${p.id}-voix`} label="Annonce" value={p.sounds.voice} onChange={(v) => p.onSound('voice', v)} />
        </div>
      )}
      {showColors && <ColorChoice label={`Couleur : ${p.what}`} value={p.color} autoColor={p.autoColor} onChange={p.onColor} />}
      <ItemTools
        what={p.what}
        canUp={p.index > 0}
        canDown={p.index < p.count - 1}
        canDuplicate={p.count < p.maxCount}
        canDelete={p.count > 1}
        onUp={() => p.onMove(p.index - 1)}
        onDown={() => p.onMove(p.index + 1)}
        onDuplicate={p.onDuplicate}
        onDelete={p.onDelete}
        extra={
          <>
            {p.pctVma && (
              <button type="button" className="bouton-outil" aria-expanded={showPct} onClick={() => setShowPct(!showPct)}>
                % VMA{p.pctVma.value !== undefined ? ` : ${p.pctVma.value}` : ''}
              </button>
            )}
            {p.intensity && p.intensityOnDemand && (
              <button type="button" className="bouton-outil" aria-expanded={showIntensity} onClick={() => setShowIntensity(!showIntensity)}>
                Intensité{p.intensity.value ? ` : ${INTENSITY_LABELS[p.intensity.value].toLowerCase()}` : ''}
              </button>
            )}
          <button type="button" className="bouton-outil" aria-expanded={showColors} onClick={() => setShowColors(!showColors)}>
            <span className="pastille-mini" style={{ backgroundColor: shownColor }} aria-hidden="true" />
            Couleur
          </button>
          </>
        }
        extra2={
          <button type="button" className="bouton-outil" aria-expanded={showSounds} onClick={() => setShowSounds(!showSounds)}>
            Sons{customSounds > 0 ? ` (${customSounds})` : ''}
          </button>
        }
      />
    </li>
  );
}
