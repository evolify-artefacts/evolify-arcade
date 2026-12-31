/* LABYRINTH — une partie : la suite des coups, l'horloge, la reprise. Toute la partie tient dans ses règles et sa liste de coups. */
import { apply, cleanRules, kind, type Rules, type State, start, why } from './maze.ts';
export interface Clock { /** temps de départ et ajout par coup, en ms */ t: number; inc: number }
export interface Saved { r: Rules; m: string; c: Clock | null; l: number[] }
export type Why = 'arrivee' | 'abandon' | 'temps' | 'accord' | 'boucle';
const sig = (s: State) => s.turn + ':' + s.pos.join() + ':' + s.br.map(b => b.e + '/' + (b.t - s.ply)).join();
export class Game {
  s: State[]; mv: string[] = []; clock: Clock | null; left: number[]; since = 0;
  constructor(r: Partial<Rules>, clock: Clock | null = null) { this.s = [start(r)]; this.clock = clock; this.left = Array(this.r.p).fill(clock?.t || 0); }
  get r() { return this.s[0].r; } get now() { return this.s[this.s.length - 1]; } get over() { return this.now.win !== -1; } get turn() { return this.now.turn; }
  get res(): { win: number; why: Why } | null { const w = this.now.win; if (w === -1) return null; const k = this.mv.length ? kind(this.mv[this.mv.length - 1]) : 'm'; return { win: w, why: w === -2 ? k === 'd' ? 'accord' : 'boucle' : k === 'x' ? 'abandon' : k === 't' ? 'temps' : 'arrivee' }; }
  /** joue si c'est permis */
  play(a: string, t = Date.now(), spent?: number): boolean {
    if (why(this.now, a).no) return false; const p = this.turn, k = kind(a); if (this.clock && !'xtd'.includes(k)) { if (this.since) this.left[p] = Math.max(0, this.left[p] - (spent ?? t - this.since)); if (this.mv.length >= this.r.p) this.left[p] += this.clock.inc; }
    const n = apply(this.now, a); this.mv.push(a); this.s.push(n);
    /* option : la même position trois fois, et la partie est nulle */
    if (this.r.z && k === 'm' && n.win === -1) { const z = sig(n); let c = 0; for (let i = this.s.length - 1; i >= 0; i--) { if (sig(this.s[i]) === z) c++; if (i && kind(this.mv[i - 1]) !== 'm') break; } if (c >= 3) n.win = -2; }
    this.since = this.clock && n.win === -1 && this.mv.length >= this.r.p ? t : 0; return true;
  }
  remaining(p: number, t = Date.now()) { return this.left[p] - (this.since && this.turn === p ? t - this.since : 0); }
  pause(t = Date.now()) { if (this.since) { this.left[this.turn] = Math.max(1, this.remaining(this.turn, t)); this.since = 0; } }
  resume(t = Date.now()) { if (this.clock && !this.over && this.mv.length >= this.r.p) this.since ||= t; }
  undo(k = 1) { k = Math.min(k, this.mv.length); if (!k) return; const run = !!this.since; this.pause(); this.mv.length -= k; this.s.length -= k; if (run) this.resume(); }
  save(): Saved { const now = Date.now(); return { r: this.r, m: this.mv.join(' '), c: this.clock, l: this.left.map((_, p) => Math.round(this.remaining(p, now))) }; }
  static load(o: Saved): Game { const c = o.c && o.c.t > 0 ? { t: +o.c.t, inc: +o.c.inc || 0 } : null, g = new Game(cleanRules(o.r), null); for (const a of String(o.m || '').split(' ').filter(Boolean).slice(0, 900)) if (!g.play(a)) break; g.clock = c; if (Array.isArray(o.l)) g.left = g.left.map((_, p) => Math.max(0, +o.l[p] || 0)); return g; }
}
