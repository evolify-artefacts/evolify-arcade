/* CHECKMATE — le jeu de base et les modes. Le classique est les échecs officiels, sans rien changer ; un mode n'ajoute que ce qu'il annonce. */
import { B, N, P, Q, R, START, type Position, type Side, fromFen, kingOf, start960, toFen } from './chess.ts';
export type Mode = 'classique' | '960' | 'colline' | 'trois';
/** handicap : pièce retirée au départ, et camp qui joue sans elle */
export interface Odds { p: number; c: Side }
export interface Opt { mode?: Mode; odds?: Odds; /** faux : on ne reprend aucun coup */ undo?: boolean }
export const MODES: { id: Mode; n: string; d: string }[] = [
  { id: '960', n: 'Chess960', d: 'Les pièces du dernier rang sont tirées au sort, les mêmes des deux côtés.' },
  { id: 'colline', n: 'Roi de la colline', d: 'Le premier roi qui atteint une des quatre cases du centre gagne. Le mat gagne aussi.' },
  { id: 'trois', n: 'Trois échecs', d: 'Mets le roi adverse trois fois en échec pour gagner. Le mat gagne aussi.' },
];
export const HILL = [27, 28, 35, 36];
export const modeName = (m?: Mode) => MODES.find(x => x.id === m)?.n || 'Échecs classiques';
export const okOpt = (o: any): Opt => { const r: Opt = {}; if (MODES.some(m => m.id === o?.mode)) r.mode = o.mode; if ([P, N, B, R, Q].includes(o?.odds?.p) && Math.abs(o.odds.c) === 1) r.odds = { p: o.odds.p, c: o.odds.c }; if (o?.undo === false) r.undo = false; return r; };
/** position de départ ; n choisit le tirage Chess960 */
export function startOf(o: Opt, n = Math.floor(Math.random() * 960)): string {
  const fen = o.mode === '960' ? start960(n) : START; if (!o.odds) return fen; const p = fromFen(fen), { p: k, c } = o.odds, base = c === 1 ? 0 : 56;
  /* usage ancien : le pion f, et la pièce du côté de la dame */
  let s = -1; if (k === P) s = c === 1 ? 13 : 53; else for (let i = 0; i < 8; i++) if (p.b[base + i] === k * c) { s = base + i; break; }
  if (s >= 0) { p.b[s] = 0; p.rooks = p.rooks.map(r => r === s ? -1 : r) as Position['rooks']; } return toFen(p);
}
export const onHill = (p: Position, c: Side) => { const k = kingOf(p, c); return HILL.includes(k); };
/** plus rien ne peut faire gagner ce camp dans ce mode */
export const hasForce = (p: Position, c?: Side) => p.b.some(x => { const a = Math.abs(x); return a > 0 && a < 6 && (!c || x * c > 0); });

