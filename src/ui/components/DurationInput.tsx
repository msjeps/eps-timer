import { DurationControl } from './DurationControl';

interface DurationInputProps {
  id: string;
  label: string;
  /** Durée en secondes. */
  seconds: number;
  min: number;
  max: number;
  /** Conservé pour compatibilité : la durée nulle s'affiche « 00:00 ». */
  zeroLabel?: string;
  onChange: (seconds: number) => void;
}

/** Durée d'une séquence / d'un atelier / d'une étape : même réglage que partout (DurationControl). */
export function DurationInput({ id, label, seconds, min, max, onChange }: DurationInputProps) {
  return <DurationControl id={id} label={label} seconds={seconds} min={min} max={max} onChange={onChange} />;
}
