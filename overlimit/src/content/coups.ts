/* OVERLIMIT — les coups bas expliqués : une phrase par carte, la même dans les règles, les réglages et le paquet */
import { BAD, DROP, DUO, FOUR, GIFT, GOLD, HALF, LUCK, MINUS, MORE, RING, SHIELD, STEAL, SWAP, TWIN, ZERO } from '../engine/base.ts';
export const DIT: Record<number, string> = {
  [ZERO]: 'Ta manche vaut zéro, sauf si tu réunis les sept numéros. Interdit de s’arrêter tant que tu l’as.',
  [BAD]: 'Toutes tes autres cartes partent, il ne reste que lui. Il ne fait jamais sauter.',
  [LUCK]: 'Tu peux avoir un deuxième 13 sans sauter, et les deux comptent. Pas un troisième.',
  [TWIN]: 'Il compte pour deux numéros vers les sept.',
  [GOLD]: 'Il n’y a qu’un 1 dans le paquet, et il vaut 20 points. Tout le monde va le vouloir.',
  [MINUS]: 'De −2 à −10. Donne-la à quelqu’un, même à l’abri : ses points baissent.',
  [HALF]: 'Donne-la à quelqu’un : le total de ses numéros est divisé par deux.',
  [MORE]: 'Choisis qui prend une carte de plus, puis s’arrête.',
  [SWAP]: 'Échange deux cartes entre deux personnes, toi ou non.',
  [STEAL]: 'Prends une carte devant quelqu’un et pose-la chez toi.',
  [DROP]: 'Retire une carte devant quelqu’un, ou devant toi.',
  [FOUR]: 'Choisis qui prend quatre cartes à la suite.',
  [GIFT]: 'Donne une de tes cartes à quelqu’un. S’il a déjà ce numéro, il saute.',
  [RING]: 'Chacun passe son plus gros numéro à la personne suivante, tous ensemble.',
  [DUO]: 'Choisis quelqu’un : vous piochez une carte chacun.',
  [SHIELD]: 'Garde-le devant toi : il bloque le prochain coup des autres.',
};
/** celles du jeu de société, puis celles inventées pour Overlimit */
export const CONNUS = [ZERO, BAD, LUCK, STEAL, SWAP, DROP, MINUS, HALF, MORE, FOUR], MAISON = [GOLD, TWIN, GIFT, RING, DUO, SHIELD];
