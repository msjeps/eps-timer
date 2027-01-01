import { useEffect, useRef, useState } from 'react';

/** Animation d'une fiche de test : toucher l'image l'ouvre en grand, « × » (ou Échap) la ferme. */
export function AnimationTest({ src, alt }: { src: string; alt: string }) {
  const [grand, setGrand] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!grand) return undefined;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGrand(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [grand]);

  return (
    <>
      <button type="button" className="schema-ouvrir" aria-label="Agrandir l’animation" onClick={() => setGrand(true)}>
        <img className="schema-test" src={src} width={720} height={420} alt={alt} />
        <span className="aide">Touchez l’animation pour l’agrandir.</span>
      </button>
      {grand && (
        <div className="schema-plein" role="dialog" aria-modal="true" aria-label="Animation en grand">
          <button ref={closeRef} type="button" className="bouton bouton-discret bouton-icone schema-fermer" aria-label="Fermer" onClick={() => setGrand(false)}>
            {'×'}
          </button>
          <img src={src} alt={alt} />
        </div>
      )}
    </>
  );
}
