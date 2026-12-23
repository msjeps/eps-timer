import { useEffect, useRef } from 'react';

/** Aide générale (charte §7) : accessible sans mot de passe, aucun lien cliquable. */
export function HelpModal({ onClose }: { onClose: () => void }) {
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
          <h2 id="aide-titre">Aide</h2>
          <button ref={closeRef} type="button" className="bouton bouton-discret bouton-icone" aria-label="Fermer" onClick={onClose}>
            {'×'}
          </button>
        </div>
        <div className="aide-contenu">
          <h3>Lancer une séance</h3>
          <p>Choisissez un mode sur l’accueil, réglez les durées, puis touchez « Démarrer ». « Aperçu du déroulé » montre toutes les phases avant de commencer.</p>
          <h3>Pendant la séance</h3>
          <p>« Plein écran » masque les boutons et agrandit le temps : touchez deux fois rapidement pour les faire revenir.</p>
          <h3>Chronomètre</h3>
          <p>« Démarrer », puis « Tour » à chaque passage. « Pause » suspend, « Stop » arrête définitivement (annulable pendant 10 secondes). « Exporter les temps (Excel / Sheets) » crée un fichier pour le tableur, avec l’activité et le nom si vous les saisissez ; le CSV reste disponible.</p>
          <h3>Tests VMA et intermittents</h3>
          <p>« Tests physiques » : chaque test a sa fiche et sa bande-son (bips et annonces). Choisissez la vitesse de départ quand elle est proposée, mettez le volume assez fort et gardez l’écran allumé. </p>
          <p>VAMEVAL, Luc Léger, Léger-Boucher : cochez « Afficher une case par élève », réglez le nombre d’élèves (2 à 18 ; prénoms facultatifs, saisis ou importés d’une liste CSV), puis touchez la case au moment où l’élève décroche. La VMA est calculée avec le temps couru dans le palier ; un second appui permet d’annuler. Résultats exportables pour Excel ou Sheets (accents et temps toujours justes) ou en CSV. Prénoms et résultats restent sur cet appareil jusqu’à « Effacer », et ne sont pas dans la sauvegarde des programmes.</p>
          <h3>Calculateur de VMA</h3>
          <p>VMA à partir d’un test ou saisie directement, tableau des allures, calculateur 36/24 (« Élève suivant » efface les distances), distance ou temps à un pourcentage de la VMA.</p>
          <h3>Sports collectifs</h3>
          <p>Séance collective : un temps de match ou de situation, et des pauses. Pour un temps mort, laissez courir le temps, ou touchez « Pause » puis « Reprendre » pour l’arrêter. Les rotations et les rôles (attaque / défense) s’activent au besoin.</p>
          <h3>Pyramidal</h3>
          <p>Des efforts qui montent et/ou descendent par paliers réguliers (30, 45, 60, 45, 30 s par exemple). Vous réglez la base, l’ajout à chaque palier, le nombre de paliers et la récupération (fixe, égale à l’effort ou en pourcentage). L’aperçu montre tous les paliers et la durée totale avant de lancer. La pyramide peut être rejouée plusieurs fois.</p>
          <h3>EMOM et AMRAP</h3>
          <p>EMOM : un exercice à chaque minute (ou intervalle), les exercices tournent. AMRAP : un maximum de tours dans le temps ; pendant la séance, « +1 tour » compte les tours et le score s’affiche à la fin.</p>
          <p>HIIT, Tabata, EMOM, Pyramidal et AMRAP : le gros chiffre de l’effort peut montrer le temps restant ou le temps écoulé, et le temps total écoulé reste affiché. Le HIIT accepte une récupération finale.</p>
          <h3>Menu</h3>
          <p>La roue crantée, en haut à droite de l’accueil, ouvre : Mes programmes, Bibliothèque, Réglages sonores, Aide, mode clair ou sombre et mise à jour.</p>
          <h3>Programmes</h3>
          <p>« Enregistrer » garde un réglage dans « Mes programmes ». Pour le sauvegarder ou le copier sur un autre appareil : « Exporter », puis « Importer un fichier ». « Bibliothèque » propose des programmes types.</p>
          <h3>Sons</h3>
          <p>« Réglages sonores » : profils Gymnase et Extérieur, annonces vocales. Le volume se règle avec les boutons de la tablette ou du téléphone. Avec une enceinte Bluetooth, réglez l’avance Bluetooth.</p>
          <h3>Sans connexion</h3>
          <p>Ouvrez l’appli en Wi-Fi avant le cours et attendez « Prête à fonctionner hors connexion » sur l’accueil.</p>
          <h3>iPhone et iPad</h3>
          <p>Installez l’appli, avec Safari ou Google Chrome : « Partager » (parfois rangé dans « … »), puis « Sur l’écran d’accueil ». Ouvrez ensuite l’icône une première fois en Wi-Fi. Sans installation, Safari peut effacer vos programmes après 7 jours sans visite : exportez-les. Les programmes saisis dans le navigateur sont à exporter, puis à importer dans l’icône.</p>
          <p>Mise à jour : en Wi-Fi, touchez « Rechercher une mise à jour » en bas de l’accueil, puis « Mettre à jour » quand « Nouvelle version prête » s’affiche.</p>
          <p>Adresse de l’appli : apps.outils-eps.fr/eps-timer/</p>
        </div>
      </div>
    </div>
  );
}
