# Lowkey

Le jeu de cartes où le plus petit score gagne. De deux à huit joueurs, sur un seul téléphone ou chacun le sien. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Les règles en bref

Mode **Classique**, les règles de base du genre :

- 150 cartes, de −2 à 12. Douze cartes cachées par joueur, en trois rangées de quatre, deux retournées au départ.
- À son tour : prendre la carte visible et la poser à la place d'une des siennes, ou piocher, puis poser la carte ou la jeter et retourner une carte cachée.
- Trois cartes pareilles dans une colonne disparaissent.
- Dès qu'une grille n'a plus de carte cachée, les autres jouent une dernière fois. Celui qui a fermé double son score s'il n'a pas seul le plus petit total (sauf s'il est nul ou négatif).
- La partie s'arrête quand quelqu'un atteint 100 points.

Mode **Lowkey** : les lignes et les diagonales partent aussi, un −3 s'ajoute (paquet de 140 cartes), et on peut annoncer « lowkey » au début de son tour, même avec des cartes cachées. Annonce juste : 5 points de moins. Annonce fausse : score doublé, 5 points de pénalité au minimum. Partie en 80 points.

Autres modes : Rapide (trois manches), Petite grille (neuf cartes), Suites, Mémoire, et réglages libres. Des robots peuvent compléter la table.

L'équilibrage a été réglé par simulation : `npm run equilibre` rejoue des centaines de parties dans chaque mode et affiche durée, scores et taux de réussite des annonces.

## Lancer et modifier

```bash
npm ci
npm run dev        # http://localhost:5201
npm test           # règles, 300 parties au hasard, codes de liaison
npm run types
npm run build      # écrit dist/
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/lowkey/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Organisation du code

| Dossier | Rôle | Dépend de |
|---|---|---|
| `src/engine/` | règles (`rules.ts`), robots (`bot.ts`) | rien |
| `src/content/` | personnages | rien |
| `src/scene/` | rendu WebGL 2 des cartes, animations, dessins des cartes et des tables | rien |
| `src/audio/` | sons calculés et vibrations | rien |
| `src/net/` | liaison d'un hôte avec sept invités au plus, sans rapport avec les cartes | rien |
| `src/store.ts` | profils, réglages, historique (stockage local) | rien |
| `src/table.ts` | relie règles, scène, sons et liaison | les précédents |
| `src/ui/`, `src/app.tsx` | écrans | React |

`src/net/`, `src/audio/` et les composants de `src/ui/kit.tsx` sont prévus pour être repris dans d'autres jeux.

Ajouter une famille de cartes, un dos ou une table : une entrée dans `src/scene/cards.ts` ou `src/scene/tables.ts`, puis `npm run apercus` pour refaire les vignettes (`npm run dev` doit tourner, et Playwright être installé).

## Jouer à plusieurs téléphones

Le téléphone qui invite est l'**hôte** : il mélange, garde la partie, vérifie chaque geste et diffuse la vue publique. Les autres proposent leurs gestes. Si un message se perd, le suivant répare tout.

1. **Avec un code ou un QR code.** Les téléphones se trouvent grâce à des relais de messages publics et gratuits (EMQX, HiveMQ, Mosquitto). Tout ce qui y passe est chiffré (AES-GCM) avec une clé tirée du code. Dès que possible, la liaison passe en direct par WebRTC.
2. **Sans serveur de messages, avec des QR codes.** Chaque ami scanne l'invitation, l'hôte scanne sa réponse, un ami après l'autre. Un serveur STUN public (Google) aide à trouver l'adresse, sauf si on vide `stun` dans `config.js` : il reste alors le même Wi-Fi.
3. **Dans Claude.** Les vues d'artefact interdisent WebRTC, l'appareil photo et les relais. Le jeu utilise la « salle » partagée de l'artefact, et la partie se rejoint avec le code.

Les relais sont facultatifs : vider `relays` dans `public/config.js` les retire.

### Confidentialité et triche

- Une carte cachée ne quitte jamais le téléphone de l'hôte : les autres reçoivent « carte cachée », sans sa valeur. L'écran de l'hôte ne la montre pas non plus.
- L'hôte détient pourtant le paquet complet dans la mémoire de son navigateur. Une personne qui sait ouvrir les outils de développement pourrait le lire, ou modifier le jeu.
- Quiconque a le code peut suivre la partie, et un programme modifié pourrait jouer à la place d'un autre invité.
- Ce mode est fait pour des amis, pas pour un classement ni pour de l'argent.

### Autres limites

- Les relais publics n'offrent aucune garantie de service. Pour un usage important, installer son propre relais MQTT et mettre son adresse dans `config.js`.
- La liaison directe échoue sur certains réseaux mobiles ou d'entreprise. Il faudrait un serveur TURN, payant ou à héberger.
- La partie s'arrête si l'hôte ferme le jeu. Avec un code, il la retrouve depuis l'accueil et les invités reviennent seuls. Avec les QR codes directs, il faut refaire l'échange.
- Si un invité disparaît, l'hôte peut faire jouer un robot à sa place jusqu'à son retour.

## Vie privée et secrets

Profils, réglages et parties restent dans le stockage local de l'appareil. Aucune mesure d'audience. Le dépôt ne contient ni clé, ni mot de passe, ni identifiant de compte.

## Licence

MIT. Voir `LICENSE` et `LICENCES.md`.

## Liaisons coupées

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` ouvre une autre liaison. `hub.ts` refait aussi les liaisons au retour de veille, au retour du réseau et quand l'hôte se tait. Le bouton « Se reconnecter » refait tout et prend l'état de l'hôte tel quel. Tant qu'un geste n'est pas confirmé, ou que l'hôte ne répond plus, l'écran ne dit jamais « À toi ». Un geste resté en route pendant que la partie avançait est ignoré.
