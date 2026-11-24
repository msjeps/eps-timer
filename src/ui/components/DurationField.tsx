import { formatDurationLabel } from '../../engine/format';
import { Stepper } from './Stepper';

interface DurationFieldProps {
  id: string;
  label: string;
  /** Durée en secondes. */
  seconds: number;
  /** Afficher les heures (minuteur). */
  withHours?: boolean;
  maxSeconds: number;
  onChange: (seconds: number) => void;
}

/** Saisie d'une durée en minutes / secondes (et heures si besoin) avec steppers. */
export function DurationField({ id, label, seconds, withHours = false, maxSeconds, onChange }: DurationFieldProps) {
  const h = withHours ? Math.floor(seconds / 3600) : 0;
  const m = withHours ? Math.floor((seconds % 3600) / 60) : Math.floor(seconds / 60);
  const s = seconds % 60;
  const set = (nh: number, nm: number, ns: number) => onChange(Math.min(maxSeconds, nh * 3600 + nm * 60 + ns));
  const maxMinutes = withHours ? 59 : Math.floor(maxSeconds / 60);

  return (
    <div className="champ">
      <span className="etiquette" id={`${id}-label`}>
        {label}
      </span>
      <div className="duree" style={withHours ? undefined : { gridTemplateColumns: '1fr 1fr' }} aria-labelledby={`${id}-label`}>
        {withHours && (
          <div>
            <Stepper id={`${id}-h`} value={h} min={0} max={23} label={`les heures (${label})`} onChange={(v) => set(v, m, s)} />
            <div className="unite">heures</div>
          </div>
        )}
        <div>
          <Stepper id={`${id}-m`} value={m} min={0} max={maxMinutes} label={`les minutes (${label})`} onChange={(v) => set(h, v, s)} />
          <div className="unite">minutes</div>
        </div>
        <div>
          <Stepper id={`${id}-s`} value={s} min={0} max={59} step={5} label={`les secondes (${label})`} onChange={(v) => set(h, m, v)} />
          <div className="unite">secondes</div>
        </div>
      </div>
      <div className="resume-duree">{seconds > 0 ? formatDurationLabel(seconds * 1000) : 'Aucune'}</div>
    </div>
  );
}
