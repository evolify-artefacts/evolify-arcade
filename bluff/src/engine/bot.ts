/* BLUFF — un joueur automatique honnête : il ne lit que ses dés et ce qui a été annoncé. Aucun appel à l'extérieur. */
import { type Act, atLeast, can, counts, last, least, pmf, type Pub, total, wild } from './rules.ts';
/** loi de probabilité du nombre de dés qui comptent chez les autres, en croyant un peu ce qu'ils ont annoncé */
function belief(P: Pub, p: number, hand: number[], v: number, trust: number) {
  const base = v !== 1 && wild(P) ? 1 / 3 : 1 / 6, own = hand.filter(d => counts(P, d, v)).length, n = total(P) - hand.length; let mean = 0;
  P.left.forEach((k, q) => { if (q === p || !k) return; const said = P.bids.filter(b => b.p === q); let x = base; const mine = said.filter(b => b.v === v).length; if (mine) x += trust * (.16 + .05 * Math.min(2, mine - 1)); else if (said.length) x -= trust * .035; mean += k * x; });
  const x = n ? Math.max(.03, Math.min(.85, mean / n)) : 0; return { own, n, at: (q: number) => atLeast(n, q - own, x), just: (q: number) => pmf(n, q - own, x) };
}
/** niveau 0 : au flair ; 1 : raisonnable ; 2 : écoute les annonces et sait mentir */
export function think(P: Pub, p: number, hand: number[], lv = 1, r: () => number = Math.random): Act {
  const b = last(P), T = total(P), trust = [0, .45, 1][lv], fog = [.34, .12, .03][lv], B = [0, 1, 2, 3, 4, 5, 6].map(v => v ? belief(P, p, hand, v, trust) : null), hum = () => (r() - .5) * 2 * fog;
  const L: { q: number; v: number; s: number; t: number }[] = [];
  for (let v = 1; v <= 6; v++) { const m = least(P, v); if (!m) continue; for (let q = m; q <= Math.min(T, m + (b ? 2 : Math.ceil(T / 3) + 1)); q++) { const t = B[v]!.at(q);
    /* une annonce un peu fausse passe souvent : le suivant ne sait pas. On paie le risque, on gagne à pousser l'enchère. */
    const own = B[v]!.own, push = q / T, live = t > .72 ? 1 : t + (1 - t) * (lv === 2 ? .42 : .3) * Math.min(1, t * 2.2); L.push({ q, v, t, s: live + push * (t > .6 ? .35 : .1) + (own ? .05 * own : lv === 2 && r() < .16 ? .1 : -.07) + hum() * .5 - (v === 1 && lv ? .04 : 0) }); } }
  L.sort((x, y) => y.s - x.s); const top = L[0]; if (!b) return { k: 'bid', p, q: top.q, v: top.v };
  const true_ = B[b.v]!.at(b.q), doubt = 1 - true_ + hum(), exact = B[b.v]!.just(b.q);
  if (can(P, { k: 'calza', p, b: P.bids.length }) && lv && P.left[p] < P.cfg.d && exact > .46 + hum() * .5 && exact > doubt) return { k: 'calza', p, b: P.bids.length };
  if (!top || doubt > top.s - (lv ? .02 : .06) || doubt > .9) return { k: 'dudo', p, b: P.bids.length };
  return { k: 'bid', p, q: top.q, v: top.v };
}
/** hors de son tour : un robot qui tient l'annonce pour exacte peut couper la parole */
export function cut(P: Pub, p: number, hand: number[], lv: number, r: () => number = Math.random): Act | null { const b = last(P); if (!b || !P.left[p] || P.turn === p) return null; const n = P.bids.length;
  if (can(P, { k: 'dudo', p, b: n }) && belief(P, p, hand, b.v, [0, .45, 1][lv]).at(b.q) < [.03, .07, .1][lv] && r() < .35) return { k: 'dudo', p, b: n };
  if (lv < 1 || P.left[p] >= P.cfg.d || !can(P, { k: 'calza', p, b: n })) return null; return belief(P, p, hand, b.v, 1).just(b.q) > .5 && r() < .5 ? { k: 'calza', p, b: P.bids.length } : null; }
