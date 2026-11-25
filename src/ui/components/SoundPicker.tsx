import { useEffect, useState } from 'react';
import { CLIPS, clipText, VOICE_NONE, type ClipId } from '../../audio/clips';
import { previewClip, previewSound, unlockAudio } from '../../audio/player';
import { isLibrarySound, SOUND_IDS, SOUNDS } from '../../audio/sounds';

interface Option {
  value: string | undefined;
  label: string;
  preview?: () => void;
}

interface PickerProps {
  id: string;
  label: string;
  options: Option[];
  value: string | undefined;
  onChange: (v: string | undefined) => void;
}

/**
 * Choix dans une liste, ouverte dans une fenêtre interne (pas de <select>
 * natif, capricieux dans la WebView) ; chaque son peut être écouté.
 */
function Picker({ id, label, options, value, onChange }: PickerProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value) ?? options[0];
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button id={id} type="button" className="bouton-choix-son" aria-haspopup="dialog" aria-label={`${label} : ${current?.label ?? ''}`} onClick={() => setOpen(true)}>
        <span className="bouton-choix-son-etiquette">{label}</span>
        <span className="bouton-choix-son-valeur">{current?.label}</span>
      </button>
      {open && (
        <div className="modale-fond" role="presentation" onClick={() => setOpen(false)}>
          <div className="modale modale-liste" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
            <h2>{label}</h2>
            <ul className="liste-sons">
              {options.map((o) => (
                <li key={o.value ?? 'auto'} className={o.value === value ? 'choisi' : undefined}>
                  <button
                    type="button"
                    className="liste-sons-choisir"
                    aria-pressed={o.value === value}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                  >
                    {o.value === value ? '✓ ' : ''}
                    {o.label}
                  </button>
                  {o.preview && (
                    <button
                      type="button"
                      className="bouton-outil"
                      aria-label={`Écouter : ${o.label}`}
                      onClick={() => {
                        unlockAudio();
                        o.preview?.();
                      }}
                    >
                      {'▶'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <button type="button" className="bouton bouton-discret" onClick={() => setOpen(false)}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const soundOptions = (beepMs = 150): Option[] =>
  SOUND_IDS.map((sid) => ({ value: sid, label: SOUNDS[sid].name, preview: () => previewSound(sid, 1, beepMs) }));

/** Choix d'un son de la bibliothèque (toujours un son). */
export function SoundPicker(p: { id: string; label: string; value: string; beepMs?: number; onChange: (v: string) => void }) {
  return <Picker id={p.id} label={p.label} options={soundOptions(p.beepMs)} value={p.value} onChange={(v) => v !== undefined && isLibrarySound(v) && p.onChange(v)} />;
}

/** Son d'une étape : « Automatique » (réglages sonores) ou un son précis. */
export function StepSoundPicker(p: { id: string; label: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  return <Picker id={p.id} label={p.label} options={[{ value: undefined, label: 'Automatique' }, ...soundOptions()]} value={p.value} onChange={p.onChange} />;
}

/** Annonce d'une étape : automatique (selon le type), aucune, ou une phrase enregistrée. */
export function VoicePicker(p: { id: string; label: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const options: Option[] = [
    { value: undefined, label: 'Automatique (selon le type)' },
    { value: VOICE_NONE, label: 'Aucune annonce' },
    ...CLIPS.map((c) => ({ value: c.id, label: `« ${clipText(c.id as ClipId)} »`, preview: () => previewClip(c.id) })),
  ];
  return <Picker id={p.id} label={p.label} options={options} value={p.value} onChange={p.onChange} />;
}
