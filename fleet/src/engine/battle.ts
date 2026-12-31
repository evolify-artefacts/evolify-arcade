/* FLEET — la bataille. Chaque camp ne publie que deux listes : les coups qu'il tire et les réponses qu'il donne.
   Les deux téléphones rejouent ces listes et arrivent au même état. Personne n'a besoin de connaître la flotte de l'autre. */
import { type Rules, type Ship, type Side, TURN, type Turn, cells, cellsOf, near8, okFleet, reefsOf, stormCells } from './rules.ts';
/** état d'une case de mer */
export const SEA = 0, MISS = 1, HIT = 2, SUNK = 3;
export interface Sunk { i: number; s: Ship }
export interface Waters { m: Uint8Array; sunk: Sunk[]; scans: { c: number; k: number }[] }
/** un coup résolu */
export interface Entry { by: Side; turn: number; kind: 't' | 's'; c: number[]; /** par case : manqué, touché, coulé */ res: number[]; sunk: (Sunk | null)[]; k: number }
/** coup : « t12.45 » pour un tir, « s33 » pour un sonar */
export const shotOf = (c: number[]) => 't' + c.join('.'), scanOf = (c: number) => 's' + c;
export const around = (n: number, c: number) => [c, ...near8(n, c)];
export class Battle {
  turn: Side; /** tours terminés */ count = 0; win: Side | -1 = -1; log: Entry[] = []; /** mers : w[s] est la mer où se cache la flotte de s */ w: [Waters, Waters]; /** camp qui a envoyé un coup ou une réponse impossible */ bad: Side | -1 = -1;
  acts: [string[], string[]] = [[], []]; ans: [string[], string[]] = [[], []]; private at: [number, number] = [0, 0]; readonly reefs: Set<number>;
  constructor(public r: Rules, public first: Side) { this.turn = first; const sea = (): Waters => ({ m: new Uint8Array(r.n * r.n), sunk: [], scans: [] }); this.w = [sea(), sea()]; this.reefs = reefsOf(r); }
  get round() { return this.count >> 1; }
  afloat(s: Side) { return this.r.fleet.length - this.w[s].sunk.length; }
  scansLeft(s: Side) { return this.r.scans - this.w[1 - s].scans.length; }
  /** cases où l'on peut tirer dans la mer de s */
  open(s: Side): number[] { const m = this.w[s].m, st = stormCells(this.r, this.round), L: number[] = [], under: number[] = []; for (let c = 0; c < m.length; c++) if (!m[c] && !this.reefs.has(c)) (st.has(c) ? under : L).push(c); return L.length ? L : under; }
  /** tirs à jouer ce tour-ci */
  shots(s: Side = this.turn) { return Math.min(this.r.salvo ? this.afloat(s) : this.r.shots, this.open((1 - s) as Side).length); }
  /** le coup en attente d'une réponse */
  get pending(): string | null { return this.win < 0 && this.bad < 0 && this.acts[this.turn].length > this.at[this.turn] ? this.acts[this.turn][this.at[this.turn]] : null; }
  legal(a: string): number[] | null {
    const c = a.slice(1).split('.').map(Number), t = (1 - this.turn) as Side; if (!c.every(x => Number.isInteger(x) && x >= 0 && x < this.r.n ** 2)) return null;
    if (a[0] === 's') return c.length === 1 && this.scansLeft(this.turn) > 0 ? c : null; if (a[0] !== 't' || c.length !== this.shots() || new Set(c).size !== c.length) return null; const O = new Set(this.open(t)); return c.every(x => O.has(x)) ? c : null;
  }
  /** joue un coup pour le camp au trait */
  push(a: string) { if (this.win >= 0 || this.pending !== null || !this.legal(a)) return false; this.acts[this.turn].push(a); return true; }
  /** réponse honnête du défenseur, calculée depuis sa flotte */
  reply(f: Ship[]): string | null {
    const a = this.pending; if (a === null) return null; const c = this.legal(a), W = this.w[1 - this.turn], n = this.r.n; if (!c) return null; const S = f.map((s, i) => cellsOf(n, this.r.fleet[i], s)); if (a[0] === 's') return String(around(n, c[0]).filter(x => !W.m[x] && S.some(q => q.includes(x))).length);
    const m = W.m.slice(); return c.map(x => { const i = S.findIndex(q => q.includes(x)); if (i < 0) { m[x] = MISS; return 'm'; } m[x] = HIT; return S[i].every(q => m[q]) && (!this.r.hush || S.every(o => o.every(q => m[q]))) ? `c${i}-${f[i].c}${TURN[f[i].v]}` : 't'; }).join('.');
  }
  /** avance tant que la suite est connue ; rend les coups tout juste résolus */
  step(): Entry[] {
    const out: Entry[] = []; for (;;) {
      const a = this.pending; if (a === null) return out; const by = this.turn, d = (1 - by) as Side, c = this.legal(a), k = this.log.filter(e => e.by === by).length, q = this.ans[d][k]; if (!c) { this.bad = by; return out; } if (q === undefined) return out;
      const W = this.w[d], e: Entry = { by, turn: this.count, kind: a[0] as 't' | 's', c, res: [], sunk: [], k: 0 }; this.at[by]++;
      if (e.kind === 's') { e.k = Math.max(0, Math.min(9, parseInt(q, 10) || 0)); W.scans.push({ c: c[0], k: e.k }); }
      else { const P = q.split('.'); if (P.length !== c.length) { this.bad = d; return out; } for (let i = 0; i < c.length; i++) {
        const p = P[i]; if (p === 'm') { W.m[c[i]] = MISS; e.res.push(MISS); e.sunk.push(null); continue; } W.m[c[i]] = HIT; if (p === 't') { e.res.push(HIT); e.sunk.push(null); continue; }
        const z = p.match(/^c(\d+)-(\d+)([hvk-p])$/), ix = z ? +z[1] : -1, s: Ship = { c: z ? +z[2] : -1, v: (z ? TURN.indexOf(z[3]) : 0) as Turn }, C = z && this.r.fleet[ix] ? cellsOf(this.r.n, this.r.fleet[ix], s) : []; if (!C.length || W.sunk.some(o => o.i === ix) || !C.every(x => W.m[x] === HIT)) { this.bad = d; return out; }
        for (const x of C) W.m[x] = SUNK; const K = { i: ix, s }; W.sunk.push(K); e.res.push(SUNK); e.sunk.push(K); } }
      this.log.push(e); out.push(e); if (W.sunk.length === this.r.fleet.length || this.r.hush && W.m.filter(x => x >= HIT).length >= cells(this.r.fleet)) { this.win = by; return out; } if (!(this.r.again && e.res.some(x => x >= HIT))) { this.turn = d; this.count++; }
    }
  }
  /** touchés, tirs et plus longue série d'un camp */
  stats(s: Side) { let shots = 0, hits = 0, run = 0, best = 0; for (const e of this.log) if (e.by === s && e.kind === 't') for (const x of e.res) { shots++; if (x >= HIT) { hits++; run++; best = Math.max(best, run); } else run = 0; } return { shots, hits, best, sunk: this.w[1 - s].sunk.length }; }
  save(): Saved { return { r: this.r, f: this.first, a: this.acts.map(x => x.join(' ')) as [string, string], q: this.ans.map(x => x.join(' ')) as [string, string] }; }
  static load(o: Saved, r = o.r): Battle { const b = new Battle(r, o.f ? 1 : 0), L = (x: unknown) => String(x || '').split(' ').filter(Boolean); b.acts = [L(o.a?.[0]), L(o.a?.[1])]; b.ans = [L(o.q?.[0]), L(o.q?.[1])]; b.step(); return b; }
}
export interface Saved { r: Rules; f: number; a: [string, string]; q: [string, string] }
/** fin de partie : la flotte dévoilée correspond-elle à toutes les réponses données ? */
export function honest(b: Battle, s: Side, f: Ship[]): boolean {
  if (!okFleet(b.r, f)) return false; const t = new Battle(b.r, b.first); t.acts = [[...b.acts[0]], [...b.acts[1]]]; t.ans[1 - s] = [...b.ans[1 - s]];
  for (let g = 0; g < 400; g++) { t.step(); if (t.pending === null) return true; if (t.turn === s) return true; /* il manque une réponse de l'autre camp */ const q = t.reply(f), k = t.ans[s].length; if (q === null) return true; if (b.ans[s][k] === undefined) return true; if (b.ans[s][k] !== q) return false; t.ans[s].push(q); } return false;
}
/** empreinte d'une flotte : publiée avant le premier tir, vérifiée à la fin */
export async function sealFleet(f: string, salt: string): Promise<string> { if (!crypto?.subtle) return 'x'; const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fleet.v1|${salt}|${f}`))); return Array.from(h.slice(0, 16), x => x.toString(16).padStart(2, '0')).join(''); }
export const newSalt = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join('');
/** la partie, coup par coup : qui tire, quoi, et ce qu'on lui a répondu */
export interface Beat { by: Side; a: string; q: string }
export function beats(b: Battle): Beat[] { const k = [0, 0]; return b.log.map(e => { const i = k[e.by]++; return { by: e.by, a: b.acts[e.by][i], q: b.ans[1 - e.by][i] }; }); }
export const feed = (b: Battle, x: Beat): Entry | null => { b.acts[x.by].push(x.a); b.ans[1 - x.by].push(x.q); return b.step()[0] || null; };
