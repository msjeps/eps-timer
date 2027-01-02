# Plan : séance par groupes de VMA

Proposé le 02/01/2027. **Rien n’est codé.** À valider avant de commencer.

## But
Pendant un fractionné, l’écran affiche en grand la distance à parcourir pour **chaque VMA présente dans la classe**. Les élèves cherchent leur VMA et lisent leur distance.

Cas réel visé : 36 élèves, **10 à 12 VMA différentes**, le plus souvent entre 9 et 15 km/h, parfois un seul élève à 8,5 km/h.

Exemple, effort de 30 s à 100 % de la VMA :

| VMA (km/h) | 8,5 | 9 | 9,5 | 10 | 10,5 | 11 | 11,5 | 12 | 13 | 13,5 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Distance (m) | 71 | 75 | 79 | 83 | 88 | 92 | 96 | 100 | 108 | 113 | 117 | 125 |

Il n’y a donc **pas de groupes à composer** : une case par VMA.

## Deux sortes de fractionné
| | Effort en **temps** (30 s) | Effort en **distance** (100 m) |
|---|---|---|
| En grand dans les cases | la distance à parcourir | le temps à réaliser |
| Chrono en haut | décompte | chrono qui monte, à comparer à son temps |
| Fin de l’effort | au bout des 30 s | au temps de la VMA la plus lente |

Exemple, 100 m à 100 % de la VMA : 8,5 km/h → 42 s ; 10 km/h → 36 s ; 12 km/h → 30 s ; 15 km/h → 24 s.

En distance, la case d’une VMA change d’aspect quand son temps est atteint : les élèves voient s’ils sont en avance ou en retard. La récupération, la même pour tous, commence après la VMA la plus lente ; les plus rapides récupèrent donc un peu plus.

## Ce que vous feriez
1. **Régler la séance** : dans « Fractionné », chaque effort est en temps (comme aujourd’hui) ou en distance, avec un réglage facultatif « % de la VMA ». Il est obligatoire en distance. Sans lui, rien ne change.
2. **Indiquer les VMA de la classe**, sur un écran ouvert depuis le fractionné :
   - reprendre les résultats d’un test déjà fait sur l’appareil : l’appli liste les VMA et le nombre d’élèves à chacune ;
   - ou toucher directement les VMA présentes, de 7 à 20 km/h par 0,5.
3. **Avant le départ** : la liste « qui est à quelle VMA », avec les prénoms.
4. **Pendant l’effort** : le chrono en haut, et sous lui une grille de cases (4 colonnes sur tablette en paysage, 2 en portrait ou sur téléphone) avec la VMA, la distance ou le temps en grand, le nombre d’élèves et les prénoms en petit.
5. **Pendant la récupération** : les valeurs de l’effort suivant s’affichent déjà, pour que les élèves se placent.

## Règles de calcul proposées
- Distance = VMA × pourcentage × durée de l’effort.
- Chaque VMA est arrondie au 0,5 km/h le plus proche.
- Temps à réaliser = distance ÷ (VMA × pourcentage), arrondi à la seconde (au dixième sous 60 m).
- Distance arrondie au mètre. Un arrondi à 5 m donnerait la même distance à des VMA voisines (10,5 et 11 km/h : 90 m).
- Seuls les résultats exprimés en **VMA** sont repris. Les VMI (Gacon) et VIFT (30-15) ne sont pas mélangés : un même pourcentage n’y a pas le même sens.
- Un résultat de Luc Léger reste signalé « VMA estimée ».

## Données
- Les efforts en distance demandent les VMA de la classe avant de démarrer. La durée totale n’est connue qu’à ce moment-là.
- Les prénoms et les VMA restent sur l’appareil, comme les résultats des tests.
- Ils ne sont **pas** enregistrés dans le programme : un programme exporté ou partagé ne contient que les pourcentages.

## Ce que ce plan ne fait pas (pour l’instant)
- Pas de départ « toutes les x secondes » en distance (possible ensuite).
- Pas de cases par VMA en Pyramidal, HIIT ou Enchaînement libre (Pyramidal serait le suivant le plus utile).
- Pas de suivi de qui a réussi sa distance.
- Pas de couleur par case : 12 couleurs ne se distinguent pas. Le repère est la VMA.
- Pas plus de 16 VMA à la fois.

## Étapes (validation entre chaque)
1. **Calculs et réglage, en temps** : le « % de la VMA » dans le fractionné, le calcul des distances et ses tests. Vérifier qu’un programme existant, ou importé, ne change pas.
2. **Effort en distance** : le réglage, le calcul des temps, la durée de l’effort selon la classe.
3. **Écran des VMA de la classe** : reprise d’un test ou choix à la main.
4. **Écran de séance** : la grille de cases (essayée d’abord avec 12 et 16 VMA et 36 prénoms), en portrait et paysage.
5. **Aides et essai** : aides, liste des fonctionnalités, puis essai sur tablette et sur le stade.

## Décisions
- Prénoms affichés avant et pendant la course.
- Nombre d’élèves en petit sur chaque case.
- Fractionné en temps et en distance.
- En distance, la récupération commence quand la VMA la plus lente a fini.
- Distances ou temps en grand dans les cases (à confirmer à l’écran, étape 4).

## Avancement
- Étapes 1 à 4 faites (0.81 à 0.84). Prénoms masqués sur téléphone et sur écran de moins de 600 px de haut ; « Ensuite » masqué quand la grille est là. Le Test de 5 min (vitesse moyenne) n’est pas repris.
- La VMA la plus lente vient des VMA de la classe ; sans classe, elle se règle dans le fractionné (8,5 km/h au départ).

## Risques à garder en tête
- **Lisibilité** : avec 12 cases, les chiffres sont bien plus petits que le temps actuel. Lisibles à quelques mètres sur tablette, sans doute pas à 15 m. À vérifier à l’étape 3, avant d’aller plus loin.
- **Prénoms** : jusqu’à 7 ou plus dans une même case, en petits caractères. Lisibles de près seulement.
- **Terrain** : deux VMA voisines ne sont séparées que de 4 m environ sur 30 s. Il faut des plots ou une piste graduée.
