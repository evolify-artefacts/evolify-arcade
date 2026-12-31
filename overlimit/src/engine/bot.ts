/* OVERLIMIT — un joueur automatique honnête : il ne lit que ce que tout le monde voit (et la carte qu'il a écoutée). */
import { BKIND, bkind, LIFE, NUM, PLUS, STOP, targets } from './base.ts'; import { type Act, BOOST, type Card, danger, fam, FULL, FUSE, KINDS, left, NF, OVER, OVER_AT, type Pub, tally, TOOL, val } from './rules.ts';
/** ce que vaut, en moyenne, une carte de plus ; 1 : autant que s'arrêter */
export function worth(P: Pub, p: number, deep = 1): number {
  const R = P.racks[p], st = P.cfg.steep, t = tally(R, P.cfg), L = left(P), all = L.reduce((a, b) => a + Math.max(0, b), 0) || 1, others = P.ps.map((_, q) => q !== p && P.st[q] === 'safe' ? tally(P.racks[q], P.cfg).pts : 0), top = Math.max(0, ...others), alive = P.st.filter((s, q) => s === 'in' && q !== p).length;
  const win = (x: number) => x + (x > top ? P.pot * (alive ? .45 : 1) : 0), now = win(t.pts);
  /* par voie : combien de cartes restent, et leur valeur moyenne */
  const F = Array.from({ length: 7 }, () => [0, 0]); KINDS.forEach((k, i) => { const w = Math.max(0, L[i]); F[k.f][0] += w; F[k.f][1] += w * k.v; }); for (const f of F) { f[1] /= f[0] || 1; f[0] /= all; }
  const score = (n: number[], s: number, m: number) => { let lit = 0, hot = 0; for (const x of n) { if (x) lit++; if (x > 1) hot++; } return win(s * m + (lit === NF ? FULL : 0) + (hot >= OVER_AT ? OVER : 0)); };
  /* on regarde quelques cartes plus loin : s'arrêter ou continuer, au mieux des deux */
  const ev = (n: number[], sum: number, mul: number, fuse: number, d: number): number => { let e = 0; for (let f = 0; f < 7; f++) { const [w, v] = F[f]; if (!w) continue; const n2 = f < NF ? [...n] : n; let s2 = sum, m2 = mul, z = fuse; if (f === FUSE) z++; else if (f === BOOST) m2++; else if (n[f] > 1) { if (!fuse) continue; z--; } else { n2[f]++; s2 += v; if (n2[f] === 2) m2 += st ? 2 : 1; } const stop = score(n2, s2, m2); e += w * (d > 0 ? Math.max(stop, ev(n2, s2, m2, z, d - 1)) : stop); } return e; };
  return ev(t.n, t.sum, t.mul, t.fuse, deep) / Math.max(1, now);
}
/** niveau 0 : au flair ; 1 : prudent ou joueur selon son humeur ; 2 : compte les cartes et regarde les scores */
export function think(P: Pub, p: number, lv = 1, peek: Card | null = null, r: () => number = Math.random): Act {
  if (P.cfg.base) return thinkBase(P, p, lv, r);
  const R = P.racks[p], t = tally(R, P.cfg), go: Act = { k: 'go', p }, safe: Act = { k: 'safe', p }; if (peek !== null) { const f = fam(peek); return f < NF && t.n[f] > 1 && !t.fuse ? safe : go; } if (t.fuse || !t.hot) return go; const d = danger(P, p); 
  if (P.cfg.tools && lv && P.tl[p] && t.pts > 24 && d > .24) { const o = P.ps.map((_, q) => q).filter(q => q !== p && P.st[q] === 'in' && danger(P, q) > .35).sort((a, b) => tally(P.racks[b]).pts - tally(P.racks[a]).pts); if (P.tl[p] & TOOL.larsen && o.length && r() < .6) return { k: 'larsen', p, q: o[0] }; if (P.tl[p] & TOOL.peek && P.dk && r() < .7) return { k: 'peek', p }; if (P.tl[p] & TOOL.purge && t.hot > 1 && t.boost && r() < .4) { const c = R.filter(c => fam(c) < NF && t.n[fam(c)] > 1).sort((a, b) => val(a) - val(b))[0]; if (c !== undefined) return { k: 'purge', p, c }; } }
  if (lv === 0) return d * (.4 + r() * 1.3) > .3 ? safe : go;
  let w = worth(P, p, lv === 2 ? 3 : 1) + (lv === 1 ? (r() - .5) * .45 : 0);
  /* quelqu'un va gagner : s'arrêter trop bas ne sert à rien */
  if (lv === 2 && !P.cfg.cup) { const end = P.ps.map((_, q) => P.sc[q] + (P.st[q] === 'safe' ? tally(P.racks[q], P.cfg).pts : 0)), foe = Math.max(...end.filter((_, q) => q !== p)), me = P.sc[p] + t.pts; if (foe >= P.cfg.goal && me <= foe) return go; if (me >= P.cfg.goal && me > foe + 25 && !P.st.some((s, q) => q !== p && s === 'in')) return safe; }
  return w > (lv === 2 ? .9 : 1) ? go : safe;
}
/** le jeu de base : une carte de plus rapporte-t-elle, en moyenne, plus qu'elle ne risque ? */
function thinkBase(P: Pub, p: number, lv: number, r: () => number): Act {
  const T = P.ps.map((_, q) => tally(P.racks[q], P.cfg)), t = T[p], need = P.cfg.need, sum = (q: number) => P.sc[q] + T[q].pts;
  if (P.aim) { const L = targets(P, p, P.aim.c), f = BKIND[bkind(P.aim.c)].f, foes = L.filter(q => q !== p); if (!foes.length || (!lv && r() < .5)) return { k: 'aim', p, q: L[r() * L.length | 0] }; /* un peu de hasard : à égalité, les robots ne visent pas toujours la première personne de la table */ const by = (g: (q: number) => number) => foes.map(q => ({ q, v: g(q) + r() * 5 })).sort((a, b) => b.v - a.v)[0].q;
    if (f === LIFE) return { k: 'aim', p, q: by(q => -sum(q)) }; if (f === STOP) { if (L.includes(p) && !t.fuse && t.pts > 24 && danger(P, p) > .3) return { k: 'aim', p, q: p }; return { k: 'aim', p, q: by(q => T[q].lit * 6 + sum(q) * .12 - (T[q].pts > 30 ? 12 : 0)) }; }
    if (L.includes(p) && (t.lit < 2 || t.fuse) && danger(P, p, false) < .12) return { k: 'aim', p, q: p }; return { k: 'aim', p, q: by(q => danger(P, q) * 90 + sum(q) * .1) }; }
  const go: Act = { k: 'go', p }, safe: Act = { k: 'safe', p }; if (!P.racks[p].length || t.fuse || !t.lit) return go; const d = danger(P, p); if (!lv) return d * (.5 + r()) > .3 ? safe : go;
  const L = left(P); let all = 0, gain = 0, news = 0; BKIND.forEach((k, i) => { const w = Math.max(0, L[i]); all += w; if (k.f === NUM && !t.nums.includes(k.v)) { gain += w * k.v * t.mul; news += w; } else if (k.f === PLUS) gain += w * k.v; else if (k.f === LIFE) gain += w * 6; }); all ||= 1; gain /= all; if (t.lit === need - 1) gain += news / all * (P.cfg.prime + 8); else if (lv > 1 && t.lit === need - 2) gain += (news / all) ** 2 * P.cfg.prime;
  if (lv > 1 && !P.cfg.cup) { const foe = Math.max(...P.ps.map((_, q) => q === p ? 0 : P.sc[q] + (P.st[q] === 'safe' ? T[q].pts : 0))), last = P.cfg.rounds ? P.rd >= P.cfg.rounds : foe >= P.cfg.goal; if (last && sum(p) <= foe) return go; }
  return gain + (lv === 1 ? (r() - .5) * 4 : 0) > d * t.pts ? go : safe;
}
