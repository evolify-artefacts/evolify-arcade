/* CHROMA — un joueur automatique honnête : il ne lit que la vue publique et sa propre main. */
import { type Act, AVERSE, BOUCLIER, type Card, echoes, fam, GEL, honest, isNum, isPlus, isWild, MANEGE, mates, mod, nearOne, playable, psit, type Pub, QUATRE, TOUR, val, wantsWho, worth } from './rules.ts';
/** niveau 0 : joue au plus simple ; 1 : garde ses forces ; 2 : vise celui qui va gagner */
export function think(P: Pub, p: number, hand: Card[], lv = 1, r: () => number = Math.random, dc: Card = -1): Act {
  const s = psit(P, dc), N = P.ps.length, nx = mod(P.turn + P.dir, N), foe = !mates(P, p, nx), need = foe ? P.nc[nx] : 9, count = [0, 0, 0, 0]; for (const c of hand) if (fam(c) < 4) count[fam(c)]++;
  const best = (skip: Card[]) => { const k = [0, 0, 0, 0]; for (const c of hand) if (!skip.includes(c) && fam(c) < 4) k[fam(c)]++; return k.indexOf(Math.max(...k)); }, seen = new Set<string>(); if (P.fam > 3) return { k: 'pick', p, f: best([]) };
  /* croire ou non à un +4 : plus il reste de cartes à celui qui l'a posé, plus il a des chances d'avoir bluffé */
  if (P.four >= 0 && r() < [.08, P.nc[P.four] > 5 ? .28 : .12, P.nc[P.four] > 3 ? .3 : .1][lv]) return { k: 'contest', p }; const danger = Math.min(...P.nc.filter((_, q) => !mates(P, p, q))) <= 2; let top: { a: Act; w: number } | null = null;
  for (const c of hand) {
    if (!playable(s, hand, c)) continue; const v = val(c), key = v + '/' + fam(c); if (seen.has(key)) continue; seen.add(key); let set = [c]; const e = echoes(s, hand, c).filter(x => x !== c);
    /* on garde pour la fin la famille qu'on a le plus */
    if (e.length && (lv || r() < .5)) { e.sort((a, b) => count[fam(a)] - count[fam(b)]); set = [c, ...e]; }
    const last = set[set.length - 1], f = isWild(v) ? best(set) : fam(last), left = hand.filter(x => !set.includes(x)), follow = left.filter(x => fam(x) === f || fam(x) === 4).length; let w = set.length * 3 + follow * .8 + r() * (lv ? .8 : 5);
    if (!left.length) w += 99; if (isWild(v)) w -= lv ? (danger ? 1 : 4) : 1; if (v === QUATRE && P.cfg.four === 'bluff' && !P.pen && !honest(s, hand)) w -= lv === 2 && need <= 2 ? 2 : 14; if (lv && danger && P.cfg.score !== 'cartes') w += worth(last) * .06; if (v === BOUCLIER) w += P.pen ? 6 : lv ? -3 : 0; if (v === GEL || isPlus(v)) w += lv === 2 ? (need <= 2 ? 7 : -.5) : 1; if (v === TOUR && lv === 2) { const b = mod(P.turn - P.dir, N); w += (P.nc[b] || 9) - need > 0 ? 2 : -1; } if (!foe && (v === GEL || isPlus(v))) w -= 5; if (v === AVERSE) w += 2;
    let q: number | undefined; if (wantsWho(P.cfg, last)) { const o = P.nc.map((n, i) => ({ n, i })).filter(x => !mates(P, p, x.i)).sort((a, b) => a.n - b.n)[0]; q = o.i; w += (left.length - o.n) * 1.500; } if (v === MANEGE || (P.cfg.seven && v === 0)) w += (left.length - P.nc[mod(p - P.dir, N)]) * 1.200; if (isNum(c)) w += 1;
    if (!top || w > top.w) top = { a: { k: 'play', p, c: set, ...(isWild(v) ? { f } : {}), ...(q !== undefined ? { q } : {}) }, w };
  }
  if (!top) return { k: P.drew ? 'pass' : 'draw', p }; return top.a;
}
/** pense-t-il à dire Chroma ? */
export const recalls = (lv: number, r: () => number = Math.random) => r() < [.72, .88, .97][lv]; /** temps de réaction d'un robot dans une course, en millisecondes : pour annoncer, contrer, ou poser une jumelle */
export const REACT = { say: [2700, 1900, 1200], catch: [2500, 1900, 1300], jump: [2600, 1800, 1100] };
export const willSay = (P: Pub, hand: Card[], dc: Card = -1) => P.cfg.call && nearOne(psit(P, dc), hand);
