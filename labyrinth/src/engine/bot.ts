/* LABYRINTH — robots locaux. Ils comptent les pas de chacun et cherchent quelques coups devant, sans aucun service extérieur. */
import { apply, dist, edge, legal, moves, path, platesOf, shut, type State, step, why } from './maze.ts';
export type Level = 0 | 1 | 2;
const rate = (s: State, me: number, ply: number) => {
  if (s.win !== -1) return s.win === me ? 9000 - ply : s.win === -2 ? 0 : ply - 9000; const d = dist(s, me); let o = 99, w = 0, on = 0; for (let p = 0; p < s.r.p; p++) if (p !== me && !s.out[p]) { o = Math.min(o, dist(s, p) + (((p - s.turn + s.r.p) % s.r.p) / s.r.p)); w += s.left[p].w * 1.6 + s.left[p].k * 2 + s.left[p].b; on++; }
  return (o - d - ((me - s.turn + s.r.p) % s.r.p) / s.r.p) * 10 + s.left[me].w * 1.6 + s.left[me].k * 2 + s.left[me].b - w / Math.max(1, on);
};
/** les coups qui valent la peine d'être regardés : avancer, et gêner le chemin de l'adversaire le plus proche */
function ideas(s: State, max: number): string[] {
  const p = s.turn, n = s.r.n, m = n - 1, L = s.left[p], out: [string, number][] = [], d0 = dist(s, p); for (const x of moves(s)) out.push(['m' + x.to, 40 + (d0 - dist(s, p, true, x.to)) * 20]);
  let q = -1, dq = 99; for (let i = 0; i < s.r.p; i++) if (i !== p && !s.out[i]) { const d = dist(s, i); if (d < dq) { dq = d; q = i; } } if (q < 0) return out.map(x => x[0]);
  const seen = new Set<string>(), tryIt = (a: string) => { if (seen.has(a)) return; seen.add(a); if (why(s, a).no) return; const t = apply(s, a), g = dist(t, q) - dq, c = dist(t, p) - d0; if (g - c > 0 || (g >= 0 && c < 0)) out.push([a, (g - c) * 20 + (a[0] === 'h' || a[0] === 'v' ? 0 : 4)]); };
  if (L.w) { const w = path(s, q); for (let i = 0; i + 1 < w.length && i < 9; i++) { const a = w[i], b = w[i + 1], r = Math.min(a, b) / n | 0, c = Math.min(a, b) % n; if (Math.abs(a - b) === n) { for (const x of [c - 1, c]) if (x >= 0 && x < m) tryIt('h' + (r * m + x)); } else if (Math.abs(a - b) === 1) for (const y of [r - 1, r]) if (y >= 0 && y < m) tryIt('v' + (y * m + c)); } }
  if (L.k) { for (let i = 0; i < m * m; i++) if (s.wall[i]) tryIt('k' + i); for (const i of platesOf(s.r)) { tryIt('r' + i); tryIt('l' + i); } }
  if (L.b) { const c = s.pos[p]; for (let d = 0; d < 4; d++) { const t = step(n, c, d); if (t >= 0) { const e = edge(n, c, d); if (shut(s, e)) tryIt('b' + e); } } }
  return out.sort((a, b) => b[1] - a[1]).slice(0, max).map(x => x[0]);
}
function search(s: State, me: number, depth: number, a: number, b: number, w: number, ply: number, end: number): number {
  if (s.win !== -1 || depth <= 0) return rate(s, me, ply); if (Date.now() > end) throw 0; const L = ideas(s, w); if (!L.length) return rate(s, me, ply);
  if (s.turn === me) { let v = -1e9; for (const x of L) { v = Math.max(v, search(apply(s, x), me, depth - 1, a, b, w, ply + 1, end)); a = Math.max(a, v); if (a >= b) break; } return v; }
  let v = 1e9; for (const x of L) { v = Math.min(v, search(apply(s, x), me, depth - 1, a, b, w, ply + 1, end)); b = Math.min(b, v); if (a >= b) break; } return v;
}
/** choisit un coup ; `ban` : positions déjà vues, pour ne pas tourner en rond */
export function choose(s: State, lv: Level, ms = 700, rnd = Math.random, ban?: (a: string) => boolean): string {
  let L = ideas(s, lv === 2 ? 16 : lv === 1 ? 10 : 6); if (ban) { const k = L.filter(a => !ban(a)); if (k.length) L = k; } if (!L.length) { const all = legal(s); return all[rnd() * all.length | 0]; } const me = s.turn, win = L.find(a => apply(s, a).win === me); if (win) return win; if (L.length === 1) return L[0];
  const jit = lv === 0 ? 16 : lv === 1 ? 3 : .5, D = lv === 0 ? 1 : lv === 1 ? 2 : 6, W = lv === 2 ? 12 : 8, end = Date.now() + ms; let best = L[0], order = L;
  for (let d = lv === 2 ? 2 : D; d <= D; d++) { try { const R: [string, number][] = []; let a = -1e9; for (const x of order) { const v = search(apply(s, x), me, d - 1, a - jit * 2, 1e9, W, 1, end) + rnd() * jit; R.push([x, v]); if (v > a) a = v; } R.sort((x, y) => y[1] - x[1]); best = R[0][0]; order = R.map(x => x[0]); if (Math.abs(R[0][1]) > 8000) break; } catch (e) { if (e !== 0) throw e; break; } } return best;
}
/** les suites d'un coup sur la course de chacun : ce que montre l'aperçu */
export const effect = (s: State, a: string): number[] => { if (why(s, a).no) return []; const t = apply(s, a); return s.pos.map((_, p) => s.out[p] ? 0 : dist(t, p) - dist(s, p)); };

