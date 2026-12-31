/* ECLIPSE — le Reversi d'origine, puis les modes que nous ajoutons. Le classique n'est jamais modifiable : ses règles viennent de CLASSIC. */
import { CLASSIC, type Rules } from '../engine/reversi.ts';
export interface GameMode { id: string; n: string; d: string; r: Rules }
export const CLASSIQUE: GameMode = { id: 'classique', n: 'Reversi classique', d: 'Les règles d’origine, sur 8 × 8. Le plus de jetons gagne.', r: CLASSIC };
export const MODES: GameMode[] = [
  { id: 'mini', n: 'Express', d: 'Un petit plateau de 6 × 6 : tout se joue en trois minutes.', r: { ...CLASSIC, n: 6 } },
  { id: 'grand', n: 'Grand', d: 'Un plateau de 10 × 10, pour des vagues plus longues.', r: { ...CLASSIC, n: 10 } },
  { id: 'geant', n: 'Géant', d: 'Un plateau de 12 × 12, pour une longue partie.', r: { ...CLASSIC, n: 12 } },
  { id: 'envers', n: 'À l’envers', d: 'Celui qui a le moins de jetons à la fin gagne.', r: { ...CLASSIC, inv: true } },
  { id: 'gardiens', n: 'Cratères', d: 'Quatre cratères gardent les coins. On n’y joue pas, et ils coupent les lignes.', r: { ...CLASSIC, rocks: 'gardiens' } },
  { id: 'octogone', n: 'Sans coins', d: 'Les quatre coins disparaissent : plus aucune place n’est sûre d’avance.', r: { ...CLASSIC, rocks: 'coins' } },
  { id: 'bords', n: 'Bords percés', d: 'Huit cratères sur les bords cassent les grandes lignes.', r: { ...CLASSIC, rocks: 'bords' } },
  { id: 'libre', n: 'Ouverture libre', d: 'Chacun pose deux jetons au centre, comme au XIXe siècle.', r: { ...CLASSIC, start: 'libre' } },
  { id: 'para', n: 'Face à face', d: 'Au départ, les jetons sont rangés côte à côte au lieu d’être croisés.', r: { ...CLASSIC, start: 'para' } },
];
export const modeRules = (id: string, own: Rules): Rules => id === 'perso' ? own : { ...(MODES.find(m => m.id === id) || CLASSIQUE).r };
export const modeOf = (r: Rules) => [CLASSIQUE, ...MODES].find(m => (Object.keys(m.r) as (keyof Rules)[]).every(k => m.r[k] === r[k] || (k === 'to' && !r.gift)));
