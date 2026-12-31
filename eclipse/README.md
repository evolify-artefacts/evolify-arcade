# Eclipse

Le Reversi entre amis, en 3D : la nuit contre le jour, autour d'un seul téléphone, ou chacun le sien. Gratuit, open source, sans compte, sans publicité, sans abonnement. Un jeu d'Evolify Arcade.

## Ce qu'on y trouve

- Les règles classiques du Reversi (Othello) : encadrement dans les huit directions, passe automatique, décompte final. Règles vérifiées sur le [règlement de la fédération mondiale](https://www.worldothello.org/about/about-othello/othello-rules/official-rules/english) et sur le nombre connu de positions jusqu'à sept coups.
- Coups possibles, nombre de jetons retournés, aperçu sous le doigt, dernier coup : chaque aide se coupe.
- Chaque pose vole depuis le côté du joueur, un trait de lumière relie les jetons qui encadrent, le nombre retourné s’affiche près du plateau, dont le bord s’allume devant qui doit jouer. On peut faire tourner le plateau, et demander un conseil contre le téléphone.
- Le Reversi classique est le jeu proposé à chaque ouverture, sans aucune règle ajoutée. Les autres modes sont à part (`src/content/modes.ts`) : express, grand, géant, à l'envers, cratères, sans coins, bords percés, ouverture libre, face à face, et sur mesure.
- L'allure se compose sans toucher aux règles : 12 couples de jetons à croiser, jetons à créer (24 couleurs, 8 matières, 12 motifs), 13 plateaux à teinter, 10 ciels et un ciel à composer, taille, vitesse, inclinaison, repères, sons, et 18 styles personnels à garder.
- Quatre leçons jouables, trois robots locaux, reprise de la partie, historique et relecture coup par coup.
- Fonctionne hors ligne une fois ouvert, et s'installe sur l'écran d'accueil.

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5206
npm test         # règles, horloge, robots, liaison
npm run types
npm run build    # écrit dist/
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. `npm run artefact` prépare la version pour Claude dans `dist-artefact/`.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/eclipse/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Organisation du code

| Dossier | Rôle | Dépend de |
|---|---|---|
| `src/engine/` | règles (`reversi.ts`), partie et horloge (`game.ts`), robot (`bot.ts`) | rien |
| `src/content/` | portraits, position de démonstration | règles |
| `src/scene/` | plateau, jetons, matières, ciels et animations, en WebGL 2 sans bibliothèque | rien |
| `src/audio/` | sons calculés et vibrations | rien |
| `src/net/` | liaison entre deux appareils, sans rapport avec le Reversi | rien |
| `src/store.ts` | profils, réglages, historique (stockage local) | rien |
| `src/table.ts` | relie partie, scène, sons et liaison | les précédents |
| `src/ui/`, `src/app.tsx` | écrans | React |

Ajouter un jeton : une entrée dans `src/scene/faces.ts`. Ajouter un plateau ou un ciel : une entrée dans `src/scene/places.ts`. Puis `node outils/build.mjs --dev && npm run apercus` refait les vignettes (demande Playwright).

## Jouer à deux téléphones

Le téléphone qui invite est l'**hôte** : il garde la partie, vérifie chaque coup et envoie l'état complet. L'autre ne fait que proposer ses coups. Si un message se perd, le suivant répare tout.

Trois chemins existent :

1. **Avec un code ou un seul QR code.** Les deux téléphones se trouvent grâce à des relais de messages publics et gratuits (EMQX, HiveMQ, Mosquitto). Tout ce qui y passe est chiffré (AES-GCM) avec une clé tirée du code de la partie. Dès que possible, la liaison passe en direct par WebRTC. Sinon, elle reste sur les relais.
2. **Sans serveur de messages, avec deux QR codes.** L'ami scanne l'invitation, l'hôte scanne la réponse, puis les téléphones se parlent directement par WebRTC. Un serveur STUN public (Google) aide à trouver l'adresse, sauf si on vide `stun` dans `config.js`. Il reste alors le même Wi-Fi.
3. **Dans Claude.** Les vues d'artefact interdisent WebRTC et les relais. Le jeu utilise la « salle » partagée de l'artefact, et la partie se rejoint avec le code.

Les relais sont facultatifs. Vider `relays` dans `public/config.js` les retire : il reste la liaison directe.

### Limites à connaître

- Les relais publics n'offrent aucune garantie de service. Pour un usage important, installer son propre relais MQTT et mettre son adresse dans `config.js`.
- La liaison directe échoue sur certains réseaux mobiles ou d'entreprise. Il faudrait un serveur TURN, payant ou à héberger. Le jeu ne le cache pas : il propose de passer sur le même Wi-Fi.
- L'hôte fait autorité. Un hôte qui modifierait le code de son jeu pourrait tricher. Au Reversi tout est visible, donc rien n'est secret, mais ce mode est fait pour des amis, pas pour un classement.
- Quiconque a le code peut lire la partie. Le premier arrivé prend la place, les suivants sont refusés.
- Avec un code, une partie interrompue se reprend depuis l'accueil, page rechargée comprise. Avec deux QR codes, il faut refaire l'échange, mais la position est gardée tant que l'hôte n'a pas fermé le jeu.

## Vie privée et secrets

Profils, réglages et parties restent dans le stockage local de l'appareil. Aucune mesure d'audience. Le dépôt ne contient ni clé, ni mot de passe, ni identifiant de compte.

## Licence

MIT. Voir `LICENSE` et `LICENCES.md`.
