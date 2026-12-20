import { DURATION_STEPS, setDurationStep, useDurationStep } from '../durationStep';

/** Pastilles « Pas des boutons : 1 s · 5 s · 15 s », commun à tous les réglages de durée. */
export function StepChooser() {
  const step = useDurationStep();
  return (
    <div className="pas-boutons" role="radiogroup" aria-label="Pas des boutons moins et plus">
      <span className="pas-boutons-titre">Pas − / +</span>
      {DURATION_STEPS.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={s === step}
          className={s === step ? 'choix-option choisi pas-bouton' : 'choix-option pas-bouton'}
          onClick={() => setDurationStep(s)}
        >
          {s} s
        </button>
      ))}
    </div>
  );
}
