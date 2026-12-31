/* ECLIPSE — un adversaire local : recherche alpha-bêta bornée en temps. Aucun service distant. */
import { type Position, type Rules, type Side, count, flips, legal, play } from './reversi.ts';
export type Level = 1 | 2 | 3;
/** valeur des cases : les coins sont à vie, leurs voisines les donnent */
export function weights(p: Position): Int16Array {
  const { n, b } = p, w = new Int16Array(n * n), m = n - 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = Math.min(x, m - x), dy = Math.min(y, m - y), a = Math.min(dx, dy), c = Math.max(dx, dy); let v = 1; if (a === 0) v = c === 0 ? 120 : c === 1 ? -22 : 9; else if (a === 1) v = c === 1 ? -42 : -4;
    if (a <= 1 && c === 1) { const k = b[(y < n / 2 ? 0 : m) * n + (x < n / 2 ? 0 : m)]; if (k) v = 4; } w[i] = v; }
  return w;
}
function value(p: Position, s: Side, w: Int16Array, k: number): number {
  const { n, b } = p; let v = 0, mine = 0, his = 0, f = 0; for (let i = 0; i < b.length; i++) { const q = b[i]; if (!q || q === 2) continue; v += q === s ? w[i] : -w[i]; if (q === s) mine++; else his++; const x = i % n; if ((i + n < b.length && !b[i + n]) || (i >= n && !b[i - n]) || (x < n - 1 && !b[i + 1]) || (x > 0 && !b[i - 1])) f += q === s ? 1 : -1; }
  const a = legal(p, s).length, c = legal(p, -s as Side).length; if (!mine) return -9000 * k; if (!his) return 9000 * k; return k * v + 9 * (a - c) - 3 * f;
}
class Out extends Error { }
/** rend la case choisie. rnd est injectable pour les tests */
export function choose(p: Position, rules: Rules, level: Level, ms = 320, rnd: () => number = Math.random): number {
  const L = legal(p); if (L.length < 2) return L[0] ?? -1; if (p.free) return L[Math.floor(rnd() * L.length)]; const me = p.turn, k = rules.inv ? -1 : 1, w = weights(p);
  if (level === 1) { /* joue d'instinct : prend beaucoup, se trompe souvent, voit les coins une fois sur deux */
    const s = L.map(i => [i, flips(p, i).length * k + (w[i] > 100 ? 6 * k * (rnd() < .5 ? 1 : 0) : 0) + rnd() * 5] as const).sort((a, b) => b[1] - a[1]); return s[0][0]; }
  const t0 = Date.now(), lim = level === 2 ? 3 : 60, empty = count(p.b).vide; let nodes = 0;
  const go = (q: Position, d: number, al: number, be: number): number => {
    if (!(++nodes & 255) && Date.now() - t0 > ms) throw new Out(); const s = q.turn; if (d <= 0) return value(q, s, w, k); const M = legal(q); if (M.length > 1) M.sort((a, b) => k * (w[b] - w[a])); let best = -1e9;
    for (const m of M) { const r = play(q, m)!; let v: number; if (r.end) { const c = count(r.pos.b); v = k * s * (c.nuit - c.jour) * 1000; } else v = r.pass ? go(r.pos, d - 1, al, be) : -go(r.pos, d - 1, -be, -al); if (v > best) best = v; if (v > al) al = v; if (al >= be) break; } return best; };
  let order = [...L].sort((a, b) => k * (w[b] - w[a])), pick = order[0];
  for (let d = 1; d <= lim; d++) { try { let best = -1e9; const S: [number, number][] = []; for (const m of order) { const r = play(p, m)!; let v: number; if (r.end) { const c = count(r.pos.b); v = k * me * (c.nuit - c.jour) * 1000; } else { const a = level === 2 ? -1e9 : best; v = r.pass ? go(r.pos, d - 1, a, 1e9) : -go(r.pos, d - 1, -1e9, -a); } if (level === 2) v += rnd() * 14; S.push([m, v]); best = Math.max(best, v); } S.sort((a, b) => b[1] - a[1]); order = S.map(x => x[0]); pick = order[0]; } catch (e) { if (e instanceof Out) break; throw e; } if (d >= empty || Date.now() - t0 > ms) break; }
  return pick;
}
