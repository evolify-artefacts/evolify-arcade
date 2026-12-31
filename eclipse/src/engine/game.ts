/* ECLIPSE — une partie : coups, passes, horloge, résultat. Sans écran ni réseau. */
import { type Position, type Rules, type Side, type Step, begin, cleanRules, count, legal, name, pack, play, unpack } from './reversi.ts';
export type Why = 'compte' | 'accord' | 'abandon' | 'temps';
export interface Result { win: Side | 0; why: Why }
/** base (nuit, jour) et ajout par coup, en millisecondes ; null = sans horloge */
export interface Clock { base: [number, number]; inc: number }
export interface Saved { r: Rules; moves: string; clock: Clock | null; left: [number, number]; spent: number[]; res: Result | null; date: number }
export interface Played { at: number; side: Side; flipped: number[]; pass: boolean }
const ix = (c: Side) => c === 1 ? 0 : 1;
export class Game {
  rules: Rules; pos: Position[]; moves: Played[] = []; clock: Clock | null; left: [number, number]; spent: number[] = []; res: Result | null = null; date = Date.now();
  /** instant où l'horloge du joueur au trait a démarré ; 0 = arrêtée */
  since = 0; private L: number[] | null = null;
  constructor(r: Rules, clock: Clock | null = null) { this.rules = r; this.pos = [begin(r)]; this.clock = clock; this.left = clock ? [...clock.base] : [0, 0]; }
  get now() { return this.pos[this.pos.length - 1]; }
  get turn(): Side { return this.now.turn; }
  get legal() { return this.L ||= this.res ? [] : legal(this.now); }
  score(i = this.moves.length) { return count(this.pos[i].b); }
  play(at: number, t = Date.now(), spent?: number): boolean {
    if (this.res) return false; const c = this.turn, s = play(this.now, at); if (!s) return false; const ms = this.since ? Math.max(0, spent ?? t - this.since) : 0;
    /* l'horloge part après le premier coup de chaque camp */
    if (this.clock && this.since) { this.left[ix(c)] -= ms; if (this.left[ix(c)] <= 0) { this.left[ix(c)] = 0; this.flag(c); return false; } }
    if (this.clock && this.moves.length >= 2) this.left[ix(c)] += this.clock.inc;
    this.push(at, c, s); this.spent.push(ms); this.since = this.clock && !this.res && this.moves.length >= 2 ? t : 0; return true;
  }
  private push(at: number, side: Side, s: Step) { this.moves.push({ at, side, flipped: s.flipped, pass: s.pass }); this.pos.push(s.pos); this.L = null; if (s.end) this.judge(); }
  private judge() { const { nuit, jour } = this.score(), d = Math.sign(nuit - jour) * (this.rules.inv ? -1 : 1); this.res = { win: (d || 0) as Side | 0, why: 'compte' }; }
  private flag(c: Side) { this.res = { win: -c as Side, why: 'temps' }; this.since = 0; this.L = null; }
  tick(t = Date.now()) { if (!this.res && this.since && this.remaining(this.turn, t) <= 0) { this.left[ix(this.turn)] = 0; this.flag(this.turn); return true; } return false; }
  remaining(c: Side, t = Date.now()) { return Math.max(0, this.left[ix(c)] - (this.since && c === this.turn && !this.res ? t - this.since : 0)); }
  pause(t = Date.now()) { if (this.since) { this.left[ix(this.turn)] = this.remaining(this.turn, t); this.since = 0; } }
  resume(t = Date.now()) { if (this.clock && !this.res && !this.since && this.moves.length >= 2) this.since = t; }
  end(win: Side | 0, why: Why) { if (this.res) return; this.pause(); this.res = { win, why }; this.L = null; }
  /** reprend n coups ; le temps dépensé est rendu */
  undo(n = 1, t = Date.now()) {
    n = Math.min(n, this.moves.length); if (!n) return false; this.pause(t); this.res = null;
    for (; n > 0; n--) { const i = this.moves.length - 1, m = this.moves.pop()!, ms = this.spent.pop() || 0; this.pos.pop(); if (this.clock) this.left[ix(m.side)] += ms - (i >= 2 ? this.clock.inc : 0); }
    this.L = null; this.resume(t); return true;
  }
  save(t = Date.now()): Saved { return { r: this.rules, moves: this.moves.map(m => pack(this.rules.n, m.at)).join(''), clock: this.clock, left: [this.remaining(1, t), this.remaining(-1, t)], spent: this.spent, res: this.res, date: this.date }; }
  static load(s: Saved): Game {
    const g = new Game(cleanRules(s.r), s.clock); for (const x of String(s.moves).match(/../g) || []) { const at = unpack(g.rules.n, x), c = g.turn, st = g.res ? null : play(g.now, at); if (!st) throw new Error('coup invalide'); g.push(at, c, st); }
    g.spent = [...(s.spent || [])]; g.left = [+s.left?.[0] || 0, +s.left?.[1] || 0]; g.date = s.date || Date.now(); g.res = s.res || g.res; g.L = null; return g;
  }
  names() { return this.moves.map(m => name(this.rules.n, m.at)); }
}
