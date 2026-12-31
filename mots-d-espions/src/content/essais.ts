/* MOTS D'ESPIONS — l'entraînement : des petites grilles écrites à la main, où le jeu tient le rôle du chef. */
import { CLASSIC, type State } from '../engine/rules.ts';
/** mots, contenu, puis les consignes et les valises visées */
export const ESSAIS: { w: string; k: string; q: [string, number[]][] }[] = [
  { w: 'Sable,Neige,Violon,Vague,Château,Désert,Fromage,Parasol,Fusée', k: '013004301', q: [['Plage', [0, 3, 7]], ['Roi', [4]]] },
  { w: 'Four,Marteau,Farine,Chef,Laine,Bateau,Orchestre,Baguette,Nuage', k: '010403103', q: [['Boulanger', [0, 2, 7]], ['Mouton', [4]]] },
  { w: 'Soleil,Lune,Trésor,Réveil,Hibou,Ciseaux,Sabre,Poule,Rêve', k: '100403010', q: [['Nuit', [1, 4, 8]], ['Pirate', [2, 6]]] },
  { w: 'Clown,Lait,Lion,Carotte,Jongleur,Piano,Chapiteau,Neige,Train', k: '004103001', q: [['Cirque', [0, 4, 6]], ['Blanc', [1, 7]]] },
  { w: 'Loupe,Pompier,Citron,Indice,Banane,Forêt,Guitare,Empreinte,Poussin', k: '010041300', q: [['Détective', [0, 3, 7]], ['Jaune', [2, 8]]] },
  { w: 'Girafe,Prise,Fourchette,Éclair,Ampoule,Montagne,Pile,Roi,Écharpe', k: '001403010', q: [['Électricité', [1, 4, 6]], ['Cou', [0, 8]]] },
];
export function essai(i: number, tm: [number, number][]): State { const e = ESSAIS[i % ESSAIS.length], words = e.w.split(','), F = () => words.map(() => false); return { sid: 'essai' + i, n: 1, rd: i + 1, cfg: { ...CLASSIC, mode: 'essai', cols: 3, rows: 3, solo: true, tm }, words, key: [...e.k].map(Number), open: F(), ps: [], turn: 0, start: 0, ph: 'clue', clue: null, left: 0, made: 0, log: [], sc: [0, 0], out: [false, false], win: -1, why: '', last: null, mark: [], yes: [], whis: [false, false], over: false }; }
export const conseil = (S: State) => { const e = ESSAIS[(S.rd - 1) % ESSAIS.length]; for (const [w, c] of e.q) { const l = c.filter(i => !S.open[i]); if (l.length) return { w, n: l.length }; } return null; };
