# Shérif

Un jeu de bluff au Far West, en 3D, sur le principe du jeu de sous-bocks Skull. Un jeu d'Evolify Arcade. Gratuit, sans compte, sans publicité, sans serveur à payer.

Trois jetons chapeau et un jeton balle chacun. On pose face cachée, on parie combien on peut en retourner sans tomber sur une balle, ou on piège les autres. Deux paris réussis, deux étoiles : on est le shérif.

## Jouer

- **Chacun son téléphone** : un téléphone invite (QR code ou code de six caractères), les autres rejoignent.
- **Un seul téléphone** : il passe de main en main, dit à qui c'est le tour et cache la main avant chaque changement.
- **Contre des robots** : trois niveaux.
- **Apprendre en jouant** : une partie courte contre deux robots faciles, expliquée au fil des tours. Pendant toute partie, le bouton « ? » rappelle le but et l'étape en cours.

**Classique** est le jeu de base, sans rien d'ajouté, de trois à six ; il est choisi au départ. « Personnaliser les règles » change chaque point : nombre de joueurs, étoiles à gagner, chapeaux, balles, manière de perdre un jeton, élimination, dernière chance, qui commence, temps, ce qu'on peut revoir. On garde ses règles sous un nom, ou on revient aux règles d'origine d'un geste.

Modes ajoutés, à part : Chapeau d'or, Longue-vue, Par équipes, Grande table (deux, sept ou huit joueurs), Express.

## Les règles suivies

1. Chacun a trois chapeaux et une balle, et en pose un, face cachée.
2. À son tour, on pose un jeton de plus sur sa pile, ou on parie un nombre. Sans jeton en main, on doit parier.
3. Après un pari, on monte ou on passe, jusqu'au total posé, qui arrête tout. Le plus gros parieur retourne.
4. Il retourne d'abord toute sa pile, du dessus vers le dessous, puis le dessus des autres piles, dans l'ordre de son choix. L'écran sépare ces deux étapes et refuse la pile d'un autre tant que la sienne n'est pas finie.
5. Que des chapeaux : il gagne une étoile. Deux étoiles, il gagne.
6. Une balle chez un autre : cette personne lui retire un jeton au hasard, sans le voir. Sa propre balle : il choisit en secret celui qu'il perd. Sans jeton, il est éliminé. Le dernier en jeu gagne.
7. Le parieur commence la manche suivante. S'il vient d'être éliminé, c'est la personne qui avait la balle ; s'il s'est éliminé lui-même, il désigne quelqu'un.

Sources comparées : [regles-du-jeu.net](https://www.regles-du-jeu.net/regles-de-skull/), la notice française et la notice anglaise de Space Cowboys, et l'aide de Board Game Arena. Une seule différence de forme : tout le monde pose son premier jeton en même temps, au lieu de tour à tour, ce qui ne change aucune information. La « dernière chance » de la notice (ici « chapeau de secours ») est facultative : elle est donc un réglage, coupé au départ. Avec le réglage « Personne n'est éliminé », qui n'est pas d'origine, avoir seul le plus d'étoiles suffit à partir de la vingtième manche, et la partie s'arrête à la trentième : les jetons gardés départagent, une égalité parfaite se partage.

Le nom, le thème, les textes, les personnages et les dessins sont propres à Shérif ; rien n'est repris du jeu d'origine.

## Le hasard

Tout tirage (jeton perdu, premier joueur, robots) passe par `src/engine/rules.ts` avec `crypto.getRandomValues`, sans biais, avant toute animation.

## Confidentialité et triche

- Chaque téléphone ne reçoit que ses propres jetons, chiffrés pour lui (ECDH P-256, AES-GCM). Ceux des autres n'arrivent qu'une fois retournés.
- Le téléphone qui invite tient la partie : **il connaît tous les jetons**. Quelqu'un qui modifie le programme sur ce téléphone pourrait les lire. C'est la limite d'un jeu sans serveur : jouez entre personnes de confiance.
- L'hôte vérifie chaque geste reçu. Un invité ne peut ni jouer hors de son tour, ni poser ce qu'il n'a pas.

## Liaison entre téléphones

- **Dans Claude** : la salle de l'artefact. Chaque ami doit pouvoir ouvrir l'artefact avec son compte.
- **Sur le web** : relais MQTT publics pour se trouver (messages chiffrés avec le code), puis WebRTC direct. Ces relais sont gratuits et sans garantie ; ils se changent dans `public/config.js`.
- **Sans serveur** : deux QR codes échangés, puis WebRTC direct. Certains réseaux d'entreprise ou mobiles le bloquent, faute de relais TURN.

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` en ouvre une autre. `hub.ts` refait aussi les liaisons (ou rentre dans la salle de Claude) au retour de veille, au retour du réseau, et quand l'autre bout se tait. Pendant ce temps, l'écran ne dit jamais « À toi » : il annonce qu'il vérifie, ou que le geste est en cours d'envoi. Le bouton « Se reconnecter », visible pendant toute partie à plusieurs téléphones, refait tout et reprend l'état de l'hôte tel quel.

Un téléphone qui se recharge retrouve la partie. Si quelqu'un disparaît, l'hôte peut confier sa place à un robot. Si l'hôte ferme le jeu, la partie attend son retour.

## Développer

```
npm install
npm run dev        # http://localhost:5214
npm test && npm run types
npm run build      # dist/
npm run apercus    # vignettes et icônes, après npm run build -- --dev (demande Playwright)
npm run artefact   # dist-artefact/, la version publiée dans Claude
```

Dans le code, un jeton s'appelle « alvéole » (al) et un personnage « gourmand » : ces mots viennent de la première version du jeu, qui s'appelait Stung.

`src/engine` : règles, robots, format réseau (sans écran). `src/table.ts` : le fil d'une partie. `src/scene` : rendu 3D, personnages, chapeaux, jetons, balles, lieux. `src/audio` : sons synthétisés. `src/net` : liaison. `src/ui` : écrans. `src/content` : personnages et matières.

### Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/sherif/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Limites connues

- La fluidité n'est pas mesurée sur de vrais téléphones. Le jeu baisse seul sa définition s'il ralentit, et « Animations » règle le reste.
- Le jeu à plusieurs téléphones a été essayé avec des pages d'un même navigateur, pas avec de vrais téléphones.
- La vue Claude bloque l'appareil photo et le mode hors ligne : on entre le code à la main.
- La disponibilité juridique du nom « Shérif » n'est pas vérifiée.
