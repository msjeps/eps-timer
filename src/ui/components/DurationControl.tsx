import { useEffect, useRef, useState } from 'react';
import { formatDurationField, formatDurationLabel, parseDurationInput } from '../../engine/format';
import { nextDuration, repeatStep, useDurationStep } from '../durationStep';

interface DurationControlProps {
  id: string;
  label: string;
  /** Durée en secondes. */
  seconds: number;
  min: number;
  max: number;
  onChange: (seconds: number) => void;
}

const HOLD_DELAY_MS = 450;
const REPEAT_MS = 110;

/**
 * Réglage d'une durée sur une seule ligne : nom à gauche, [ − ] [ mm:ss ] [ + ] à droite.
 * − / + : un toucher = un pas (1, 5 ou 15 s au choix, voir StepChooser) ; un appui long
 * répète en accélérant. On peut aussi toucher la valeur et la taper
 * (« 36 », « 1:30 », « 130 » = 1:30, « 10500 » = 1:05:00). Bornée entre min et max.
 */
export function DurationControl({ id, label, seconds, min, max, onChange }: DurationControlProps) {
  const step = useDurationStep();
  const shown = formatDurationField(seconds);
  const [text, setText] = useState(shown);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(shown);
  }, [shown, editing]);

  // Valeur et rappel les plus récents, lus par l'appui long entre deux rendus.
  const latest = useRef({ seconds, onChange, step, min, max });
  latest.current = { seconds, onChange, step, min, max };
  const timers = useRef<{ delay?: number; repeat?: number }>({});

  const stop = () => {
    window.clearTimeout(timers.current.delay);
    window.clearInterval(timers.current.repeat);
  };
  useEffect(() => stop, []);

  const bump = (direction: 1 | -1, step: number) => {
    const l = latest.current;
    const next = nextDuration(l.seconds, direction, step, l.min, l.max);
    if (next !== l.seconds) {
      l.seconds = next;
      l.onChange(next);
    }
  };
  const press = (direction: 1 | -1) => {
    stop();
    bump(direction, latest.current.step);
    let repeats = 0;
    timers.current.delay = window.setTimeout(() => {
      timers.current.repeat = window.setInterval(() => {
        repeats += 1;
        bump(direction, repeatStep(repeats, latest.current.step));
      }, REPEAT_MS);
    }, HOLD_DELAY_MS);
  };

  const commit = () => {
    setEditing(false);
    const parsed = parseDurationInput(text);
    const next = parsed === null ? seconds : Math.min(max, Math.max(min, parsed));
    setText(formatDurationField(next));
    if (next !== seconds) onChange(next);
  };

  // Pendant la saisie : ce que l'appli comprend (« 120 » = 1 min 20 s).
  const read = parseDurationInput(text);
  const reading = read === null ? 'Durée illisible' : `Compris : ${formatDurationLabel(Math.min(max, Math.max(min, read)) * 1000)}`;

  const holdProps = (direction: 1 | -1) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      press(direction);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    // Clavier (Entrée / Espace) : un seul pas, sans répétition.
    onKeyDown: (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        bump(direction, latest.current.step);
      }
    },
  });

  return (
    <div className="duree-ligne">
      <label className="duree-ligne-etiquette" htmlFor={id}>
        {label}
      </label>
      <div className="duree-ligne-controle">
        <button type="button" className="stepper-btn duree-btn" aria-label={`Diminuer : ${label}`} disabled={seconds <= min} {...holdProps(-1)}>
          {'−'}
        </button>
        <input
          id={id}
          type="text"
          className="duree-valeur"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          onFocus={(e) => {
            setEditing(true);
            e.target.select();
          }}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
        />
        <button type="button" className="stepper-btn duree-btn" aria-label={`Augmenter : ${label}`} disabled={seconds >= max} {...holdProps(1)}>
          +
        </button>
      </div>
      {editing && text !== shown && (
        <p className="duree-lecture" role="status">
          {reading}
        </p>
      )}
    </div>
  );
}
