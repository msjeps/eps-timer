/**
 * Aide courte de chaque écran (bouton « ? »). À relire quand un écran change ;
 * l'aide complète est dans components/HelpModal.tsx.
 */
export const AIDES: Record<string, string[]> = {
  '#/chronometrage': ['Chronomètre : temps écoulé, tours et export. Chrono par coureur : un temps pour chacun, de 1 à 36. Minuteur : compte à rebours.', 'Sports collectifs. Séance collective : match ou situation avec pauses et temps morts. Séquence de travail tactique : vos étapes à la suite.'],
  '#/programmer': ['Course : Fractionné (répétitions et séries réglées une à une) et Pyramidal (paliers).', 'Fitness : HIIT (ateliers et tours), Tabata (effort et récupération), EMOM (un exercice par minute), AMRAP (maximum de tours).', 'Enchaînement libre : vos propres étapes, à la suite.'],
  '#/tests': ['Choisissez le test selon la place, le temps et le nombre de coureurs : chaque fiche donne le matériel et le déroulement.', 'Le suivi coureur par coureur existe pour le VAMEVAL, le Luc Léger, le Léger-Boucher, le Gacon et le 30-15 IFT.'],
  '#/calculateur': ['Pour un coureur à la fois. Pour toute une série : « Calculer les allures », sous les résultats d’un test suivi.'],
  '#/calcul-simple': ['Choisissez la valeur cherchée, puis saisissez les deux autres. Le résultat et l’allure au km s’affichent aussitôt.'],
  '#/chrono': ['« Démarrer », puis « Tour » à chaque passage. « Pause » suspend ; « Stop » arrête définitivement (annulable 10 secondes).', 'Après « Stop », exportez les temps pour Excel, Sheets ou en CSV.'],
  '#/chrono-groupe': ['Tous ensemble : « Démarrer », puis touchez la case de chaque coureur à son arrivée.', 'Un par un : touchez la case au départ du coureur, puis de nouveau à son arrivée.', 'Erreur : « Annuler » défait le dernier toucher. Pour un coureur arrivé plus tôt, touchez sa case.', 'La course finit au dernier arrivé, ou avec « Terminer ». Le classement et l’export s’affichent alors sous les cases.'],
  '#/minuteur': ['Réglez le temps, le décompte, les bips de fin et le nombre de fois.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/tabata': ['Réglez l’effort, la récupération, les répétitions et les séries.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/fractionne': ['Réglez d’abord la répétition 1 : les cartes ajoutées la recopient.', 'La pause entre les séries remplace la récupération de fin de série.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/pyramidal': ['Réglez la base, l’ajout à chaque palier, le nombre de paliers et la récupération. La liste des paliers se met à jour.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/hiit': ['Nommez les ateliers, réglez leur durée, la récupération et le nombre de tours.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/emom': ['Réglez la durée d’un intervalle et leur nombre. Les exercices nommés tournent, dans l’ordre.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/amrap': ['Réglez la durée du bloc (et le nombre de blocs). Pendant la séance, « +1 tour » compte les tours.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/collectif': ['Choisissez ce que l’on chronomètre, le nombre, la durée et les pauses.', 'Temps morts : d’équipe et / ou technique (imposé par le règlement, à toucher quand le score l’impose).', 'Rotations et rôles (attaque / défense) : à activer au besoin.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/libre': ['Ajoutez vos étapes (nom, type, durée), dans l’ordre voulu, puis le nombre de passages.', '« Enregistrer » garde ce réglage dans « Mes programmes ».', '« Aperçu du déroulé » montre toutes les phases ; « Démarrer » lance la séance.'],
  '#/vameval': ['Choisissez la vitesse de départ et la consigne parlée, puis « Démarrer ».', '« Afficher une case par coureur » : réglez le nombre de coureurs (prénoms facultatifs). Pendant le test, touchez la case au moment où le coureur décroche.', 'Après le test, les résultats sont en bas de l’écran : export, puis « Calculer les allures » pour toute la série.'],
  '#/luc-leger': ['Lisez la fiche, choisissez la vitesse de départ, puis « Démarrer ». Volume assez fort pour tout le groupe.', '« Afficher une case par coureur » : réglez le nombre de coureurs (prénoms facultatifs). Pendant le test, touchez la case au moment où le coureur décroche.', 'Après le test, les résultats sont en bas de l’écran : export, puis « Calculer les allures » pour toute la série.'],
  '#/leger-boucher': ['Lisez la fiche, choisissez la vitesse de départ, puis « Démarrer ». Volume assez fort pour tout le groupe.', '« Afficher une case par coureur » : réglez le nombre de coureurs (prénoms facultatifs). Pendant le test, touchez la case au moment où le coureur décroche.', 'Après le test, les résultats sont en bas de l’écran : export, puis « Calculer les allures » pour toute la série.'],
  '#/test-cooper5': ['Lisez la fiche, puis « Démarrer » : la bande-son donne le départ, les minutes et la fin.', 'Relevez la distance parcourue, puis « Calculateur de VMA » sur l’accueil pour les allures.'],
  '#/test-cooper6': ['Lisez la fiche, puis « Démarrer » : la bande-son donne le départ, les minutes et la fin.', 'Relevez la distance parcourue, puis « Calculateur de VMA » sur l’accueil pour les allures.'],
  '#/test-cooper12': ['Lisez la fiche, puis « Démarrer » : la bande-son donne le départ, les minutes et la fin.', 'Relevez la distance parcourue, puis « Calculateur de VMA » sur l’accueil pour les allures.'],
  '#/test-3624': ['Lisez la fiche, puis « Démarrer ». Relevez la distance de chacune des 10 courses.', '« Ouvrir le calculateur 36/24 » pour les résultats.'],
  '#/test-gacon': ['Lisez la fiche (le tableau des paliers y est), puis « Démarrer ». La bande-son donne les bips et les annonces.', 'Notez pour chaque coureur le dernier palier validé et le temps couru dans le suivant.'],
  '#/test-ift': ['Lisez la fiche (le tableau des paliers y est), puis « Démarrer ». La bande-son donne les bips et les annonces.', 'Notez pour chaque coureur le dernier palier validé et le temps couru dans le suivant.'],
  '#/vma-calcul': ['Choisissez « Je connais la VMA » ou le test passé, puis saisissez le résultat : le tableau des allures s’affiche.', 'Les couleurs du tableau indiquent la zone travaillée (65 à 120 % de la VMA).'],
  '#/vmi-calcul': ['Choisissez « Je connais la VMI » ou le test passé, puis saisissez le résultat : la VMI (VIFT pour le 30-15 IFT) et ses allures s’affichent.', 'Avec le 36/24, le coefficient choisi donne aussi une VMA estimée.'],
  '#/vma-distance': ['Saisissez la VMA, l’allure et la distance : le temps visé s’affiche.', 'Sous l’allure : filière dominante, zone travaillée, intensité et % de la fréquence cardiaque maximale.', '« Départ » puis « Arrivée » pour mesurer l’écart.'],
  '#/vma-temps': ['Saisissez la VMA, l’allure et le temps : la distance à parcourir s’affiche.', 'Sous l’allure : filière dominante, zone travaillée, intensité et % de la fréquence cardiaque maximale.', '« Lancer le chrono », puis saisissez la distance réellement parcourue pour voir l’écart.'],
  '#/vma-3624': ['Saisissez les 10 distances ou le total, et cochez un ou plusieurs coefficients.', '« Coureur suivant » efface les distances : notez d’abord le résultat.'],
  '#/programmes': ['« Démarrer » ou « Modifier » un programme ; l’étoile le met en favori ; « Plus » pour renommer, dupliquer ou supprimer.', '« Exporter tout » les sauvegarde ; « Importer un fichier » les reprend.'],
  '#/bibliotheque': ['Des programmes types : « Démarrer », « Modifier » pour l’adapter, ou « Ajouter » à Mes programmes.'],
  '#/sons': ['Choisissez le profil (Gymnase ou Extérieur), puis les bips, la voix et le son de chaque événement.', 'Enceinte Bluetooth : réglez l’avance.'],
  '#/apercu': ['Vérifiez le déroulé et l’heure de fin, puis « Démarrer » ; la flèche revient aux réglages.'],
};

/** Aide de la séance en pause ; `impose` : test à allure imposée (ni saut ni reprise de série). */
export function aidePause(impose: boolean, suivi: boolean): string[] {
  const base = impose
    ? ['« Reprendre » relance le test. Une pause fausse le test : à éviter.', '« Arrêter » met fin au test.']
    : ['« Reprendre » relance le chrono là où il s’est arrêté.', '« Suivant » passe à la phase d’après ; « Recommencer » reprend au début de la série ou du bloc.', '« Arrêter » met fin à la séance ; les réglages sont gardés.'];
  return suivi ? [...base, 'Coureur touché par erreur : touchez de nouveau sa case, puis « Annuler l’arrêt ».'] : base;
}
