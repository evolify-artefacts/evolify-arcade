# Signal

Le Kem's entre amis, sans cartes physiques. De quatre à huit joueurs, en équipes de deux, chacun son téléphone, ou seul avec des robots. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Les règles

- 52 cartes. Quatre cartes en main, quatre au milieu, face visible. Le but : réunir quatre cartes de même valeur, puis le faire savoir à son partenaire par un signe convenu.
- **Personne n'attend son tour.** On échange une carte de sa main contre une carte du milieu, quand on veut, tous en même temps.
- **Le signe se fait en vrai**, autour de la table. Le jeu ne transmet rien et n'a aucun bouton pour ça.
- Quand plus personne n'échange, quelqu'un touche « Balayer » : un 3, 2, 1 démarre, puis quatre nouvelles cartes arrivent. Pour refuser, il faut faire un échange. Paquet fini : les cartes passées sont mélangées et resservent.
- Trois cartes pareilles au milieu arrêtent la manche, sans point. Reçues d'entrée, elles retournent sous le paquet et on en repioche autant.

| Annonce | Elle dit | Juste | Fausse |
|---|---|---|---|
| Kem's | mon partenaire a un carré | +2 | +1 à chaque autre équipe |
| Double Kem's | nous avons chacun un carré | +4 | +1 à chaque autre équipe |
| Contre-Kem's | cette équipe a un carré | +1 | on montre deux cartes à l'équipe accusée, et on ne contre plus de la manche |

Un contre ne vaut rien face à un double carré. Première équipe à 10 points. Les barèmes du Kem's varient d'une table à l'autre ; celui-ci suit la [règle française publiée ici](https://www.regles-du-jeu.net/regles-du-kems/), complété par [Pagat](https://pagat.com/commerce/kemps.html).

Ajouts d'interface, sans effet sur la règle : le nombre de cartes restantes et la dernière carte du paquet sont visibles (la seconde se cache dans les réglages), et le compte 3, 2, 1. Dans la source, le contre vise une personne ; ici il vise son équipe, qui voit donc les deux cartes.

Le mélange est un Fisher-Yates nourri par `crypto.getRandomValues` ; un test mesure sa régularité sur 26 000 distributions.

**Tout se règle** (`Cfg` dans `src/engine/rules.ts`) : fin aux points, en manches ou en épelant K, E, M, S ; valeur de chaque annonce ; double ; contre faux ; 52 ou 32 cartes ; trois à six cartes au milieu ; façon de changer la table et durée du compte ; trois pareilles ; carte brûlée ; dernière carte. Un bouton revient aux règles d'origine.

Vingt-deux dos de cartes, dont douze motifs en neuf couleurs (`src/scene/backs.ts`).

Modes ajoutés, chacun une seule règle par-dessus tes réglages : **Cadence** (la table change toutes les huit secondes), **Mémoire** (une carte brûlée et montrée avant chaque table), **Brouillard** (personne ne voit qui a pris quoi).

**S'entraîner** : un robot est ton partenaire. Les robots font des grimaces, une seule veut dire « carré ». Il n'y a pas de mode à plusieurs sur un seul téléphone : quatre mains secrètes jouées en même temps n'y tiennent pas.

## Lancer et modifier

```bash
npm ci
npm run dev        # http://localhost:5201
npm test           # règles, arbitre, 300 parties de robots, liaison chiffrée
npm run types
npm run build      # écrit dist/
npm run latence    # compare « premier arrivé » et l'arbitre de Signal
npm run apercus    # redessine vignettes et icônes (npm run dev doit tourner, demande Playwright)
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/signal/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Deux doigts sur la même carte

« Premier message reçu, premier servi » avantage l'hôte, dont les gestes n'ont aucun trajet à faire. Signal compare plutôt les **temps de réaction** : chaque téléphone mesure le temps entre l'apparition de la carte sur son écran et le doigt posé. L'hôte attend le geste du plus lent, puis donne la carte au plus rapide. En dessous de 16 ms d'écart, elle va à celui qui a gagné le moins de duels, puis au hasard. L'échange est entier ou n'a pas lieu : une carte ne peut ni se perdre ni se dédoubler.

L'échange se voit tout de suite sur son propre écran ; il s'annule si quelqu'un a été plus rapide.

Simulation de quatre joueurs de force égale (un partage parfait donne 25 % à chacun). Part des cartes gagnées par l'hôte :

| Liaison | Premier arrivé | Signal |
|---|---|---|
| Même Wi-Fi, direct | 30 % | 25 % |
| Relais, bonne 4G | 61 % | 25 % |
| Un invité lointain | 60 % | 25 % |
| Réseau agité | 92 % | 28 % |

### Ce que l'arbitre ne peut pas faire

- Il attend au plus 350 ms. Un joueur dont la liaison est plus lente ou très irrégulière peut perdre un duel qu'il aurait gagné.
- Un temps de réaction annoncé est vérifié avec la latence mesurée, à 120 ms près. Un joueur qui modifie son code peut donc gagner environ 120 ms.
- Les annonces sont comparées à l'horloge de l'hôte, dont le décalage est mesuré. L'erreur dépend de la symétrie du trajet, de quelques millisecondes en Wi-Fi à quelques dizaines en 4G.
- Avant de décider, l'hôte attend les autres : sur une mauvaise liaison, la confirmation d'un échange peut prendre un tiers de seconde.
- Au retour de veille, une liaison peut sembler ouverte et ne plus rien transmettre. Chaque téléphone écoute l'écho de ses propres messages : après trois secondes de silence, il refait la liaison. Un geste jamais arrivé est annulé, pas rejoué plus tard. Le bouton « Se reconnecter » refait tout et reprend l'état de l'hôte.

## Jouer ensemble

Un téléphone est l'hôte. Il tient la partie ; les autres envoient leurs gestes et reçoivent l'état. Trois chemins, choisis tout seuls :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code de six caractères, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes : l'invité scanne l'hôte, l'hôte scanne la réponse. Il faut en général être sur le même Wi-Fi. Certains Wi-Fi publics isolent les appareils et l'empêchent.

Une coupure se répare seule. Un joueur qui recharge sa page retrouve sa main. Si l'hôte recharge la sienne, la manche se rejoue et les scores restent. Un robot peut remplacer un absent, et un ami en retard prend la place d'un robot à la manche suivante.

### Secret des mains

- Chaque main est chiffrée pour son seul propriétaire (ECDH P-256, AES-GCM). Ni les relais, ni les autres invités ne peuvent la lire. Un test le vérifie.
- **L'hôte, lui, a tout le jeu dans son téléphone.** Quelqu'un qui sait ouvrir les outils de son navigateur pourrait y lire les mains. Sans serveur, c'est inévitable : l'hôte doit être une personne de confiance.
- Une place appartient à la première clé qui s'y est assise ; personne d'autre ne peut la prendre.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles, arbitre, robots. Ni écran, ni réseau |
| `src/net` | relais, WebRTC, salle Claude, chiffrement, horloge. Ne connaît pas les cartes |
| `src/scene` | rendu WebGL 2, cartes, dos, tables, pavillons |
| `src/audio` | sons calculés |
| `src/content` | personnages, gestes, idées de signes |
| `src/ui`, `src/app.tsx` | écrans React |
| `src/table.ts` | relie le tout, chez l'hôte comme chez l'invité |

Le jeu fonctionne hors ligne une fois ouvert (seul, ou en direct sur le même Wi-Fi). Il garde profils, réglages et scores sur l'appareil.

`npm run artefact` prépare `dist-artefact/`, la version publiée dans Claude. Elle relie les joueurs par la salle de l'artefact, car WebRTC et les relais y sont bloqués.

## Licence

MIT. Voir [LICENCES.md](LICENCES.md) pour les bibliothèques et les polices.
