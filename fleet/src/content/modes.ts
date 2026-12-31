/* FLEET — le jeu de base, puis les modes que Fleet ajoute, et les mots qui les décrivent */
import { CLASSIC, type Rules, cells, cleanRules, maxCells, sameRules } from '../engine/rules.ts';
export interface ModeCard { id: string; n: string; d: string; r: Rules }
/** la bataille navale d'origine, sans rien de plus */
export const BASE: ModeCard = { id: 'base', n: 'Bataille navale', d: 'Un tir chacun son tour, dix cases sur dix, cinq navires.', r: { ...CLASSIC } };
export const EXTRA: ModeCard[] = [
  { id: 'salve', n: 'Salve', d: 'Un tir par navire encore à flot', r: { ...CLASSIC, salvo: true } },
  { id: 'sonar', n: 'Sonar', d: 'Trois sondages pour écouter l’eau', r: { ...CLASSIC, scans: 3, gap: true } },
  { id: 'tempete', n: 'Gros temps', d: 'Des rochers, et un orage qui se déplace', r: { ...CLASSIC, reefs: 6, storm: true } },
  { id: 'express', n: 'Express', d: 'Petite mer, on rejoue quand on touche', r: { ...CLASSIC, n: 8, fleet: [4, 3, 3, 2], again: true } },
];
export const MODES: ModeCard[] = [BASE, ...EXTRA];
/** flottes toutes prêtes */
export const FLEETS: { n: string; f: number[] }[] = [{ n: 'Officielle', f: [5, 4, 3, 3, 2] }, { n: 'Dix petits', f: [4, 3, 3, 2, 2, 2, 1, 1, 1, 1] }, { n: 'Géants', f: [6, 5, 5, 4] }, { n: 'Duel', f: [4, 3, 2] }, { n: 'Variés', f: [19, 16, 14, 11, 2] }, { n: 'Grand bazar', f: [20, 18, 17, 14, 12, 11] }];
/** la flotte variée la plus riche qui tient dans une mer */
const MIX = [[19, 16, 14, 11, 2], [16, 14, 11, 2], [14, 11, 2], [11, 2]];
export const mixed = (n: number, gap: boolean) => MIX.find(f => cells(f) <= maxCells(n, gap)) || MIX[3];
/** des navires en angle, en croix ou sur deux lignes */
export const varied = (r: Rules) => r.fleet.some(l => l > 10);
const bare = (r: Rules) => cleanRules({ ...r, t: 0 });
export const modeOf = (r: Rules) => MODES.find(m => sameRules(bare(r), m.r));
/** ce qui diffère des règles d'un mode, en quelques mots */
export function changes(r: Rules, b: Rules): string[] {
  const o: (string | false)[] = [r.n !== b.n && `${r.n} × ${r.n}`, r.fleet.join() !== b.fleet.join() && (varied(r) ? 'bateaux variés' : `${r.fleet.length} navire${r.fleet.length > 1 ? 's' : ''}`), r.shots !== b.shots && `${r.shots} tir${r.shots > 1 ? 's' : ''} par tour`, r.salvo !== b.salvo && (r.salvo ? 'salve' : 'sans salve'), r.again !== b.again && (r.again ? 'touché, on rejoue' : 'sans rejouer'), r.hush !== b.hush && (r.hush ? 'naufrages secrets' : 'naufrages annoncés'), r.gap !== b.gap && (r.gap ? 'une case d’écart' : 'contact permis'), r.scans !== b.scans && (r.scans ? `${r.scans} sondage${r.scans > 1 ? 's' : ''}` : 'sans sonar'), r.reefs !== b.reefs && (r.reefs ? `${r.reefs} rocher${r.reefs > 1 ? 's' : ''}` : 'sans rochers'), r.storm !== b.storm && (r.storm ? 'orage' : 'sans orage')];
  return o.filter(Boolean) as string[];
}
export const ruleWords = (r: Rules) => { const m = modeOf(r); if (m) return m.n; const x = EXTRA.find(e => e.id === 'salve' ? r.salvo : e.id === 'sonar' ? r.scans : e.id === 'tempete' ? r.reefs || r.storm : false) || BASE; return [x.n, ...changes(r, x.r)].join(', '); };
/** toutes les règles en vigueur, en phrases courtes */
export const ruleList = (r: Rules): string[] => { const s = r.shots > 1 ? `Tu tires ${r.shots} fois par tour.` : 'Un tir par tour'; return [`Chacun cache ${r.fleet.length} navire${r.fleet.length > 1 ? 's' : ''} dans une grille de ${r.n} × ${r.n}, ${varied(r) ? 'tournés comme il veut' : 'couchés ou debout'}, jamais en biais.`, varied(r) ? 'Certains navires font un angle, une croix ou tiennent sur deux lignes : une case touchée ne dit pas où est la suite.' : '', r.gap ? 'Les navires gardent une case d’écart entre eux, même en diagonale.' : 'Les navires peuvent se toucher, pas se chevaucher.', r.salvo ? 'À ton tour, tu tires autant de fois que tu as de navires à flot.' : r.again ? `${s}${r.shots > 1 ? '' : '.'} Si tu touches, tu rejoues.` : r.shots > 1 ? s : `${s}, touché ou non.`, r.scans ? `Le sonar compte les cases occupées dans un carré de 3 × 3. Il remplace ton tir, ${r.scans} fois par partie.` : '', r.reefs ? 'Les rochers sont les mêmes des deux côtés : ni navire, ni tir.' : '', r.storm ? 'L’orage cache un carré de 3 × 3. Il avance d’une case à chaque tour et rebondit aux bords.' : '', r.t ? `${r.t} secondes par tour. Au bout, le tir part au hasard.` : '', r.hush ? 'Un navire coule quand toutes ses cases sont touchées, mais personne ne te le dit.' : 'Un navire coule quand toutes ses cases sont touchées.', 'Le premier qui coule toute la flotte d’en face gagne.'].filter(Boolean); };
