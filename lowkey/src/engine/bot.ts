/* LOWKEY — un joueur automatique honnête : il ne lit que la vue publique, comme une personne à la table. */
import { type Act, type Pub, type Rng, COUNTS, dec, isSuite, isTrio, lines, type View } from './rules.ts';
const MEAN = (() => { let s = 0, n = 0; for (const [v, c] of Object.entries(COUNTS)) { s += +v * c; n += c; } return s / n; })();
/** mem : ce que le joueur se rappelle des cartes retournées face cachée (mode mémoire) */
export type Mem = Record<string, number>;
const value = (P: Pub, g: View[]) => {
  let s = 0; for (const c of g) if (c.s !== 2) s += c.v ?? MEAN;
  let b = 0; for (const l of lines(P.cfg.cols, P.cfg.rows, P.cfg.out)) { const c = l.map(i => g[i]); if (c.some(x => x.s === 2)) continue; const v = c.map(x => x.v), k = v.filter(x => x !== null) as number[]; if (k.length === 3 && (isTrio(v[0]!, v[1]!, v[2]!) || (P.cfg.suites && isSuite(v[0]!, v[1]!, v[2]!)))) b = Math.max(b, k[0] + k[1] + k[2]); else { const pair = v[0] !== null && v[0] === v[1] ? v[0] : v[1] !== null && v[1] === v[2] ? v[1] : v[0] !== null && v[0] === v[2] ? v[0] : null; if (pair !== null && pair > 2) b = Math.max(b, pair * .32); } } return s - b;
};
export const known = (P: Pub, p: number, mem: Mem = {}): View[] => dec(P.g[p]).map((c, i) => c.v === null && c.seen && mem[p + ':' + i] !== undefined ? { ...c, v: mem[p + ':' + i] } : c);
export function think(P: Pub, p: number, r: Rng = Math.random, mem: Mem = {}): Act | null {
  const g = known(P, p, mem); if (P.ph === 'open') { if (P.g[p].split('').filter(c => c !== '?').length >= P.cfg.shown) return null; const o = g.map((c, i) => c.seen ? -1 : i).filter(i => i >= 0); return { k: 'open', p, i: o[Math.floor(r() * o.length)] }; }
  if (P.ph !== 'play' || P.turn !== p) return null; const base = value(P, g), hidden = g.map((c, i) => c.s === 0 && !c.seen ? i : -1).filter(i => i >= 0), late = P.call >= 0;
  const best = (v: number) => { let b = -99, k = -1; g.forEach((c, i) => { if (c.s === 2) return; const h = g.slice(); h[i] = { v, s: 1, seen: true }; let d = base - value(P, h); if (c.v === null) d += late ? 0 : .7; if (hidden.length === 1 && c.v === null && !late) { const mine = base - d; if (P.cfg.bots && P.cfg.dbl && !lowest(P, p, mine, mem)) d -= 7; } d += r() * [6, .3, 0][P.cfg.bots]; if (d > b) { b = d; k = i; } }); return { d: b, i: k }; };
  if (P.must) return { k: 'flip', p, i: hidden[Math.floor(r() * hidden.length)] };
  if (P.held) { const b = best(P.held[0]); if (P.held[1] === 'disc') return { k: 'swap', p, i: b.i }; const flipBad = P.cfg.bots > 0 && P.cfg.dbl && hidden.length === 1 && !late && !lowest(P, p, base, mem); return b.d > (hidden.length ? .4 : 0) || flipBad ? { k: 'swap', p, i: b.i } : { k: 'drop', p }; }
  if (!late && P.cfg.call && dare(P, p, base, mem)) return { k: 'call', p };
  const t = P.ds === null ? { d: -9 } : best(P.ds); return t.d > 2.6 ? { k: 'take', p } : { k: 'draw', p };
}
/* les autres ont encore un tour : on leur suppose un petit gain */
const lowest = (P: Pub, p: number, mine: number, mem: Mem) => P.g.every((_, q) => q === p || value(P, known(P, q, mem)) - 3.2 > mine);
const dare = (P: Pub, p: number, mine: number, mem: Mem) => { const h = P.left[p], margin = 3.5 + h * 1.6; return mine < 16 && P.g.every((_, q) => q === p || value(P, known(P, q, mem)) - 2 > mine + margin); };
