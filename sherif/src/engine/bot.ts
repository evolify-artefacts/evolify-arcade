/* SHÉRIF — un joueur automatique honnête : il ne lit que ce qui est public et ses propres jetons. Aucun appel à l'extérieur. */
import { type Act, alive, can, closed, count, BALLE, laid, type Pub, score, spare, team, top, total, worth, type V } from './rules.ts'; import type { Mine } from './wire.ts';
const vals = (s: string) => [...s].map(Number) as V[];
/** chance que les k jetons cachés du dessus soient des chapeaux, chez quelqu'un d'autre */
function calm(P: Pub, q: number, k: number, M: Mine, lv: number) {
  const s = closed(P, q); if (k > s) return 0; if (P.cp[q] >= 0 && k === 1 && P.cp[q] === s - 1) return 1;
  /* ce que la longue-vue m'a montré */ const e = M.e; if (e && e[0] === q && e[1] === s - 1) { if (e[2] === BALLE) return 0; if (k === 1) return 1; }
  const f = laid(P, q) / count(P, q); let w = Math.min(.85, Math.max(.3, lv ? .72 * f : 0) + (P.cfg.balle - 1) * .15); const bid = P.bids.some(b => b.p === q); if (lv && bid) w *= lv > 1 ? .5 : .65; if (lv > 1 && !bid && P.off[q]) w *= 1.18; if (lv > 1 && laid(P, q) > 2) w *= .8; return Math.max(0, 1 - w * k / s);
}
/** chance de retourner q chapeaux, en passant par les miens d'abord */
function odds(P: Pub, p: number, M: Mine, q: number, lv: number) {
  const mine = vals(M.s); let g = 0; for (let i = mine.length - 1; i >= 0 && g < q; i--) { if (mine[i] === BALLE) return 0; g += worth(mine[i]); }
  const k = P.ps.map(() => 0); let pr = 1; while (g < q) { let best = -1, bp = -1; for (let i = 0; i < k.length; i++) if (i !== p && closed(P, i) > k[i]) { const x = calm(P, i, k[i] + 1, M, lv) / Math.max(.01, calm(P, i, k[i], M, lv) || 1); if (x > bp) { bp = x; best = i; } } if (best < 0) return 0; k[best]++; pr *= bp; g++; } return pr;
}
/** niveau 0 : au flair ; 1 : raisonnable ; 2 : lit les mises et ment bien */
export function think(P: Pub, p: number, M: Mine, lv = 1, r: () => number = Math.random): Act | null {
  const hand = vals(M.h), T = total(P), one = <X,>(l: X[]) => l[r() * l.length | 0], hats = hand.filter(v => v !== BALLE), bullet = hand.includes(BALLE), pick = (w: number): V => bullet && (!hats.length || r() < w) ? BALLE : hats.includes(4) ? 4 : one(hats), own = vals(M.s), trap = own.includes(BALLE), others = P.ps.map((_, i) => i).filter(i => i !== p && alive(P, i));
  if (P.ph === 'pose') return laid(P, p) ? null : { k: 'put', p, v: pick([.25, .36, .34][lv]) }; if (P.turn !== p) return null;
  const fog = () => (r() - .5) * [.7, .2, .05][lv], b = top(P), danger = b && score(P, b.p) >= P.cfg.stars - 1, bar = [.4, .52, .56][lv] - (danger ? .14 : 0) + (count(P, p) === 1 ? .08 : 0); let safe = 0; for (let q = 1; q <= T; q++) if (odds(P, p, M, q, lv) + fog() >= bar) safe = q; else break;
  if (P.ph === 'tour') {
    if (P.cfg.spy && !P.spied[p] && r() < .16 * (lv + .5)) { const l = others.filter(q => !P.cfg.teams || team(q) !== team(p)), q = l.sort((x, y) => laid(P, y) - laid(P, x))[0]; if (q !== undefined && can(P, { k: 'spy', p, q })) return { k: 'spy', p, q }; }
    const must = !hand.length, grown = T - P.ps.filter((_, i) => alive(P, i)).length, eager = trap ? .05 + .06 * grown : safe >= Math.max(2, T * .4) ? [.3, .1, .06][lv] + .09 * grown + .1 * (own.length - 1) + (danger ? .2 : 0) : lv ? .03 : .15; if (must || r() < eager) { const cap = trap ? must && lv ? 1 : Math.max(1, Math.round(T * (.15 + r() * .2))) : Math.max(1, safe - (r() < .5 ? 1 : 0) - (r() < .3 ? 1 : 0)); return { k: 'bid', p, q: Math.min(T, cap) }; }
    return { k: 'put', p, v: pick(trap ? .3 : [.3, .24, .28][lv]) };
  }
  if (P.ph === 'mise') {
    const c = b!.q, pass: Act = { k: 'pass', p, b: P.bids.length }, live = others.filter(i => !P.off[i]).length; if (P.cfg.teams && team(b!.p) === team(p) && lv && r() < .8) return pass;
    if (safe > c) return { k: 'bid', p, q: r() < .18 ? safe : c + 1 }; /* un petit mensonge : on pousse en espérant être relancé */ if (trap && live > 1 && c + 1 <= T * (count(P, p) < 3 ? .3 : .5) && r() < [.12, .22, .3][lv]) return { k: 'bid', p, q: c + 1 }; if (danger && c + 1 <= T && odds(P, p, M, c + 1, lv) > .2 && r() < .5) return { k: 'bid', p, q: c + 1 }; return pass;
  }
  if (P.ph === 'leve' && closed(P, p) > 0) return { k: 'lift', p, q: p, i: P.lifts.length };
  if (P.ph === 'leve') { const l = others.filter(q => closed(P, q) > 0).map(q => ({ q, s: calm(P, q, 1, M, lv) + fog() })).sort((x, y) => y.s - x.s); return l.length ? { k: 'lift', p, q: l[0].q, i: P.lifts.length } : null; }
  if (P.ph === 'perte') { if (P.by !== p) return { k: 'draw', p, i: r() * count(P, P.by) | 0 }; const all = [...own, ...hand], h = all.filter(v => v !== BALLE && (!P.cfg.safe || spare(all, v))); return { k: 'drop', p, v: h.length > (P.cfg.safe ? 0 : 1) || !all.includes(BALLE) ? h.sort((x, y) => worth(x) - worth(y))[0] : BALLE }; }
  if (P.ph === 'nomme') return { k: 'name', p, q: [...others].sort((x, y) => P.stars[x] - P.stars[y])[0] }; return null;
}
