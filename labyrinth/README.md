# Labyrinth

Traverse le premier. Pose tes barrières, garde ton chemin, trouve la sortie. Un jeu de stratégie en 3D pour deux à quatre : chacun son téléphone, un seul téléphone pour tous, ou contre des robots. Gratuit, open source, sans compte, sans publicité, sans achat.

## Les règles

Chacun part du milieu de son côté et vise la rangée d'en face. À son tour, on fait **une seule chose** :

- **Avancer** d'une case, ou sauter par-dessus un coureur voisin. Si une barrière ou le bord est derrière lui, on saute de côté. On ne saute jamais deux coureurs à la fois.
- **Poser une barrière** : elle barre deux cases et ne bouge plus.

On ne peut jamais enfermer quelqu'un : chacun garde toujours un chemin. Le premier joueur est tiré au sort. **Classique est le jeu de base, sans aucun ajout** : dix barrières chacun à deux, cinq à quatre. À trois, c'est une variante, avec sept barrières.

Les autres modes sont des ajouts :

- **Clé** (modes Clés et Rouages) : une barrière déjà posée, à n'importe qui, pivote d'un quart de tour. Elle ne bouge plus pendant un tour.
- **Passerelle** : elle enjambe une barrière, sert une fois, et tient deux tours au plus. Elle ne compte pas comme chemin garanti.
- **Plaque** (mode Rouages, avec une clé) : un carré de quatre cases tourne avec ce qu'il porte.

| Mode | Plateau | Barrières | Clés | Particularité |
|---|---|---|---|---|
| Classique | 9 × 9 | 10 | 0 | le jeu de base |
| Clés | 9 × 9 | 10 | 2 | |
| Passerelles | 9 × 9 | 10 | 0 | 1 passerelle chacun ; à deux, le second en a une de plus |
| Rouages | 9 × 9 | 10 | 3 | 4 plaques tournantes |
| Éclair | 7 × 7 | 6 | 0 | 2 minutes chacun, 2 secondes par coup |

Chaque mode se personnalise et garde ses réglages : plateau de 5 à 13 cases, 0 à 20 barrières, qui commence, sauts, barrières de plus pour équilibrer, horloge, partie nulle après trois répétitions. Un bouton remet les règles d'origine.

## La vue

Un doigt tourne et incline le plateau, deux doigts zooment et le déplacent. À la souris : glisser et molette ; au clavier : A et E. Le bouton rond remet tout droit.

### Équilibre

`npm run equilibre` fait jouer des robots de même niveau. Celui qui commence gagne 51 % du temps en Classique à deux (120 parties), 55 % en Clés, 43 % en Passerelles, 50 % en Rouages, 60 % en Éclair (60 parties chacun, donc à quelques points près). À trois : 23, 39 et 38 %. À quatre : 13, 25, 37 et 25 %. La revanche fait commencer chacun à son tour.

## Lancer et modifier

```bash
npm ci
npm run dev        # http://localhost:5207
npm test           # règles, cas limites, parties au hasard, taille des messages
npm run types
npm run build      # écrit dist/
npm run equilibre
npm run build -- --dev && npm run apercus   # vignettes et icônes, demande Playwright
```

`dist/` est un site statique complet, à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs cadres entre eux avec une latence, une irrégularité et des pertes choisies.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/labyrinth/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte. Il tient la partie et relit chaque coup reçu avec les règles avant de l'accepter. Trois chemins :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code ou un QR code. Les messages sont chiffrés avec le code de la partie.
3. **Sans serveur** : deux QR codes échangés, par exemple sur le même Wi-Fi.

Une liaison qui se tait est refaite en quelques secondes (silence d'un relais, retour de veille, changement de réseau). Le bouton « Se reconnecter » refait tout et reprend l'état de l'hôte. Chez un invité, rien ne dit « À toi » tant que l'hôte ne répond pas ou qu'un coup n'est pas confirmé.

Dans Claude, la partie passe par la salle de l'artefact. Les relais, l'appareil photo et le mode hors ligne n'y sont pas disponibles.

Limites : si l'hôte ferme le jeu, la partie attend son retour. Les relais publics sont offerts par des tiers, sans garantie. Certains réseaux d'entreprise bloquent la liaison directe. Toute la partie est visible par tous, le jeu ne cache rien.

## Où se trouve quoi

- `src/engine/` règles, partie, robots ; aucun lien avec l'écran
- `src/scene/` rendu 3D : univers, coureurs, matières, barrières, caméra, effets
- `src/audio/` sons calculés
- `src/net/` liaison entre téléphones, sans rien connaître du jeu
- `src/ui/` écrans ; `src/table.ts` relie le tout ; `src/store.ts` garde les données sur l'appareil
- `tests/`, `outils/`

Ajouter un univers : une entrée dans `src/scene/worlds.ts`. Ajouter un coureur : une entrée dans `src/scene/chars.ts`. Ajouter une matière : une entrée dans `TEX` et son motif, dans `src/scene/geo.ts`.

## Licence

MIT. Voir `LICENCES.md` pour les bibliothèques et les polices.
