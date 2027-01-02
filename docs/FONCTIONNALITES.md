# Fonctionnalités d’EPS TIMER (version 0.84)

Liste établie d’après le code le 02/01/2027. À tenir à jour avec les aides (`src/ui/aides.ts` pour les boutons « ? », `src/ui/components/HelpModal.tsx` pour l’aide générale).

## Accueil et navigation
- Quatre rubriques : Chronométrer, Programmer, Tester, Calculer.
- Roue crantée : Mes programmes, Bibliothèque, Réglages sonores, Aide, mode clair ou sombre, installation (si l’appareil la propose), recherche de mise à jour.
- Bouton « ? » sur chaque écran (en séance : seulement en pause).
- Rappel « Séance en cours » quand on quitte l’écran de séance ; confirmation avant de la remplacer.

## Chronométrer
- **Chronomètre** : démarrer, pause, reprendre, tours, dernier et meilleur tour, Stop (annulable 10 s), réinitialiser, effacer les tours, plein écran, export Excel ou CSV avec activité et nom.
- **Chrono par coureur** : 1 à 36 cases, départ tous ensemble ou un par un, arrivée au toucher, annulation et correction, Terminer, classement, export Excel ou CSV, prénoms saisis ou importés.
- **Minuteur** : durée jusqu’à 6 h, décompte, bips de fin, répétitions avec repos.
- **Séance collective** : temps de match ou de situation, périodes, pauses, temps morts d’équipe et technique, rotations, rôles qui s’inversent, décompte et bips.
- **Séquence de travail tactique** : ouvre l’enchaînement libre.

## Programmer
- **Fractionné** : une série répétée ou des séries différentes, répétitions, intensités, pourcentage de VMA (facultatif, affiché pendant l’effort), effort en temps ou en distance (durée calée sur la VMA la plus lente de la classe), écran « VMA de la classe » (reprise d’un test ou choix à la main, 16 VMA au plus, qui est à quelle VMA), récupérations, pause entre séries, récupération finale.
- **Pyramidal** : montant, descendant ou les deux, base, ajout par palier, sommet joué deux fois, récupération fixe, égale à l’effort ou en pourcentage, plusieurs pyramides.
- **HIIT / circuit** : ateliers nommés, durée commune ou propre, récupérations, tours, récupération finale.
- **Tabata** : effort, récupération, répétitions, séries, récupération entre séries.
- **EMOM** : intervalle réglable, temps de travail, exercices qui tournent.
- **AMRAP** : blocs, consigne affichée, compteur « +1 tour », scores corrigeables à la fin.
- **Enchaînement libre** : étapes (effort, récupération, repos, transition, atelier), passages.

### Commun aux éditeurs
- Durées : − / + avec pas de 1, 5 ou 15 s, appui long, saisie directe.
- Cartes : monter, descendre, dupliquer, supprimer (rattrapable), couleur, sons et annonce (Fractionné, HIIT, Enchaînement libre).
- Temps restant ou écoulé pendant l’effort (HIIT, Tabata, EMOM, AMRAP, Pyramidal).
- Enregistrer, enregistrer une copie, « Revenir à l’exemple » ou « Tout effacer ».
- Durée totale, aperçu du déroulé (avec l’heure de fin), Démarrer.

## Pendant la séance
- Fractionné par VMA : une case par VMA de la classe (distance, ou temps à réaliser avec « ✓ » une fois atteint), nombre de coureurs et prénoms ; valeurs de l’effort suivant pendant la préparation et les récupérations.
- Fond de la couleur de la phase, grand temps, phase suivante, progression.
- Pause, Reprendre, Suivant, Recommencer, Arrêter ; son actif ou non ; plein écran.
- Écran maintenu allumé quand l’appareil le permet.
- Reprise après fermeture de l’appli (avec rattrapage du temps) et des scores AMRAP non validés.
- Clavier : espace (pause), flèche droite (suivant), Échap (quitter le plein écran).

## Tester
- **VMA** : VAMEVAL, Léger-Boucher, Luc Léger, demi-Cooper, Cooper, test de 5 min.
- **VMI / VIFT** : 36/24 (Pradet), Gacon 45-15, 30-15 IFT.
- Fiche par test (principe, déroulement, animation agrandissable, résultat, avantages, inconvénients, matériel) ; tableaux des paliers (Gacon, 30-15 IFT).
- Bande-son (le 36/24 utilise les bips de l’appli), consigne parlée facultative (sauf 36/24).
- Vitesse de départ au choix : VAMEVAL, Luc Léger, Léger-Boucher, 30-15 IFT.
- Suivi en direct de 1 à 18 coureurs : VAMEVAL, Luc Léger, Léger-Boucher, Gacon, 30-15 IFT.
- Saisie des résultats de 1 à 36 coureurs : Cooper, demi-Cooper, 5 min (tours comptés au toucher en option), 36/24 (plots).
- Allures de toute la série (séries en VMA), export Excel ou CSV des résultats et des allures.

## Calculer
- Calculateur simple (vitesse, temps, distance, allure au km).
- Calculer la VMA (test passé ou VMA connue), tableau des allures par zone.
- Calculer la VMI / VIFT (36/24, Gacon, 30-15 IFT ou VMI connue).
- Calculateur 36/24 (10 distances ou total, coefficients, coureur suivant).
- Distance à x % de la VMA (temps visé, chrono, écart).
- Temps à x % de la VMA (distance à parcourir, séance chronométrée, écart).

## Programmes
- Mes programmes : démarrer, modifier, favori, filtrer, aperçu, renommer, dupliquer, supprimer, exporter, importer sans écraser.
- Bibliothèque : programmes types (démarrer, modifier, ajouter).

## Sons
- Profils Gymnase et Extérieur, modifiables et rétablissables.
- Bips des dernières secondes, durée du bip, avance pour enceinte Bluetooth.
- Annonces vocales, « trois, deux, un ».
- Huit événements : activation, son, nombre de fois, test.

## Application
- Installable, utilisable hors connexion, mise à jour proposée et jamais imposée (bloquée pendant une séance ou un chrono).
- Données sur l’appareil uniquement.
- APK Android : pas encore faite (phase 7).
