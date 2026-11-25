# Annonces vocales : phrases à enregistrer (décision D2)

Les annonces sont des clips enregistrés par Nathalie, livrés avec l'appli dans `public/voix/`.
Tant qu'un clip manque, la voix de synthèse de l'appareil le remplace **si** une voix française
est installée hors connexion (ordinateur) ; sinon la phrase reste muette (tablettes Android).

## Les 12 phrases

| Fichier | Phrase | Quand |
|---|---|---|
| `preparation.mp3` | « Préparation » | au départ, si une préparation est prévue |
| `trois.mp3` | « Trois » | 3 s avant la fin de la préparation |
| `deux.mp3` | « Deux » | 2 s avant |
| `un.mp3` | « Un » | 1 s avant |
| `go.mp3` | « Go ! » | fin de la préparation |
| `effort.mp3` | « Effort » | début d'un effort (et du 1er atelier d'un tour) |
| `recuperation.mp3` | « Récupération » | début d'une récupération |
| `repos.mp3` | « Repos » | pause entre séries / cycles / tours |
| `transition.mp3` | « Transition » | étape de type transition |
| `atelier-suivant.mp3` | « Atelier suivant » | HIIT : à partir du 2e atelier d'un tour |
| `derniere-serie.mp3` | « Dernière série » | début de la dernière série / du dernier cycle |
| `fin-de-seance.mp3` | « Fin de séance » | fin du programme |

Dans les éditeurs, chaque séquence / atelier / étape peut aussi choisir une de ces phrases, ou aucune.
Les noms tapés librement (« Gainage »…) ne sont pas lus : des clips enregistrés ne peuvent dire que des phrases fixes.

## Comment enregistrer

- Un fichier par phrase, nommé comme ci-dessus (le nom compte, pas le format : `.m4a` du téléphone, `.wav`, `.mp3` acceptés).
- Pièce calme, téléphone à 20-30 cm, voix forte et dynamique, comme sur le terrain.
- Phrases courtes et sèches : « Trois », « Deux », « Un » en moins d'une demi-seconde chacun.
- Pas besoin de couper les blancs : ils sont retirés à la conversion.

## Conversion (faite par Claude)

```bash
# blanc de début et de fin retiré, volume normalisé, mono 44,1 kHz, MP3 128 kb/s
ffmpeg -i entree.m4a -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,loudnorm=I=-14:TP=-1" -ac 1 -ar 44100 -b:a 128k public/voix/effort.mp3
```

Le MP3 est lu partout (navigateurs, ancienne WebView des P22T). Le blanc de début est retiré
parce que les annonces sont programmées à l'instant près : un blanc retarderait la voix.
