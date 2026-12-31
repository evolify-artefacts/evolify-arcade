/* FLEET — l'adversaire du mode solo. Il ne reçoit que ce qu'un humain verrait : la mer d'en face, jamais la flotte. */
import { type Battle, HIT, MISS, SUNK, around, scanOf, shotOf } from './battle.ts'; import { type Side, cellsOf, near8, stormCells } from './rules.ts';
export type Level = 1 | 2 | 3;
/** pour chaque case, combien de positions encore possibles la couvrent */
export function density(b: Battle, t: Side): Float64Array {
  const { n, gap } = b.r, W = b.w[t], D = new Float64Array(n * n), no = new Uint8Array(n * n); for (let c = 0; c < no.length; c++) if (W.m[c] === MISS || W.m[c] === SUNK || b.reefs.has(c)) no[c] = 1; if (gap) for (let c = 0; c < no.length; c++) if (W.m[c] === SUNK) for (const q of near8(n, c)) no[q] = 1;
  const left = b.r.fleet.filter((_, i) => !W.sunk.some(s => s.i === i)), open = W.m.some(x => x === HIT);
  for (const l of left) for (let c = 0; c < n * n; c++) for (const v of [0, 1] as const) { const C = cellsOf(n, l, { c, v }); if (!C.length || C.some(x => no[x])) continue; let h = 0; for (const x of C) if (W.m[x] === HIT) h++; if (open && !h) { for (const x of C) D[x] += .02; continue; } const w = h ? 14 ** h : 1; for (const x of C) if (!W.m[x]) D[x] += w; }
  /* un sonar vide écarte sa zone, un sonar plein l'attire */
  for (const s of W.scans) { const Z = around(n, s.c), f = Z.filter(x => W.m[x] >= HIT).length, u = Z.filter(x => !W.m[x]); if (!u.length) continue; const rest = Math.max(0, s.k - f), k = s.k === 0 ? 0 : .35 + 4 * rest / u.length; for (const x of u) D[x] *= k; } return D;
}
export function choose(b: Battle, lv: Level, R: () => number = Math.random): string {
  const t = (1 - b.turn) as Side, n = b.r.n, W = b.w[t], O = b.open(t), k = b.shots(), D = density(b, t), hot = W.m.some(x => x === HIT), pick = <X>(L: X[]) => L[R() * L.length | 0];
  if (lv > 1 && b.scansLeft(b.turn) > 0 && !hot && b.log.length > 3 && R() < .3) { const st = stormCells(b.r, b.round); let best = 0, s = -1; for (let c = 0; c < n * n; c++) { if (st.has(c)) continue; const z = around(n, c); if (z.length < 9) continue; const v = z.reduce((a, x) => a + (W.m[x] ? 0 : D[x]), 0) * (.9 + R() * .2); if (v > s) { s = v; best = c; } } return scanOf(best); }
  const out: number[] = [], rest = new Set(O); while (out.length < k && rest.size) {
    let c = -1; const L = [...rest], next = L.filter(x => [x - 1, x + 1, x - n, x + n].some(q => q >= 0 && q < n * n && (Math.abs(q % n - x % n) + Math.abs((q / n | 0) - (x / n | 0)) === 1) && W.m[q] === HIT));
    if (lv === 1) c = next.length && R() < .6 ? pick(next) : pick(L);
    else { const top = (M: number[], slack: number) => { const m = Math.max(...M.map(x => D[x])); return pick(M.filter(x => D[x] >= m * slack)); }; if (hot && next.length && (lv === 3 || R() < .9)) c = top(next, .98); else { const par = L.filter(x => (x % n + (x / n | 0)) % 2 === 0 && D[x] > 0); c = lv === 3 ? top(L, .9) : pick(par.length ? par : L); } }
    out.push(c); rest.delete(c); D[c] = 0; for (const q of near8(n, c)) D[q] *= .55; } return shotOf(out);
}
