import type { Timeline } from '../../engine/timeline';
import { usedTimeouts, type ActiveTimeout, type Team, type TimeoutBook } from '../../session/timeouts';

interface Props {
  rules: NonNullable<Timeline['tempsMorts']>;
  book: TimeoutBook;
  period: number;
  active: ActiveTimeout | null;
  onStart: (team: Team) => void;
}

/** Les deux cases « Temps mort » sous le temps de jeu : nom de l'équipe et nombre pris / autorisé. */
export function TempsMorts({ rules, book, period, active, onStart }: Props) {
  return (
    <div className="temps-morts">
      {([0, 1] as Team[]).map((team) => {
        const used = usedTimeouts(book, period, team);
        return (
          <button
            key={team}
            type="button"
            className={`temps-mort equipe-${team + 1}${active?.team === team ? ' en-cours' : ''}`}
            disabled={active !== null || used >= rules.parPeriode}
            onClick={() => onStart(team)}
          >
            <small>Temps mort</small>
            <strong>{rules.equipes[team]}</strong>
            <span className="chiffres">
              {used}/{rules.parPeriode}
            </span>
          </button>
        );
      })}
    </div>
  );
}
