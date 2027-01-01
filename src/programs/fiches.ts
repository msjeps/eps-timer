/**
 * Fiches des tests physiques : même présentation pour tous (principe, déroulement, résultat, avantages,
 * inconvénients, matériel). Textes issus des fiches de Nathalie, réécrits et uniformisés.
 * Les notes de fiabilité et de facilité ne sont affichées que si elles ont été fournies.
 */
export type FamilleTest = 'vma' | 'intermittent';

export interface FicheTest {
  id: string;
  title: string;
  famille: FamilleTest;
  /** Type de test, en quelques mots (ex. « Test progressif et continu »). */
  genre: string;
  /** Notes sur 10 (texte, ex. « 9,5 »). */
  fiabilite?: string;
  facilite?: string;
  principe: string[];
  deroulement: string[];
  resultat: string;
  avantages: string[];
  inconvenients: string[];
  materiel: string[];
}

const AUDIO = 'Enceinte (ou sifflet) et fichier audio de l’appli';

export const FICHES: Record<string, FicheTest> = {
  vameval: {
    id: 'vameval',
    title: 'VAMEVAL',
    famille: 'vma',
    genre: 'Test progressif et continu',
    fiabilite: '9,5',
    facilite: '8,5',
    principe: [
      'Course continue sur une piste ou un circuit d’au moins 200 m, avec des plots espacés de 20 m.',
      'Départ à 8 km/h, puis +0,5 km/h toutes les minutes. Chaque bip correspond au passage devant un plot.',
      'Il est possible de configurer le départ à 8 ; 8,5 ; 9 ; 9,5 ou 10 km/h (réglage « Vitesse de départ » en bas de l’écran).',
    ],
    deroulement: [
      'Consigne parlée (facultative), décompte, puis bip long de départ.',
      'Le premier palier dure 2 minutes (échauffement à 8 km/h), les suivants 1 minute, jusqu’à 20 km/h (25 paliers).',
      'Numérotation des paliers dans cette appli : palier 1 = 8 km/h, palier 2 = 8,5 km/h, palier 3 = 9 km/h… palier 25 = 20 km/h (vitesse = 7,5 + palier ÷ 2). D’autres versions du VAMEVAL numérotent autrement : reportez la vitesse, pas seulement le palier.',
      'La voix annonce chaque palier validé et sa vitesse. L’élève s’arrête quand il ne parvient plus à suivre le rythme ; l’enseignant relève son dernier palier validé et le temps couru dans le suivant.',
      'Un départ à 9 km/h ou plus (à partir du palier 3) nécessite un échauffement préalable.',
    ],
    resultat: 'VMA = vitesse du dernier palier validé + part courue du palier entamé. Exemple : 11,5 km/h validé puis 30 s du palier suivant = 11,75 km/h.',
    avantages: [
      'Progressivité très intéressante.',
      'Pas de changement de direction ni de freinage systématique.',
      'Très bonne reproductibilité quand le protocole est respecté.',
      'Résultat directement exprimé en km/h.',
    ],
    inconvenients: [
      'Il faut installer les plots.',
      'Vigilance nécessaire sur les élèves qui décrochent.',
      'L’enseignant doit relever le dernier palier de chaque élève.',
      'Les élèves doivent comprendre le fonctionnement des bips.',
    ],
    materiel: ['Double décamètre ou odomètre', 'Plots', AUDIO],
  },
  'leger-boucher': {
    id: 'leger-boucher',
    title: 'Léger-Boucher',
    famille: 'vma',
    genre: 'Test progressif et continu',
    fiabilite: '9',
    facilite: '7',
    principe: ['Course continue sur piste, avec des repères tous les 50 m.', 'Paliers de 2 minutes environ (chacun se termine sur un plot), +1 km/h à chaque palier, départ à 8 km/h (ou 9 ou 10 km/h, au choix).'],
    deroulement: [
      'Décompte, puis bip long de départ. Un bip à chaque repère de 50 m.',
      'Paliers d’environ 2 minutes (2 min à 2 min 15, jusqu’au plot suivant) de 8 à 24 km/h (17 paliers). La voix annonce chaque palier validé et sa vitesse.',
      'L’élève s’arrête quand il ne peut plus suivre le rythme.',
      'Un départ à 9 km/h ou plus nécessite un échauffement préalable.',
    ],
    resultat: 'VMA = vitesse du dernier palier validé + part courue du palier entamé (temps couru ÷ 2 min × 1 km/h).',
    avantages: [
      'Test progressif et continu.',
      'Bonne validité et bonne fidélité.',
      'Intéressant pour les élèves ayant déjà une certaine expérience de la course.',
    ],
    inconvenients: [
      'Repères plus espacés.',
      'Augmentation de vitesse relativement importante entre les paliers.',
      'Lecture des résultats et gestion des élèves un peu moins confortables.',
    ],
    materiel: ['Double décamètre ou odomètre', 'Plots', AUDIO],
  },
  'luc-leger': {
    id: 'luc-leger',
    title: 'Luc Léger (navettes 20 m)',
    famille: 'vma',
    genre: 'Test progressif en navettes',
    fiabilite: '8',
    facilite: '9',
    principe: ['Deux lignes distantes de 20 m : allers-retours en suivant la bande sonore.', 'Départ à 8 km/h (ou de 8,5 à 10 km/h, au choix), puis +0,5 km/h chaque minute.'],
    deroulement: [
      'Décompte, puis bip long de départ. À chaque bip, l’élève doit être sur l’une des deux lignes.',
      'Paliers d’une minute de 8 à 20,5 km/h (26 paliers). La voix annonce chaque palier validé et sa vitesse.',
      'L’élève s’arrête quand il ne peut plus suivre le rythme.',
      'Un départ à 9 km/h ou plus (à partir du palier 3) nécessite un échauffement préalable.',
    ],
    resultat: 'Vitesse du dernier palier validé + part courue du palier entamé, en navette. Les demi-tours la rendent différente d’une VMA mesurée sur piste : ne comparez pas les deux sans précaution.',
    avantages: [
      'Installation extrêmement simple.',
      'Très adapté aux groupes nombreux.',
      'Utilisable en gymnase ou sur terrain stabilisé, sans piste d’athlétisme.',
      'Protocole connu et largement utilisé.',
    ],
    inconvenients: [
      'Freinages et relances à chaque demi-tour, donc contraintes musculaires et énergétiques supplémentaires.',
      'Résultat moins directement transposable à une vitesse de course continue.',
      'Les changements de direction peuvent pénaliser certains élèves.',
      'Peu d’élèves peuvent courir en même temps.',
    ],
    materiel: ['Double décamètre ou odomètre', 'Plots', AUDIO],
  },
  cooper6: {
    id: 'cooper6',
    title: 'Demi-Cooper (6 min)',
    famille: 'vma',
    genre: 'Test de distance sur un temps donné',
    fiabilite: '6,5',
    facilite: '9',
    principe: ['Parcourir la plus grande distance possible en 6 minutes.'],
    deroulement: [
      'Préparation de 10 s, décompte, bip long de départ.',
      'À chaque minute, un bip aigu puis la voix annonce le temps écoulé (audible de loin sur une piste de 400 m).',
      'Cinq bips courts avant la fin, puis un bip long : on relève la distance parcourue.',
    ],
    resultat: 'VMA ≈ distance ÷ 100. Exemple : 1 300 m = 13 km/h.',
    avantages: ['Très facile à organiser.', 'Pas de matériel complexe.', '35 élèves peuvent courir simultanément.', 'Facile à comprendre.'],
    inconvenients: [
      'Gestion de l’allure difficile.',
      'Influence importante de la motivation.',
      'Risque de départ trop rapide.',
      'Résultat dépendant de l’expérience de course.',
    ],
    materiel: ['Balisage de la piste', 'Chrono et sifflet suffisants (ou fichier audio de l’appli)'],
  },
  cooper12: {
    id: 'cooper12',
    title: 'Cooper (12 min)',
    famille: 'vma',
    genre: 'Test de distance sur un temps donné',
    fiabilite: '5,5',
    facilite: '8',
    principe: [
      'Même logique que le demi-Cooper, mais sur 12 minutes.',
      'Test historiquement utilisé pour estimer la capacité aérobie, notamment la VO₂max ; beaucoup moins pertinent pour déterminer précisément la VMA.',
    ],
    deroulement: [
      'Préparation de 10 s, décompte, bip long de départ.',
      'À chaque minute, un bip aigu puis la voix annonce le temps écoulé.',
      'Cinq bips courts avant la fin, puis un bip long : on relève la distance parcourue.',
    ],
    resultat: 'VMA estimée par la formule de Cooper : (distance − 504,9) ÷ 44,73 ÷ 3,5. À prendre comme une vitesse de référence.',
    avantages: ['Très facile à organiser.', 'Pas de matériel complexe.', 'Toute la classe peut courir en même temps.', 'Test connu et historique.'],
    inconvenients: [
      'Gestion de l’allure difficile sur 12 minutes.',
      'Influence importante de la motivation.',
      'Risque de départ trop rapide.',
      'Peu pertinent pour déterminer précisément la VMA.',
    ],
    materiel: ['Balisage de la piste', 'Chrono et sifflet suffisants (ou fichier audio de l’appli)'],
  },
  cooper5: {
    id: 'cooper5',
    title: 'Test de 5 minutes',
    famille: 'vma',
    genre: 'Test de distance sur un temps donné',
    fiabilite: '7',
    facilite: '9',
    principe: ['Parcourir la plus grande distance possible en 5 minutes.'],
    deroulement: [
      'Préparation de 10 s, décompte, bip long de départ.',
      'À chaque minute, un bip aigu puis la voix annonce le temps écoulé (audible de loin sur une piste de 400 m).',
      'Cinq bips courts avant la fin, puis un bip long : on relève la distance parcourue.',
    ],
    resultat: 'Vitesse moyenne = distance en mètres × 0,012. Exemple : 1 000 m en 5 min = 12 km/h. C’est une vitesse de référence : si vous l’utilisez comme VMA, gardez en tête qu’elle peut en différer.',
    avantages: [
      'Aucun matériel spécifique.',
      'Toute la classe peut courir simultanément.',
      'Très facile à organiser, résultats immédiatement exploitables.',
      'Moins long que le Cooper.',
    ],
    inconvenients: [
      'Dépend fortement de la capacité des élèves à gérer leur allure : certains partent trop vite.',
      'Les élèves peu expérimentés peuvent sous-estimer leurs possibilités.',
      'La vitesse moyenne sur 5 minutes n’est pas nécessairement la VMA : c’est une vitesse de référence, pas le meilleur test pour déterminer rigoureusement une VMA.',
    ],
    materiel: ['Balisage de la piste', 'Chrono et sifflet suffisants (ou fichier audio de l’appli)'],
  },
  test3624: {
    id: 'test3624',
    title: 'Test 36/24 (Pradet)',
    famille: 'intermittent',
    genre: 'Test intermittent : courses répétées',
    principe: [
      'Sur une piste ou un terrain balisé par des plots tous les 10 m.',
      '10 courses de 36 s, chacune suivie de 24 s de marche pour se replacer au plot le plus proche.',
      'Un observateur compte les plots franchis pendant chaque séquence de 36 s.',
    ],
    deroulement: [
      'Préparation de 10 s, puis 10 fois : course de 36 s à fond, marche de 24 s pour se replacer au plot le plus proche.',
      'L’observateur ne compte pas le plot de départ et note le nombre de plots franchis à chaque course.',
    ],
    resultat: 'On additionne les distances des 10 courses de 36 s. Vitesse moyenne active = distance totale ÷ 360 s (en km/h : distance ÷ 100) : c’est la VMI. VMA estimée = VMI ÷ coefficient (environ 115 %). Ce coefficient est un paramètre expérimental, pas une validation physiologique. Le calculateur 36/24 donne les indicateurs tout de suite.',
    avantages: ['Courses courtes, avec récupération active.', 'Plots posés une seule fois.'],
    inconvenients: ['Il faut un observateur par coureur.', 'Le coefficient (100, 110 ou 115 %) est une estimation expérimentale.'],
    materiel: ['Plots tous les 10 m', 'Fiche pour noter les plots'],
  },
  gacon: {
    id: 'gacon',
    title: 'Gacon 45-15',
    famille: 'intermittent',
    genre: 'Test intermittent progressif',
    facilite: '7,5',
    principe: [
      '45 secondes de course, 15 secondes de récupération en marchant jusqu’au plot suivant.',
      'Départ à 8 km/h, +0,5 km/h à chaque palier. La bande-son va jusqu’à 22 km/h (29 paliers).',
      'La distance à parcourir en 45 s à chaque palier : D = V × 1000 × 45 ÷ 3600 (voir le tableau des distances ci-dessous).',
    ],
    deroulement: [
      'Bip court : départ, course pendant 45 s jusqu’au plot, puis le coureur marche jusqu’au plot suivant pendant les 15 s de récupération. Il partira de ce plot pour le retour jusqu’à la ligne de départ.',
      'Le premier plot est à 100 m (plot 1 = 8 km/h). Marche jusqu’au plot 2, puis retour du plot 2 jusqu’au départ (8,5 km/h). Puis du départ jusqu’au plot 3 (9 km/h), récupération jusqu’au plot 4, retour du plot 4 (9,5 km/h) jusqu’au départ, et ainsi de suite. L’écart entre les plots est de 6,25 m.',
      'Pendant la récupération, la voix annonce le palier validé et sa vitesse.',
    ],
    resultat: 'VMI = vitesse du dernier palier validé (plot atteint avant ou au bip long) + part des 45 s courues au palier entamé.',
    avantages: [
      'Format dynamique, très intéressant pour les élèves.',
      'Facile à intégrer dans un cycle de préparation physique, de demi-fond…',
      'Très utile pour régler les distances et allures de travail intermittent.',
      'Il donne une référence haute (souvent 0,5 à 2 km/h au-dessus des tests de VMA continus, type VAMEVAL). C’est la raison pour laquelle on parle davantage ici de VMI plutôt que de VMA.',
    ],
    inconvenients: [
      'Mesure plus délicate à interpréter.',
      'Ne mesure pas exactement la même chose qu’un test continu : il cherche plutôt une vitesse de référence pour l’entraînement intermittent.',
    ],
    materiel: ['Double décamètre ou odomètre', 'Plots (un par palier, voir le tableau des distances)', AUDIO],
  },
  ift: {
    id: 'ift',
    title: '30-15 IFT',
    famille: 'intermittent',
    genre: 'Test intermittent progressif en navettes',
    principe: [
      'Développé par Martin Buchheit, notamment pour les sports collectifs. Il prend en compte plusieurs qualités à la fois : puissance aérobie, réserve de vitesse anaérobie, capacité de récupération entre les efforts, capacité à accélérer et à changer de direction.',
      'Navette de 40 m en allers-retours, avec trois lignes : A (0 m), B (20 m, au milieu) et C (40 m), chacune avec une zone de tolérance de 3 m. Un bip impose la vitesse à chaque ligne.',
      'Les distances à courir tiennent compte du temps des demi-tours (0,7 s chacun).',
    ],
    deroulement: [
      'Départ de la ligne A à 8 km/h (ou de 8,5 à 10 km/h, au choix : réglage « Vitesse de départ »). Course de 30 s : à chaque bip (tous les 20 m), l’élève doit être dans la zone de la ligne.',
      'Bip long à 30 s : récupération de 15 s en marchant vers l’avant jusqu’à la ligne suivante (A, B ou C), sans revenir en arrière. Le palier suivant part de cette ligne. La voix annonce le palier validé et sa vitesse.',
      'Bip court : nouveau départ. +0,5 km/h à chaque palier, jusqu’à 22 km/h (29 paliers).',
      'Le test s’arrête quand l’élève ne peut plus suivre le rythme, décide de s’arrêter, ou n’atteint pas la zone de 3 m lors de trois signaux consécutifs.',
    ],
    resultat: 'VIFT = vitesse du dernier palier validé + part des 30 s courues au palier entamé. La VIFT publiée (Buchheit) ne compte que les paliers entiers : à garder en tête pour comparer. Les allures calculées à partir d’une VIFT ne valent pas des allures de VMA sur piste.',
    avantages: [
      'Évalue plusieurs qualités utiles en sports collectifs.',
      'Format dynamique avec récupération, proche des efforts du jeu.',
    ],
    inconvenients: [
      'Le résultat (VIFT) n’est pas une VMA pure.',
      'Il faut surveiller les zones de tolérance de chaque élève.',
      'Peu d’élèves peuvent passer en même temps sur une navette.',
    ],
    materiel: ['Double décamètre', 'Plots ou lignes à 0, 20 et 40 m, avec des zones de 3 m', AUDIO],
  },
};
