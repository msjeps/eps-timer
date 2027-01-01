# Sons et annonces — fonctionnement

Code : `src/audio/` (`sounds.ts` bibliothèque, `settings.ts` profils, `cues.ts` planification pure,
`cueScheduler.ts` programmation, `player.ts` lecture, `clips.ts` phrases).

## Principe : programmer à l'avance
Le moteur connaît l'échéance de la phase en cours. Jusqu'à 1,5 s à l'avance, le programmateur
place chaque bip et chaque annonce **sur l'horloge audio** : ils tombent à l'instant exact même si
l'écran rame. Pause, « Suivant », « Recommencer la série », arrêt : les sons prévus et pas encore
joués sont annulés. Chaque signal a une clé (phase + échéance) : il n'est jamais joué deux fois.
Les changements de phase non prévus (départ, Suivant…) sonnent tout de suite.
Un signal en retard de plus de 300 ms (retour d'arrière-plan) est ignoré : pas de rafale de vieux bips.

## Les 8 événements (réglables par profil)
| Événement | Quand |
|---|---|
| Décompte de préparation | dernières secondes de la préparation |
| Dernières secondes | dernières secondes des autres phases |
| Début de l'effort | effort, atelier |
| Début de récupération | récupération, repos, transition, récupération finale |
| Fin d'une séquence | fin d'un effort (si aucun autre son à cet instant) |
| Fin d'un cycle | fin du dernier effort d'un cycle / d'une série / d'un tour |
| Début d'une nouvelle série | entrée dans le cycle 2, 3… |
| Fin de programme | fin de la séance |

**Un seul son par instant**, par priorité : fin de programme > nouvelle série > fin de cycle >
son de début choisi pour l'étape > son de fin choisi pour l'étape > début d'effort / de récupération >
fin de séquence. L'annonce vocale suit le son.

## Exceptions
- **Séance collective** : aucune annonce vocale, des bips seulement (`Timeline.noVoice`, depuis la 0.17).
- **Minuteur** : pas d'annonce « Fin de séance », le signal de fin suffit (depuis la 0.19).

## Réglages
Profil (Gymnase, Extérieur / stade — modifiables et rétablissables ; le volume est celui de l'appareil), nombre de dernières secondes (0-10 ; le minuteur garde son
propre réglage), durée des bips, avance Bluetooth (0 à 0,5 s, pas de 0,1 s), voix oui/non, « trois, deux, un » (suivi du bip de départ, sans « Go » depuis le 30/11/2026)
oui/non, et pour chaque événement : oui/non, son, nombre de fois (1-3), bouton Tester.

## Limites
- Le son n'est autorisé qu'après un premier toucher (bouton Démarrer).
- Appli en arrière-plan / écran éteint : le temps reste exact, les sons ne sont pas garantis.
- Voix de synthèse : seulement sur les appareils qui ont une voix française hors connexion ; jamais dans la WebView Android. D'où les clips enregistrés (docs/VOIX.md).

## Bandes-son et interruptions (0.36)
- Les bandes sont débloquées dans le toucher « Démarrer » (iPhone, iPad) et le chronomètre ne part qu'une fois chargées ; sinon : « Réessayer » ou « Lancer sans son ».
- Après un appel, un verrouillage ou une veille : le son est relancé et les signaux en attente sont annulés (aucun bip en retard).

## Le « tic » des tours (0.71)
Hors bibliothèque et hors réglages : un son très bref et aigu (`playTick`, `src/audio/player.ts`) confirme chaque tour compté pendant un Cooper, un demi-Cooper ou un test de 5 min. Il suit le bouton « Son » de l’écran de séance.
