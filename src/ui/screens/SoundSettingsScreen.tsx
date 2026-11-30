import { useEffect, useState, useSyncExternalStore } from 'react';
import { CLIPS, type ClipId } from '../../audio/clips';
import { clipStatus, loadClips, previewClip, previewSound, setVolume, speechAvailable, subscribeClips, unlockAudio } from '../../audio/player';
import {
  defaultProfile,
  getSoundStore,
  PROFILES,
  setSoundStore,
  SOUND_EVENTS,
  SOUND_LIMITS,
  subscribeSoundStore,
  type EventConfig,
  type ProfileId,
  type SoundEventId,
  type SoundSettings,
} from '../../audio/settings';
import { isLibrarySound } from '../../audio/sounds';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { ConfirmModal } from '../components/Modal';
import { SoundPicker } from '../components/SoundPicker';
import { Stepper } from '../components/Stepper';
import { Switch } from '../components/Switch';
import { TopBar } from '../components/TopBar';

/** Réglages sonores : profils, volume, bips, voix, son de chaque événement. */
export function SoundSettingsScreen() {
  const store = useSyncExternalStore(subscribeSoundStore, getSoundStore);
  const s = store.profiles[store.active];
  const [askReset, setAskReset] = useState(false);
  const [clips, setClips] = useState(clipStatus);
  useEffect(() => {
    const off = subscribeClips(() => setClips(clipStatus()));
    void loadClips().then(() => setClips(clipStatus()));
    return off;
  }, []);

  const update = (patch: Partial<SoundSettings>) => {
    const next = { ...s, ...patch };
    setSoundStore({ ...store, profiles: { ...store.profiles, [store.active]: next } });
    if (patch.volume !== undefined) setVolume(patch.volume);
  };
  const updateEvent = (id: SoundEventId, patch: Partial<EventConfig>) => update({ events: { ...s.events, [id]: { ...s.events[id], ...patch } } });
  const profileLabel = PROFILES.find((p) => p.id === store.active)?.label ?? '';

  const test = (id: SoundEventId) => {
    unlockAudio();
    setVolume(s.volume);
    const e = s.events[id];
    previewSound(e.sound, id === 'lastSeconds' || id === 'prepCountdown' ? 1 : e.repeat, s.beepMs);
  };

  return (
    <div className="page">
      <TopBar title="Réglages sonores" />

      <div className="section">
        <h2>Profil</h2>
        <ChoiceGroup
          label="Profil sonore"
          value={store.active}
          options={PROFILES.map((p) => ({ value: p.id, label: p.label }))}
          onChange={(active: ProfileId) => {
            setSoundStore({ ...store, active });
            setVolume(store.profiles[active].volume);
          }}
        />
        <p className="aide">
          {PROFILES.find((p) => p.id === store.active)?.help} Tes modifications ci-dessous sont enregistrées dans le profil « {profileLabel} ».
        </p>
      </div>

      <div className="section">
        <h2>Général</h2>
        <div className="champ">
          <label htmlFor="volume">Volume de l'appli (%)</label>
          <Stepper id="volume" value={s.volume} min={SOUND_LIMITS.volume[0]} max={SOUND_LIMITS.volume[1]} step={10} label="le volume" onChange={(v) => update({ volume: v })} />
          <span className="aide">Le son ne dépasse jamais le volume de la tablette ou de l'ordinateur : monte aussi celui-ci.</span>
        </div>
        <div className="champ">
          <label htmlFor="secondes">Bips des dernières secondes</label>
          <Stepper
            id="secondes"
            value={s.countdownSeconds}
            min={SOUND_LIMITS.countdownSeconds[0]}
            max={SOUND_LIMITS.countdownSeconds[1]}
            label="le nombre de dernières secondes signalées"
            onChange={(v) => update({ countdownSeconds: v })}
          />
          <span className="aide">{s.countdownSeconds === 0 ? 'Aucun bip avant la fin des phases.' : `Un bip par seconde pendant les ${s.countdownSeconds} dernières secondes de chaque phase.`}</span>
        </div>
        <div className="champ">
          <label htmlFor="duree-bip">Durée d'un bip (millisecondes)</label>
          <Stepper id="duree-bip" value={s.beepMs} min={SOUND_LIMITS.beepMs[0]} max={SOUND_LIMITS.beepMs[1]} step={50} label="la durée des bips" onChange={(v) => update({ beepMs: v })} />
        </div>
        <div className="champ">
          <label htmlFor="latence">Avance pour enceinte Bluetooth (millisecondes)</label>
          <Stepper id="latence" value={s.latencyMs} min={SOUND_LIMITS.latencyMs[0]} max={SOUND_LIMITS.latencyMs[1]} step={50} label="l'avance Bluetooth" onChange={(v) => update({ latencyMs: v })} />
          <span className="aide">Une enceinte Bluetooth joue avec 0,1 à 0,3 s de retard. Une avance de 150 à 250 ms remet les bips à l'heure. 0 sans enceinte.</span>
        </div>
      </div>

      <div className="section">
        <h2>Annonces vocales</h2>
        <div className="ligne-reglage">
          <label htmlFor="voix">Annonces vocales</label>
          <Switch id="voix" label="Annonces vocales" checked={s.voiceEnabled} onChange={(v) => update({ voiceEnabled: v })} />
        </div>
        <div className="ligne-reglage">
          <label htmlFor="voix-decompte">« Trois, deux, un » à la fin de la préparation (puis le bip de départ)</label>
          <Switch id="voix-decompte" label="Trois, deux, un à la fin de la préparation" checked={s.voiceCountdown} onChange={(v) => update({ voiceCountdown: v })} />
        </div>
        <p className="aide">
          {clips.checked
            ? `Phrases enregistrées installées : ${clips.installed.length} sur ${CLIPS.length}.`
            : 'Recherche des phrases enregistrées…'}{' '}
          {clips.installed.length < CLIPS.length &&
            (speechAvailable()
              ? 'Les phrases manquantes sont dites par la voix de synthèse de cet appareil.'
              : 'Les phrases manquantes restent muettes sur cet appareil (pas de voix de synthèse française hors connexion).')}
        </p>
        <div className="grille-phrases">
          {CLIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="bouton-outil"
              onClick={() => {
                unlockAudio();
                setVolume(s.volume);
                previewClip(c.id as ClipId);
              }}
            >
              {'▶ '}
              {c.text}
              {clips.installed.indexOf(c.id) < 0 && clips.checked ? ' *' : ''}
            </button>
          ))}
        </div>
        {clips.checked && clips.installed.length < CLIPS.length && <p className="aide">* phrase pas encore enregistrée.</p>}
      </div>

      <div className="section">
        <h2>Sons des événements</h2>
        <ul className="liste-evenements">
          {SOUND_EVENTS.map((e) => {
            const cfg = s.events[e.id];
            return (
              <li key={e.id} className={cfg.enabled ? 'evenement' : 'evenement inactif'}>
                <div className="ligne-reglage">
                  <label htmlFor={`ev-${e.id}`}>
                    {e.label}
                    <span className="aide">{e.help}</span>
                  </label>
                  <Switch id={`ev-${e.id}`} label={e.label} checked={cfg.enabled} onChange={(v) => updateEvent(e.id, { enabled: v })} />
                </div>
                {cfg.enabled && (
                  <div className="evenement-reglages">
                    <SoundPicker
                      id={`son-${e.id}`}
                      label="Son"
                      value={cfg.sound}
                      beepMs={s.beepMs}
                      onChange={(v) => isLibrarySound(v) && updateEvent(e.id, { sound: v })}
                    />
                    {e.id !== 'lastSeconds' && e.id !== 'prepCountdown' && (
                      <div className="champ champ-compact">
                        <label htmlFor={`rep-${e.id}`}>Nombre de fois</label>
                        <Stepper
                          id={`rep-${e.id}`}
                          value={cfg.repeat}
                          min={SOUND_LIMITS.repeat[0]}
                          max={SOUND_LIMITS.repeat[1]}
                          label={`le nombre de fois (${e.label})`}
                          onChange={(v) => updateEvent(e.id, { repeat: v })}
                        />
                      </div>
                    )}
                    <button type="button" className="bouton-outil bouton-tester" onClick={() => test(e.id)}>
                      {'▶ Tester'}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="aide">
          À un même instant, un seul son est joué : fin de programme, puis nouvelle série, fin de cycle, début d'effort ou de récupération, fin de séquence. L'annonce
          vocale suit le son.
        </p>
      </div>

      <button type="button" className="bouton bouton-discret bouton-reinit" onClick={() => setAskReset(true)}>
        Rétablir le profil « {profileLabel} » d'origine
      </button>
      {askReset && (
        <ConfirmModal
          title={`Rétablir le profil « ${profileLabel} » ?`}
          confirmLabel="Rétablir"
          danger
          onCancel={() => setAskReset(false)}
          onConfirm={() => {
            setAskReset(false);
            setSoundStore({ ...store, profiles: { ...store.profiles, [store.active]: defaultProfile(store.active) } });
          }}
        >
          <p>Les réglages de ce profil reviennent à ceux d'origine. Les autres profils ne changent pas.</p>
        </ConfirmModal>
      )}
    </div>
  );
}
