/* CHECKMATE — une partie : coups, horloge, nulles, résultat. Sans écran ni réseau. */
import { type Move, type Position, type Side, START, canMate, deadMaterial, fromFen, inCheck, key, legal, pack, play, san, unpack } from './chess.ts';
import { type Opt, hasForce, okOpt, onHill } from './modes.ts';

export type Why = 'mat' | 'pat' | 'materiel' | 'cinq' | '75' | 'triple' | '50' | 'accord' | 'abandon' | 'temps' | 'temps-materiel' | 'colline' | 'trois';
export interface Result { win: Side | 0; why: Why }
/** base et incrément, en millisecondes, par camp ; null = sans horloge */
export interface Clock { base: [number, number]; inc: number }
export interface Saved { fen: string; moves: string[]; clock: Clock | null; left: [number, number]; spent: number[]; res: Result | null; paused?: boolean; date: number; opt?: Opt }
const ix = (c: Side) => c === 1 ? 0 : 1;

export class Game {
  fen: string; pos: Position[]; moves: Move[] = []; sans: string[] = []; keys: string[];
  clock: Clock | null; left: [number, number]; spent: number[] = []; res: Result | null = null; date = Date.now();
  /** instant où l'horloge du joueur au trait a démarré ; 0 = arrêtée */
  since = 0;
  private L: Move[] | null = null;
  constructor(fen = START, clock: Clock | null = null, public opt: Opt = {}) { this.fen = fen; this.pos = [fromFen(fen)]; this.keys = [key(this.pos[0])]; this.clock = clock; this.left = clock ? [...clock.base] : [0, 0]; }
  get now() { return this.pos[this.pos.length - 1]; }
  get turn(): Side { return this.now.turn; }
  get legal() { return this.L ||= legal(this.now); }
  get check() { return inCheck(this.now); }
  get repeats() { const k = this.keys[this.keys.length - 1]; return this.keys.filter(x => x === k).length; }
  /** échecs donnés par les blancs, par les noirs */
  get checks(): [number, number] { const r: [number, number] = [0, 0]; this.pos.forEach((p, i) => { if (i && inCheck(p)) r[p.turn === 1 ? 1 : 0]++; }); return r; }
  /** nulle que le joueur au trait peut réclamer */
  get claim(): Why | null { return this.res ? null : this.repeats >= 3 ? 'triple' : this.now.half >= 100 ? '50' : null; }

  play(m: Move, t = Date.now(), spent?: number): boolean {
    if (this.res) return false;
    const c = this.turn, ms = this.since ? Math.max(0, spent ?? t - this.since) : 0;
    if (this.clock) {
      /* l'horloge part après le premier coup de chaque camp, comme en ligne */
      if (this.since) { this.left[ix(c)] -= ms; if (this.left[ix(c)] <= 0) { this.left[ix(c)] = 0; this.flag(c); return false; } }
      if (this.moves.length >= 2) this.left[ix(c)] += this.clock.inc;
    }
    this.push(m); this.spent.push(ms); this.judge();
    this.since = this.clock && !this.res && this.moves.length >= 2 ? t : 0;
    return true;
  }
  private push(m: Move) { this.sans.push(san(this.now, m)); this.moves.push(m); const n = play(this.now, m); this.pos.push(n); this.keys.push(key(n)); this.L = null; }
  private judge() {
    if (!this.legal.length) this.res = this.check ? { win: -this.turn as Side, why: 'mat' } : { win: 0, why: 'pat' };
    else if (this.opt.mode === 'colline' && onHill(this.now, -this.turn as Side)) this.res = { win: -this.turn as Side, why: 'colline' };
    else if (this.opt.mode === 'trois' && this.checks[this.turn === 1 ? 1 : 0] >= 3) this.res = { win: -this.turn as Side, why: 'trois' };
    else if (this.opt.mode === 'colline' ? false : this.opt.mode === 'trois' ? !hasForce(this.now) : deadMaterial(this.now)) this.res = { win: 0, why: 'materiel' };
    else if (this.repeats >= 5) this.res = { win: 0, why: 'cinq' };
    else if (this.now.half >= 150) this.res = { win: 0, why: '75' };
  }
  private flag(c: Side) { const o = -c as Side; const can = this.opt.mode === 'colline' || (this.opt.mode === 'trois' ? hasForce(this.now, o) : canMate(this.now, o)); this.res = can ? { win: o, why: 'temps' } : { win: 0, why: 'temps-materiel' }; this.since = 0; }
  /** à appeler régulièrement : fait tomber le drapeau */
  tick(t = Date.now()): boolean { if (!this.res && this.since && this.remaining(this.turn, t) <= 0) { this.left[ix(this.turn)] = 0; this.flag(this.turn); return true; } return false; }
  remaining(c: Side, t = Date.now()) { return Math.max(0, this.left[ix(c)] - (this.since && c === this.turn && !this.res ? t - this.since : 0)); }
  pause(t = Date.now()) { if (this.since) { this.left[ix(this.turn)] = this.remaining(this.turn, t); this.since = 0; } }
  resume(t = Date.now()) { if (this.clock && !this.res && !this.since && this.moves.length >= 2) this.since = t; }
  end(win: Side | 0, why: Why) { if (this.res) return; this.pause(); this.res = { win, why }; }
  /** reprend n demi-coups ; le temps déjà dépensé est rendu */
  undo(n = 1, t = Date.now()) {
    n = Math.min(n, this.moves.length); if (!n) return false;
    this.pause(t); this.res = null;
    for (; n > 0; n--) { const i = this.moves.length - 1, ms = this.spent.pop() || 0; this.moves.pop(); this.sans.pop(); this.pos.pop(); this.keys.pop(); this.L = null; if (this.clock) { const k = ix(this.turn); this.left[k] += ms - (i >= 2 ? this.clock.inc : 0); } }
    this.resume(t); return true;
  }
  save(t = Date.now()): Saved { return { fen: this.fen, moves: this.moves.map(pack), clock: this.clock, left: [this.remaining(1, t), this.remaining(-1, t)], spent: this.spent, res: this.res, date: this.date, ...(Object.keys(this.opt).length ? { opt: this.opt } : {}) }; }
  static load(s: Saved): Game {
    const g = new Game(s.fen, s.clock, okOpt(s.opt));
    for (const x of s.moves) { const m = unpack(g.now, x); if (!m) throw new Error('coup invalide'); g.push(m); }
    g.spent = [...s.spent]; g.left = [...s.left]; g.date = s.date; if (g.moves.length) g.judge(); g.res = s.res || g.res; return g;
  }
}

const LAB: Record<Why, string> = { mat: 'Normal', pat: 'Normal', materiel: 'Normal', cinq: 'Normal', '75': 'Normal', triple: 'Normal', '50': 'Normal', accord: 'Normal', abandon: 'Normal', temps: 'Time forfeit', 'temps-materiel': 'Time forfeit', colline: 'Normal', trois: 'Normal' };
export function pgn(g: Game, white: string, black: string): string {
  const r = !g.res ? '*' : g.res.win === 1 ? '1-0' : g.res.win ? '0-1' : '1/2-1/2', d = new Date(g.date), esc = (s: string) => s.replace(/[\\"]/g, '');
  const tags: [string, string][] = [['Event', 'Checkmate'], ['Site', '?'], ['Date', `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`], ['Round', '-'], ['White', esc(white)], ['Black', esc(black)], ['Result', r]];
  if (g.res) tags.push(['Termination', LAB[g.res.why]]);
  if (g.clock) tags.push(['TimeControl', `${g.clock.base[0] / 1000}+${g.clock.inc / 1000}`]);
  const v = { '960': 'Chess960', colline: 'King of the Hill', trois: 'Three-check' }[g.opt.mode as string]; if (v) tags.push(['Variant', v]); if (g.fen !== START) tags.push(['SetUp', '1'], ['FEN', g.fen]);
  const f = g.pos[0], bl = f.turn === -1; let t = '';
  g.sans.forEach((s, i) => { const k = i + (bl ? 1 : 0); t += (k % 2 === 0 ? `${f.full + (k >> 1)}. ` : i === 0 ? `${f.full}... ` : '') + s + ' '; });
  return tags.map(([a, b]) => `[${a} "${b}"]`).join('\n') + '\n\n' + t + r + '\n';
}
