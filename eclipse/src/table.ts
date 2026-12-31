/* ECLIPSE — la table : relie une partie, la scène, les sons, le robot et la liaison à distance. L'interface ne fait que lire et demander. */
import { Game, type Clock, type Saved, type Why } from './engine/game.ts'; import { type Position, type Rules, type Side, cleanRules, corners, flips, legal, name, pack, rocksOf, unpack } from './engine/reversi.ts'; import { choose, type Level } from './engine/bot.ts';
import type { Stage } from './scene/stage.ts'; import { pair } from './scene/faces.ts'; import { board } from './scene/places.ts'; import { AVATARS } from './content/avatars.ts'; import { haptic, sound } from './audio/sound.ts'; import { store, type Prof } from './store.ts'; import type { Act, Link } from './net/link.ts';
export type Mode = 'local' | 'bot' | 'host' | 'guest' | 'revoir' | 'lecon';
export interface Ask { k: 'nulle' | 'undo' | 'revanche'; by: Side }
interface Wire { sid: string; s: Saved; run: boolean; a: Prof; b: Prof; hs: Side; ask: Ask | null; sc: [number, number, number] }
const okProf = (p: any): Prof => ({ id: String(p?.id || '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 16), av: /^[a-z0-9-]{2,20}$/.test(p?.av) ? p.av : 'lune' });
/** deux téléphones neufs portent le même nom et le même astre : l'hôte distingue son invité, et l'invité reçoit le résultat */
export const apart = (g: Prof, h: Prof): Prof => { const k = (s: string) => s.trim().toLocaleLowerCase('fr'), same = k(g.name) === k(h.name), i = AVATARS.findIndex(x => x.id === g.av); return { ...g, name: !same ? g.name : /^joueur 1$/i.test(g.name.trim()) ? 'Joueur 2' : `${g.name.trim().slice(0, 14)} 2`, av: g.av === h.av ? AVATARS[(i + 1) % AVATARS.length].id : g.av }; };
export const sideName = (s: Side) => { const p = pair(store.d.look.pair); return s === 1 ? p.nuit : p.jour; };

export class Table {
  g: Game; mode: Mode; a: Prof; b: Prof; sid = store.uid(); link: Link | null = null; hs: Side = 1; bot: Level = 2; ask: Ask | null = null; /** hôte, invité, nulles */ score: [number, number, number] = [0, 0, 0];
  seek: number | null = null; hov = -1; sel = -1; cur = -1; busy = false; over = false; shown = false; think = false; toast = ''; /** conseil affiché, ou -1 */ adv = -1; /** nombre retourné, montré au-dessus du jeton posé */ pop: { at: number; n: number; k: number; coin: boolean; s: Side } | null = null; private next = -1; auto = false; dead = false; only: number[] | null = null; /** jetons affichés, au fil des retournements */ n: [number, number] = [2, 2];
  private subs = new Set<() => void>(); private q: Promise<void> = Promise.resolve(); private iv: number; private pend: string | null = null; private paused = false; private low = 0; private recorded = ''; private wk: Worker | null = null; private job = 0; private ep = 0; private tt = 0;
  constructor(public st: Stage, o: { mode: Mode; a: Prof; b: Prof; clock?: Clock | null; rules?: Rules; saved?: Saved; hs?: Side; bot?: Level }) {
    this.mode = o.mode; this.a = o.a; this.b = o.b; this.hs = o.hs || 1; this.bot = o.bot || 2; this.g = o.saved ? Game.load(o.saved) : new Game(cleanRules(o.rules), o.clock || null); this.over = this.shown = !!this.g.res;
    this.iv = window.setInterval(() => this.tick(), 100); document.addEventListener('visibilitychange', this.vis); this.cues(); st.setMode('jeu'); this.fresh(); if (o.saved && this.mode !== 'guest') this.g.resume(); if (o.mode === 'bot') this.robot();
  }
  private cues() { this.st.onCue = c => { const p = store.d.snd === 'auto' ? pair(this.st.look.pair).snd : store.d.snd, b = board(this.st.look.board).snd; if (c.kind === 'pose') { sound.place(p, b, c.x); if (this.live0 && this.last0 >= 0) { const at = this.last0, coin = corners(this.g.rules.n).includes(at) && this.mode !== 'lecon'; if (c.n > 2 || coin) { const P = this.pop = { at, n: c.n, k: (this.pop?.k || 0) + 1, coin, s: this.live0 }; setTimeout(() => { if (this.pop === P) { this.pop = null; this.emit(); } }, 1500); } } if (c.n) haptic.tap(c.n > 5 ? [14, 20, 10] : 12); if (this.live0) this.bump(this.live0, false); } else if (c.kind === 'flip') { sound.flip(p, c.i, c.n, c.x); } else if (c.kind === 'land') { sound.land(p, c.x); if (this.live0) this.bump(this.live0, true); if (this.st.level > 1) haptic.tap(4); } else if (c.kind === 'eclair') sound.sweep(); else if (c.kind === 'compte') { sound.count(c.i); if (c.i % 3 === 0) haptic.tap(3); } }; }
  private live0: Side | 0 = 0; private last0 = -1; private bump(s: Side, flip: boolean) { const i = s === 1 ? 0 : 1; this.n[i]++; if (flip) this.n[1 - i]--; this.weigh(); this.emit(); }
  private weigh() { const t = this.n[0] + this.n[1]; this.st.setBalance(t ? this.n[this.bottom === 1 ? 1 : 0] / t : .5); }
  destroy() { this.dead = true; this.job++; this.wk?.terminate(); clearInterval(this.iv); clearTimeout(this.tt); document.removeEventListener('visibilitychange', this.vis); this.keep(); this.link?.close(); this.subs.clear(); this.st.onCue = () => { }; }
  on(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  emit() { this.subs.forEach(f => f()); }
  /* sur un seul appareil, l'horloge s'arrête si l'application passe en arrière-plan */
  private vis = () => { if (this.far) return; if (document.hidden) { if (this.g.since) { this.g.pause(); this.paused = true; } this.keep(); } else if (this.paused) { this.paused = false; this.g.resume(); } };

  /* ——— qui peut jouer ——— */
  get far() { return this.mode === 'host' || this.mode === 'guest'; }
  /** camp de la personne devant cet écran ; 0 = les deux */
  get side(): Side | 0 { return this.mode === 'host' ? this.hs : this.mode === 'guest' ? -this.hs as Side : this.mode === 'bot' ? this.hs : 0; }
  /** à deux téléphones, la liaison est coupée : ce qu'on voit peut être dépassé, personne n'a la main */
  get cut() { return this.far && !this.link?.alive; }
  get live() { return this.seek === null; }
  get can() { return !this.cut && !this.busy && !this.g.res && this.live && this.mode !== 'revoir' && (this.side === 0 || this.g.turn === this.side); }
  prof(c: Side) { return c === 1 ? this.a : this.b; }
  /** camp affiché en bas : le sien, sinon celui du premier joueur du téléphone */
  get bottom(): Side { return this.side || (this.mode === 'local' && this.a.id === store.d.me ? 1 : -1); }
  get at() { return this.seek ?? this.g.moves.length; }
  legal() { const L = this.g.legal; return this.only ? L.filter(i => this.only!.includes(i)) : L; }

  /* ——— affichage ——— */
  /** remet la scène exactement à l'état de la partie */
  fresh() { this.ep++; this.busy = false; this.adv = this.next = -1; this.pop = null; this.live0 = 0; this.hov = this.sel = -1; this.q = Promise.resolve(); const p = this.g.pos[this.at]; const s = this.g.score(this.at); this.n = [s.nuit, s.jour]; this.st.setBoard(p.n, rocksOf(p.n, this.g.rules.rocks)); this.st.setPosition(p.b); this.view(); this.marks(); }
  view() { this.st.setView({ flat: store.d.flat, top: -this.bottom as Side }); this.weigh(); this.st.setTurn(this.g.res && this.live ? this.g.res.win || 1 : this.g.pos[this.at].turn); this.lit(); }
  /** le bord du plateau s'allume devant le joueur au trait */
  private lit() { this.st.setLit(this.cut || this.g.res || !this.live || this.mode === 'revoir' || this.mode === 'lecon' ? 0 : this.g.turn); }
  marks() {
    const i = this.at, m = this.g.moves[i - 1], d = store.d, o: Parameters<Stage['setMarks']>[0] = { side: this.g.turn }; if (m && d.lastMove && this.mode !== 'lecon') o.last = m.at; o.cur = this.cur;
    if (this.can) { const L = this.legal(); if (d.hints || this.only) { o.legal = L; if (d.counts && !this.g.now.free) o.counts = L.map(x => flips(this.g.now, x).length); } const h = this.hov >= 0 ? this.hov : this.sel >= 0 ? this.sel : this.adv; if (h >= 0 && L.includes(h)) { o.hover = h; if (d.preview || h === this.adv) o.flips = flips(this.g.now, h); } } this.st.setMarks(o);
  }
  say(s: string, ms = 1500) { this.toast = s; clearTimeout(this.tt); this.tt = window.setTimeout(() => { this.toast = ''; this.emit(); }, ms); this.emit(); }

  /* ——— gestes ——— */
  hover(c: number) { const h = c >= 0 && this.can && this.legal().includes(c) ? c : -1; if (h === this.hov) return; this.hov = h; if (h >= 0) { this.adv = -1; haptic.tap(4); } this.marks(); }
  /** doigt levé sur une case */
  tap(c: number) {
    this.hov = -1; if (!this.live) { this.go(null); return; } if (this.busy && c >= 0 && !this.cut && !this.g.res && this.mode !== 'revoir' && (!this.side || this.side === this.g.turn) && this.legal().includes(c)) { /* touché pendant l'animation : le coup se joue dès qu'elle finit */ this.next = c; return; } if (!this.can) { if (this.cut && c >= 0 && !this.g.res) { sound.bad(); this.say('Liaison coupée', 1300); } return; } this.adv = -1; if (c < 0 || !this.legal().includes(c)) { this.sel = -1; this.marks(); if (c >= 0 && !this.g.now.b[c]) { sound.bad(); this.say(this.g.now.free ? 'Pose au centre' : 'Rien à retourner ici', 1100); } return; }
    if (store.d.twice && this.sel !== c) { this.sel = c; sound.tap(); this.marks(); this.emit(); return; } this.sel = -1; this.commit(c);
  }
  cursor(c: number) { this.cur = c; this.marks(); }

  /* ——— coups ——— */
  private commit(at: number) { this.adv = -1; const i = this.g.moves.length, ms = this.g.since ? Date.now() - this.g.since : 0; if (!this.apply(at)) return; if (this.mode === 'guest') { this.pend = pack(this.g.rules.n, at); this.link?.act({ k: 'mv', i, m: this.pend, ms }); } this.sync(); }
  private apply(at: number, spent?: number) {
    const was = this.g.res, side = this.g.turn; if (!this.g.play(at, Date.now(), spent)) { if (this.g.res && !was) this.finish(); this.emit(); return false; } this.seek = null; this.ask = null; this.anim(at, side); this.keep(); if (this.g.res) this.finish(); this.emit(); return true;
  }
  private anim(at: number, side: Side) {
    const N = this.g.moves.length, m = this.g.moves[N - 1], p = this.g.pos[N], ep = this.ep, late = () => this.dead || ep !== this.ep; this.busy = true;
    const run = async () => {
      if (late()) return; const s0 = this.g.score(N - 1); this.n = [s0.nuit, s0.jour]; this.live0 = side; this.last0 = at; this.st.setMarks({ last: store.d.lastMove ? at : undefined, side }); if (corners(p.n).includes(at) && this.mode !== 'lecon') setTimeout(() => sound.corner(), this.st.level ? 260 : 0);
      await this.st.drop(at, side, m.flipped, p.b); if (late()) return; this.live0 = 0; const s = this.g.score(N); this.n = [s.nuit, s.jour]; this.weigh(); if (N !== this.g.moves.length) return; if (m.pass && !this.g.res) { sound.pass(); haptic.tap([10, 60, 10]); const o = -side as Side; this.say(this.side ? o === this.side ? 'Aucun coup possible : tu passes' : `${this.prof(o).name || 'Joueur'} passe, rejoue` : `${sideName(o)} passe, ${sideName(side)} rejoue`, 2200); await this.st.wait(500); if (late()) return; }
      this.busy = false; this.lit(); if (!this.g.res) this.st.setTurn(this.g.turn); this.marks(); this.emit(); if (this.mode === 'bot') this.robot(); const x = this.next; this.next = -1; if (x >= 0 && this.can && this.legal().includes(x)) this.tap(x);
    }; this.q = this.q.then(run).catch(e => { console.error(e); this.fresh(); this.emit(); });
  }
  /* ——— le robot ——— */
  private robot() {
    if (this.dead || this.mode !== 'bot' || this.g.res || this.g.turn === this.side || this.busy) return; const id = ++this.job, t = Date.now(), n = this.g.moves.length, p = this.g.now, r = this.g.rules; this.think = true; this.emit();
    const done = (at: number) => setTimeout(() => { if (id !== this.job || this.dead) return; if (this.g.moves.length !== n) return; this.think = false; if (this.seek !== null) { this.seek = null; this.fresh(); } this.apply(at); }, Math.max(0, (store.d.level ? 620 : 250) - (Date.now() - t)));
    const here = () => done(choose(p, r, this.bot, 160)); try { this.wk ||= new Worker(new URL('js/robot.js', document.baseURI), { type: 'module' }); this.wk.onmessage = e => { if (e.data.id === id) done(e.data.at); }; this.wk.onerror = () => { this.wk = null; if (id === this.job) here(); }; this.wk.postMessage({ id, p, r, l: this.bot, ms: 420 }); } catch { here(); }
  }

  /** un conseil, contre le téléphone seulement : le coup que jouerait le meilleur niveau */
  advise() { if (this.mode !== 'bot' || !this.can) return; const n = this.g.moves.length, p = this.g.now, r = this.g.rules, id = ++this.job, show = (at: number) => { if (id !== this.job || this.dead || this.g.moves.length !== n || !this.can) return; this.adv = at; this.sel = -1; sound.good(); this.marks(); this.emit(); }; try { this.wk ||= new Worker(new URL('js/robot.js', document.baseURI), { type: 'module' }); this.wk.onmessage = e => { if (e.data.id === id) show(e.data.at); }; this.wk.onerror = () => { this.wk = null; show(choose(p, r, 3, 200)); }; this.wk.postMessage({ id, p, r, l: 3, ms: 420 }); } catch { show(choose(p, r, 3, 200)); } }
  /** qui ouvre la partie, dit une fois au départ */
  opening() { const c = this.g.turn; this.say(this.side ? c === this.side ? 'Tu commences' : `${this.prof(c).name || 'Joueur'} commence` : `${this.prof(c).name || 'Joueur'} commence`, 1700); }
  /** part de jetons du camp de la nuit après chaque coup, et le coup où le gagnant a pris la tête pour de bon */
  get story() { const S = this.g.pos.map((_, i) => { const s = this.g.score(i); return s.nuit / Math.max(1, s.nuit + s.jour); }), w = this.g.res?.why === 'compte' ? this.g.res.win * (this.g.rules.inv ? -1 : 1) : 0; let k = -1; if (w) { k = S.length - 1; while (k > 0 && Math.sign(S[k - 1] - .5) === w) k--; } return { S, k }; }

  /* ——— parcours des coups ——— */
  go(i: number | null) { const N = this.g.moves.length; if (i !== null && this.mode !== 'revoir' && i >= N) i = null; if (i !== null) i = Math.max(0, Math.min(N, i)); const was = this.at, to = i ?? N; this.seek = i; this.hov = this.sel = -1; this.ep++; this.busy = false; this.live0 = 0;
    const s = this.g.score(to); this.n = [s.nuit, s.jour]; if (to === was + 1 && store.d.level) { const m = this.g.moves[was]; this.st.setPosition(this.g.pos[was].b); this.st.setMarks({ last: m.at }); this.weigh(); this.st.setTurn(this.g.pos[to].turn); void this.st.drop(m.at, m.side, m.flipped, this.g.pos[to].b); } else { this.st.setPosition(this.g.pos[to].b); this.view(); this.marks(); } this.emit(); if (i === null && this.mode === 'bot') this.robot(); }
  private runs = 0; async play(on: boolean) { if (this.auto === on) return; this.auto = on; const k = ++this.runs; if (on && this.at >= this.g.moves.length) this.go(0); this.emit(); while (this.auto && !this.dead && k === this.runs) { await new Promise(r => setTimeout(r, store.d.level ? 1150 : 500)); if (!this.auto || this.dead || k !== this.runs) return; const n = this.at + 1; if (n > this.g.moves.length) { this.auto = false; break; } this.go(n); } this.emit(); }

  /* ——— demandes ——— */
  undo() {
    if (!this.g.moves.length || this.g.res) return; if (this.far) { if (this.ask) return; this.request('undo'); return; } let n = 1; if (this.mode === 'bot') { const M = this.g.moves; while (n < M.length && M[M.length - n].side !== this.side) n++; if (M[M.length - n].side !== this.side) return; this.job++; this.think = false; }
    this.g.undo(n); this.seek = null; this.fresh(); this.keep(); sound.tap(); this.emit(); if (this.mode === 'bot') this.robot();
  }
  request(k: Ask['k']) { const s = this.side; if (!s) return; if (this.mode === 'guest') this.link?.act({ k: 'ask', a: k }); this.setAsk({ k, by: s }); }
  private setAsk(a: Ask) { if (this.ask && this.ask.k === a.k && this.ask.by !== a.by) { if (this.mode !== 'guest') this.settle(true); return; } this.ask = a; if (a.by !== this.side) { sound.join(); haptic.tap(12); } this.sync(); this.emit(); }
  reply(ok: boolean) { if (!this.ask) return; if (this.mode === 'guest') { this.link?.act({ k: 'rep', ok, a: this.ask.k }); this.ask = null; this.emit(); return; } this.settle(ok); }
  private settle(ok: boolean) { const a = this.ask; this.ask = null; if (a && !ok && a.by === this.side) { sound.bad(); this.say('Demande refusée', 1900); } if (a && ok) { if (a.k === 'nulle') this.end(0, 'accord'); else if (a.k === 'undo') { const M = this.g.moves; let n = 1; while (n < M.length && M[M.length - n].side !== a.by) n++; if (M.length) { this.g.undo(n); this.seek = null; this.fresh(); this.keep(); } } else this.rematch(); } this.sync(); this.emit(); }
  resign() { const c = this.side || this.g.turn; if (this.mode === 'guest') this.link?.act({ k: 'abandon' }); this.end(-c as Side, 'abandon'); }
  draw() { if (this.far) this.request('nulle'); else this.end(0, 'accord'); }
  private end(win: Side | 0, why: Why) { if (this.g.res) return; this.job++; this.think = false; this.g.end(win, why); this.finish(); this.sync(); this.emit(); }
  /** revanche : les camps s'échangent */
  rematch() { if (this.mode === 'guest') { this.request('revanche'); return; } this.hs = -this.hs as Side; const a = this.a; this.a = this.b; this.b = a; this.sid = store.uid(); this.g = new Game(this.g.rules, this.g.clock); this.over = this.shown = false; this.ask = null; this.seek = null; this.fresh(); void this.st.arrive(); sound.start(); this.keep(); this.sync(); this.emit(); if (this.mode === 'bot') this.robot(); }
  private tick() { if (this.dead) return; this.relink(); const c = this.g.turn, r = this.g.since ? this.g.remaining(c) : 1e9; if (r < 10000 && (!this.side || this.side === c)) { const s = Math.ceil(r / 1000); if (s !== this.low && s > 0) { this.low = s; sound.low(); } } if (this.mode === 'guest') return; if (this.g.tick()) { this.job++; this.think = false; this.finish(); this.sync(); this.emit(); } }

  /* ——— fin ——— */
  private finish() {
    const r = this.g.res; if (!r || this.over) return; this.over = true; this.hov = this.sel = -1; this.lit(); if (this.mode === 'lecon' || this.mode === 'revoir') return; if (this.mode !== 'guest') { const me = this.mode === 'local' ? store.d.me : this.prof(this.hs).id, i = r.win === 0 ? 2 : this.prof(r.win).id === me ? 0 : 1; this.score = this.score.map((x, k) => x + +(k === i)) as [number, number, number]; } this.record(); const ep = this.ep;
    this.q = this.q.then(async () => {
      const late = () => this.dead || ep !== this.ep || !this.over; if (late()) return; this.busy = true; this.st.setMarks({}); this.emit(); const s = this.g.score();
      if (r.why === 'compte') { await this.st.wait(450); if (late()) return; if (store.d.level) { this.n = [0, 0]; this.emit(); await this.st.tally((a, b) => { if (late()) return; this.n = [a, b]; const t = s.nuit + s.jour; this.st.setBalance(.5 + ((this.bottom === 1 ? b : a) - (this.bottom === 1 ? a : b)) / t / 2); this.emit(); }); } if (late()) return; }
      this.n = [s.nuit, s.jour]; this.weigh(); this.busy = false; this.shown = true; if (r.win) { this.st.setTurn(r.win); this.st.celebrate(r.win, store.d.victory); if (this.side && r.win !== this.side) sound.lose(); else sound.win(); haptic.tap([20, 40, 20, 40, 40]); } else sound.draw(); this.emit(); });
  }
  private record() { if (this.recorded === this.sid || !this.g.res || this.g.moves.length < 4) return; this.recorded = this.sid; const h = store.d.hist; if (h.some(x => x.id === this.sid)) return; const s = this.g.score(); store.up({ hist: [{ id: this.sid, d: Date.now(), a: this.a, b: this.b, s: this.g.save(), win: this.g.res.win, why: this.g.res.why, n: [s.nuit, s.jour] as [number, number] }, ...h].slice(0, 60), resume: null }); }
  private keep() { if (this.mode === 'local' || this.mode === 'bot') store.up({ resume: this.g.res || !this.g.moves.length ? null : { s: this.g.save(), a: this.a, b: this.b, bot: this.mode === 'bot' ? this.bot : undefined } }); }

  /* ——— à distance ——— */
  wire(): Wire { return { sid: this.sid, s: { ...this.g.save(), spent: [] }, run: !!this.g.since, a: this.a, b: this.b, hs: this.hs, ask: this.ask, sc: this.score }; }
  sync() { if (this.mode === 'host') this.link?.set(() => this.wire()); }
  /** ordre reçu de l'invité : tout est revérifié ici */
  guestAct(a: Act) {
    const me = -this.hs as Side; if (a.k === 'mv') { const at = unpack(this.g.rules.n, String(a.m)); if (this.g.res || this.g.turn !== me || a.i !== this.g.moves.length || !this.g.legal.includes(at)) { this.sync(); return; } const el = this.g.since ? Date.now() - this.g.since : 0; if (this.seek !== null) { this.seek = null; this.fresh(); } this.apply(at, Math.max(el - 600, Math.min(el, +(a.ms as number) || 0))); this.sync(); }
    else if (a.k === 'ask' && (a.a === 'nulle' || a.a === 'undo' || a.a === 'revanche')) { if ((a.a === 'revanche') === !this.g.res) return; this.setAsk({ k: a.a, by: me }); } else if (a.k === 'rep' && this.ask && this.ask.by !== me && this.ask.k === a.a) this.settle(!!a.ok); else if (a.k === 'abandon') this.end(this.hs, 'abandon');
  }
  setGuest(p: unknown) { if (this.mode !== 'host') return; const c = -this.hs as Side, q = apart(okProf(p), this.prof(this.hs)), o = this.prof(c); if (o.id === q.id && o.name === q.name && o.av === q.av) return; if (c === 1) this.a = q; else this.b = q; this.sync(); this.emit(); }
  /** la liaison vient de tomber ou de revenir */
  heal() { this.hov = this.sel = this.next = -1; this.lit(); this.marks(); this.emit(); }
  /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0;
  /** « Se reconnecter » : l'invité reprend l'état de l'hôte tel quel, l'hôte renvoie le sien */
  resync() { if (!this.link || this.recal === 1) return; this.recal = 1; this.recT = Date.now(); this.link.reconnect(); this.sync(); this.emit(); }
  private relink() { if (!this.recal) return; const dt = Date.now() - this.recT; if (this.recal === 1 && this.mode === 'host' && this.link!.lastIn > this.recT + 300) { this.recal = 2; this.recT = Date.now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } }
  /** l'invité se cale sur l'état de l'hôte */
  follow(S: Wire) {
    if (!S?.s || typeof S.s.moves !== 'string') return; const anew = this.recal === 1; const fresh = S.sid !== this.sid; this.a = okProf(S.a); this.b = okProf(S.b); this.hs = S.hs === -1 ? -1 : 1; this.score = [+S.sc?.[0] || 0, +S.sc?.[1] || 0, +S.sc?.[2] || 0]; const had = this.ask?.k, mineAsk = this.ask?.by === this.side && !this.link?.pending ? this.ask.k : '', n0 = this.g.moves.length, r0 = !!this.g.res; this.ask = S.ask && ['nulle', 'undo', 'revanche'].includes(S.ask.k) ? { k: S.ask.k, by: S.ask.by === -1 ? -1 : 1 } : this.link?.pending && this.ask?.by === this.side ? this.ask : null; if (this.ask && this.ask.by !== this.side && had !== this.ask.k) { sound.join(); haptic.tap(12); }
    const n = this.g.rules.n, mine = this.g.moves.map(m => pack(n, m.at)).join(''), want = S.s.moves; if (this.pend && (want.length > mine.length - 2 || !this.link?.pending)) this.pend = null; const ahead = this.pend && want.length === mine.length - 2 && mine.startsWith(want);
    if (anew && !ahead) { this.recal = 2; this.recT = Date.now(); } if (fresh || (!ahead && (anew ? want !== mine : !want.startsWith(mine)))) { let g: Game; try { g = Game.load(S.s); } catch { return; } const first = fresh && !want.length; this.sid = S.sid; this.g = g; this.over = this.shown = !!g.res; this.seek = null; this.pend = null; this.fresh(); if (first) { void this.st.arrive(); sound.start(); } }
    else if (!ahead) for (const x of want.slice(mine.length).match(/../g) || []) { const at = unpack(n, x); if (!this.g.legal.includes(at)) break; if (this.seek !== null) { this.seek = null; this.fresh(); } this.apply(at); }
    if (!ahead) { this.g.left = [+S.s.left[0] || 0, +S.s.left[1] || 0]; this.g.since = S.run && !this.g.res ? Date.now() : 0; if (S.s.res && !this.g.res) this.g.end(S.s.res.win, S.s.res.why); if (this.g.res) this.finish(); } if (mineAsk && !this.ask && !fresh && (mineAsk === 'revanche' || !this.g.res) && r0 === !!this.g.res && !(mineAsk === 'undo' && this.g.moves.length < n0)) { sound.bad(); this.say('Demande refusée', 1900); } this.emit();
  }
  /* ——— leçon : une position et les cases permises ——— */
  lesson(p: Position, only: number[]) { this.g = new Game(cleanRules({ n: p.n })); this.g.pos[0] = p; this.only = only.length ? only : legal(p); this.seek = null; this.over = false; this.fresh(); this.emit(); }
  names(i: number) { return name(this.g.rules.n, this.g.moves[i].at); }
}
