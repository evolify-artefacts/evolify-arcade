# Evolify Arcade

Des jeux gratuits, open source, sans compte, sans publicité et sans abonnement. Ils s'ouvrent dans un navigateur et s'installent sur l'écran d'accueil.

**https://evolify-artefacts.github.io/evolify-arcade/**

| Jeu | C'est quoi | Joueurs | Code |
| --- | --- | --- | --- |
| [Checkmate](https://evolify-artefacts.github.io/evolify-arcade/checkmate/) | Un échiquier en 3D, beau et complet | 1 ou 2 | [`checkmate/`](checkmate/) |
| [Lowkey](https://evolify-artefacts.github.io/evolify-arcade/lowkey/) | Le plus petit score gagne | 2 à 8 | [`lowkey/`](lowkey/) |
| [Signal](https://evolify-artefacts.github.io/evolify-arcade/signal/) | Un carré, un signe secret, un cri | 4 à 8 | [`signal/`](signal/) |
| [Chroma](https://evolify-artefacts.github.io/evolify-arcade/chroma/) | La défausse en couleurs | 2 à 8 | [`chroma/`](chroma/) |
| [Overlimit](https://evolify-artefacts.github.io/evolify-arcade/overlimit/) | Une carte de plus, ou stop ? | 2 à 8 | [`overlimit/`](overlimit/) |
| [Eclipse](https://evolify-artefacts.github.io/evolify-arcade/eclipse/) | Encercle les jetons pour les retourner | 1 ou 2 | [`eclipse/`](eclipse/) |
| [Labyrinth](https://evolify-artefacts.github.io/evolify-arcade/labyrinth/) | Traverse avant les autres | 1 à 4 | [`labyrinth/`](labyrinth/) |
| [Incognito](https://evolify-artefacts.github.io/evolify-arcade/incognito/) | Qui n’a pas le même mot ? | 3 à 20 | [`incognito/`](incognito/) |
| [Bluff](https://evolify-artefacts.github.io/evolify-arcade/bluff/) | Des dés cachés et des menteurs | 2 à 8 | [`bluff/`](bluff/) |
| [Fleet](https://evolify-artefacts.github.io/evolify-arcade/fleet/) | Des navires à couler, en 3D | 1 ou 2 | [`fleet/`](fleet/) |
| [Midnight](https://evolify-artefacts.github.io/evolify-arcade/midnight/) | Chaque nuit, le village perd quelqu’un | 4 à 16 | [`midnight/`](midnight/) |
| [Mots d’espions](https://evolify-artefacts.github.io/evolify-arcade/mots-d-espions/) | Fais deviner les mots de ton équipe avec un seul indice | 4 à 20 | [`mots-d-espions/`](mots-d-espions/) |
| [Bac](https://evolify-artefacts.github.io/evolify-arcade/bac/) | Le petit bac aux 500 colonnes | 1 à 16 | [`bac/`](bac/) |
| [Shérif](https://evolify-artefacts.github.io/evolify-arcade/sherif/) | Un chapeau ou une balle ? Le jeu de bluff au Far West | 3 à 6 | [`sherif/`](sherif/) |
| [Aplomb](https://evolify-artefacts.github.io/evolify-arcade/aplomb/) | Quatre jetons alignés, seize modes | 1 ou 2 | [`aplomb/`](aplomb/) |
| [After](https://evolify-artefacts.github.io/evolify-arcade/after/) | Onze jeux de soirée, pour adultes |  | [`after/`](after/) |
| [La Cave](https://evolify-artefacts.github.io/evolify-arcade/la-cave/) | Le suivi de vos parties de poker |  | [`la-cave/`](la-cave/) |
| [Scoreboard](https://evolify-artefacts.github.io/evolify-arcade/scoreboard/) | Le carnet de scores |  | [`scoreboard/`](scoreboard/) |

After, La Cave et Scoreboard sont des copies. Leurs dépôts d'origine restent la référence : [after](https://github.com/evolify-artefacts/after), [la-cave](https://github.com/evolify-artefacts/la-cave), [scoreboard](https://github.com/evolify-artefacts/scoreboard). La seule différence est le nom de la réserve hors ligne d'After (`after/sw.js`), pour que les deux adresses ne s'effacent pas l'une l'autre.

## Comment c'est rangé

Un dossier par jeu, autonome, avec son README. `jeux.json` liste les jeux publiés, `accueil/` contient la page d'accueil.

Dans `jeux.json`, `origine` est le nom du jeu dont chacun s'inspire, affiché entre parenthèses sur l'accueil. Pour ne plus l'afficher, il suffit de retirer ce champ : il n'est écrit nulle part ailleurs sur la page. Les images de l'aperçu sont dans `accueil/apercus/<jeu>-1.webp`, `-2`, `-3` (540 px de large, format téléphone) : l'assemblage prend celles qu'il trouve.

## Travailler sur un jeu

```bash
cd checkmate
npm ci
npm run dev
```

Aplomb, After, La Cave et Scoreboard sont des sites statiques : `python3 -m http.server` dans leur dossier suffit.

## Tout assembler

```bash
node outils/assembler.mjs              # écrit _site/
node outils/assembler.mjs --verifier   # avec les types et les tests
```

## Mettre en ligne

Une seule fois, dans **Settings > Pages**, choisir **GitHub Actions** comme source. Ensuite `.github/workflows/pages.yml` vérifie, assemble et publie tout à chaque envoi sur la branche principale.

Tous les jeux partagent le même domaine, donc la même mémoire de navigateur : chaque jeu préfixe ses clés et ses réserves hors ligne par son nom.

## Licence

[MIT](LICENSE), © 2026 Evolify. Les bibliothèques et les polices gardent leur licence, rappelée dans chaque dossier.
