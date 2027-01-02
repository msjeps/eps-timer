import { useEffect, useRef, type ReactNode } from 'react';

/** Cadre commun à l’aide générale et aux aides d’écran. */
export function HelpFrame({ titre, onClose, children }: { titre: string; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modale-fond" role="presentation" onClick={onClose}>
      <div className="modale modale-liste" role="dialog" aria-modal="true" aria-labelledby="aide-titre" onClick={(e) => e.stopPropagation()}>
        <div className="modale-entete">
          <h2 id="aide-titre">{titre}</h2>
          <button ref={closeRef} type="button" className="bouton bouton-discret bouton-icone" aria-label="Fermer" onClick={onClose}>
            {'×'}
          </button>
        </div>
        <div className="aide-contenu">{children}</div>
      </div>
    </div>
  );
}

/** Aide générale (charte §7) : accessible sans mot de passe, aucun lien cliquable. */
export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <HelpFrame titre="Aide" onClose={onClose}>
      <h3>Les rubriques de l’accueil</h3>
      <p>Chronométrer (chronomètre avec export, chrono par coureur, minuteur, sports collectifs), Programmer (Fractionné, Pyramidal, HIIT, Tabata, EMOM, AMRAP, enchaînement libre), Tester (tests VMA, VMI et VIFT), Calculer (vitesse, distance, temps, allures, VMA et VMI).</p>
      <h3>Préparer et lancer une séance</h3>
      <p>Sur chaque écran, « ? » explique quoi y faire (pendant une séance : en pause). Choisissez un mode, puis réglez les durées avec − et + (le pas, 1, 5 ou 15 secondes, se choisit en haut de l’écran). « Aperçu du déroulé » montre toutes les phases et l’heure de fin. « Démarrer » lance la séance.</p>
      <h3>Pendant la séance</h3>
      <p>« Pause » puis « Reprendre ». « Suivant » passe à la phase d’après, « Recommencer » reprend au début de la série ou du bloc. « Arrêter » met fin à la séance. « Son » coupe ou remet les bips. « Plein écran » masque les boutons et agrandit le temps : touchez deux fois rapidement pour les faire revenir. Pendant le VAMEVAL, le Luc Léger et le Léger-Boucher, l’allure est imposée : ni « Suivant » (sauf pour passer la consigne) ni « Recommencer ».</p>
      <p>Si l’appli a été fermée pendant une séance, elle propose à la réouverture de la reprendre.</p>
      <h3>Chronomètre et minuteur</h3>
      <p>Chronomètre : « Démarrer », puis « Tour » à chaque passage. « Pause » suspend, « Stop » arrête définitivement (annulable pendant 10 secondes). Après « Stop », les temps s’exportent pour Excel ou Sheets, ou en CSV, avec l’activité et le nom si vous les saisissez.</p>
      <p>Chrono par coureur : une case pour chacun, de 1 à 36. Départ commun, ou un par un en touchant la case ; un toucher à l’arrivée arrête le temps du coureur. « Annuler » défait le dernier toucher. À la fin : classement et export.</p>
      <p>Minuteur : un compte à rebours, avec préparation, bips de fin et répétitions au choix.</p>
      <h3>Fractionné et Pyramidal</h3>
      <p>Fractionné : des répétitions et des séries, avec récupérations et intensités. Pyramidal : des efforts qui montent et/ou descendent par paliers réguliers (30, 45, 60, 45, 30 s par exemple).</p>
      <h3>HIIT, Tabata, EMOM et AMRAP</h3>
      <p>HIIT : des circuits ou ateliers nommés, des tours et des récupérations. Tabata : effort et récupération répétés. EMOM : un exercice à chaque minute ou intervalle. AMRAP : un maximum de tours ; « +1 tour » les compte et le score s’affiche à la fin.</p>
      <p>En HIIT, Tabata, EMOM, Pyramidal et AMRAP, le gros chiffre de l’effort peut montrer le temps restant ou le temps écoulé.</p>
      <h3>Sports collectifs et enchaînement libre</h3>
      <p>Dans « Chronométrer », Séance collective : un temps de match ou de situation, et des pauses. Temps morts : réglez leur nombre par équipe et par période. Pendant le jeu, touchez la case d’une équipe : le chronomètre s’arrête et reprend seul à la fin du temps mort (ou par « Reprendre le jeu »). « Annuler le temps mort » corrige une erreur. Le temps mort technique (volley, badminton…) a sa propre case : touchez-la quand le score l’impose. Les rotations et les rôles (attaque / défense) s’activent au besoin. « Enchaînement libre » (dans « Programmer ») : vos propres étapes, l’une après l’autre ; le même outil s’ouvre par « Séquence de travail tactique » dans « Chronométrer ».</p>
      <h3>Tester : les tests physiques</h3>
      <p>VAMEVAL, Léger-Boucher, Luc Léger, Cooper, demi-Cooper, test de 5 min, 36/24, Gacon 45-15 et 30-15 IFT. Chaque test a sa fiche et sa bande-son (bips et annonces). Mettez le volume assez fort et évitez la pause pendant le test. Avant le test, la case « Écouter la consigne » (cochée au départ) lit les explications enregistrées, adaptées à la vitesse de départ choisie ; décochez-la pour démarrer tout de suite. Pendant la consigne, « Passer la consigne » va directement au test. Le 36/24 n’a pas de consigne enregistrée.</p>
      <h3>Suivre les coureurs pendant un test</h3>
      <p>VAMEVAL, Luc Léger, Léger-Boucher, Gacon 45-15, 30-15 IFT : cochez « Afficher une case par coureur » et réglez le nombre de coureurs (1 à 18 ; prénoms facultatifs, saisis ou importés d’une liste CSV). Touchez la case au moment où le coureur décroche : sa VMA est calculée (VMI au Gacon, VIFT au 30-15 IFT). Pour corriger, touchez de nouveau la case, puis « Annuler l’arrêt ».</p>
      <p>Les résultats s’affichent en bas de l’écran du test et s’exportent pour Excel ou Sheets, ou en CSV. Prénoms et résultats restent sur cet appareil jusqu’à « Effacer », et ne sont pas dans la sauvegarde des programmes.</p>
      <h3>Résultats du ou des coureurs testés</h3>
      <p>Cooper, demi-Cooper, test de 5 min : en bas de la fiche, réglez la longueur du tour puis, pour chaque coureur (de 1 à 36), les tours complets et les mètres en plus. En cochant « Compter les tours pendant la course », un toucher sur la case du coureur ajoute un tour, avec un « tic » sonore et la case qui passe au vert (un second toucher dans les 3 secondes est ignoré ; « Annuler » corrige) ; il reste à saisir les mètres en plus après la course. 36/24 : le total des plots des 10 courses. La vitesse se calcule aussitôt ; « Calculer les allures » et les exports sont juste en dessous.</p>
      <h3>Allures de toute la série</h3>
      <p>Sous les résultats, « Calculer les allures » : cochez les séries, les pourcentages de VMA, les temps de passage (25 à 1000 m), la vitesse et, au besoin, la distance parcourue en un temps donné. Un tableau par pourcentage, à exporter.</p>
      <h3>Calculer (un coureur)</h3>
      <p>« Calculateur simple » : choisissez la valeur cherchée (vitesse, temps ou distance), saisissez les deux autres ; l’allure au km est donnée avec le résultat.</p>
      <p>« Calculer la VMA » : à partir d’un test ou d’une VMA connue, avec le tableau des allures, regroupé et coloré par zone travaillée. Sous l’allure visée : filière, zone, intensité et % de la FC max. « Calculer la VMI / VIFT » : 36/24, Gacon 45-15, 30-15 IFT ou VMI connue, avec les allures en % de la VMI (ou de la VIFT) ; le 36/24 donne aussi une VMA estimée. « Calculateur 36/24 » : les 10 distances ou le total (« Coureur suivant » les efface). « Distance à x % » donne le temps visé et le chronomètre ; « Temps à x % » donne la distance à parcourir.</p>
      <h3>Programmes</h3>
      <p>« Enregistrer » garde un réglage dans « Mes programmes » : vous pouvez le mettre en favori, le renommer, le dupliquer ou le supprimer. « Exporter tout » puis « Importer un fichier » pour le sauvegarder ou le passer sur un autre appareil. « Bibliothèque » propose des programmes types.</p>
      <h3>Menu</h3>
      <p>La roue crantée, en haut à droite de l’accueil, ouvre : Mes programmes, Bibliothèque, Réglages sonores, Aide, le mode clair ou sombre et la recherche de mise à jour.</p>
      <h3>Sons</h3>
      <p>« Réglages sonores » : profils Gymnase et Extérieur, annonces vocales, son de chaque événement. Le volume se règle avec les boutons de l’appareil. Avec une enceinte Bluetooth, réglez l’avance Bluetooth.</p>
      <h3>Sans connexion</h3>
      <p>Ouvrez l’appli en Wi-Fi avant le cours et attendez « Prête à fonctionner hors connexion » sur l’accueil.</p>
      <h3>iPhone et iPad</h3>
      <p>Installez l’appli, avec Safari ou Google Chrome : « Partager » (parfois rangé dans « … »), puis « Sur l’écran d’accueil ». Ouvrez ensuite l’icône une première fois en Wi-Fi. Sans installation, Safari peut effacer vos programmes après 7 jours sans visite : exportez-les. Les programmes saisis dans le navigateur sont à exporter, puis à importer dans l’icône.</p>
      <h3>Mise à jour</h3>
      <p>En Wi-Fi, touchez « Rechercher une mise à jour » en bas de l’accueil, puis « Mettre à jour » quand « Nouvelle version prête » s’affiche.</p>
      <p>Adresse de l’appli : apps.outils-eps.fr/eps-timer/</p>
    </HelpFrame>
  );
}
