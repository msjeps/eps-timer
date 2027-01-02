import { useEffect, useState } from 'react';
import { unlockAudio } from '../audio/player';
import { formatCountdown } from '../engine/format';
import { KEYS, remove } from '../platform/storage';
import { installWakeLock } from '../platform/wakeLock';
import { applyTheme, loadTheme, type Theme } from '../platform/theme';
import { SessionController, setActiveSession, type StoredSession } from '../session/sessionController';
import { ConfirmModal } from './components/Modal';
import { installModalFocus } from './modalFocus';
import { SessionGuard } from './components/SessionGuard';
import { installAudioRecovery } from '../audio/player';
import { navigate, useRoute, type Route } from './router';
import { AmrapScreen } from './editors/AmrapScreen';
import { CollectifScreen } from './editors/CollectifScreen';
import { CalculSimpleScreen, Vma3624Screen, VmaCalculScreen, VmaDistanceScreen, VmaTempsScreen, VmiCalculScreen } from './screens/VmaScreens';
import { EmomScreen } from './editors/EmomScreen';
import { PyramidScreen } from './editors/PyramidScreen';
import { FreeflowScreen } from './editors/FreeflowScreen';
import { HiitScreen } from './editors/HiitScreen';
import { IntervalScreen } from './editors/IntervalScreen';
import { TabataScreen } from './editors/TabataScreen';
import { STEPPED_TESTS } from '../programs/tests';
import { SteppedTestScreen } from './screens/SteppedTestScreen';
import { TestScreen } from './screens/TestScreen';
import { VamevalScreen } from './screens/VamevalScreen';
import { RubriqueScreen } from './screens/RubriqueScreen';
import { ClasseVmaScreen } from './screens/ClasseVmaScreen';
import { ChronoGroupeScreen } from './screens/ChronoGroupeScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { ProgramsScreen } from './screens/ProgramsScreen';
import { loadPrograms } from './programs';
import { PreviewScreen } from './screens/PreviewScreen';
import { SessionScreen } from './screens/SessionScreen';
import { SoundSettingsScreen } from './screens/SoundSettingsScreen';
import { StopwatchScreen } from './screens/StopwatchScreen';
import { TimerScreen } from './screens/TimerScreen';

export function App() {
  const route = useRoute();
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const [interrupted, setInterrupted] = useState<StoredSession | null>(() => SessionController.findInterrupted());

  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => installWakeLock(), []);
  useEffect(() => installModalFocus(), []);
  useEffect(() => installAudioRecovery(), []);
  useEffect(() => {
    void loadPrograms();
  }, []);

  const resumeInterrupted = (paused = false) => {
    if (!interrupted) return;
    unlockAudio(); // ce toucher autorise le son et charge les voix
    const c = SessionController.restore(interrupted);
    setInterrupted(null);
    if (c) {
      if (paused) c.pause();
      setActiveSession(c);
      navigate('#/seance');
    }
  };

  const dropInterrupted = () => {
    if (!interrupted) return;
    remove(KEYS.session);
    setInterrupted(null);
    navigate('#/');
  };

  if (interrupted && interrupted.engine.status === 'completed') {
    return (
      <div className="page">
        <ConfirmModal
          title="Retrouver les scores ?"
          confirmLabel="Voir les scores"
          cancelLabel="Effacer"
          mustChoose
          onConfirm={() => resumeInterrupted()}
          onCancel={dropInterrupted}
        >
          <p>Les scores de « {interrupted.meta.title} » n’ont pas été validés avec « Terminer ».</p>
        </ConfirmModal>
      </div>
    );
  }

  if (interrupted) {
    const phaseCount = interrupted.timeline.phases.length;
    const state = interrupted.engine.status === 'paused' ? 'en pause' : 'en cours';
    const left = SessionController.remainingAfterRestore(interrupted);
    const wasPaused = interrupted.engine.status === 'paused';
    return (
      <div className="page">
        <ConfirmModal
          title="Reprendre la séance interrompue ?"
          confirmLabel="Reprendre"
          cancelLabel="Abandonner"
          mustChoose
          extra={wasPaused || left === 0 ? undefined : { label: 'Reprendre en pause', onClick: () => resumeInterrupted(true) }}
          onConfirm={() => resumeInterrupted()}
          onCancel={dropInterrupted}
        >
          <p>
            « {interrupted.meta.title} » était {state} (phase {interrupted.engine.index + 1} sur {phaseCount}).
            {left === 0
              ? ' Elle s’est terminée pendant la fermeture.'
              : left !== null && ` Il reste ${formatCountdown(left)} au total.`}
            {!wasPaused && left !== 0 && ' Le temps écoulé pendant la fermeture est décompté.'}
          </p>
        </ConfirmModal>
      </div>
    );
  }

  return (
    <>
      <Screen route={route} theme={theme} setTheme={setTheme} />
      <SessionGuard route={route} />
    </>
  );
}

function Screen({ route, theme, setTheme }: { route: Route; theme: Theme; setTheme: (t: Theme) => void }) {
  switch (route) {
    case '#/chrono':
      return <StopwatchScreen />;
    case '#/chrono-groupe':
      return <ChronoGroupeScreen />;
    case '#/minuteur':
      return <TimerScreen />;
    case '#/tabata':
      return <TabataScreen />;
    case '#/fractionne':
      return <IntervalScreen />;
    case '#/classe-vma':
      return <ClasseVmaScreen />;
    case '#/hiit':
      return <HiitScreen />;
    case '#/libre':
      return <FreeflowScreen />;
    case '#/emom':
      return <EmomScreen />;
    case '#/collectif':
      return <CollectifScreen />;
    case '#/pyramidal':
      return <PyramidScreen />;
    case '#/amrap':
      return <AmrapScreen />;
    case '#/apercu':
      return <PreviewScreen />;
    case '#/sons':
      return <SoundSettingsScreen />;
    case '#/programmes':
      return <ProgramsScreen />;
    case '#/bibliotheque':
      return <LibraryScreen />;
    case '#/luc-leger':
      return <SteppedTestScreen key="luc-leger" test={STEPPED_TESTS['luc-leger']} />;
    case '#/leger-boucher':
      return <SteppedTestScreen key="leger-boucher" test={STEPPED_TESTS['leger-boucher']} />;
    case '#/vameval':
      return <VamevalScreen />;
    case '#/test-3624':
      return <TestScreen id="test3624" />;
    case '#/test-cooper5':
      return <TestScreen id="cooper5" />;
    case '#/test-cooper6':
      return <TestScreen id="cooper6" />;
    case '#/test-cooper12':
      return <TestScreen id="cooper12" />;
    case '#/test-gacon':
      return <TestScreen id="gacon" />;
    case '#/test-ift':
      return <TestScreen id="ift" />;
    case '#/calcul-simple':
      return <CalculSimpleScreen />;
    case '#/vma-3624':
      return <Vma3624Screen />;
    case '#/vma-calcul':
      return <VmaCalculScreen />;
    case '#/vmi-calcul':
      return <VmiCalculScreen />;
    case '#/vma-distance':
      return <VmaDistanceScreen />;
    case '#/vma-temps':
      return <VmaTempsScreen />;
    case '#/chronometrage':
    case '#/programmer':
    case '#/tests':
    case '#/calculateur':
      return <RubriqueScreen route={route} />;
    case '#/seance':
      return <SessionScreen />;
    default:
      return <HomeScreen theme={theme} onToggleTheme={() => setTheme(theme === 'sombre' ? 'clair' : 'sombre')} />;
  }
}
