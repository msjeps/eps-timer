import { useEffect, useRef, type ReactNode } from 'react';
import { surligner } from './Surligne';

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
        <div className="aide-contenu">{surligner(children)}</div>
      </div>
    </div>
  );
}

/** Aide générale (charte §7) : accessible sans mot de passe, aucun lien cliquable. */
export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <HelpFrame titre="Aide" onClose={onClose}>
      <h3>Bien démarrer</h3>
      <p>L’accueil a quatre rubriques : Chronométrer, Programmer, Tester, Calculer. La flèche en haut à gauche revient en arrière. Sur chaque écran, « ? » explique quoi y faire (pendant une séance : en pause).</p>
      <p>La roue crantée, en haut à droite de l’accueil, ouvre : Mes programmes, Bibliothèque, Réglages sonores, Aide, le mode clair ou sombre, la recherche de mise à jour et, si l’appareil le propose, « Installer l’application ».</p>

      <h3>Chronométrer : chronomètre et chrono par coureur</h3>
      <p>Chronomètre : « Démarrer », puis « Tour » à chaque passage ; le dernier et le meilleur tour s’affichent. « Pause » suspend, « Stop » arrête définitivement (annulable pendant 10 secondes). Après « Stop », les temps s’exportent pour Excel ou Sheets, ou en CSV, avec l’activité et le nom si vous les saisissez. « Réinitialiser » remet à zéro.</p>
      <p>Chrono par coureur : de 1 à 36 cases. « Tous ensemble » : un seul départ, puis un toucher sur la case à chaque arrivée. « Un par un » : un toucher au départ du coureur, un autre à son arrivée. « Annuler » défait le dernier toucher ; toucher la case d’un coureur arrivé permet de corriger. La course finit au dernier arrivé ou par « Terminer » : classement et export. « Nouvelle course » efface les temps et garde les prénoms.</p>

      <h3>Chronométrer : minuteur et sports collectifs</h3>
      <p>Minuteur : un compte à rebours jusqu’à 6 heures, avec décompte de préparation, bips de fin et répétitions au choix.</p>
      <p>Séance collective : temps de match ou de situation, nombre de périodes et pauses. Temps morts d’équipe : réglez leur nombre par équipe et par période, leur durée et le nom des équipes. Pendant le jeu, touchez la case d’une équipe : le chronomètre s’arrête et reprend seul à la fin (ou par « Reprendre le jeu »). « Annuler le temps mort » corrige une erreur. Le temps mort technique (volley, badminton…) a sa propre case : touchez-la quand le score l’impose. Les rotations (ateliers, terrains, équipes) et les rôles qui s’inversent (attaque / défense) s’activent au besoin.</p>
      <p>Séquence de travail tactique : ouvre l’enchaînement libre, décrit plus bas.</p>

      <h3>Programmer : les sept modes</h3>
      <p>Fractionné : une série répétée ou des séries différentes, avec répétitions, récupérations, intensités, pourcentage de VMA facultatif et récupération finale. Un effort peut aussi se régler en distance : le chrono monte et l’effort dure le temps de la VMA la plus lente de la classe. « VMA de la classe » les reprend d’un test de l’appareil, ou vous les touchez une à une. En séance, une case par VMA donne la distance ou le temps à réaliser, avec les prénoms (pas sur téléphone ni sur un écran peu haut) ; pendant les récupérations, ce sont les valeurs de l’effort suivant. Pyramidal : des efforts qui montent, descendent, ou les deux, par paliers réguliers (30, 45, 60, 45, 30 s par exemple), avec une récupération fixe, égale à l’effort ou en pourcentage.</p>
      <p>HIIT : des ateliers nommés, une durée commune ou propre à chacun, des tours et des récupérations. Tabata : effort et récupération répétés, en séries. EMOM : un exercice à chaque minute ou intervalle. AMRAP : un maximum de tours ; « +1 tour » les compte et le score, corrigeable, s’affiche à la fin.</p>
      <p>Enchaînement libre : vos propres étapes (effort, récupération, repos, transition, atelier), l’une après l’autre, répétées en plusieurs passages si besoin.</p>

      <h3>Régler et enregistrer un programme</h3>
      <p>Durées : − et + (pas de 1, 5 ou 15 secondes, au choix en haut de l’écran ; un appui long accélère), ou touchez la valeur pour la taper (« 1:30 » ou « 130 »).</p>
      <p>Les cartes (répétition, atelier, étape) se montent, se descendent, se dupliquent et se suppriment ; « Annuler » rattrape une suppression. En Fractionné, HIIT et Enchaînement libre, chaque carte a aussi sa couleur et ses sons. En HIIT, Tabata, EMOM, AMRAP et Pyramidal, le gros chiffre de l’effort peut montrer le temps restant ou le temps écoulé.</p>
      <p>« Enregistrer » garde le réglage dans « Mes programmes ». « Aperçu du déroulé » montre toutes les phases et l’heure de fin. « Démarrer » lance la séance.</p>

      <h3>Pendant la séance</h3>
      <p>Le fond prend la couleur de la phase : bleu = préparation, orange = effort, vert = récupération, gris = repos, violet = transition, bleu-vert = récupération finale. « Pause » puis « Reprendre ». « Suivant » passe à la phase d’après, « Recommencer » reprend au début de la série ou du bloc. « Arrêter » met fin à la séance.</p>
      <p>« Son » coupe ou remet les bips. « Plein écran » masque les boutons et agrandit le temps : touchez deux fois rapidement pour les faire revenir. Pendant le VAMEVAL, le Luc Léger et le Léger-Boucher, l’allure est imposée : ni « Suivant » (sauf pour passer la consigne) ni « Recommencer ».</p>
      <p>Si vous quittez l’écran de séance, « Revenir » y ramène. Si l’appli a été fermée pendant une séance, elle propose à la réouverture de la reprendre. L’écran reste allumé quand l’appareil le permet ; sinon un message vous prévient.</p>

      <h3>Tester : les tests physiques</h3>
      <p>Tests VMA : VAMEVAL, Léger-Boucher, Luc Léger, demi-Cooper, Cooper, test de 5 min. Tests VMI / VIFT : 36/24, Gacon 45-15, 30-15 IFT. Chaque fiche donne le principe, le déroulement, une animation (à toucher pour l’agrandir), le résultat, les avantages, les inconvénients et le matériel.</p>
      <p>Les bips et la voix sont dans la bande-son du test (le 36/24 utilise les bips de l’appli). Mettez le volume assez fort et évitez la pause. « Écouter la consigne » (cochée au départ) lit les explications avant le test ; « Passer la consigne » va directement au test. Le 36/24 n’a pas de consigne enregistrée. La vitesse de départ se choisit pour le VAMEVAL, le Luc Léger, le Léger-Boucher et le 30-15 IFT.</p>

      <h3>Suivre les coureurs pendant un test</h3>
      <p>VAMEVAL, Luc Léger, Léger-Boucher, Gacon 45-15, 30-15 IFT : cochez « Afficher une case par coureur » et réglez le nombre de coureurs (1 à 18 ; prénoms facultatifs, saisis ou importés d’une liste CSV). Touchez la case au moment où le coureur décroche : sa VMA est calculée (VMI au Gacon, VIFT au 30-15 IFT). Pour corriger, touchez de nouveau la case, puis « Annuler l’arrêt ».</p>
      <p>Les résultats s’affichent en bas de l’écran du test et s’exportent pour Excel ou Sheets, ou en CSV, jusqu’à « Effacer les résultats ».</p>

      <h3>Résultats du ou des coureurs testés</h3>
      <p>Cooper, demi-Cooper, test de 5 min : en bas de la fiche, réglez la longueur du tour puis, pour chaque coureur (de 1 à 36), les tours complets et les mètres en plus. En cochant « Compter les tours pendant la course », un toucher sur la case du coureur ajoute un tour, avec un « tic » et la case qui passe au vert (un second toucher dans les 3 secondes est ignoré ; « Annuler » corrige). 36/24 : le total des plots des 10 courses. La vitesse se calcule aussitôt ; « Calculer les allures » et les exports sont juste en dessous.</p>

      <h3>Allures de toute la série</h3>
      <p>Sous les résultats, « Calculer les allures » : cochez les séries, les pourcentages de VMA, les temps de passage (25 à 1000 m), la vitesse et, au besoin, la distance parcourue en un temps donné. Un tableau par pourcentage, à exporter. Les séries en VMI ou VIFT n’y sont pas reprises.</p>

      <h3>Calculer (un coureur)</h3>
      <p>« Calculateur simple » : choisissez la valeur cherchée (vitesse, temps ou distance), saisissez les deux autres ; l’allure au km est donnée avec le résultat.</p>
      <p>« Calculer la VMA » : à partir d’une VMA connue ou d’un test (Cooper, demi-Cooper, 5 min, Luc Léger, VAMEVAL, Léger-Boucher), avec les allures de 65 à 120 % colorées par zone de travail. « Calculer la VMI / VIFT » : VMI connue, 36/24, Gacon 45-15 ou 30-15 IFT ; le 36/24 donne aussi une VMA estimée. « Calculateur 36/24 » : les 10 distances ou le total ; « Coureur suivant » les efface.</p>
      <p>« Distance à x % de la VMA » : temps visé, chronomètre « Départ » / « Arrivée » et écart. « Temps à x % de la VMA » : distance à parcourir, « Lancer le chrono », puis saisie de la distance réelle. Sous l’allure visée : filière, zone, intensité et % de la FC max (repères indicatifs).</p>

      <h3>Mes programmes et Bibliothèque</h3>
      <p>Mes programmes : « Démarrer », « Modifier », l’étoile pour les favoris, « Plus » pour l’aperçu, renommer, dupliquer, exporter ou supprimer. « Exporter tout » puis « Importer un fichier » sauvegardent les programmes ou les passent sur un autre appareil, sans écraser ceux qui existent. La Bibliothèque propose des programmes types, à démarrer, modifier ou ajouter aux vôtres.</p>

      <h3>Sons</h3>
      <p>« Réglages sonores » : profils Gymnase et Extérieur, bips des dernières secondes et leur durée, annonces vocales, son de chaque événement (avec « Tester »), retour au profil d’origine. Le volume se règle avec les boutons de l’appareil. Avec une enceinte Bluetooth, réglez l’avance.</p>

      <h3>Avec un clavier</h3>
      <p>Espace : départ ou pause. T : tour (chronomètre). Flèche droite : phase suivante. Échap : quitter le plein écran d’une séance.</p>

      <h3>Vos données</h3>
      <p>Programmes, prénoms et résultats restent sur cet appareil. Les prénoms et les résultats ne sont pas dans la sauvegarde des programmes : exportez-les depuis leur écran.</p>

      <h3>Sans connexion</h3>
      <p>Ouvrez l’appli en Wi-Fi avant le cours et attendez « Prête à fonctionner hors connexion » sur l’accueil.</p>
      <h3>iPhone et iPad</h3>
      <p>Installez l’appli, avec Safari ou Google Chrome : « Partager » (parfois rangé dans « … »), puis « Sur l’écran d’accueil ». Ouvrez ensuite l’icône une première fois en Wi-Fi. Sans installation, Safari peut effacer vos programmes après 7 jours sans visite : exportez-les. Les programmes saisis dans le navigateur sont à exporter, puis à importer dans l’icône.</p>
      <h3>Mise à jour</h3>
      <p>En Wi-Fi, touchez « Rechercher une mise à jour » en bas de l’accueil, puis « Mettre à jour » quand « Nouvelle version prête » s’affiche. La mise à jour attend la fin d’une séance ou d’un chronomètre ; programmes et réglages sont conservés.</p>
      <p>Adresse de l’appli : apps.outils-eps.fr/eps-timer/</p>
    </HelpFrame>
  );
}
