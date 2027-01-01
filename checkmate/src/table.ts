/* CHECKMATE — la table : relie une partie, la scène, les sons et la liaison à distance. L'interface ne fait que lire et demander. */
import { K, type Move, type Side, castleSquares, fromFen, inCheck, kingOf, legal, pack, play, Q, refuse, START, targets, unpack } from './engine/chess.ts';
import { Game, type Clock, type Saved, type Why } from './engine/game.ts';
import { type Opt, HILL, startOf } from './engine/modes.ts'; import type { Stage } from './scene/stage.ts'; 
import { haptic, sound } from './audio/sound.ts'; import { store, type Prof } from './store.ts'; import { longMoves, shortMoves } from './envoi.ts'; import type { Act, Link } from './net/link.ts';
export type Mode = 'local' | 'host' | 'guest' | 'libre' | 'exercice' | 'legende';
export interface Ask { k: 'nulle' | 'undo' | 'revanche'; by: Side }
export interface Puzzle { f: string; k: string; n: number }
interface Wire { sid: string; s: Saved; run: boolean; w: Prof; b: Prof; hs: Side; ask: Ask | null; sc: [number, number, number] }
const okProf = (p: any): Prof => ({ id: String(p?.id || '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 16), av: /^[a-z0-9-]{2,20}$/.test(p?.av) ? p.av : 'pion' });

export class Table {
  g: Game; mode: Mode; w: Prof; b: Prof; sid = store.uid(); link: Link | null = null; hs: Side = 1; ask: Ask | null = null; score: [number, number, number] = [0, 0, 0];
  sel = -1; promo: { from: number; to: number; ms: Move[]; drop: boolean } | null = null; seek: number | null = null; busy = false; over = false; msg = ''; pz: Puzzle | null = null; pzState: '' | 'faux' | 'bien' | 'gagne' = ''; hintLv = 0; auto = false; dead = false; v = 0;
  private subs = new Set<() => void>(); private q: Promise<void> = Promise.resolve(); private iv: number; private pend: string | null = null; private paused = false; private low = 0; private recorded = '';
  constructor(public st: Stage, o: { mode: Mode; w: Prof; b: Prof; clock?: Clock | null; fen?: string; opt?: Opt; saved?: Saved; hs?: Side }) {
    this.mode = o.mode; this.w = o.w; this.b = o.b; this.hs = o.hs || 1; this.g = o.saved ? Game.load(o.saved) : new Game(o.fen || (o.opt ? startOf(o.opt) : START), o.clock || null, o.opt); this.over = !!this.g.res;
    this.iv = window.setInterval(() => this.tick(), 100); document.addEventListener('visibilitychange', this.vis); st.onCue = c => { const m = st.m, b = st.bd; if (c.kind === 'pose') sound.place(m.snd, b.snd, c.piece, c.x); else if (c.kind === 'prise') { sound.capture(st.level > 1 ? st.fxOf(c.side) : 'dissolution', m.snd, c.piece, c.x); haptic.tap([10, 24, 14]); } else if (c.kind === 'saut') sound.jump(); else if (c.kind === 'glisse') sound.slide(500); else if (c.kind === 'choc') { sound.place(m.snd, b.snd, 4, c.x, 1.2); haptic.tap(14); } else if (c.kind === 'promo') sound.promo(); else if (c.kind === 'roque') sound.castle(); else if (c.kind === 'chute') { sound.thud(); haptic.tap([30, 40, 12]); } };
    st.setPosition(this.g.now.b); this.view(); this.marks(); if (o.saved && this.mode !== 'guest') this.g.resume();
  }
  destroy() { this.dead = true; clearTimeout(this.mt); this.st.turn = 0; this.st.rush = false; clearInterval(this.iv); document.removeEventListener('visibilitychange', this.vis); this.keep(); this.link?.close(); this.subs.clear(); this.st.onCue = () => { }; }
  on(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  emit() { this.v++; this.subs.forEach(f => f()); }
  /* sur un seul appareil, l'horloge s'arrête si l'application passe en arrière-plan */
  private vis = () => { if (this.mode !== 'local') return; if (document.hidden) { if (this.g.since) { this.g.pause(); this.paused = true; } this.keep(); } else if (this.paused) { this.paused = false; this.g.resume(); } };

  /* ——— qui peut jouer ——— */
  get far() { return this.mode === 'host' || this.mode === 'guest'; }
  /** camp de la personne devant cet écran ; 0 = les deux */
  get side(): Side | 0 { return this.mode === 'host' ? this.hs : this.mode === 'guest' ? -this.hs as Side : 0; }
  /** à distance, l'autre ne répond plus : on ne joue pas et on n'annonce pas de tour tant que ce n'est pas rétabli */
  get cut() { return this.far && !!this.link && this.link.lastIn > 0 && !this.link.alive; }
  /** coup envoyé, pas encore confirmé par l'hôte */
  get unsure() { return this.mode === 'guest' && !!this.pend; }
  /** « Se reconnecter » : 1 en cours, 2 à jour */ recal: 0 | 1 | 2 = 0; private recT = 0; private force = false;
  resync() { if (!this.link || this.recal === 1) return; this.recal = 1; this.recT = Date.now(); this.force = this.mode === 'guest'; this.link.reconnect(); this.emit(); }
  get live() { return this.seek === null; }
  /* un coup peut être préparé pendant que l'autre finit de se poser : les animations font la queue */
  get can() { return !this.cut && !this.st.turning && !(this.busy && (store.d.orient === 'tour' || this.mode === 'exercice')) && !this.g.res && this.live && this.mode !== 'legende' && !this.promo && this.pzState !== 'gagne' && (this.side === 0 || this.g.turn === this.side) && !(this.mode === 'exercice' && this.g.turn !== this.pzSide); }
  get pzSide(): Side { return this.g.pos[0].turn; }
  prof(c: Side) { return c === 1 ? this.w : this.b; }
  get bottom(): Side { return this.st.flip ? -1 : 1; }
  view() {
    const d = store.d; let flip = this.st.flip; if (this.side) flip = this.manual !== null ? this.manual : this.side === -1; else if (this.mode === 'exercice') flip = this.pzSide === -1; else if (this.manual !== null) flip = this.manual; else if (this.mode === 'local' && d.orient === 'tour') flip = this.g.turn === -1; else flip = false;
    this.st.rush = this.mode === 'local' && !!this.g.clock && Math.min(...this.g.left) < 60000;
    this.st.setView({ flip, face: this.mode === 'local' && d.orient === 'face', plat: d.plat, coords: d.coords, shot: 'jeu' });
  }
  manual: boolean | null = null; rotate() { this.manual = !this.st.flip; this.view(); this.emit(); }

  /* ——— gestes ——— */
  dests(s: number) { const a = this.g.legal, r = new Map<number, Move[]>(); for (const m of a) if (m.from === s) for (const t of targets(this.g.now, m, a)) r.set(t, [...(r.get(t) || []), m]); return r; }
  mine(s: number) { return s >= 0 && this.g.now.b[s] * this.g.turn > 0; }
  /** touche : pièce visée et case visée, telles que vues à l'écran */
  tap(piece: number, square: number, near = true) {
    this.tell(''); if (!this.can) { if (!this.live) this.go(null); else if (this.cut && !this.g.res) { this.tell('Liaison coupée : je me reconnecte.'); this.emit(); } return; } const cf = this.cf; this.cf = -1; const d = this.sel >= 0 ? this.dests(this.sel) : null, hit = !d ? -1 : d.has(piece) && (near || !d.has(square)) ? piece : d.has(square) ? square : -1;
    if (hit >= 0) { if (store.d.confirm && this.mode !== 'exercice' && cf !== hit) { this.cf = hit; haptic.tap(6); this.marks(); this.emit(); return; } this.choose(this.sel, hit, false); return; } if (this.sel >= 0 && !this.mine(piece)) this.tell(this.no(this.sel, square)); if (this.held || this.msg) { this.marks(); this.emit(); return; } const s = this.mine(piece) ? piece : this.mine(square) ? square : -1; if (s >= 0 && s !== this.sel) { this.sel = s; sound.tap(); haptic.tap(6); this.tell(this.no(s)); } else { this.sel = -1; } this.marks(); this.emit();
  }
  /** une phrase courte quand un coup est refusé, plutôt qu'un silence */
  private no(from: number, to = -1) { const r = refuse(this.g.now, from, to), chk = this.g.check; return !r ? '' : r === 'bloque' ? 'Cette pièce est bloquée pour l’instant.' : r === 'roi' ? to < 0 ? 'Ton roi n’a aucune case sûre.' : 'Ton roi serait en échec sur cette case.' : r === 'cloue' ? to < 0 ? 'Cette pièce protège ton roi : elle doit rester là.' : 'Ce coup mettrait ton roi en échec.' : to < 0 ? 'Ton roi est en échec : protège-le.' : chk ? 'Ton roi est encore en échec avec ce coup.' : ''; }
  private tell(s: string) { clearTimeout(this.mt); if (s) { haptic.tap([10, 30, 10]); this.mt = window.setTimeout(() => { this.msg = ''; this.emit(); }, 2800); } this.msg = s; } private mt = 0;
  /** coup montré, en attente d'une seconde touche */ cf = -1;
  /** pièce touchée, pièce jouée */ get held() { return store.d.touch && (this.mode === 'local' || this.far) && this.sel >= 0 && this.dests(this.sel).size > 0; }
  grab(s: number) { if (!this.can || !this.mine(s) || (this.held && s !== this.sel)) return false; this.cf = -1; this.sel = s; this.marks(); if (!this.st.dragStart(s)) return false; haptic.tap(8); this.emit(); return true; }
  hover(s: number) { const h = this.sel >= 0 && this.dests(this.sel).has(s) ? s : -1; if (h !== this.hov) { this.hov = h; if (h >= 0) haptic.tap(4); this.marks(); } } private hov = -1;
  /** curseur du clavier */
  cur = -1; cursor(s: number) { this.cur = s; this.marks(); }
  release(s: number, tapped = false) { this.hov = -1; this.tell(tapped ? this.no(this.sel) : this.sel >= 0 && s >= 0 && s !== this.sel ? this.no(this.sel, s) : ''); if (this.sel >= 0 && this.dests(this.sel).has(s)) this.choose(this.sel, s, true); else { void this.st.dragEnd(-1); this.marks(); this.emit(); } }
  private choose(from: number, to: number, drop: boolean) { const ms = this.dests(from).get(to); if (!ms) return; if (ms.length > 1 && store.d.autoq && this.mode !== 'exercice') { this.commit(ms.find(m => m.promo === Q)!, drop); return; } if (ms.length > 1) { this.promo = { from, to, ms, drop }; if (drop) void this.st.dragEnd(to); this.emit(); return; } this.commit(ms[0], drop); }
  pickPromo(p: number) { const o = this.promo; if (!o) return; this.promo = null; const m = o.ms.find(x => x.promo === p); if (!m) { this.st.setPosition(this.g.now.b); this.sel = -1; this.marks(); this.emit(); return; } this.commit(m, o.drop); }

  /* ——— coups ——— */
  private commit(m: Move, drop = false) {
    if (this.mode === 'exercice') return this.answer(m, drop); const ply = this.g.moves.length, ms = this.g.since ? Date.now() - this.g.since : 0; if (!this.apply(m, drop)) return;
    if (this.mode === 'guest') { this.pend = pack(m); this.link?.act({ k: 'mv', i: ply, m: this.pend, ms }); } this.sync();
  }
  private apply(m: Move, drop = false, spent?: number) {
    const before = this.g.res; if (!this.g.play(m, Date.now(), spent)) { if (this.g.res && !before) this.finish(); this.emit(); return false; } this.sel = -1; this.seek = null; this.ask = null; this.anim(m, drop); this.keep(); if (this.g.res) this.finish(); this.emit(); return true;
  }
  private anim(m: Move, drop: boolean) {
    const after = this.g.now.b.slice(), chk = this.g.check, n = this.g.moves.length, king = chk ? kingOf(this.g.now, this.g.turn) : -1, mate = this.g.res?.why === 'mat'; this.st.setMarks(this.lastMarks(m)); this.busy = true;
    const run = async () => { if (this.dead) return; await (drop ? this.st.dropMove(m, after) : this.st.move(m, after)); if (this.dead || n !== this.g.moves.length) return; const tourne = store.d.orient === 'tour' && this.mode === 'local' && !this.g.res; if (!tourne) this.busy = false; if (chk && !mate) { sound.check(); haptic.tap([12, 30, 12]); this.st.shiver(king); } if (this.live) this.marks(); if (tourne) { this.manual = null; await this.st.wait(store.d.level && !this.st.rush ? 200 : 0); if (n !== this.g.moves.length) return; this.busy = false; this.view(); } this.emit(); };
    this.q = this.q.then(run).catch(e => { console.error(e); this.busy = false; this.st.setPosition(this.g.now.b); this.emit(); });
  }
  private lastMarks(m?: Move): Parameters<Stage['setMarks']>[0] { const hill = this.g.opt.mode === 'colline' ? { hill: HILL } : {}; if (!m || !store.d.lastMove) return hill; return { ...hill, last: m.flag === 'oo' || m.flag === 'ooo' ? [m.from, castleSquares(Math.sign(m.piece) as Side, m.flag).king] : [m.from, m.to] }; }
  marks() {
    this.st.turn = this.live && !this.cut && !this.g.res && this.mode !== 'legende' ? this.g.turn : 0; const i = this.seek ?? this.g.moves.length, p = this.g.pos[i], o: Parameters<Stage['setMarks']>[0] = this.lastMarks(this.g.moves[i - 1]); if (inCheck(p)) o.check = kingOf(p, p.turn);
    if (this.g.opt.mode === 'colline') o.hill = HILL;
    if (this.live && this.sel >= 0) { o.sel = this.sel; if (store.d.hints) { const d = this.dests(this.sel); o.dots = []; o.caps = []; for (const [t, m] of d) (m[0].capt || p.b[t] ? o.caps : o.dots).push(t); } if (this.hov >= 0) o.hover = this.hov; else if (this.cf >= 0) o.hover = this.cf; } if (this.cur >= 0 && o.hover === undefined) o.hover = this.cur; if (this.pz && this.hintLv && this.live) { const m = this.next(); if (m) o.hint = this.hintLv > 1 ? [m.from, m.to] : [m.from]; } this.st.setMarks(o);
  }
  private reset() { this.busy = false; this.tell(''); this.sel = -1; this.cf = -1; this.promo = null; this.q = Promise.resolve(); this.st.setPosition((this.seek === null ? this.g.now : this.g.pos[this.seek]).b); this.marks(); }

  /* ——— parcours des coups ——— */
  go(i: number | null) { if (i !== null && (i < 0 || i >= this.g.moves.length)) i = i < 0 ? 0 : null; const was = this.seek ?? this.g.moves.length, to = i ?? this.g.moves.length; this.seek = i; this.sel = -1; if (to === was + 1) { const m = this.g.moves[was]; this.st.setMarks(this.lastMarks(m)); void this.st.move(m, this.g.pos[to].b).then(() => this.marks()); } else { this.st.setPosition(this.g.pos[to].b); this.marks(); } this.busy = false; this.emit(); }

  /* ——— demandes ——— */
  undo() {
    if (!this.g.moves.length || this.g.opt.undo === false) return; if (this.far) { if (this.g.res || this.ask) return; this.request('undo'); return; }
    if (this.over && this.mode === 'local') return; this.g.undo(1); this.over = false; this.seek = null; this.reset(); if (store.d.orient === 'tour') this.manual = null; this.view(); this.keep(); sound.tap(); this.emit();
  }
  request(k: Ask['k']) { const s = this.side; if (!s) return; if (this.mode === 'guest') this.link?.act({ k: 'ask', a: k }); this.setAsk({ k, by: s }); }
  private setAsk(a: Ask) { if (this.ask && this.ask.k === a.k && this.ask.by !== a.by) { this.settle(true); return; } this.ask = a; if (a.by !== this.side) { sound.join(); haptic.tap(12); } this.sync(); this.emit(); }
  /** réponse à la demande de l'autre */
  reply(ok: boolean) { if (!this.ask) return; if (this.mode === 'guest') { this.link?.act({ k: 'rep', ok, a: this.ask.k }); this.ask = null; this.emit(); return; } this.settle(ok); }
  private settle(ok: boolean) { const a = this.ask; this.ask = null; if (a && ok) { if (a.k === 'nulle') this.end(0, 'accord'); else if (a.k === 'undo') { if (this.g.opt.undo === false) return; const n = this.g.turn === a.by ? 2 : 1; this.g.undo(n); this.seek = null; this.reset(); this.keep(); } else this.rematch(); } this.sync(); this.emit(); }
  resign() { const c = this.side || this.g.turn; if (this.mode === 'guest') { this.link?.act({ k: 'abandon' }); } this.end(-c as Side, 'abandon'); }
  draw() { if (this.far) this.request('nulle'); else this.end(0, 'accord'); }
  claim() { const c = this.g.claim; if (!c || (this.side && this.g.turn !== this.side)) return; if (this.mode === 'guest') this.link?.act({ k: 'claim' }); this.end(0, c); }
  private end(win: Side | 0, why: Why) { if (this.g.res) return; this.g.end(win, why); this.finish(); this.sync(); this.emit(); }
  rematch() {
    if (this.mode === 'guest') { this.request('revanche'); return; } if (this.mode === 'host') this.hs = -this.hs as Side; const w = this.w; this.w = this.b; this.b = w; const o = this.g.opt, opt: Opt = o.odds ? { ...o, odds: { p: o.odds.p, c: -o.odds.c as Side } } : o;
    this.sid = store.uid(); this.g = new Game(startOf(opt), this.g.clock, opt); this.over = false; this.ask = null; this.manual = null; this.seek = null; this.reset(); this.view(); void this.st.arrive(); sound.start(); this.keep(); this.sync(); this.emit();
  }
  /** l'hôte (ou la partie locale) relance avec de nouveaux réglages */
  private tick() { if (this.dead) return; if (this.recal) { const t = Date.now(), ok = this.link!.alive && this.link!.lastIn > this.recT + 250; if (this.recal === 1 && ok) { this.recal = 2; this.recT = t; this.emit(); } else if (t - this.recT > (this.recal === 2 ? 1800 : 12000)) { this.recal = 0; this.emit(); } } const c = this.g.turn, r = this.g.since ? this.g.remaining(c) : 1e9; if (r < 10000 && (!this.side || this.side === c)) { const s = Math.ceil(r / 1000); if (s !== this.low && s > 0) { this.low = s; sound.low(); } } if (this.mode === 'guest') return; if (this.g.tick()) { this.finish(); this.sync(); this.emit(); } }

  /* ——— fin ——— */
  private finish() {
    const r = this.g.res; if (!r || this.over) return; this.over = true; this.promo = null; this.sel = -1; if (this.mode === 'local' || this.far) { if (this.mode !== 'guest') { const i = r.win === 0 ? 2 : (this.prof(r.win).id === (this.mode === 'host' ? this.prof(this.hs).id : store.d.me)) ? 0 : 1; this.score = this.score.map((x, k) => x + +(k === i)) as [number, number, number]; } this.record(); }
    this.q = this.q.then(async () => { if (this.dead) return; this.marks(); this.emit(); if (r.win === 0) sound.draw(); else { const lose = this.side && r.win !== this.side; if (r.why === 'mat' || r.why === 'abandon' || r.why === 'trois' || r.why === 'colline') await this.st.topple(this.g.now.b.indexOf(K * -r.win)); if (this.dead || !this.over) return; if (lose) sound.lose(); else { sound.win(); if (this.mode !== 'libre') this.st.celebrate(r.win as Side, store.d.victory); } } this.shown = true; this.emit(); });
  }
  shown = false;
  private record() { if (this.recorded === this.sid || !this.g.res || this.g.moves.length < 2) return; this.recorded = this.sid; const h = store.d.hist; if (h.some(x => x.id === this.sid)) return; store.up({ hist: [{ id: this.sid, d: Date.now(), w: this.w, b: this.b, s: this.g.save(), win: this.g.res.win, why: this.g.res.why, far: this.far || undefined }, ...h].slice(0, 60), resume: null }); }
  private keep() { if (this.mode === 'local' || this.mode === 'libre') store.up({ resume: this.g.res || !this.g.moves.length ? null : { s: this.g.save(), w: this.w, b: this.b, free: this.mode === 'libre' || undefined } }); }

  /* ——— à distance ——— */
  wire(): Wire { return { sid: this.sid, s: this.g.save(), run: !!this.g.since, w: this.w, b: this.b, hs: this.hs, ask: this.ask, sc: this.score }; }
  /** version courte pour l'envoi : la salle de Claude n'accepte que 4 Ko par personne. Les coups tiennent en 4 lettres, la promotion est en majuscule */
  brief() { const w = this.wire(); return { ...w, s: { ...w.s, spent: [], moves: shortMoves(w.s.moves) } }; }
  sync() { if (this.mode === 'host') this.link?.set(() => this.brief()); }
  /** ordre reçu de l'invité : tout est revérifié ici */
  guestAct(a: Act) {
    const me = -this.hs as Side; if (a.k === 'mv') { if (this.g.res || this.g.turn !== me || a.i !== this.g.moves.length) { this.sync(); return; } const m = unpack(this.g.now, String(a.m)); if (!m) { this.sync(); return; } const el = this.g.since ? Date.now() - this.g.since : 0; if (this.seek !== null) { this.seek = null; this.reset(); } this.apply(m, false, Math.max(el - 600, Math.min(el, +(a.ms as number) || 0))); this.sync(); }
    else if (a.k === 'ask' && (a.a === 'nulle' || a.a === 'undo' || a.a === 'revanche')) { if ((a.a === 'revanche') === !this.g.res) return; this.setAsk({ k: a.a, by: me }); } else if (a.k === 'rep' && this.ask && this.ask.by !== me && this.ask.k === a.a) this.settle(!!a.ok); else if (a.k === 'abandon') this.end(this.hs, 'abandon'); else if (a.k === 'claim' && this.g.claim && this.g.turn === me) this.end(0, this.g.claim);
  }
  setGuest(p: unknown) { if (this.mode !== 'host') return; const q = okProf(p), c = -this.hs as Side, o = this.prof(c), h = this.prof(this.hs); /* deux téléphones neufs portent le même nom et le même avatar : on les distingue */ if (q.name === h.name) q.name = /^Joueur \d$/.test(q.name) ? h.name === 'Joueur 1' ? 'Joueur 2' : 'Joueur 1' : q.name.slice(0, 14) + ' 2'; if (q.av === h.av) q.av = h.av === 'fusee' ? 'licorne' : 'fusee'; if (o.id === q.id && o.name === q.name && o.av === q.av) return; if (c === 1) this.w = q; else this.b = q; this.sync(); this.emit(); }
  /** l'invité se cale sur l'état de l'hôte */
  follow(raw: Wire | ReturnType<Table['brief']>) {
    if (!raw?.s || typeof raw.s.moves !== 'string') return; const S: Wire = { ...raw, s: { ...raw.s, moves: longMoves(raw.s.moves) } }; const fresh = S.sid !== this.sid, w = okProf(S.w), b = okProf(S.b); this.w = w; this.b = b; this.hs = S.hs === -1 ? -1 : 1; this.score = [+S.sc?.[0] || 0, +S.sc?.[1] || 0, +S.sc?.[2] || 0]; const hadAsk = this.ask?.k; this.ask = S.ask && ['nulle', 'undo', 'revanche'].includes(S.ask.k) ? { k: S.ask.k, by: S.ask.by === -1 ? -1 : 1 } : this.link?.pending && this.ask?.by === this.side ? this.ask : null; if (this.ask && this.ask.by !== this.side && hadAsk !== this.ask.k) { sound.join(); haptic.tap(12); }
    const was = this.g.moves.length, mine = this.g.moves.map(pack), want = S.s.moves; if (this.pend && (want.length > this.g.moves.length - 1 || !this.link?.pending)) this.pend = null; const ahead = this.pend && want.length === mine.length - 1 && want.every((x, i) => x === mine[i]);
    /* une fin annoncée ici mais que l'hôte n'a pas retenue (deux gestes au même instant) : c'est la sienne qui compte */
    const mr = this.g.res, hr = S.s.res, odd = !fresh && !!mr && !this.link?.pending && (hr?.win !== mr.win || hr?.why !== mr.why || /* un coup arrivé chez l'hôte juste avant la fin, mais absent ici : une partie finie n'accepte plus de coup, on reprend la sienne */ want.length > mine.length);
    if (fresh || odd || (this.force && !ahead) || (!ahead && !(want.length >= mine.length && mine.every((x, i) => x === want[i])))) { let g: Game; try { g = Game.load(S.s); } catch { return; } const first = fresh && !want.length; this.force = false; this.sid = S.sid; this.g = g; this.over = !!g.res; this.shown = this.over; this.seek = null; this.pend = null; if (odd) { this.recorded = ''; store.up({ hist: store.d.hist.filter(h => h.id !== this.sid) }); this.record(); } if (fresh) this.manual = null; this.reset(); this.view(); if (first) { void this.st.arrive(); sound.start(); } }
    else if (!ahead) for (const x of want.slice(mine.length)) { const m = unpack(this.g.now, x); if (!m) break; if (this.seek !== null) { this.seek = null; this.reset(); } this.apply(m); }
    if (!ahead) { const now = Date.now(), on = S.run && !this.g.res, k = this.g.turn === 1 ? 0 : 1; this.g.left = [...S.s.left]; /* même coup en cours : on garde le début du tour, pour mesurer juste le temps de réflexion */ if (on && this.g.since && was === this.g.moves.length && !fresh) this.g.left[k] += now - this.g.since; else this.g.since = on ? now : 0; if (S.s.res && !this.g.res) { this.g.res = S.s.res; this.g.since = 0; } if (this.g.res) this.finish(); } this.emit();
  }

  /* ——— exercices ——— */
  load(p: Puzzle) { this.pz = p; this.pzState = ''; this.hintLv = 0; this.g = new Game(p.f); this.over = false; this.seek = null; this.reset(); this.view(); this.emit(); }
  private next(): Move | null { if (!this.pz || this.g.turn !== this.pzSide) return null; if (!this.g.moves.length) return unpack(this.g.now, this.pz.k); return this.g.legal.find(m => { const n = play(this.g.now, m); return inCheck(n) && !legal(n).length; }) || null; }
  private answer(m: Move, drop: boolean) {
    const p = this.pz!, first = !this.g.moves.length, n = play(this.g.now, m), mate = inCheck(n) && !legal(n).length, good = mate || (first && p.n > 1 && pack(m) === p.k);
    if (!good) { this.pzState = 'faux'; sound.bad(); haptic.tap([20, 40, 20]); if (drop) { this.st.setPosition(this.g.now.b); } this.sel = -1; this.marks(); this.emit(); return; }
    this.hintLv = 0; this.apply(m, drop); if (mate) { this.pzState = 'gagne'; if (!store.d.done.includes(p.f)) store.up({ done: [...store.d.done, p.f] }); this.emit(); return; }
    this.pzState = 'bien'; sound.good(); this.emit(); this.q = this.q.then(async () => { await new Promise(r => setTimeout(r, 420)); if (this.dead || this.pz !== p) return; const l = this.g.legal, cnt = (x: Move) => { const q = play(this.g.now, x); return legal(q).filter(y => { const z = play(q, y); return inCheck(z) && !legal(z).length; }).length; }; const best = l.map(x => [cnt(x), x] as const).sort((a, b) => a[0] - b[0])[0]; if (best) { this.apply(best[1]); } });
  }
  hint() { this.hintLv = Math.min(2, this.hintLv + 1); this.sel = -1; this.marks(); this.emit(); }

  /* ——— parties de légende ——— */
  async show(san: string[], find: (p: ReturnType<typeof fromFen>, s: string) => Move | null) { for (const s of san) { const m = find(this.g.now, s); if (!m) break; this.g.play(m); } this.over = true; this.g.res = null; this.seek = 0; this.reset(); this.emit(); }
  private run = 0;
  async playAuto(on: boolean) { if (this.auto === on) return; this.auto = on; const n = ++this.run; if (on && this.seek === null) this.go(0); this.emit(); while (this.auto && !this.dead && n === this.run) { await new Promise(r => setTimeout(r, 1300)); if (!this.auto || this.dead || n !== this.run) return; if (this.seek === null) { this.auto = false; break; } this.go(this.seek + 1); if (this.seek === null) this.auto = false; } this.emit(); }
}
