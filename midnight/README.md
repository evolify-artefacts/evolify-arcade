# Midnight

Le Loup-Garou, sans cartes ni maître du jeu : le téléphone distribue, appelle les rôles, compte et annonce. De cinq à seize personnes autour d'une table (dès quatre en Nuit blanche), chacun son téléphone ou un seul pour tous. Gratuit, open source, sans compte.

## Le jeu de base : le Loup-Garou

C'est le mode par défaut, avec les règles d'origine (`src/engine/loup.ts`).

- **Cartes** : Loup-garou, Villageois, Voyante, Sorcière, Chasseur, Cupidon, Petite Fille, Voleur, et le Capitaine. En plus, venus des extensions : Salvateur, Ancien, Idiot du village.
- **Loups** : deux de 8 à 11 personnes, trois au-delà ; un seul en dessous de 7. S'ils ne visent pas la même personne, personne n'est dévoré.
- **Ordre de la nuit** : la première, Voleur puis Cupidon ; ensuite Voyante, Salvateur, Loups-garous et Petite Fille, enfin Sorcière.
- **Jour** : cartes des morts montrées, Capitaine élu le premier matin (voix double, tranche les égalités, nomme son successeur), débat, vote.
- **Fin** : le village gagne au dernier loup mort, les loups au dernier villageois mort, un couple loup et village s'il reste seul.

**Toutes les cartes se choisissent directement**, sans changer de mode : une carte touchée entre dans la partie, touchée encore elle en sort. Sans rien toucher, la composition reste celle d'origine.

- Origine : Voyante, Sorcière, Chasseur, Cupidon, Petite Fille, Voleur.
- Extensions : Salvateur, Ancien, Idiot du village, Bouc émissaire, Joueur de flûte, Renard, Corbeau, Enfant sauvage, Chien-loup, Montreur d'ours, Chevalier à l'épée rouillée, Juge bègue, Servante dévouée, Deux Sœurs, Trois Frères, Villageois-Villageois, Ange, Abominable sectaire, Grand méchant loup, Infect père des loups, Loup blanc.
- Cartes maison, inventées pour Midnight et rangées à part : Somnambule, Fossoyeur, Loup des brumes.
- En option : une lune différente chaque nuit.

Absents : Comédien, Gitane, Pyromane et les bâtiments du village.

**Changer un nom de carte** : tout est dans `src/content/noms.ts`, conteur compris. Refaire ensuite les phrases enregistrées (`outils/voix`) ; une phrase sans enregistrement est dite par la voix de l'appareil, jamais avec l'ancien nom.

Équilibre de chaque carte, en simulation : `node outils/test.mjs cartes` (`CARTES=r,GI N=10,12`).

Tout se règle : nombre de loups, présence de chaque carte, première nuit calme, accord des loups, carte exacte pour la Voyante, potions de la Sorcière, risque de la Petite Fille, Capitaine élu, tiré au sort ou absent, cartes des morts, votes à découvert, vote blanc, second vote, victoire des loups à égalité de nombre, temps de débat. « Revenir aux règles d'origine » remet tout en place.

Ce que l'écran oblige à adapter, et rien d'autre : chacun sur son téléphone, tout le monde touche l'écran la nuit pour que rien ne se devine, et la Petite Fille entrevoit deux personnes, dont un loup. Avec un seul téléphone posé au centre, on ferme les yeux et la voix de l'appareil appelle les rôles.

## Autres modes : les variantes de Midnight

1. **La nuit**, chacun ouvre ses volets, lit son rôle et touche une fenêtre. Tout le monde fait ce geste, même sans pouvoir : de loin, personne ne sait qui agit.
2. **À l'aube**, le jeu dit quelle lampe s'est éteinte. La première nuit est calme, sauf réglage contraire.
3. **Le jour**, on parle pour de vrai. Sur son téléphone, on peut montrer qui on surveille.
4. **Le soir**, chacun envoie une lanterne. La fenêtre qui en reçoit le plus s'éteint. S'il y a autant de lanternes gardées, rien ne se passe ; à égalité, on revote une fois.

| Rôle (à Lune-Basse) | Famille | Pouvoir |
|---|---|---|
| Voisin | communauté | aucun, il observe |
| Veilleuse | enquête | sait si une personne est infiltrée |
| Verrier | protection | protège une lampe, jamais deux nuits de suite la même |
| Sonneur | communauté | s'il s'éteint, il emporte quelqu'un |
| Souffleur | infiltré | éteint une lampe, avec les siens |
| Fumiste | manipulation | bloque un pouvoir la nuit suivante |
| Papillon | neutre | gagne si le vote le désigne, la partie continue |

Le village gagne quand il n'y a plus d'infiltré, les Souffleurs dès qu'ils sont aussi nombreux que les autres. Trois points pour le camp gagnant, quatre pour le Papillon désigné, un par vote juste. Une personne éteinte ne voit rien de plus que les autres ; il lui reste un pari sur un infiltré, pour un point.

Le mode **Midnight** se joue dès cinq personnes. Trois autres en découlent :

- **Nuit blanche** (dès quatre) : chacun fait un rêve, dont certains sont faux. Un débat, un seul vote.
- **Brouillard** : les rôles des personnes éteintes et la composition restent secrets.
- **Éphéméride** : chaque nuit a sa lune, annoncée la veille, qui change une règle.


### Équilibre

`src/engine/bot.ts` contient des joueurs simples qui ne lisent que ce qu'un vrai joueur verrait. Sur 600 parties par cas, le village gagne entre 47 % et 68 % en mode Midnight, de 5 à 16 personnes. Ce sont des simulations, pas de vraies tables. Pour recommencer : `SIM=classique,5,16 npm test equilibre`.

## Les univers

Sept lieux : Lune-Basse, Station Périgée, Les Douze-Coups, Néo-Minuit, Brumevieille, Port-Salant (tout s'y reflète dans l'eau) et Cirque Obscur. Au Loup-Garou, ils changent le décor, les fenêtres, les volets et la musique ; dans les autres modes, aussi les rôles et les mots. Quatre matières au choix : papier, cuir, bois, velours.

Les mots sont dans `src/content/worlds.ts`, les formes dans `src/scene/paint.ts`. Les grands moments (attaque, tir, chagrin, vote, Capitaine, matin sans victime…) sont dans `src/ui/choc.tsx`.

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5211
npm test         # règles, 1 000 parties au hasard, chiffrement, taille des messages
npm run types
npm run build    # écrit dist/
npm run apercus  # redessine icônes et vignettes (demande Playwright et npm run dev)
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs onglets avec une latence, une irrégularité et des pertes choisies. `/planche.html?u=manoir&n=8&jour=1` montre un univers sans interface.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/midnight/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte : il distribue les rôles et résout les nuits. Trois chemins, choisis tout seuls :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code de six caractères, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes : l'invité scanne l'hôte, l'hôte scanne la réponse. Il faut en général être sur le même Wi-Fi. Certains Wi-Fi publics isolent les appareils et l'empêchent.

Une coupure se répare seule. Quelqu'un qui recharge sa page retrouve sa place, l'hôte retrouve la partie où elle en était, et un retardataire entre à la partie suivante. L'hôte peut retirer une personne partie ou passer une étape.

### Liaisons coupées

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` ouvre une autre liaison. `hub.ts` refait aussi les liaisons au retour de veille, au retour du réseau et quand l'hôte se tait. Le bouton « Se reconnecter », le même sur tous les téléphones, refait tout et prend l'état de l'hôte tel quel. Un geste porte le moment où il a été fait : resté en route, il ne compte pas au tour suivant. Sans liaison, l'écran ne dit jamais « À toi de jouer ».

### Ce qui est secret, et la triche

La nuit, tous les téléphones montrent le même écran : la question du rôle, les alliés et les choix interdits ne se lisent que derrière les volets. Seule la partie d'essai les affiche en clair.

- Chaque téléphone ne reçoit que **son** rôle et ce que ce rôle a appris, chiffrés pour lui seul (ECDH P-256, AES-GCM). Les autres rôles, les gestes de la nuit et les votes en cours ne lui sont jamais envoyés. Des tests le vérifient.
- **L'hôte, lui, a tout dans son téléphone.** Une personne qui sait ouvrir les outils de son navigateur pourrait le lire. Sans serveur, c'est inévitable : l'hôte doit être une personne de confiance.
- Avec un seul téléphone, tout est aussi dans ce téléphone. Les volets se referment dès qu'on lâche, qu'on change d'app ou que l'écran s'éteint, mais ils ne remplacent pas la discrétion.
- Chaque geste reçu est vérifié par l'hôte avec les mêmes règles que chez soi, et une place appartient à la première clé qui s'y est assise.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles, joueurs simulés, format des messages. Ni écran, ni réseau |
| `src/net` | relais, WebRTC, salle Claude, chiffrement. Ne connaît pas les règles |
| `src/scene` | rendu WebGL 2 : papier découpé, lumière, caméra, univers |
| `src/audio` | musique et bruitages calculés ; conteur et bêtes enregistrés (`banque.ts`) |
| `src/content` | silhouettes, rôles dessinés, textes des univers |
| `src/ui`, `src/app.tsx` | écrans React et mise en scène |
| `src/table.ts` | relie le tout, chez l'hôte comme chez l'invité |
| `src/store.ts` | ce qui est gardé sur l'appareil |

Le conteur est une voix enregistrée à l'avance et livrée avec le jeu (`public/voix`), donc sans service en ligne pendant la partie. Il ne dit pas les prénoms : l'écran les affiche, et la phrase dite les contourne (`src/content/conteur.ts`). Si un enregistrement manque, la voix de l'appareil prend le relais. Pour refaire les enregistrements après avoir changé un texte, voir `outils/voix/conteur.py` ; un test vérifie que chaque phrase a le sien.

La nuit, rien de ce qu'on entend ne dépend de ce qui se passe : les bêtes crient au hasard, les loups mangent bruyamment même s'ils n'ont choisi personne, et les touchers sont muets quand le téléphone est au centre.

Le jeu fonctionne hors ligne une fois ouvert (un seul téléphone, ou en direct sur le même Wi-Fi). Les animations se règlent (aucune, courtes, complètes) ; le réglage du système qui réduit les mouvements est suivi à la première ouverture. Sans WebGL 2, les fenêtres sont dessinées en SVG.

`npm run artefact` prépare `dist-artefact/`, la version publiée dans Claude. Elle relie les téléphones par la salle de l'artefact, car WebRTC et les relais y sont bloqués.

## Licence

MIT. Voir [LICENCES.md](LICENCES.md) pour les bibliothèques et les polices.
