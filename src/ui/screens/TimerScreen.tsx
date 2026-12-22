import { TuileTitre } from '../components/TuileTitre';
import { useState } from 'react';
import { unlockAudio } from '../../audio/player';
import { formatDurationLabel } from '../../engine/format';
import { totalDurationMs } from '../../engine/timeline';
import { KEYS, readJson, writeJson } from '../../platform/storage';
import { compileTimer, validateTimer } from '../../programs/compile';
import { LIMITS, type TimerModel } from '../../programs/types';
import { SessionController, setActiveSession } from '../../session/sessionController';
import { DurationField } from '../components/DurationField';
import { ProgramBar, useEditorProgram } from '../components/ProgramBar';
import { SoundOffNotice } from '../components/SoundOffNotice';
import { StepChooser } from '../components/StepChooser';
import { Stepper } from '../components/Stepper';
import { TopBar } from '../components/TopBar';
import { navigate } from '../router';

const DEFAULT: TimerModel = {
  hours: 0,
  minutes: 5,
  seconds: 0,
  prepareSec: 10,
  repeatCount: 1,
  restBetweenSec: 30,
  countdownFrom: 5,
};

function loadSettings(): TimerModel {
  const saved = readJson<Partial<TimerModel>>(KEYS.timerSettings);
  const merged = { ...DEFAULT, ...(saved ?? {}) };
  return validateTimer(merged).length === 0 ? merged : DEFAULT;
}

/** Mode 2 : réglage du minuteur (pré-rempli avec les derniers réglages). */
export function TimerScreen() {
  const [m, setM] = useState<TimerModel>(loadSettings);
  const prog = useEditorProgram('timer', m);
  const update = (patch: Partial<TimerModel>) => {
    const next = { ...m, ...patch };
    setM(next);
    writeJson(KEYS.timerSettings, next);
  };
  const durationSec = m.hours * 3600 + m.minutes * 60 + m.seconds;
  const setDuration = (sec: number) =>
    update({ hours: Math.floor(sec / 3600), minutes: Math.floor((sec % 3600) / 60), seconds: sec % 60 });
  const errors = validateTimer(m);
  const total = errors.length === 0 ? totalDurationMs(compileTimer(m)) : 0;

  const start = () => {
    if (errors.length > 0) return;
    unlockAudio(); // geste de l'utilisateur : autorise le son
    const auto = m.repeatCount > 1 ? `Minuteur ${formatDurationLabel(durationSec * 1000)} × ${m.repeatCount}` : `Minuteur ${formatDurationLabel(durationSec * 1000)}`;
    const title = prog.link ? prog.link.name : auto;
    const session = new SessionController(compileTimer(m, title), { title, returnTo: '#/minuteur' });
    setActiveSession(session);
    session.start();
    navigate('#/seance');
  };

  return (
    <div className="page">
      <TopBar title="Minuteur" />
      <ProgramBar mode="timer" model={m} prog={prog} />
      <StepChooser />

      <div className="section section-effort">
        <h2 className="titre-carte"><TuileTitre t="Durée" />Durée</h2>
        <DurationField id="duree" label="Temps du minuteur" seconds={durationSec} maxSeconds={LIMITS.maxTimerSec} onChange={setDuration} />
      </div>

      <div className="section">
        <h2 className="titre-carte"><TuileTitre t="Options" />Options</h2>
        <DurationField id="prepa" label="Décompte de préparation" seconds={m.prepareSec} maxSeconds={600} onChange={(v) => update({ prepareSec: v })} />
        <div className="champ">
          <label htmlFor="bips">Bips des dernières secondes</label>
          <Stepper id="bips" value={m.countdownFrom} min={0} max={LIMITS.maxCountdown} label="le nombre de bips" onChange={(v) => update({ countdownFrom: v })} />
          <span className="aide">{m.countdownFrom === 0 ? 'Aucun bip avant la fin.' : `Un bip par seconde pendant les ${m.countdownFrom} dernières secondes.`}</span>
        </div>
        <div className="champ">
          <label htmlFor="repet">Nombre de fois</label>
          <Stepper id="repet" value={m.repeatCount} min={1} max={LIMITS.maxTimerRepeat} label="le nombre de répétitions" onChange={(v) => update({ repeatCount: v })} />
          <span className="aide">1 = pas de répétition.</span>
        </div>
        {m.repeatCount > 1 && (
          <DurationField id="repos" label="Repos entre deux répétitions" seconds={m.restBetweenSec} maxSeconds={LIMITS.maxPhaseSec} onChange={(v) => update({ restBetweenSec: v })} />
        )}
      </div>

      {errors.length > 0 && (
        <div className="section" role="alert">
          {errors.map((e) => (
            <p key={e} style={{ margin: '0 0 6px' }}>
              {e}
            </p>
          ))}
        </div>
      )}

      <p className="aide" style={{ textAlign: 'center' }}>
        {total > 0 ? `Durée totale : ${formatDurationLabel(total)}` : ''}
      </p>
      <SoundOffNotice />
      <button type="button" className="bouton bouton-primaire" style={{ minHeight: 72, fontSize: '1.4em' }} disabled={errors.length > 0} onClick={start}>
        Démarrer
      </button>
    </div>
  );
}
