import type { Timeline } from '../../engine/timeline';
import { TECHNIQUE, usedTimeouts, type ActiveTimeout, type Team, type TimeoutBook } from '../../session/timeouts';

interface Props {
  rules: NonNullable<Timeline['tempsMorts']>;
  book: TimeoutBook;
  period: number;
  active: ActiveTimeout | null;
  onStart: (team: Team) => void;
}

/** Les cases sous le temps de jeu : une par équipe, et celle du temps mort technique. */
export function TempsMorts({ rules, book, period, active, onStart }: Props) {
  const cases: { team: Team; titre: string; nom: string; max: number }[] = [];
  if (rules.parPeriode > 0) {
    for (const team of [0, 1] as const) cases.push({ team, titre: 'Temps mort', nom: rules.equipes[team], max: rules.parPeriode });
  }
  const t = rules.technique;
  if (t) cases.push({ team: TECHNIQUE, titre: t.repere || 'Règlement', nom: 'Temps mort technique', max: t.parPeriode });
  return (
    <div className={`temps-morts${cases.length === 3 ? ' trois' : ''}${cases.length === 1 ? ' un' : ''}`}>
      {cases.map(({ team, titre, nom, max }) => {
        const used = usedTimeouts(book, period, team);
        return (
          <button
            key={team}
            type="button"
            className={`temps-mort equipe-${team + 1}${active?.team === team ? ' en-cours' : ''}`}
            disabled={active !== null || used >= max}
            onClick={() => onStart(team)}
          >
            <small>{titre}</small>
            <strong>{nom}</strong>
            <span className="chiffres">
              {used}/{max}
            </span>
          </button>
        );
      })}
    </div>
  );
}
