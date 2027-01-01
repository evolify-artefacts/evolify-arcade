# Overlimit

Une carte de plus, ou stop ? Un jeu de prise de risque où chaque carte monte le son, jusqu'à la surcharge. De deux à huit joueurs : chacun son téléphone, un seul téléphone au milieu de la table, ou contre des robots. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Le jeu de base

Les règles d'origine de Flip 7, sans modification, avec nos propres dessins et nos propres textes. C'est le jeu proposé d'office.

- **Paquet** : 94 cartes. Un 0, un 1, deux 2, trois 3, jusqu'à douze 12 ; +2, +4, +6, +8, +10 et ×2 ; trois Stop, trois Trois cartes, trois Seconde chance.
- **Donne** : une carte visible chacun, les effets se règlent au passage. Puis chacun son tour, on continue ou on reste. Sans aucune carte, on ne peut pas rester.
- **Double** : un numéro déjà devant soi, et c'est zéro pour la manche.
- **Sept numéros différents** : la manche s'arrête pour tous, 15 points de prime.
- **Score** : somme des numéros, doublée par ×2, puis cartes bonus, puis prime.
- **Stop** : la personne choisie met ses points à l'abri. **Trois cartes** : elle en prend trois à la suite ; les effets tirés entre-temps se jouent après, sauf si tout a sauté. **Seconde chance** : part avec le prochain double, une seule par personne, la suivante se donne ou se défausse.
- **Fin** : 200 points en fin de manche, le plus gros total gagne, une manche de plus à égalité. Les cartes jouées restent de côté jusqu'à la fin de la pioche.

Sources : livret de l'éditeur et sa foire aux questions (theop.games). La boîte indique trois joueurs ou plus ; on peut aussi jouer à deux ici.

Tout se règle dans « Personnaliser le jeu de base » : fin aux points, aux manches ou en tournoi, objectif, numéros à réunir (5 à 8), prime, plus grand numéro, nombre de chaque carte à effet, cartes bonus, un ou deux paquets, remélange à chaque manche, temps pour choisir, indicateur de danger, relevé des cartes, cagnotte. On peut garder ses règles sous un nom et revenir à celles d'origine. Le code est dans `src/engine/base.ts`, les valeurs d'origine dans `ORIGINE` (`src/engine/rules.ts`).

## Les Coups bas
Le même jeu, avec des cartes à jouer contre les autres. Trois réglages prêts (`COUPS` dans `src/store.ts`), et chaque carte s'ajoute aussi au jeu de base, une par une.

- **Coups bas** : 108 cartes, treize 13, douze 12… un 1, un 0. Zéro maudit, 7 malchance, 13 porte-chance, Vol, Échange, Défausse, Encore une, Quatre cartes (deux de chaque), −2 à −10 et ÷2. Règles tirées du livret de « Flip 7: With a Vengeance » ; noms, textes et dessins sont les nôtres. Le livret ne donne que le total de dix cartes action, d'autres sources disent deux de chaque.
- **Grand bazar** : en plus, nos cartes. 1 en or (vaut 20), 5 double (compte pour deux numéros), Cadeau piégé, Manège, Duo, Blindage.
- **Sans pitié** : les scores passent sous zéro et un moins se donne aussi à quelqu'un qui a sauté.

Dans le code : `Cfg.x` est une suite de chiffres, un par sorte de carte à partir de `X0` (`src/engine/base.ts`). Vide, le jeu de base est exactement celui d'origine. Une carte reçue (volée, échangée, offerte) passe par `take` : elle peut faire sauter, même quelqu'un à l'abri.

## Nos modes

Un autre jeu, inventé pour Overlimit. Un mur de cinq enceintes, cinq voies : Basse, Batterie, Clavier, Guitare, Voix. À son tour, on **continue** (une carte de plus) ou on **sécurise** ses points.

- **Première carte d'une voie** : elle s'allume, son instrument joue.
- **Deuxième** : la voie passe dans le rouge. Le multiplicateur monte de 1 pour tout le score.
- **Troisième** : surcharge. Zéro pour la manche, et les points des cartes tombent dans la cagnotte.
- **La cagnotte** va au meilleur score mis à l'abri dans la manche. À égalité, elle reste en jeu.
- **Plein son** : les cinq voies allumées, 25 points de plus. **Overlimit** : quatre voies dans le rouge, 50 points de plus et on est à l'abri d'office.
- **Fin** : à la fin de la manche où quelqu'un atteint 500 points.

| Voie | Valeurs | Cartes |
|---|---|---|
| Basse | 1 à 4 | 8 |
| Batterie | 2 à 5 | 10 |
| Clavier | 3 à 6 | 12 |
| Guitare | 4 à 7 | 14 |
| Voix | 5 à 8 | 16 |
| Fusible, saute à la place du joueur une fois | | 4 |
| Boost, multiplicateur +1 sans danger | | 4 |

Plus une voie rapporte, plus elle est risquée. À partir de six joueurs, on joue avec deux paquets. Les cartes sorties sont publiques : l'écran en tient le relevé et calcule la chance exacte de tout faire sauter.

Modes : **Mur de son** ; **Express** (tout le monde choisit en même temps, huit secondes, 300 points) ; **Haute tension** (pas de fusible, danger caché, multiplicateur double, 800 points) ; **Tournoi** (un départ par manche, dès trois joueurs) ; **Atouts** (Écoute, Purge et Larsen, une fois chacun par partie). Chaque règle se règle aussi à la main.

### Équilibre

`npm run equilibre` fait jouer des robots entre eux, 300 parties par cas. Jeu de base : huit à neuf manches, environ 6 minutes à deux, 10 à quatre, 17 à huit. En Mur de son : quatre à cinq manches, environ 5 minutes à deux, 8 à quatre, 12 à huit, d'après un temps moyen supposé par choix. Une manche sur quatre environ finit en surcharge. Sur 2 500 parties à quatre robots de même niveau, chaque place gagne entre 24 et 26 % du temps.

## Se reconnecter

Une liaison muette (retour de veille, changement de réseau) est refaite en quelques secondes, et l'état de l'hôte est repris tel quel. Tant que l'hôte ne s'est pas manifesté, l'invité ne voit jamais « À toi » ; un geste décidé sur un état dépassé est refusé par l'hôte. Le bouton « Se reconnecter » refait tout à la main.

## Le toucher

`src/ui/toucher.ts` lit le doigt qui se lève sur l'écran de jeu, l'accueil et les gros boutons : un doigt qui glisse un peu n'annule plus le geste. Les zones qui défilent gardent le comportement du navigateur.

## Lancer et modifier

```bash
npm ci
npm run dev        # http://localhost:5205
npm test           # règles, 500 parties complètes de robots, chiffrement, taille des messages
npm run types
npm run build      # écrit dist/
npm run equilibre  # durée et équité, mode par mode
npm run apercus    # redessine vignettes et icônes (npm run dev doit tourner, demande Playwright)
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs cadres ou onglets entre eux avec une latence, une irrégularité et des pertes choisies.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/overlimit/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte. Il tient la pioche ; les autres envoient leurs choix et reçoivent l'état. Trois chemins, choisis tout seuls :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code de six caractères, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes : l'invité scanne l'hôte, l'hôte scanne la réponse. Il faut en général être sur le même Wi-Fi. Certains Wi-Fi publics isolent les appareils et l'empêchent.

Une coupure se répare seule. Un joueur qui recharge sa page retrouve sa place, et l'hôte retrouve la partie où elle en était. L'hôte peut confier la place d'un absent à un robot, et un ami en retard prend la place d'un robot à la manche suivante.

### Ce qui est secret, et la triche

- Dans Overlimit, tout est public sauf l'ordre de la pioche, les choix simultanés du mode Express tant que tous n'ont pas choisi, et la carte entendue avec Écoute. Aucun de ces secrets n'est envoyé aux autres téléphones. La carte écoutée est chiffrée pour son seul destinataire (ECDH P-256, AES-GCM). Des tests le vérifient.
- **L'hôte, lui, a la pioche dans son téléphone.** Une personne qui sait ouvrir les outils de son navigateur pourrait la lire, ou la modifier. Sans serveur, c'est inévitable : l'hôte doit être une personne de confiance.
- Chaque choix reçu est vérifié par l'hôte avec les mêmes règles que chez soi, et une place appartient à la première clé qui s'y est assise.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles et robots. Ni écran, ni réseau |
| `src/net` | relais, WebRTC, salle Claude, chiffrement, horloge. Ne connaît pas les cartes |
| `src/scene` | rendu WebGL 2 : mur, fonds, cartes, dos, explosions |
| `src/audio` | musique et sons calculés |
| `src/content` | les seize personnages et les robots |
| `src/ui`, `src/app.tsx` | écrans React |
| `src/table.ts` | relie le tout, chez l'hôte comme chez l'invité |

Le jeu fonctionne hors ligne une fois ouvert (seul, ou en direct sur le même Wi-Fi). Il garde profils, réglages et scores sur l'appareil. Les animations se règlent de « Aucune » à « À fond » ; le réglage du système qui réduit les mouvements est suivi à la première ouverture.

`npm run artefact` prépare `dist-artefact/`, la version publiée dans Claude. Elle relie les joueurs par la salle de l'artefact, car WebRTC et les relais y sont bloqués.

## Licence

MIT. Voir [LICENCES.md](LICENCES.md) pour les bibliothèques et les polices.
