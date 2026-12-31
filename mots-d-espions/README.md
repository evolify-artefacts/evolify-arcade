# Mots d'espions

Fais deviner les mots de ton équipe avec un seul indice. Un jeu de mots et d'espions en deux équipes, de quatre à vingt personnes : chacun son téléphone, ou un seul téléphone au milieu de la table. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Les règles

Le mode **Classique** suit les règles habituelles du genre, sans rien d'ajouté. Vingt-cinq mots sont sur la table. Deux équipes cherchent les leurs : neuf pour celle qui commence, huit pour l'autre. Sept mots sont neutres et un mot piège cache une mouffette. Seuls les deux chefs voient la grille secrète.

1. **Le chef donne un indice** : un seul mot et un nombre.
2. **Son équipe touche des mots**, un par un : au moins un, au plus le nombre annoncé plus un.
3. Un mot de son équipe : on peut continuer. Un mot adverse ou neutre : le tour s'arrête. La mouffette : on perd aussitôt.

La première équipe dont tous les mots sont trouvés gagne. Zéro et illimité sont permis. Quand un indice était interdit, le tour passe et un mot de l'autre équipe se découvre.

Une démonstration en six images précède la première partie, et chaque téléphone annonce son rôle à la personne qui le tient.

### Personnaliser

De 16 à 36 mots ; nombre par équipe et écart ; zéro à six mouffettes et leur effet ; deux ou trois équipes ; essais en plus ; zéro et illimité ; essai obligatoire ; mot neutre qui n'arrête pas le tour ; indice écrit ou dit, d'un mot ou plus ; accord d'une personne, de la majorité ou de tous ; durées ; qui commence ; parties à gagner ; rotation des chefs. Un bouton remet les règles d'origine, et on peut enregistrer ses propres modes.

### Nos modes, en plus

- **Surprises** : quatre mots neutres cachent un billet, un sifflet ou un double fond.
- **Trois équipes** : deux mouffettes ; une équipe qui en touche une sort.
- **Tous ensemble** : une seule équipe, dès deux personnes ; chaque fin de tour découvre un mot adverse.
- **Express** : seize mots, une minute par étape.
- **Quatre mouffettes** : quatre pièges, mais un mot neutre n'arrête pas le tour.

Un entraînement de six petites grilles se joue seul.

## Les mots

Environ 3 800 mots, quinze thèmes, un mot par ligne dans `src/content/mots/*.txt`. Un mot sorti sur un appareil ne revient que lorsque son thème est épuisé. Sur les grandes grilles, les mots trop longs pour l'étiquette sont écartés. On peut écrire ses propres listes. `npm test` refuse les doublons.

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5214
npm test         # règles, 2 000 grilles au hasard, mots, chiffrement, taille des messages
npm run types
npm run build    # écrit dist/
npm run apercus  # redessine les icônes (demande Playwright)
npm run artefact # écrit dist-artefact/, la version pour Claude
```

`dist/` est un site statique complet, à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs onglets avec une latence, une irrégularité et des pertes choisies.

### Quand un téléphone se met en veille

Une liaison coupée pendant la veille reste souvent « ouverte » pour le navigateur. Un relais renvoie nos propres messages : s'il se tait trois secondes après un envoi, la liaison est refaite aussitôt. Elle l'est aussi au retour de veille et au retour du réseau. Le bouton « Se reconnecter », toujours visible à plusieurs téléphones, refait tout et reprend l'état de l'hôte tel quel. Un geste resté en route pendant la coupure ne compte pas au tour suivant.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/mots-d-espions/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte. Trois chemins :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code de six caractères, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes, en général sur le même Wi-Fi. Certains Wi-Fi publics l'empêchent.

Quelqu'un qui recharge sa page retrouve sa place, l'hôte retrouve la grille en cours, un retardataire entre en pleine grille, et un chef absent peut être remplacé. Une tablette ou un ordinateur peut servir d'écran commun.

### Ce qui est secret, et la triche

- La grille secrète part chiffré vers les chefs, et vers eux seuls (ECDH P-256, AES-GCM). Les autres téléphones ne savent que ce qui est découvert. Des tests le vérifient.
- **L'hôte a tout dans son téléphone**, même s'il n'est pas chef. Une personne qui sait ouvrir les outils de son navigateur pourrait le lire. Sans serveur, c'est inévitable.
- Avec un seul téléphone, la grille secrète n'apparaît qu'après « Je suis le chef », et se referme si on change d'app.
- Chaque choix reçu est vérifié par l'hôte.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles et format des messages |
| `src/net` | relais, WebRTC, salle Claude, chiffrement |
| `src/scene` | lieux, matières, univers |
| `src/audio` | sons et musique calculés |
| `src/content` | mots, animaux, objets, entraînement |
| `src/ui`, `src/app.tsx` | écrans React |
| `src/table.ts` | relie le tout |
| `src/store.ts` | ce qui est gardé sur l'appareil |

Les animations se règlent (aucune, courtes, en grand) ; le réglage du système qui réduit les mouvements est suivi à la première ouverture.
