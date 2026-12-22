# Moteur de chronométrage — documentation

Code : `src/engine/` (aucune dépendance à React ni au navigateur). Tests : `src/engine/__tests__/`, `src/programs/__tests__/`.

## 1. Vue d'ensemble

```
Programme (éditeur)  ──compilateur──►  Ligne du temps (Phase[])  ──►  SequenceEngine  ──►  événements + instantané
src/programs/                          src/engine/timeline.ts          sequenceEngine.ts       (audio, interface)
```

- **Compilateurs** (`src/programs/compile.ts`) : `compileTimer`, `compileTabata`, `compileInterval` (cycle répété A ou cycles différents B), `compileHiit`, `compileFreeflow`, et `compileProgram` pour un programme enregistré. Chacun valide d'abord le modèle (`validateX` renvoie des messages en français) et lève `ProgramValidationError` si besoin.
- **SequenceEngine** déroule n'importe quelle ligne du temps.
- **Stopwatch** est le chronomètre du mode 1 (compte vers le haut, tours).
- **Clock** : `systemClock` (réel) ou `FakeClock` (tests).

## 2. Le temps

| Règle | Pourquoi |
|---|---|
| Horloge monotone `performance.now()` | ne recule pas si l'heure de la tablette change |
| On stocke l'**échéance** de la phase (`phaseEndAt`), jamais un compteur | le temps affiché est toujours `échéance − maintenant` |
| Échéance suivante = échéance précédente + durée | aucune dérive, même si l'écran est rafraîchi en retard |
| Le moteur n'a pas de minuterie : `tick()` est appelé de l'extérieur | testable avec une horloge simulée ; l'interface l'appellera à chaque image |
| Un `tick()` tardif rattrape toutes les phases passées, dans l'ordre | interruption, appli en arrière-plan, tablette qui rame |

Affichage (`format.ts`) : compte à rebours arrondi à la seconde **supérieure** (`00:00` = fini), temps écoulé arrondi à l'inférieur.

## 3. États

```
idle ─start()─► preparing ─(fin de la préparation)─► running ─(dernière phase finie)─► completed
                   ▲ │                                  ▲ │
          resume() │ │ pause()                 resume() │ │ pause()
                   │ ▼                                  │ ▼
                  paused (pausedFrom = preparing | running)
stop() : n'importe quel état → idle            start() depuis completed : nouvelle séance
```

`preparing` = la phase en cours est de type `prepare`.

## 4. Commandes

| Commande | Effet | Événements |
|---|---|---|
| `start()` | démarre depuis le début, nouveau `runId` | `started`, (`cycleStart`), `phaseStart` |
| `pause()` | fige le temps restant exact (traite d'abord une échéance atteinte) | `paused` |
| `resume()` | nouvelle échéance = maintenant + reste ; la phase ne redémarre pas | `resumed` (+ `phaseStart` si la phase a été changée pendant la pause) |
| `skip()` | phase suivante. **Seul** le début de la nouvelle phase est signalé : ni fin, ni bips de l'ancienne. Si la phase vient de changer d'elle-même (< 500 ms, `SKIP_GRACE_MS`), l'appui est absorbé : pas de double saut. En pause : change de phase et reste en pause. | `skipped`, (`cycleStart`), `phaseStart` |
| `restartGroup()` | revient à `position.groupStart` (début du cycle / de la série / du tour). Pendant une pause entre cycles : refait le cycle qui vient de finir. | `restarted`, `cycleStart`, `phaseStart` |
| `stop()` | retour à `idle` (la confirmation est à la charge de l'interface) | `stopped` |
| `tick()` | traite les échéances atteintes | `countdown`, `phaseEnd`, `cycleEnd`, `phaseStart`, `cycleStart`, `programEnd` |

**Modification des durées : uniquement avant de lancer la séance** (décision D4). Le moteur reçoit une ligne du temps figée.

## 5. Événements (`events.ts`)

Chaque événement a un `id` unique (`<runId>-<n°>`), `at` (instant théorique) et `lateMs` (retard au moment de l'émission).

| Type | Quand | Usage audio prévu (phase 4) |
|---|---|---|
| `phaseStart` | début de phase (`isLastPhase`) | son de début selon le type ; annonce « Effort », « Récupération »… |
| `countdown` | `secondsLeft` = 3, 2, 1 (réglable par phase, `sounds.countdownFrom`, 3 par défaut) | bips courts des dernières secondes |
| `phaseEnd` | fin naturelle de phase | son de fin de séquence |
| `cycleStart` | entrée dans un nouveau cycle / série / tour (`isLastCycle`) | « Dernière série » |
| `cycleEnd` | fin du dernier effort/récup d'un cycle (avant la pause entre cycles) | son de fin de cycle |
| `programEnd` | fin du programme | « Fin de séance » |
| `started`, `paused`, `resumed`, `skipped`, `restarted`, `stopped` | commandes | retour visuel |

Garanties testées : chaque bip n'est émis qu'une fois par passage dans une phase ; jamais de `phaseStart` en double (pause/reprise, saut, tick répété) ; ordre chronologique conservé lors d'un rattrapage. **Règle pour la couche audio** : ne pas jouer un événement dont `lateMs` dépasse un seuil (≈ 300 ms) — sinon un retour d'arrière-plan déclencherait une rafale de vieux bips.

## 6. Conventions des compilateurs

- Préparation : hors cycle (`cycle = 0`).
- Pauses **entre** cycles / séries / tours : hors cycle (`cycle = 0`), `groupStart` = début du cycle qui vient de finir.
- Une durée de 0 s supprime la phase (ex. récupération à 0).
- Tabata : pas de récupération après le dernier effort d'une série (la pause entre séries la remplace).
- HIIT : pas de récupération après le dernier atelier d'un tour.
- Fractionné A : seul le premier cycle est utilisé, répété N fois (1 à 15).
- Limites (`LIMITS`) : 1 à 15 cycles, phases de 1 s à 60 min, 30 éléments par cycle, minuteur ≤ 23 h 59 min 59 s.

## 7. Reprise après fermeture brutale

`serialize()` produit un petit objet (`PersistedSession`) à sauvegarder à chaque changement de phase, à chaque commande, sur `visibilitychange` et toutes les 15 s (branché en phase 2). `restore()` :
- séance en pause → reprend en pause à l'identique ;
- séance en cours → retire le temps passé appli fermée (heure murale), puis le prochain `tick()` rattrape les phases écoulées ; les bips dont l'heure est passée ne sont pas rejoués ;
- heure de la tablette qui a reculé → reprend **en pause** au point de sauvegarde ;
- sauvegarde d'un autre programme → refusée (`false`).

## 8. Limites connues

- L'horloge monotone s'arrête pendant la veille : au retour, `resync()` (src/engine/clock.ts) ajoute le temps perdu, mesuré avec l'heure de l'appareil (écart de plus d'une seconde).
- Le moteur calcule juste, mais il ne peut pas **faire sonner** un bip si le système gèle l'appli (arrière-plan, écran éteint). D'où l'écran maintenu allumé (phase 2/7) et la planification audio anticipée (phase 4).
- Précision : celle de `performance.now()` (sub-milliseconde). La précision perçue des bips dépendra de la couche audio.
