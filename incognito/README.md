# Incognito

Quelqu'un n'a pas le même mot que toi. Un jeu de déduction par mots, de trois à vingt personnes autour d'une table : chacun son téléphone, ou un seul téléphone de main en main. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Les règles

Le mode **Classique** est le jeu d'origine, l'Undercover, sans rien d'ajouté ([règles publiées par son éditeur](https://yanstarstudio.com/undercover-how-to-play)). Chacun lit un mot en secret, sous un voile. Presque tout le monde a le même ; une personne, parfois plusieurs, en a reçu un autre, tout proche, et n'en sait rien.

1. **Un indice chacun**, à voix haute : un mot ou une expression. Une personne tirée au hasard commence.
2. **On débat.**
3. **On vote.** La personne la plus citée tombe le masque : son rôle est annoncé et elle sort de la manche. En cas d'égalité, les ex æquo redonnent un indice et on revote entre eux. Puis nouveau tour d'indices.

| Rôle | Nom d'origine | Ce qu'il sait | Il gagne si | Points |
|---|---|---|---|---|
| Complice | Civil | le mot de la majorité | il n'y a plus un seul infiltré | 2 |
| Incognito | Undercover | l'autre mot, sans être prévenu | il ne reste qu'un complice | 10 |
| Fantôme (dès cinq personnes) | Mr. White | aucun mot | comme l'incognito, ou seul, en devinant le mot une fois démasqué | 6 |

Les règles publiées ne précisent pas tout. Choix faits ici, tous modifiables : un infiltré déjà sorti ne marque pas ; après une deuxième égalité, personne ne sort ; la même personne commence chaque tour d'une manche ; la répartition automatique va d'un incognito à trois joueurs à cinq incognitos et deux fantômes à vingt.

### Personnaliser

Composition fixe, automatique ou au hasard ; incognito prévenu ou non ; annonce des rôles ; droit de deviner et catégorie pour le fantôme ; forme, nombre de tours et durée des indices ; qui commence ; durée du débat ; égalités ; votes anonymes ; condition de victoire ; chaque barème de points ; nombre de manches ou score à atteindre. Un bouton remet les règles d'origine, et on peut enregistrer ses propres modes.

### Nos modes, en plus

- **Faux-semblants** : on voit qui fixe qui pendant le débat (chacun son téléphone), un témoin, des missions secrètes, la catégorie pour le fantôme, 1 point par vote juste.
- **Express** : un tour, un vote, pas de deuxième chance.
- **Volte-face** : après chaque départ, tout le monde change de mot. Les camps ne bougent pas.
- **Paranoïa** : personne ne sait combien il y a d'infiltrés, peut-être aucun. On peut voter « Personne ».

## Les mots

2 512 associations en JSON (`src/content/mots/`), quatorze catégories, quatre niveaux : Facile, Intermédiaire, Difficile, Absurde. Le jeu tire d'abord une catégorie, puis une paire jamais sortie sur l'appareil ; quand tout est sorti, il reprend les plus anciennes. On peut écrire ses propres listes, les mêler aux autres ou jouer seulement avec elles, et les envoyer à quelqu'un sous forme de texte.

Chaque fichier a la même forme : `{ "facile": [["Chien", "Loup"], …], "intermediaire": […], "difficile": […], "absurde": […] }`. `npm test` refuse les doublons.


## Doigt et secrets

Un toucher qui glisse un peu compte quand même (`src/ui/doigt.ts`). Sous le voile, le mot disparaît dès que le doigt se lève, avant même que le voile se referme. Sur un seul téléphone, revoir un mot demande d'abord de passer le téléphone à la bonne personne ; en cours de partie, le mot s'écrit en petit pour que les voisins de table ne le lisent pas.

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5208
npm test         # règles, 2 000 manches au hasard, mots, chiffrement, taille des messages
npm run types
npm run build    # écrit dist/
npm run apercus  # redessine les icônes (demande Playwright)
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs cadres ou onglets avec une latence, une irrégularité et des pertes choisies, et `/planche.html` montre tous les personnages, décors et voiles.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/incognito/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte : il distribue les mots et compte les votes. Trois chemins, choisis tout seuls :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code de six caractères, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes : l'invité scanne l'hôte, l'hôte scanne la réponse. Il faut en général être sur le même Wi-Fi. Certains Wi-Fi publics isolent les appareils et l'empêchent.

Une coupure se répare seule. Quelqu'un qui recharge sa page retrouve sa place, l'hôte retrouve la partie où elle en était, et un retardataire entre à la manche suivante. L'hôte peut retirer une personne partie ou passer une étape.

### Ce qui est secret, et la triche

- Chaque téléphone ne reçoit que **son** mot, chiffré pour lui seul (ECDH P-256, AES-GCM). Les autres mots, les camps et les votes en cours ne lui sont jamais envoyés. Des tests le vérifient.
- **L'hôte, lui, a tout dans son téléphone.** Une personne qui sait ouvrir les outils de son navigateur pourrait le lire. Sans serveur, c'est inévitable : l'hôte doit être une personne de confiance.
- Avec un seul téléphone, tout est aussi dans ce téléphone. Le voile se referme dès qu'on lâche, qu'on change d'app ou que l'écran s'éteint, mais il ne remplace pas la discrétion.
- Chaque choix reçu est vérifié par l'hôte avec les mêmes règles que chez soi, et une place appartient à la première clé qui s'y est assise.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles et format des messages. Ni écran, ni réseau |
| `src/net` | relais, WebRTC, salle Claude, chiffrement. Ne connaît pas les règles |
| `src/scene` | rendu WebGL 2 des voiles et des décors, univers |
| `src/audio` | sons et musique calculés |
| `src/content` | mots, personnages, entraînement |
| `src/ui`, `src/app.tsx` | écrans React |
| `src/table.ts` | relie le tout, chez l'hôte comme chez l'invité |
| `src/store.ts` | ce qui est gardé sur l'appareil |

Le jeu fonctionne hors ligne une fois ouvert (un seul téléphone, ou en direct sur le même Wi-Fi). Les animations se règlent (aucune, courtes, complètes) ; le réglage du système qui réduit les mouvements est suivi à la première ouverture.

`npm run artefact` prépare `dist-artefact/`, la version publiée dans Claude. Elle relie les téléphones par la salle de l'artefact, car WebRTC et les relais y sont bloqués.

## Licence

MIT. Voir [LICENCES.md](LICENCES.md) pour les bibliothèques et les polices.

## Liaisons coupées

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` ouvre une autre liaison. `hub.ts` refait aussi les liaisons au retour de veille, au retour du réseau et quand l'hôte se tait. Le bouton « Se reconnecter » refait tout et prend l'état de l'hôte tel quel. Tant qu'un geste n'est pas confirmé, ou que l'hôte ne répond plus, l'écran ne dit jamais « À toi ». Chaque geste porte l'étape où il a été fait : arrivé trop tard, l'hôte l'ignore.
