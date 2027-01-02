/**
 * Aide courte de chaque écran (bouton « ? »). À relire quand un écran change ;
 * l'aide complète est dans components/HelpModal.tsx.
 */
const DUREES = 'Durées : − et + (le pas, 1, 5 ou 15 s, se choisit en haut ; appui long = plus vite), ou touchez la valeur pour la taper.';
const ENREGISTRER = '« Enregistrer » garde ce réglage dans « Mes programmes ».';
const LANCER = '« Aperçu du déroulé » montre toutes les phases et l’heure de fin ; « Démarrer » lance la séance.';
const CARTES = 'Chaque carte se monte, se descend, se duplique ou se supprime ; « Couleur » et « Sons » la personnalisent. « Annuler » rattrape une suppression.';
const EXEMPLE = '« Revenir à l’exemple », en bas, remet le réglage de départ.';

/** Aide d’un éditeur : les lignes propres au mode, puis ce qui est commun à tous. */
const editeur = (...lignes: string[]): string[] => [...lignes, DUREES, ENREGISTRER, LANCER];

const BANDE_PALIERS = 'Choisissez la vitesse de départ, gardez ou non la consigne parlée, puis « Démarrer ». Volume fort, et pas de pause pendant le test.';
const SUIVI = '« Afficher une case par coureur » : 1 à 18 coureurs, prénoms facultatifs (saisis ou importés en CSV). Pendant le test, touchez la case au moment où le coureur décroche ; pour corriger, touchez-la de nouveau.';
const APRES_SUIVI = 'Après le test, les résultats sont en bas de l’écran : export Excel ou CSV, puis « Calculer les allures » pour toute la série.';
const COOPER = [
  'Lisez la fiche, gardez ou non la consigne, puis « Démarrer » : la bande-son donne le départ, les minutes et la fin.',
  'Plus bas, « Résultats » : réglez le nombre de coureurs (1 à 36) et la longueur du tour, puis saisissez les tours et les mètres en plus.',
  '« Compter les tours pendant la course » affiche une case par coureur, à toucher à chaque tour.',
  'La vitesse se calcule aussitôt ; exportez avant de passer à un autre groupe.',
];
const INTERMITTENT_FIN = 'Après le test, les résultats sont en bas de l’écran, à exporter.';

export const AIDES: Record<string, string[]> = {
  '#/chronometrage': [
    'Chronomètre : un temps, des tours, un export. Chrono par coureur : un temps pour chacun, de 1 à 36.',
    'Minuteur : un compte à rebours, répété si besoin.',
    'Sports collectifs. Séance collective : match ou situation avec pauses et temps morts. Séquence de travail tactique : vos étapes à la suite.',
  ],
  '#/programmer': [
    'Course : Fractionné (répétitions et séries réglées une à une) et Pyramidal (paliers).',
    'Fitness : HIIT (ateliers et tours), Tabata (effort et récupération), EMOM (un exercice par minute), AMRAP (maximum de tours).',
    'Enchaînement libre : vos propres étapes, à la suite.',
    'Vos réglages enregistrés : roue crantée de l’accueil, « Mes programmes ».',
  ],
  '#/tests': [
    'Tests VMA : VAMEVAL, Léger-Boucher, Luc Léger, demi-Cooper, Cooper, 5 min. Tests VMI / VIFT : 36/24, Gacon, 30-15 IFT.',
    'Choisissez selon la place, le temps et le nombre de coureurs : chaque fiche donne le matériel et le déroulement.',
    'Cases par coureur pendant la course : VAMEVAL, Luc Léger, Léger-Boucher, Gacon, 30-15 IFT. Saisie des résultats sur la fiche : Cooper, demi-Cooper, 5 min, 36/24.',
  ],
  '#/calculateur': [
    'Calculateur simple : vitesse, temps ou distance. VMA, VMI / VIFT et 36/24 : à partir d’un test ou d’une valeur connue.',
    '« Distance à x % » et « Temps à x % » préparent une course à partir de la VMA.',
    'Ces calculs portent sur un coureur à la fois. Pour toute une série : « Calculer les allures », sous les résultats d’un test.',
  ],
  '#/calcul-simple': [
    'Choisissez la valeur cherchée, puis saisissez les deux autres (au clavier ou avec − et +).',
    'Le résultat et l’allure au km s’affichent aussitôt.',
  ],
  '#/chrono': [
    '« Démarrer », puis « Tour » à chaque passage. « Pause » suspend ; « Stop » arrête définitivement (annulable 10 secondes).',
    'Le dernier et le meilleur tour s’affichent sous les boutons.',
    'Après « Stop », exportez les temps pour Excel, Sheets ou en CSV, avec l’activité et le nom si vous voulez.',
    '« Réinitialiser » remet à zéro ; « Effacer les tours » garde le temps total.',
  ],
  '#/chrono-groupe': [
    'Réglez le nombre de coureurs (1 à 36) ; les prénoms sont facultatifs.',
    'Tous ensemble : « Démarrer », puis touchez la case de chaque coureur à son arrivée.',
    'Un par un : touchez la case au départ du coureur, puis de nouveau à son arrivée.',
    'Erreur : « Annuler » défait le dernier toucher. Pour un coureur arrivé plus tôt, touchez sa case.',
    'La course finit au dernier arrivé, ou avec « Terminer ». Le classement et l’export s’affichent alors sous les cases.',
  ],
  '#/minuteur': editeur(
    'Réglez le temps, le décompte de préparation, les bips des dernières secondes et le nombre de fois (avec un repos entre chaque).',
    EXEMPLE,
  ),
  '#/tabata': editeur('Réglez l’effort, la récupération, les répétitions, les séries et la récupération entre les séries.', 'Gros chiffre : temps restant ou écoulé, au choix.', EXEMPLE),
  '#/fractionne': editeur(
    '« Une série répétée » ou « Séries différentes ». Réglez d’abord la répétition 1 : les cartes ajoutées la recopient.',
    'La pause entre les séries remplace la récupération de fin de série. Récupération finale au choix.',
    'Sur chaque carte : « % VMA », « Intensité », « Couleur » et « Sons ». « Annuler » rattrape une suppression.',
    '« % VMA » est facultatif : il s’affiche pendant l’effort et l’exemple donne la distance à 10 et 14 km/h.',
    '« En distance » : le chrono monte et l’effort dure le temps de la VMA la plus lente, tirée des « VMA de la classe » ou, à défaut, réglée à la main.',
    'Avec les « VMA de la classe », la séance affiche une case par VMA : la distance (effort en temps) ou le temps à réaliser (effort en distance, « ✓ » quand il est atteint).',
    '« Tout effacer », en bas, repart d’un réglage vide.',
  ),
  '#/classe-vma': [
    '« Reprendre un test » : cochez un test de cet appareil (le plus récent est proposé), puis « Reprendre ces résultats ».',
    'Ou touchez les VMA présentes, 16 au plus. Toucher une VMA choisie la retire.',
    'Les VMI, VIFT et le test de 5 min (vitesse moyenne) ne sont pas repris. Les prénoms restent sur cet appareil.',
  ],
  '#/pyramidal': editeur(
    'Choisissez la forme (montante, descendante ou les deux), la base, l’ajout à chaque palier et le nombre de paliers.',
    'Récupération : durée fixe, égale à l’effort ou en pourcentage. La liste des paliers se met à jour.',
    EXEMPLE,
  ),
  '#/hiit': editeur(
    'Nommez les ateliers et réglez la durée commune (un atelier peut avoir la sienne), la récupération, les tours et la récupération finale.',
    CARTES,
    EXEMPLE,
  ),
  '#/emom': editeur(
    'Réglez la durée d’un intervalle, leur nombre et, au besoin, le temps de travail (le reste est du repos).',
    'Les exercices nommés tournent, dans l’ordre.',
    EXEMPLE,
  ),
  '#/amrap': editeur(
    'Réglez la durée du bloc, le nombre de blocs et la consigne affichée.',
    'Pendant la séance, « +1 tour » compte les tours ; le score se corrige à la fin.',
    EXEMPLE,
  ),
  '#/collectif': editeur(
    'Choisissez temps de match ou de situation, le nombre de périodes, leur durée et la pause.',
    'Temps morts : d’équipe et / ou technique. En séance, touchez la case sous le temps ; le technique se touche quand le score l’impose.',
    'Rotations et rôles (attaque / défense) : à activer au besoin.',
    '« Tout effacer », en bas, repart d’un réglage vide.',
  ),
  '#/libre': editeur('Ajoutez vos étapes (nom, type, durée), dans l’ordre voulu, puis le nombre de passages.', CARTES, EXEMPLE),
  '#/vameval': [BANDE_PALIERS, SUIVI, APRES_SUIVI],
  '#/luc-leger': [BANDE_PALIERS, SUIVI, APRES_SUIVI],
  '#/leger-boucher': [BANDE_PALIERS, SUIVI, APRES_SUIVI],
  '#/test-cooper5': [...COOPER, 'Le test de 5 min donne une vitesse de référence, pas une VMA.'],
  '#/test-cooper6': COOPER,
  '#/test-cooper12': COOPER,
  '#/test-3624': [
    'Lisez la fiche, puis « Démarrer » : 10 courses de 36 s, 24 s de marche.',
    'Plus bas, « Résultats » : pour chaque coureur (1 à 36), le total des plots des 10 courses, puis les allures et l’export.',
    'Pour un seul coureur, course par course : « Ouvrir le calculateur 36/24 ».',
  ],
  '#/test-gacon': [
    'Lisez la fiche (le tableau des distances y est), gardez ou non la consigne, puis « Démarrer ».',
    SUIVI,
    INTERMITTENT_FIN,
  ],
  '#/test-ift': [
    'Lisez la fiche (le tableau des paliers y est), choisissez la vitesse de départ, gardez ou non la consigne, puis « Démarrer ».',
    SUIVI,
    INTERMITTENT_FIN,
  ],
  '#/vma-calcul': [
    'Choisissez « Je connais la VMA » ou le test passé, puis saisissez le résultat : le tableau des allures s’affiche.',
    'Les couleurs du tableau indiquent la zone travaillée (65 à 120 % de la VMA).',
    'En bas, « Distance à x % » et « Temps à x % » reprennent cette VMA.',
  ],
  '#/vmi-calcul': [
    'Choisissez « Je connais la VMI » ou le test passé, puis saisissez le résultat : la VMI (VIFT pour le 30-15 IFT) et ses allures s’affichent.',
    'Avec le 36/24, le coefficient choisi donne aussi une VMA estimée, utilisable pour préparer une course.',
  ],
  '#/vma-distance': [
    'Saisissez la VMA, l’allure et la distance : le temps visé s’affiche.',
    'Sous l’allure : filière dominante, zone travaillée, intensité et % de la fréquence cardiaque maximale.',
    '« Départ » puis « Arrivée » pour mesurer l’écart ; « Recommencer » remet le chrono à zéro.',
  ],
  '#/vma-temps': [
    'Saisissez la VMA, l’allure et le temps : la distance à parcourir s’affiche.',
    'Sous l’allure : filière dominante, zone travaillée, intensité et % de la fréquence cardiaque maximale.',
    '« Lancer le chrono », puis saisissez la distance réellement parcourue pour voir l’écart.',
  ],
  '#/vma-3624': [
    'Saisissez les 10 distances ou le total, et cochez un ou plusieurs coefficients.',
    '« Voir les allures » reprend la vitesse estimée dans le calculateur de VMA.',
    '« Coureur suivant » efface les distances : notez d’abord le résultat.',
  ],
  '#/programmes': [
    '« Démarrer » ou « Modifier » un programme ; l’étoile le met en favori.',
    '« Plus » : aperçu, renommer, dupliquer, exporter ou supprimer.',
    '« Exporter tout » les sauvegarde ; « Importer un fichier » les reprend, sans rien écraser.',
  ],
  '#/bibliotheque': ['Des programmes types : « Démarrer », « Modifier » pour l’adapter, ou « Ajouter » à Mes programmes.'],
  '#/sons': [
    'Choisissez le profil (Gymnase ou Extérieur) : les réglages ci-dessous sont enregistrés dans ce profil.',
    'Réglez les bips, la voix et le son de chaque événement ; « Tester » le fait entendre.',
    'Enceinte Bluetooth : réglez l’avance. Volume : boutons de l’appareil.',
  ],
  '#/apercu': ['Vérifiez le déroulé, la durée totale et l’heure de fin, puis « Démarrer ».', '« Modifier » (ou la flèche) revient aux réglages.'],
};

/** Aide de la séance en pause ; `impose` : test à allure imposée (ni saut ni reprise de série). */
export function aidePause(impose: boolean, suivi: boolean): string[] {
  const base = impose
    ? ['« Reprendre » relance le test. Une pause fausse le test : à éviter.', '« Arrêter » met fin au test.']
    : ['« Reprendre » relance le chrono là où il s’est arrêté.', '« Suivant » passe à la phase d’après ; « Recommencer » reprend au début de la série ou du bloc.', '« Arrêter » met fin à la séance ; les réglages sont gardés.'];
  base.push('« Son » coupe ou remet les bips ; « Plein écran » masque les boutons (deux touchers pour les faire revenir).');
  return suivi ? [...base, 'Coureur touché par erreur : touchez de nouveau sa case, puis « Annuler l’arrêt ».'] : base;
}
