import { DurationControl } from './DurationControl';

interface DurationFieldProps {
  id: string;
  label: string;
  /** Durée en secondes. */
  seconds: number;
  /** Conservé pour compatibilité : les heures s'affichent dès que la durée les atteint. */
  withHours?: boolean;
  maxSeconds: number;
  onChange: (seconds: number) => void;
}

/** Réglage d'une durée (0 s à maxSeconds) sur une ligne : voir DurationControl. */
export function DurationField({ id, label, seconds, maxSeconds, onChange }: DurationFieldProps) {
  return <DurationControl id={id} label={label} seconds={seconds} min={0} max={maxSeconds} onChange={onChange} />;
}
