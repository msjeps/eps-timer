# PROJECT STATUS — EPS TIMER

**Dernière mise à jour : 20/12/2026 — version affichée 0.12**

## Organisation
- Dépôt git local : `~/AndroidStudioProjects/EPS TIMER` (Mac).
- 30/11/2026 : premier envoi sur GitHub à la demande de Nathalie, pour tester la version web sur les tablettes avant l'APK. Version de test publiée par GitHub Pages à chaque envoi sur `main` : https://apps.outils-eps.fr/eps-timer/ (utilisable hors connexion depuis la version 0.6).

## État actuel
Phase 6 terminée et testée sur le Mac (version 0.6), envoyée sur GitHub le 30/11/2026 et vérifiée en ligne (hors connexion compris, dans Chromium). Prochaine étape : essai en mode avion sur tablette, puis phase 7 (APK) après validation.

## Terminé
- 21/12/2026 (en local, non envoyé, version affichée 0.14) : Calculateur de VMA, trois écrans (`src/ui/screens/VmaScreens.tsx`, calculs purs dans `src/programs/vma.ts`). 1) Calculer la VMA d'un test : Cooper 12 min ((distance − 504,9) ÷ 44,73 ÷ 3,5), demi-Cooper (distance ÷ 100), 36/24 (plots ÷ 10 × 0,87, comme son tableau Excel), paliers Luc Léger / VAMEVAL / Léger-Boucher (vitesse du dernier palier), VMA saisie directement (ex. 14,1) sans test, puis tableau d'allures de 65 à 120 % de 5 en 5 (km/h, 100 m, tour de 400 m, distance en 1 min). 2) Distance à x % de la VMA : temps visé, chrono départ / arrivée, écart de temps et d'allure. 3) Temps à x % de la VMA : distance annoncée, chrono par la séance habituelle (compte à rebours, bips), saisie de la distance réelle, écart. Seuls les derniers chiffres saisis sont gardés (aucun nom d'élève). À valider par Nathalie : formule de Cooper pour la VMA, formulations de règle d'arrêt. 179 tests unitaires, parcours navigateur OK.
- 21/12/2026 (version 0.14, envoyée le 21/12/2026) : Sports collectifs. Un seul éditeur « Séance collective » (`#/collectif`, mode `collectif`, `src/ui/editors/CollectifScreen.tsx`, `compileCollectif` dans `src/programs/compile.ts`) : périodes de jeu, 0 à 3 temps morts par période (partagent le temps de jeu), récupération et changement entre périodes, noms qui défilent (ateliers, terrains, équipes ; le suivant est annoncé), deux rôles qui s'inversent à chaque période (noms modifiables). Programmes enregistrables, 3 exemples dans la bibliothèque (match avec temps mort, rotation de 4 terrains, attaque/défense). 169 tests unitaires, parcours navigateur et hors connexion OK.
- 20/12/2026 (version 0.13, envoyée le 20/12/2026) : tests VMA suivants. Luc Léger (26 paliers d'1 min, 8 à 20,5 km/h, navette de 20 m) et Léger-Boucher (17 paliers de 2 min, 8 à 24 km/h, plots tous les 50 m) : bandes AVEC LA VOIX de Nathalie, générées par `TESTS VMA/generer-bandes-voix.py` à partir de ses enregistrements (`VAMEVAL/PALIERS.m4a`, `LISTE B COMPLEMENTS.m4a`, décompte et « Départ au signal long » ; mêmes sons et même logique que le VAMEVAL, intervalles contrôlés contre ses tableaux Excel), dans `public/tests-vma/` ; la voix annonce chaque palier validé avec sa vitesse (`generer-bandes-bips.py` = ancienne version sans voix, gardée en secours). Cooper (12 min) et demi-Cooper (6 min) : un effort avec la voix qui annonce les minutes écoulées (`MINUTES COOPER.m4a`, sans bip), décompte au départ, 5 bips avant la fin. Reste annoncé : Gacon 45-15 (protocole à fournir), 30-15 IFT, Sports collectifs, Calculateur. À valider par Nathalie : règle d'arrêt et calcul de la VMA affichés pour Luc Léger / Léger-Boucher, plots à 50 m pour Léger-Boucher. 160 tests unitaires, parcours navigateur OK.
- 20/12/2026 : version 0.12 envoyée sur GitHub à la demande de Nathalie. VAMEVAL intégré : deux bandes-son de Nathalie (`public/tests-vma/`, lues par `src/audio/trackPlayer.ts`, copie en mémoire, recalage si écart > 0,35 s), consigne facultative, aucun bip de synthèse ajouté ; palier 1 de 2 min à 8 km/h, 25 paliers, fin de bande de 40 s (fichier de 1609 s, départ à 9 s). Tableau comparatif : coefficient 36/24 passé à une MULTIPLICATION par 0,87. À vérifier sur tablette : la bande reste calée sur le chrono (pause, reprise après fermeture : le son ne repart qu'après un appui).
- 20/12/2026 (version 0.12) : accueil réorganisé en 8 rubriques (Chronométrage classique, Fractionnés, Fitness et préparation physique, Circuits et ateliers, Sports collectifs, Tests physiques VMA, Calculateur de VMA, Programmation libre), configuration dans `src/ui/rubriques.ts`, page de rubrique `RubriqueScreen`, flèche de retour vers la rubrique. Sens et courte description d'EMOM et d'AMRAP (CrossFit) en tête des deux éditeurs et sur la carte. Test VMA 36/24 (Pradet) lançable : préparation 10 s, 10 courses de 36 s, 9 marches de 24 s, consigne de l'observateur affichée (`src/programs/tests.ts`). Entrées annoncées « Bientôt » (grisées) : Sports collectifs, Calculateur, Luc Léger, Léger-Boucher, Gacon, demi-Cooper, Cooper. À noter : HIIT (rubrique Fitness) et Circuits et ateliers ouvrent le même éditeur. 153 tests unitaires, parcours navigateur OK.
- 20/12/2026 : version 0.11 envoyée sur GitHub à la demande de Nathalie pour essai sur les tablettes (lot B ci-dessous).
- 20/12/2026 (lot B, inclus dans la 0.11) : deux nouveaux modes. EMOM : intervalle de durée libre (60 s = chaque minute), 1 à 99 intervalles, temps de travail facultatif dans l'intervalle (le reste en repos), 0 à 10 exercices qui tournent, bips avant la fin de chaque intervalle. AMRAP : bloc de durée libre, 1 à 15 blocs avec repos entre les blocs, consigne affichée pendant le bloc, bouton « +1 tour » / « −1 » pendant l'effort, score de chaque bloc affiché en fin de séance et conservé avec la séance (reprise après fermeture comprise ; « Recommencer la série » remet le bloc à zéro). L'accueil passe à 8 cartes (4 × 2 en tablette, 2 × 4 en téléphone). Bibliothèque : 17 programmes (EMOM 10 min, EMOM 20 min, AMRAP 12 min ajoutés, intensités encore à décider). Aide mise à jour. 150 tests unitaires et 29 parcours navigateur OK sur Mac ; essai sur la Lenovo TB125FU par adb (accueil, appui long, AMRAP) OK.
- Matériel de test à retenir : la tablette branchée au Mac le 20/12/2026 est une Lenovo TB125FU (Android 13, Chrome 159, écran 1200 × 2000), PAS un TB-X606F : elle ne représente pas la lenteur de la flotte. Version de Chrome relevée : 159 (D1 reste ouverte pour les TB-X606F).
- 20/12/2026 : version 0.10 envoyée sur GitHub à la demande de Nathalie pour essai sur les tablettes (durées sur une ligne + lot A ci-dessous).
- 20/12/2026 (lot A, inclus dans la 0.10) : fractionné avec intensités. Chaque répétition peut recevoir une intensité (facile, modéré, intense, maximal), écrite en toutes lettres à l'aperçu et pendant la séance ; elle est enregistrée avec le programme (un fichier avec une intensité inconnue est refusé). Vocabulaire clarifié : Fractionné et Tabata = « Série » / « Répétition », HIIT = « Tour » / « Atelier », Enchaînement libre = « Passage » / « Étape » (champ `labels` de la ligne du temps, absent des anciennes séances reprises : retour à « Cycle »). Éditeur fractionné : « Une série répétée » / « Séries différentes », « Répétition 1 »… 140 tests unitaires et 27 parcours navigateur OK sur Mac. Les 14 programmes de la bibliothèque n'ont pas encore d'intensité.
- 20/12/2026 (inclus dans la 0.10) : réglage des durées refait à la demande de Nathalie après essai sur iPhone et Lenovo (mode avion validé sur les deux). Une seule ligne par durée : nom à gauche, − / valeur / + à droite (`DurationControl`), format `mm:ss` ou `h:mm:ss` (le minuteur ne déborde plus). Pas des boutons au choix 1 / 5 / 15 s (1 s par défaut, mémorisé), appui long qui accélère, saisie directe en touchant la valeur (« 36 », « 1:30 », « 130 », « 10500 » = 1:05:00). 137 tests unitaires et 26 parcours navigateur OK sur Mac ; appui long à vérifier sur la P22T.
- 01/12/2026 : version 0.9 (rendu validé par Nathalie sur captures, envoyée sur GitHub à sa demande) : accueil refait à la demande de Nathalie. Une icône par mode, cartes en 3 × 2 (2 × 3 sur téléphone en portrait), effet « verre » imité sans flou ni dégradé, relief 3D. Exception assumée à la charte §5 et §9 pour ces seules cartes (le liseré gauche est remplacé par la teinte et la tuile d'icône). Couleur des favoris réparée (cassée depuis la 0.7). Rendu non vérifié sur tablette P22T.
- 01/12/2026 : version 0.8 envoyée sur GitHub à la demande de Nathalie (mêmes fonctions que la 0.7 : seul le numéro change).
- 01/12/2026 : correctifs après audit de sécurité (envoyés sur GitHub le 01/12/2026) : la fenêtre « Reprendre la séance interrompue ? » exige un choix (toucher à côté ou Échap n'efface plus la séance) ; import limité à 300 programmes par appareil, taille du fichier contrôlée avant lecture, résumés calculés une seule fois. 136 tests unitaires et parcours navigateur OK sur Mac.
- 30/11/2026 : mise à la charte outils-eps (version 0.7, envoyée sur GitHub le 01/12/2026) : bouton « Aide » et fenêtre d'aide, filet sous l'en-tête, couleurs de l'interface en variables `:root`, primaire = orange / secondaire = marine, un liseré différent par mode (Tabata passe au rouge). Exceptions conservées : chiffres géants (D5), couleurs de phase enregistrées dans les programmes, pas d'accès prof (rien à protéger).
- 30/11/2026 : logos de l'appli installés dans `public/` : `icon-512.png` et `icon-192.png` (avec texte), `favicon.ico` et `favicon.png` (version simplifiée, coins transparents).
- Phase 0 : conception validée le 24/11/2026 ([docs/CONCEPTION.md](docs/CONCEPTION.md)).
- Phase 1 : moteur de temps, chronomètre, compilateurs, 64 tests ([docs/MOTEUR.md](docs/MOTEUR.md)).
- Phase 2 :
  - Accueil : 6 cartes de modes (Chronomètre et Minuteur actifs, les 4 autres signalés « Arrive en phase 3 »), version, pied de page outils-eps, bascule mode clair / sombre (sombre par défaut).
  - Chronomètre : départ / pause / reprise / réinitialisation (confirmée), tours, tour en cours, dernier et meilleur tour, effacement des tours ; grand chiffre mis à jour sans redessiner React ; raccourcis clavier (espace, T).
  - Minuteur : heures / minutes / secondes avec steppers − / +, préparation, bips des dernières secondes (0 à 10), répétitions avec repos ; derniers réglages mémorisés.
  - Écran de séance : fond de la couleur de phase + nom du type (jamais la couleur seule), temps restant géant, temps écoulé, cycle, répétition, total restant, phase suivante, barre de progression ; Pause/Reprendre, Suivant, Recommencer la série, Arrêter (confirmé) ; raccourcis clavier (espace, flèche droite) ; plein écran ; son oui/non.
  - Bouton « Plein écran » (icône quatre coins) : plus aucun bouton, temps encore plus grand, plein écran du navigateur si possible ; deux touchers rapprochés (ou Échap) font revenir les commandes.
  - Fond de séance aux couleurs de la phase, pour la reconnaître de loin : bleu préparation, orange effort, vert récupération, gris repos, violet transition, bleu-vert récupération finale.
  - Reprise après fermeture brutale : « Reprendre la séance interrompue ? » au lancement.
  - Écran allumé (Wake Lock, réacquis au retour et au toucher), sons PROVISOIRES (bips synthétisés, un seul AudioContext ; vrais réglages en phase 4).
  - React ne redessine l'écran de séance qu'une fois par seconde (tablettes lentes).
- Phase 3 :
  - Les 6 cartes de l'accueil sont actives.
  - Tabata : effort, récupération, répétitions, séries, récupération entre séries, préparation (exemple 20/10 × 8 × 3).
  - Fractionné : « Un cycle répété » (1 à 15 fois) ou « Cycles différents » (1 à 15 cycles) ; séquences avec nom, type (effort, récupération, repos, transition), durée, récupération après, couleur ; ajouter, dupliquer, monter, descendre, supprimer (séquences et cycles) ; pause entre cycles, récupération finale facultative. Exemple du cahier des charges proposé.
  - HIIT / Circuit : ateliers nommés, durée commune ou propre à chaque atelier, récupération entre ateliers, tours, pause entre tours (exemple gainage / squats / burpees / corde).
  - Enchaînement libre : étapes de 5 types (effort, récupération, repos, transition, atelier), nom, durée, couleur, passages.
  - Saisie des durées : − / + (5 s, puis 15 s après 1 min, 30 s après 5 min) ou saisie directe (« 1:30 », « 130 », « 90 »).
  - Suppression rattrapable (bandeau « Annuler » 8 s) ; « Revenir à l'exemple » confirmé.
  - Aperçu du déroulé : chaque phase avec heure de début, type, nom et durée, regroupée par cycle ; durée totale, temps d'effort, heure de fin estimée.
  - Réglages de chaque éditeur gardés d'une fois sur l'autre (brouillon vérifié au démarrage : une sauvegarde abîmée ramène l'exemple au lieu de bloquer l'appli).
  - Pas de menu déroulant natif (peu fiable dans la WebView des tablettes) : boutons de choix et pastilles de couleur.
- Phase 4 (docs/SONS.md) :
  - 15 sons synthétisés (bips, double / triple bip, sifflets, gong, cloche, buzzer, sirène, notes montantes / descendantes, fanfare).
  - Sons programmés à l'avance sur l'horloge audio (à l'instant exact même si l'écran rame), annulés à la pause / Suivant / Recommencer, jamais joués deux fois.
  - 8 événements du cahier des charges, chacun activable, avec son au choix, nombre de fois et bouton Tester ; un seul son par instant (ordre de priorité documenté).
  - Profils Gymnase / Extérieur / Silencieux, modifiables, rétablissables ; volume ; nombre de dernières secondes ; durée des bips ; avance Bluetooth.
  - Annonces vocales : 12 phrases enregistrées par Nathalie et installées le 30/11/2026 (public/voix, docs/VOIX.md), « trois, deux, un » puis le bip en fin de préparation (sans « Go » depuis le 30/11/2026), « Dernière série », « Fin de séance ». Voix de synthèse de secours sur ordinateur.
  - Éditeurs : bouton « Sons » sur chaque séquence / atelier / étape (son de début, son de fin, annonce).
  - Pendant la séance, le bouton de son affiche « Son : actif » ou « Son : inactif » (30/11/2026).
- Phase 5 (docs/PROGRAMMES.md) :
  - Bandeau « Enregistrer » dans les 5 éditeurs (nom + catégorie), état « Modifications non enregistrées », « Enregistrer une copie ».
  - Mes programmes : Démarrer, Modifier, favoris, Aperçu, Renommer, Dupliquer, Exporter, Supprimer (confirmé), filtres par catégorie.
  - Bibliothèque : 14 programmes types (athlétisme, Laser Run, Tabata, circuits, musculation, étirements).
  - Export / import JSON entre tablettes : fichier daté avec l'heure, résumé avant import, jamais d'écrasement.
  - Rangement : IndexedDB + copie de secours localStorage (la plus récente gagne au démarrage) ; programmes abîmés écartés mais gardés.
  - Annonces vocales : volume perçu identique pour les 12 phrases (30/11/2026), nouveau « go ».
- Phase 6 (docs/HORS-CONNEXION.md) :
  - Installable (manifeste, icône « maskable », bouton « Installer l'application »).
  - Entièrement utilisable hors connexion ; état affiché sur l'accueil, réparation si le cache a été vidé.
  - Mise à jour proposée, jamais imposée, bloquée pendant une séance ; programmes et réglages conservés.
  - Service worker maison (pas de dépendance PWA). 132 tests unitaires, 24 parcours e2e + 7 parcours hors connexion.
- Tests phase 5 : 125 tests unitaires + 24 parcours e2e (dont transfert entre deux « tablettes » simulées et base IndexedDB vidée puis restaurée).
- Tests : 103 tests unitaires (dont 25 sur la planification des sons) + 17 parcours e2e. Phase 3 : 78 tests unitaires (dont les exemples du cahier des charges, la saisie des durées, le contrôle des brouillons) + 17 parcours automatisés dans Chromium. Phase 2 : 64 tests unitaires + 8 parcours automatisés dans Chromium (`npm run e2e`) : accueil, thème, chronomètre, minuteur jusqu'à la fin, fond coloré par phase / pause / suivant / plein écran / arrêt, reprise après rechargement, tablette 1920×1200 et smartphone portrait, aucune erreur JavaScript.

## En cours
- Rien (attente de validation de la phase 6).

## Problèmes connus
- Pas encore testé sur une tablette Lenovo P22T réelle (à faire, idéalement dès maintenant via la version web).
- Version exacte de la WebView des tablettes inconnue (D1, non bloquant : cible Chrome 83).
- Les autres applis de apps.outils-eps.fr effacent le cache d'EPS TIMER quand elles se mettent à jour (docs/HORS-CONNEXION.md).
- Voir FIXME.md.

## Dernière étape validée
Phase 2 validée le 24/11/2026 (après retouches : boutons de séance agrandis, « Affichage élèves » renommé « Plein écran »). Phase 3 validée le 25/11/2026. Phase 4 validée le 30/11/2026. Phase 5 validée le 30/11/2026. Phase 6 livrée le 30/11/2026, en attente de validation (essai en mode avion).
