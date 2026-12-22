# Suivi de l'audit EPS TIMER

Audit réalisé sur la version 0.31 (quatre volets : chrono et verrouillage, hors réseau, interface, cohérence des fonctions). Suivi à jour à la version 0.35, le 22/12/2026.

**Reprendre dans une nouvelle session :** « Lis docs/AUDIT-SUIVI.md et fais le lot B. » Mettre ce fichier à jour après chaque correction.

## Où on en est

✅ Fait : 10 · 🟡 En partie : 4 · ⬜ À faire : 59 (dont 6 nouvelles fonctions)

| Lot | Contenu | État |
|---|---|---|
| A | 3, 6, 10, 11, 12, 13, 19, 27, 28 | Fait (0.32) |
| B | 1, 2, 4, 5, 7, 8, 18 : fiabilité du chrono et du son | **Prochain** |
| C | 9, 14, 15, 16, 17, 55 : écran de séance | 9 fait, 17 en partie |
| D | 20 à 26 : hors réseau et données | À faire |
| E | Protocoles (après réponses), cohérence et confort | À faire |
| F | Nouvelles fonctions, en commençant par F1 | À faire |

**Intérêt** : ★ à ★★★★★. **Effort** : S, M, L. **Preuve** (au moment de l'audit) : V = reproduit dans Chromium, C = lu dans le code, A = à confirmer sur appareil. Les numéros de version après 0.31 peuvent avoir déplacé les lignes citées.

## Demandes faites après l'audit

- ✅ Fait (0.33) : vitesse de départ au choix (8 à 10 km/h) sur VAMEVAL, Luc Léger, Léger-Boucher.
- ✅ Fait (0.33) : temps total écoulé pendant les tests à paliers ; textes des bandes-son simplifiés.
- ✅ Fait (0.34 et 0.35) : réglage du départ mentionné dans le principe du VAMEVAL ; échauffement préalable à partir de 9 km/h.

## Questions en attente de réponse

- Léger-Boucher : note-t-on le dernier palier **atteint** ou **validé** (point 32) ?
- Faut-il préciser le réglage de la vitesse de départ dans le principe de Luc Léger et Léger-Boucher aussi ?

## Repères techniques pour le lot B

| N° | Où regarder | Piste |
|---|---|---|
| 1 | `src/engine/clock.ts`, `src/session/sessionController.ts` (`onVisibility`, `armTimer`), `src/engine/stopwatch.ts` | Comparer `Date.now()` et `performance.now()` au retour de veille, recaler avant `save()` ; tests avec une horloge monotone figée |
| 2 | `src/ui/screens/StopwatchScreen.tsx` (instance en mémoire), `VmaScreens.tsx` (chrono distance), `HomeScreen.tsx` / `OfflinePanel.tsx` | Sauvegarder à chaque commande et sur `pagehide` ; bloquer « Mettre à jour » si le chrono n'est pas à zéro |
| 4 | `src/audio/trackPlayer.ts` | Un élément audio par fichier, à débloquer dans le toucher « Démarrer » |
| 5 | `src/audio/trackPlayer.ts` (`load`, relance à chaque image) | Attendre que la bande soit prête, message visible en cas d'échec, espacer les essais |
| 7 | `src/audio/player.ts` (`unlockAudio` ne traite que `suspended`), `src/audio/cueScheduler.ts` | Relancer aussi l'état `interrupted` ; annuler les bips en retard |
| 8 | `src/ui/launch.ts`, `src/ui/screens/TimerScreen.tsx`, `src/ui/router.ts` | Une seule fonction de lancement avec confirmation ; bandeau « Séance en cours » |
| 18 | `src/platform/wakeLock.ts` | Redemander après libération ; signaler le refus |

## Priorité 1 : à corriger avant de vous fier à l'application en cours

| N° | Amélioration | Intérêt | Effort | Preuve | Suivi | Note |
|---|---|---|---|---|---|---|
| 1 | **Temps perdu écran verrouillé** : recaler chrono et séances sur l'heure réelle au retour de veille. Une veille simulée de 60 s est entièrement perdue. | ★★★★★ | M | V (simulé), A | ⬜ À faire |  |
| 2 | **Chronomètre** : sauvegarder temps et tours. Ils sont perdus au rechargement ou avec « Mettre à jour ». | ★★★★★ | M | V | ⬜ À faire |  |
| 3 | **Tests VMA** : masquer ou confirmer « Suivant » et « Recommencer ». Un appui accidentel fausse le test de toute la classe. Ignorer aussi les doubles appuis dans les autres séances. | ★★★★★ | S | V | ✅ Fait | 0.32 ; 0.33 : plus de « Suivant » sur les tests à paliers |
| 4 | **VAMEVAL avec consigne** : débloquer la 2e bande au moment de « Démarrer ». Elle risque d'être muette sur iPhone et iPad. | ★★★★★ | M | V (mode strict), A | 🟡 En partie | Essai OK sur iPhone (bips après la consigne) ; code inchangé, iPad à vérifier |
| 5 | **Test sans son** : vérifier que la bande est chargée avant le départ, sinon afficher un message. Aujourd'hui le chrono part en silence. | ★★★★★ | M | V | ⬜ À faire |  |
| 6 | **Son coupé mémorisé** : le signaler avant de lancer un test ou une séance. | ★★★★ | S | V | ✅ Fait | 0.32 |
| 7 | **Son après un appel ou un verrouillage** : relancer l'audio, et supprimer les bips en retard qui ressortent. | ★★★★★ | M | V en partie, A | ⬜ À faire |  |
| 8 | **Séance écrasée** : demander confirmation avant d'en lancer une autre, et ne pas la quitter sans le signaler au retour arrière. | ★★★★★ | M | V | ⬜ À faire |  |
| 9 | **Paysage sur téléphone** : refaire la mise en page de séance. Le chrono recouvre « Son », « Plein écran » et « +1 tour ». | ★★★★★ | M | V | ✅ Fait | 0.33, validé sur iPhone |
| 10 | **Minuteur d'une heure ou plus** : réduire les chiffres, qui sortent de l'écran, y compris sur tablette. | ★★★★ | S | V | ✅ Fait | 0.32 |
| 11 | **Faux tour au « Stop »** : il devient le « Meilleur tour » et part dans le CSV. | ★★★★ | S | V | ✅ Fait | 0.32 : « Reste » |
| 12 | **« Réinitialiser » et « Stop » au chronomètre** : confirmer la remise à zéro en marche, permettre d'annuler l'arrêt. | ★★★★ | S | V | ✅ Fait | 0.32 : « Annuler le stop » 10 s |
| 13 | **Score AMRAP** : le remettre à zéro au redémarrage, pouvoir le corriger à la fin, le conserver au rechargement. | ★★★★ | S | V | ✅ Fait | 0.32 |

## Priorité 2 : fiabilité hors réseau, données et lisibilité

| N° | Amélioration | Intérêt | Effort | Preuve | Suivi | Note |
|---|---|---|---|---|---|---|
| 14 | **Contrastes en plein soleil** : assombrir orange, vert, bleu-vert et rouge (blanc sur orange 3,7 et sur vert 3,45, pour 4,5 requis en petit texte). | ★★★★★ | S/M | V | ⬜ À faire |  |
| 15 | **Effort ou récupération** : ajouter le mot en grand et un écart de luminosité. Pour un daltonien, les deux fonds se ressemblent. | ★★★★★ | M | V (simulé) | ⬜ À faire |  |
| 16 | **Lisibilité à 15 m sur téléphone** : sous 1 min, afficher les secondes seules en très grand ; agrandir les infos secondaires. | ★★★★ | M | V, A | ⬜ À faire |  |
| 17 | **Chevauchements** sur petit écran et tablette quand il y a une consigne ou un compteur (à traiter avec le n° 9). | ★★★★ | M | V | 🟡 En partie | 0.33 : paysage et AMRAP revus ; autres formats à recontrôler |
| 18 | **Écran qui s'éteint** : redemander le maintien allumé, et avertir quand il est refusé. | ★★★★ | S | V (simulé) | ⬜ À faire |  |
| 19 | **Voix muettes après « Reprendre la séance »**. | ★★★★ | S | V | ✅ Fait | 0.32 |
| 20 | **Enregistrement trop rapide au démarrage** : il peut effacer tous les anciens programmes (fenêtre très courte). | ★★★★ | S | V (base ralentie) | ⬜ À faire |  |
| 21 | **Deux onglets ouverts** : un enregistrement efface celui de l'autre. | ★★★ | M | V | ⬜ À faire |  |
| 22 | **Écran blanc après une mise à jour** si le serveur livre une page périmée. Rare, mais bloquant. | ★★★★ | S | V | ⬜ À faire |  |
| 23 | **« Prête hors connexion » affiché alors qu'un fichier manque**. | ★★★★ | S | V | ⬜ À faire |  |
| 24 | **iPhone et iPad** : expliquer d'ouvrir une première fois l'icône installée en Wi-Fi. | ★★★★ | S | A | ⬜ À faire |  |
| 25 | **iPhone et iPad non installés** : prévenir que les données peuvent être effacées après 7 jours, rappeler d'exporter. | ★★★ | S/M | C, A | ⬜ À faire |  |
| 26 | **Mises à jour de 33 Mo** : ne télécharger que les fichiers modifiés et afficher la progression. | ★★★★ | M | V | ⬜ À faire |  |
| 27 | **Fenêtres coupées en paysage** : ajouter le défilement (« Supprimer » et « Fermer » inaccessibles). | ★★★★ | S | V | ✅ Fait | 0.32 |
| 28 | **Barre d'espace ou télécommande** : ne plus agir derrière la fenêtre « Arrêter ? », ignorer la touche maintenue. | ★★★ | S | V | ✅ Fait | 0.32 |
| 29 | **Bips écran verrouillé** : d'abord un message « gardez l'écran allumé », puis une solution avec la future APK. | ★★★★ | S puis L | V (simulé), A | ⬜ À faire |  |
| 30 | **iPhone en mode silencieux** : bips probablement muets ; ajouter un bouton « Tester le son ». | ★★★★ | S | A | ⬜ À faire |  |
| 31 | **Tests avant publication** : lancer les tests de bout en bout avant de publier. | ★★★ | S/M | C | ⬜ À faire |  |

## Priorité 3 : cohérence, protocoles et confort

### Protocoles : votre avis d'enseignante est nécessaire

Les points 33 à 36 s'appuient sur des extraits de recherche ou des connaissances non revérifiées dans les articles d'origine.

| N° | Amélioration | Intérêt | Effort | Suivi | Note |
|---|---|---|---|---|---|
| 32 | **Léger-Boucher** : « dernier palier atteint » ou « validé » ? « Atteint » donne 1 km/h de plus. | ★★★★★ | S | ⬜ À faire |  |
| 33 | **Luc Léger** : l'application part à 8 km/h (comme votre tableur) ; la version 1988 partirait à 8,5. À vérifier pour vos barèmes. | ★★★★ | S/M | ⬜ À faire |  |
| 34 | **Vitesse navette présentée comme VMA** : préciser qu'elle diffère de la VMA sur piste. Même réserve pour la VIFT et le test de 5 min réutilisés comme VMA. | ★★★★ | S | ⬜ À faire |  |
| 35 | **VAMEVAL** : préciser la numérotation des paliers sur la fiche. | ★★★ | S | ⬜ À faire |  |
| 36 | **30-15 IFT** : vérifier s'il manque le repère à 20 m dans la bande-son. | ★★★ | M | ⬜ À faire |  |

### Cohérence des fonctions

| N° | Amélioration | Intérêt | Effort | Suivi | Note |
|---|---|---|---|---|---|
| 37 | Saisie de durée : afficher l'interprétation (« 120 » donne aujourd'hui 1 min 20). | ★★★★ | S | ⬜ À faire |  |
| 38 | Calculateur VMA : refuser les valeurs impossibles (0,0 km/h, 638 749 km/h). | ★★★ | S | ⬜ À faire |  |
| 39 | Calculateur 36/24 : bouton « Élève suivant » et alerte sur une distance à 0. | ★★★★ | S | ⬜ À faire |  |
| 40 | « Distance à x % » : un double appui bloque le chrono. | ★★★ | S | ⬜ À faire |  |
| 41 | Temps de ce chrono et du chronomètre : même sauvegarde que le n° 2. | ★★★ | S | ⬜ À faire |  |
| 42 | EMOM et rotations : un nom laissé vide (minute de repos) décale la suite. | ★★★★ | S | ⬜ À faire |  |
| 43 | « Séance en cours » affiché alors qu'elle est terminée. | ★★★ | S | ⬜ À faire |  |
| 44 | « Retour » ramène à l'accueil au lieu de la rubrique (HIIT, séquence tactique). | ★★★ | S | ⬜ À faire |  |
| 45 | « Modifier » dans l'aperçu ne modifie pas toujours. | ★★ | S | ⬜ À faire |  |
| 46 | Un seul nom par outil et par action (Minuteur / Compte à rebours, Stop / Arrêter, Copier / Dupliquer). | ★★★ | S | ⬜ À faire |  |
| 47 | « Recommencer la série » là où il n'y a pas de série. | ★★ | S | 🟡 En partie | 0.33 : bouton retiré des tests à paliers |
| 48 | Choisir : « vous » pour l'enseignant, « tu » pour les consignes aux élèves. | ★★ | S | ⬜ À faire |  |
| 49 | Deux « Cooper 12 min » différents (Bibliothèque et Tests). | ★★★ | S | ⬜ À faire |  |
| 50 | Doublons au double appui sur « Copier » ; alerte sur un nom déjà pris. | ★★ | S | ⬜ À faire |  |
| 51 | « Revenir à l'exemple » en séance collective remet tout à zéro. | ★★ | S | ⬜ À faire |  |
| 52 | Minuteur : l'aligner sur les autres modes (aperçu, remise à zéro, limite raisonnable). | ★★ | M | ⬜ À faire |  |
| 53 | Aide : ajouter chronomètre, tests VMA et calculateur. | ★★★ | S | ⬜ À faire |  |
| 54 | CSV : ajouter date, activité et nom ; corriger le README (APK pas encore faite). | ★★★ | S/M | ⬜ À faire |  |

### Affichage et accessibilité

| N° | Amélioration | Intérêt | Effort | Suivi | Note |
|---|---|---|---|---|---|
| 55 | État « Pause » bien visible de loin. | ★★★★ | S | ⬜ À faire |  |
| 56 | Chronomètre en petit écran : débordements, et boutons en grille 2 × 2 avec « Tour » très grand. | ★★★★ | S | ⬜ À faire |  |
| 57 | Textes trop petits (10 à 12 px) dans les réglages sonores et sur les boutons de séance. | ★★★ | S | ⬜ À faire |  |
| 58 | Mots coupés (« RECOMMENC/ER ») et texte agrandi qui déborde. | ★★★ | S/M | ⬜ À faire |  |
| 59 | Tableau d'allures VMA : éviter les retours à la ligne sur téléphone. | ★★★ | S | ⬜ À faire |  |
| 60 | Écran de fin : « Terminé » lisible de loin, boutons inutiles retirés. | ★★ | S | ⬜ À faire |  |
| 61 | Clavier et lecteurs d'écran : focus dans les fenêtres, annonce des phases. | ★★ | M | ⬜ À faire |  |
| 62 | Appareils trop anciens ou plantage : afficher un message au lieu d'une page blanche. | ★★★ | S | ⬜ À faire |  |
| 63 | Détails d'installation et d'écran : encoches iPhone, manifeste, survol persistant, animations réduites, adresse inconnue hors réseau. | ★★ | S | 🟡 En partie | 0.33 : ouverture sans barre d’adresse depuis l’icône |
| 64 | Recherche de mise à jour : afficher « téléchargement » ou « échec ». | ★★ | S | ⬜ À faire |  |
| 65 | Commandes depuis l'écran verrouillé ou un casque Bluetooth. | ★★ | S | ⬜ À faire |  |
| 66 | Reprise d'une séance : indiquer le temps restant réel et proposer « en pause ». | ★★★ | S | ⬜ À faire |  |
| 67 | Vérifier que les autres applications du même site ne vident pas le cache d'EPS TIMER. | ★★★ | S par appli | ⬜ À faire |  |

## Priorité 4 : nouvelles fonctions pour observer et noter plus vite

| N° | Fonction | Intérêt | Effort | Suivi | Note |
|---|---|---|---|---|---|
| F1 | **Listes de classe** enregistrées sur l'appareil (prénoms ou numéros, import CSV). | ★★★★★ | M/L | ⬜ À faire |  |
| F2 | **Tests à paliers en direct** : toucher l'élève qui s'arrête enregistre son palier et sa VMA. | ★★★★★ | L | ⬜ À faire |  |
| F3 | **Chrono multi-élèves** : un appui par arrivée, classement, export. | ★★★★★ | L | ⬜ À faire |  |
| F4 | **Barème personnalisable** : performance vers note, avec export. | ★★★★★ | M/L | ⬜ À faire |  |
| F5 | **Tableau VMA de classe** : groupes d'allure et distances cibles. | ★★★★ | M | ⬜ À faire |  |
| F6 | **Compteurs multiples** : AMRAP par équipe, plots du 36/24 par coureur. | ★★★★ | M | ⬜ À faire |  |

Ces fonctions impliquent de garder des données d'élèves, ce que l'application ne fait pas aujourd'hui. Des numéros ou des prénoms seuls, conservés sur l'appareil, limitent le risque ; vérifiez les règles de votre établissement (RGPD).

## Essais à faire sur vos appareils

1. Chrono lancé, écran verrouillé 10 min, **appareil débranché**, comparé à une montre.
2. Appel reçu pendant un Tabata.
3. VAMEVAL avec consigne sur iPad ou iPhone, en entier jusqu'aux premiers bips.
4. iPhone en mode silencieux.
5. Icône installée, ouverte une première fois en Wi-Fi, puis en mode avion.
6. Tabata puis VAMEVAL, écran verrouillé, sur l'enceinte Bluetooth.

Faits le 22/12/2026 sur iPhone : installation sur l'écran d'accueil, VAMEVAL à 10 km/h, bips après la consigne, paysage.
