# Bac

Le petit bac aux 502 colonnes. Une lettre, des colonnes, et le premier qui a tout rempli crie stop. Seul, ou jusqu'à seize : chacun son téléphone, ou un seul téléphone de main en main. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Les règles

Le mode **Classique** est le petit bac d'origine, sans rien d'ajouté ([règle suivie](https://www.regles-du-jeu.net/regles-du-petit-bac)).

1. **Une lettre tombe.** K, Q, W, X, Y et Z sont écartées au départ ; on peut les remettre.
2. **Chacun remplit sa feuille** : un mot par colonne, qui commence par la lettre. L'article ne compte pas : « la baleine » vaut pour B.
3. **Stop !** Le premier qui a tout rempli arrête tout le monde, tout de suite.
4. **On trie.** Le jeu repère les mauvaises lettres et les mots en double. Pour le reste, la table décide : un mot est refusé quand la majorité le conteste.

| Mot | Points |
|---|---|
| Seul à avoir trouvé dans cette colonne | 20 |
| Mot que personne d'autre n'a écrit | 10 |
| Même mot que quelqu'un | 5 |
| Vide, mauvaise lettre ou refusé | 0 |

Cinq manches au départ, et une de plus en cas d'égalité.

### Personnaliser

Une à douze colonnes, choisies ou tirées au hasard, fixes ou nouvelles à chaque manche ; durée ; droit de dire stop, feuille pleine ou non, secondes de grâce ; barème ; bonus et risque du stop ; table qui vote ou hôte qui tranche ; lettres possibles ; nombre de manches ou score à atteindre. Un bouton remet les règles d'origine, et on peut enregistrer ses propres règles.

### Nos variantes, à part

- **Express** : une colonne, quinze secondes, douze manches.
- **Coup de cœur** : des colonnes drôles, et un cœur reçu vaut 10 points.
- **Lettre bannie** : une lettre pour commencer, une autre interdite partout dans le mot.
- **Pochette surprise** : de nouvelles colonnes à chaque manche, dont une vaut triple sans qu'on sache laquelle ; bonus pour qui dit stop, à ses risques.

## Les colonnes

502 colonnes dans quatorze familles (`src/content/colonnes.ts`), des classiques aux absurdes, chacune avec un exemple. « Après minuit » s'adresse aux adultes et reste fermée tant qu'on ne l'ouvre pas. « Les corsées » ajoutent une contrainte que le jeu vérifie seul. On peut écrire ses propres colonnes et garder ses feuilles préférées. Le hasard évite les colonnes déjà vues sur l'appareil.

Contre les pigeons, on joue seul au vrai petit bac, en cinq manches sur les six colonnes classiques, ou sur des colonnes variées parmi les vingt-deux dont les réponses sont connues (`src/content/lexique.ts`).

## Le style

Des cubes alphabet en volume, une feuille à grands carreaux, l'écriture de l'école et des notes au stylo. Le nom se lit sur les trois faces du cube. Quinze univers changent la table, le papier, l'encre, le caractère et la découpe de la lettre, ensemble ou un par un (`src/scene/themes.ts`).

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5213
npm test         # règles, 1 000 parties au hasard, colonnes, chiffrement, taille des messages
npm run types
npm run build    # écrit dist/
npm run apercus  # redessine les icônes (demande Playwright)
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs onglets avec une latence, une irrégularité et des pertes choisies.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/bac/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte : il tire les lettres et compte les points. Trois chemins, choisis tout seuls :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes, en général sur le même Wi-Fi.

Quelqu'un qui recharge sa page retrouve sa place et sa feuille.

### Ce qui est secret

- Pendant l'écriture, les autres ne reçoivent que le **nombre** de colonnes remplies. Les mots ne partent qu'à l'hôte, chiffrés pour lui, et ne sont montrés qu'au tri.
- **Le téléphone de l'hôte reçoit les feuilles avant le tri.** L'écran ne les montre pas, mais une personne qui ouvre les outils de son navigateur pourrait les lire.
- Avec un seul téléphone, la feuille se cache entre deux personnes.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles et format des messages. Ni écran, ni réseau |
| `src/net` | relais, WebRTC, salle Claude, chiffrement. Ne connaît pas les règles |
| `src/scene` | décors, papiers et univers |
| `src/audio` | sons et musique calculés |
| `src/content` | colonnes, lexique, personnages |
| `src/ui`, `src/app.tsx` | écrans React |
| `src/table.ts` | relie le tout, chez l'hôte comme chez l'invité |
| `src/store.ts` | ce qui est gardé sur l'appareil |

Le jeu fonctionne hors ligne une fois ouvert. Les animations se réduisent ou se coupent ; le réglage du système est suivi à la première ouverture.

`npm run artefact` prépare `dist-artefact/`, la version publiée dans Claude, qui relie les téléphones par la salle de l'artefact.

## Pas encore essayé

De vrais téléphones, les relais publics et la liaison directe. Les essais à plusieurs ont été faits avec des téléphones simulés sur une même machine.

## Licence

MIT. Voir [LICENCES.md](LICENCES.md) pour les bibliothèques et les polices.

## Liaisons coupées

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` ouvre une autre liaison. `hub.ts` refait aussi les liaisons au retour de veille, au retour du réseau et quand l'hôte se tait. Le bouton « Se reconnecter » refait tout et prend l'état de l'hôte tel quel. Les mots écrits pendant la coupure sont gardés, puis envoyés ; si l'arrêt est passé entre-temps, ils comptent pour les colonnes pas encore triées.
