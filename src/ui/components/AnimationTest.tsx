import { useEffect, useRef, useState } from 'react';

/**
 * En grand, le SVG est placé directement dans la page : Safari sur iPhone efface mal une image animée
 * agrandie (traînées, ronds coupés). Les fichiers viennent de l'appli elle-même (public/schemas).
 */
function SvgEnGrand({ src, alt }: { src: string; alt: string }) {
  const [code, setCode] = useState('');
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let actif = true;
    fetch(src)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((t) => actif && setCode(t))
      .catch(() => actif && setCode(''));
    return () => {
      actif = false;
    };
  }, [src]);
  useEffect(() => {
    boite.current?.querySelector('svg')?.setCurrentTime(0);
  }, [code]);
  // Tant que le fichier n'est pas lu (ou s'il ne peut pas l'être), l'image reste affichée.
  return code ? <div ref={boite} className="schema-grand" dangerouslySetInnerHTML={{ __html: code }} /> : <img className="schema-grand" src={src} alt={alt} />;
}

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
          <SvgEnGrand src={src} alt={alt} />
        </div>
      )}
    </>
  );
}
