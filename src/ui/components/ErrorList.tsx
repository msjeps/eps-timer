import { TuileTitre } from './TuileTitre';
export function ErrorList({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <div className="section section-erreurs" role="alert">
      <h2 className="titre-carte"><TuileTitre t="À corriger avant de démarrer" />À corriger avant de démarrer</h2>
      <ul>
        {errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  );
}
