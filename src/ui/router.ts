import { useEffect, useState } from 'react';

/** Navigation minimale par l'adresse (#/ecran) : pas de bibliothèque pour ~10 écrans. */

export type Route = '#/' | '#/chrono' | '#/chrono-groupe' | '#/minuteur' | '#/tabata' | '#/fractionne' | '#/classe-vma' | '#/hiit' | '#/libre' | '#/emom' | '#/amrap' | '#/pyramidal' | '#/collectif' | '#/apercu' | '#/sons' | '#/seance' | '#/programmes' | '#/bibliotheque' | '#/chronometrage' | '#/programmer' | '#/tests' | '#/calculateur' | '#/calcul-simple' | '#/vameval' | '#/luc-leger' | '#/leger-boucher' | '#/vma-calcul' | '#/vmi-calcul' | '#/vma-distance' | '#/vma-temps' | '#/vma-3624' | '#/test-3624' | '#/test-cooper5' | '#/test-cooper6' | '#/test-cooper12' | '#/test-gacon' | '#/test-ift';

const ROUTES: Route[] = ['#/', '#/chrono', '#/chrono-groupe', '#/minuteur', '#/tabata', '#/fractionne', '#/classe-vma', '#/hiit', '#/libre', '#/emom', '#/amrap', '#/pyramidal', '#/collectif', '#/apercu', '#/sons', '#/seance', '#/programmes', '#/bibliotheque', '#/chronometrage', '#/programmer', '#/tests', '#/calculateur', '#/calcul-simple', '#/vameval', '#/luc-leger', '#/leger-boucher', '#/vma-calcul', '#/vmi-calcul', '#/vma-distance', '#/vma-temps', '#/vma-3624', '#/test-3624', '#/test-cooper5', '#/test-cooper6', '#/test-cooper12', '#/test-gacon', '#/test-ift'];

export function currentRoute(): Route {
  const h = window.location.hash || '#/';
  return (ROUTES as string[]).indexOf(h) >= 0 ? (h as Route) : '#/';
}

export function navigate(to: string): void {
  if (window.location.hash !== to) window.location.hash = to;
  window.scrollTo(0, 0);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(currentRoute);
  useEffect(() => {
    const on = () => {
      setRoute(currentRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
