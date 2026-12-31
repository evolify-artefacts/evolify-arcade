/* FLEET — la table : relie une partie, la scène, les sons, l'adversaire automatique et la liaison à distance. L'interface ne fait que lire et demander.
   Deux états : `b`, la vérité de la partie, et `d`, ce que l'écran a déjà montré. Les animations font avancer `d` coup par coup. */
import { Battle, type Beat, type Entry, HIT, MISS, SUNK, SEA, around, beats, feed, honest, newSalt, scanOf, sealFleet, shotOf, type Saved } from './engine/battle.ts';
import { type No, type Rules, type Ship, type Side, cellName, cellsOf, cleanRules, dice, form, type Turn, chiral, okFleet, packFleet, randomFleet, reefsOf, stormAt, stormCells, unpackFleet, why } from './engine/rules.ts';
import { choose, type Level } from './engine/bot.ts'; import type { Stage, Vessel, W } from './scene/stage.ts'; import { shipName } from './scene/ships.ts'; import { haptic, sound } from './audio/sound.ts'; import { store, type Prof, type Resume, type Why } from './store.ts'; import type { Link } from './net/link.ts'; import { PATTERNS, TINTS, MATTERS } from './content/camo.ts'; import { apart, heroOf } from './content/crew.ts';
export type Mode = 'solo' | 'passe' | 'host' | 'guest' | 'revoir';
export type Phase = 'rideau' | 'place' | 'attente' | 'jeu' | 'fin';
/** ce qu'un téléphone publie : jamais sa flotte avant la fin, seulement son empreinte */
export interface Pub { n: number; c: string; sh: string[]; an: string[]; rv: { f: string; s: string } | null; ag: boolean; q: boolean }
export interface State { v: 1; r: Rules; first: Side; n: number; sc: [number, number]; p: Prof; pub: Pub }
export interface Kept { r: Rules; first: Side; n: number; sc: [number, number]; p: [Prof, Prof]; pub: Pub; op: Pub | null; f: string; salt: string }
const blank = (n: number): Pub => ({ n, c: '', sh: [], an: [], rv: null, ag: false, q: false }), other = (s: Side) => (1 - s) as Side, k = (x: unknown, m: number) => Math.max(0, Math.min(m, Math.round(Number(x)) || 0));
/** un doigt qui glisse de moins que ça, en pixels, a seulement touché : c'est la case de départ qui compte */
const SLIP = 18;
const okProf = (p: any): Prof => ({ id: String(p?.id || '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 14), c: { m: PATTERNS.some(x => x.id === p?.c?.m) ? p.c.m : 'dazzle', g: TINTS.some(x => x.id === p?.c?.g) ? p.c.g : 'corail', ...(MATTERS.some(x => x.id && x.id === p?.c?.x) ? { x: p.c.x as string } : {}) }, f: heroOf(p?.f) });
const strs = (x: unknown) => (Array.isArray(x) ? x : []).slice(0, 300).map(s => String(s).slice(0, 120));
const okPub = (p: any): Pub => ({ n: k(p?.n, 9999), c: String(p?.c || '').slice(0, 40), sh: strs(p?.sh), an: strs(p?.an), rv: p?.rv ? { f: String(p.rv.f).slice(0, 60), s: String(p.rv.s).slice(0, 40) } : null, ag: !!p?.ag, q: !!p?.q });
const NO: Record<No, string> = { '': '', bord: 'Ça dépasse de la grille', navire: 'La place est prise', ile: 'Il y a un rocher', contact: 'Garde une case d’écart' };

export class Table {
  mode: Mode; r: Rules; p: [Prof, Prof]; /** mon profil tel que je l'ai réglé */ private own: Prof; me: Side; first: Side; phase: Phase = 'place'; b!: Battle; d!: Battle; fleets: [Ship[] | null, Ship[] | null] = [null, null]; lv: Level = 2; sc: [number, number] = [0, 0]; n = 1; link: Link | null = null;
  /** placement */ seat: Side = 0; draft: Ship[] = []; sel = -1; private hold: { i: number; ox: number; oz: number; x: number; y: number; v: Turn; t: boolean; on: boolean; to: Ship | null; no: No } | null = null;
  /** visée */ aims: number[] = []; hov = -1; sonar = false; private pt: { x: number; y: number; t: boolean; on: boolean } | null = null;
  busy = false; think = false; /** pour les lecteurs d'écran */ voice = ''; toast = ''; big = ''; end: { win: Side; why: Why } | null = null; /** 1 vérifiée, -1 fausse, 0 pas encore dévoilée */ verdict = 0; seek = 0; auto = false; dead = false; alive = true; frozen = false; view: W = 1; left = 0; pub: Pub = blank(1); op: Pub | null = null; id = store.uid();
  private salt = ''; private q: Promise<void> = Promise.resolve(); private jobs = 0; private ep = 0; private subs = new Set<() => void>(); private tt = 0; private iv: number; private due = 0; private live: { w: W; m: Uint8Array } | null = null; private hist: Beat[] = []; private scored = 0;
  constructor(public st: Stage, o: { mode: Mode; p: [Prof, Prof]; r: Rules; first?: Side; me?: Side; lv?: Level; resume?: Resume; kept?: Kept; past?: { s: Saved; f: [string, string]; win: Side; why: Why } }) {
    this.mode = o.mode; this.p = o.p; this.me = o.me ?? 0; this.own = o.p[this.me]; this.r = cleanRules(o.r); this.first = o.first ?? 0; this.lv = o.lv || 2; if (o.resume) this.sc = [...o.resume.sc];
    this.iv = window.setInterval(() => this.tick(), 250); document.addEventListener('visibilitychange', this.vis);
    if (o.past) { this.b = Battle.load(o.past.s); this.r = this.b.r; this.first = this.b.first; this.hist = beats(this.b); this.fleets = [unpackFleet(o.past.f[0]), unpackFleet(o.past.f[1])]; this.end = { win: o.past.win, why: o.past.why }; this.phase = 'jeu'; this.grid(); this.jump(0); }
    else if (o.resume) { this.b = Battle.load(o.resume.s); this.r = this.b.r; this.first = this.b.first; this.fleets = [unpackFleet(o.resume.f[0]), unpackFleet(o.resume.f[1])]; this.catchUp(); this.phase = 'jeu'; this.grid(); this.show(true); this.turn(true); }
    else if (o.kept) this.restore(o.kept); else this.round(1, this.first);
  }
  destroy() { this.dead = true; this.ep++; this.st.sweepUp(); clearInterval(this.iv); clearTimeout(this.tt); document.removeEventListener('visibilitychange', this.vis); this.keep(); this.link?.close(); this.subs.clear(); this.st.setStorm(null); this.st.setTags([]); this.st.embers = []; this.st.radar = false; }
  on(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  emit() { this.subs.forEach(f => f()); }
  private vis = () => { if (document.hidden) { this.keep(); store.flush(); } else { this.link?.wake(); } };
  say(s: string, ms = 1500, big = false) { this.toast = s; this.big = big ? s.length > 17 ? 'gros long' : 'gros' : ''; clearTimeout(this.tt); this.tt = window.setTimeout(() => { this.toast = ''; this.emit(); }, ms); this.emit(); }

  /* ——— qui, où ——— */
  get far() { return this.mode === 'host' || this.mode === 'guest'; }
  /** mer de la scène où vit la flotte d'un camp : la mienne est devant */
  w(s: Side): W { return s === this.me ? 0 : 1; }
  /** camp qui tient le téléphone */
  get hand(): Side { return this.mode === 'passe' && this.phase === 'jeu' ? this.d.turn : this.me; }
  get can() { return this.phase === 'jeu' && !this.busy && !this.jobs && this.mode !== 'revoir' && !this.end && this.b.win < 0 && this.b.bad < 0 && this.b.pending === null && this.b.turn === this.hand && this.d.turn === this.b.turn && (!this.far || (!!this.op && this.alive)); }
  get need() { return this.sonar ? 1 : this.d.shots(this.hand); }
  get ready() { return this.can && this.aims.length === this.need && this.need > 0; }
  /** navires d'un camp, dans l'ordre de la flotte : encore à flot ? */
  ships(s: Side) { return this.r.fleet.map((l, i) => { const o = this.d.w[s].sunk.some(x => x.i === i), f = this.fleets[s], h = f && (s === this.me && this.mode !== 'passe') && !o ? cellsOf(this.r.n, l, f[i]).filter(c => this.d.w[s].m[c] === HIT).length : 0; return { l, i, sunk: o, hit: h }; }); }

  /* ——— une manche ——— */
  private round(n: number, first: Side, keepSeed = false) { if (this.mode !== 'guest' && !keepSeed) this.r = { ...this.r, seed: 1 + Math.floor(dice() * 2147483000) }; this.ep++; this.st.sweepUp(); this.n = n; this.first = first; this.id = store.uid(); this.fleets = [null, null]; this.end = null; this.verdict = 0; this.busy = false; this.jobs = 0; this.q = Promise.resolve(); this.aims = []; this.sonar = false; this.pub = blank(n); this.salt = ''; this.live = null; this.due = 0; this.b = new Battle(this.r, first); this.d = new Battle(this.r, first); if (this.mode === 'solo') this.fleets[1] = randomFleet(this.r); this.grid(); this.seat = this.me; this.phase = this.mode === 'passe' ? 'rideau' : 'place'; this.deal(); }
  private deal() { this.draft = randomFleet(this.r); this.sel = -1; this.placing(true); }
  /** la mer d'en face n'est dessinée que quand on y tire, jamais pendant qu'une flotte se cache */
  private veil() { this.st.setOnly(this.phase === 'rideau' || this.phase === 'place' || this.mode === 'passe' && this.phase === 'jeu'); }
  private grid() { this.veil(); this.st.setGrid(this.r.n, this.r.fleet); this.st.setReefs([...reefsOf(this.r)]); this.camos(); }
  private camos() { const a = this.phase === 'place' || this.phase === 'rideau' ? this.p[this.seat] : this.p[this.me], b = this.p[other(this.me)], mine = JSON.stringify(a.c) === JSON.stringify(b.c); this.st.setCamos(a.c, mine && a.id !== b.id ? { ...b.c, g: TINTS[(TINTS.findIndex(t => t.id === b.c.g) + 1) % TINTS.length].id } : b.c); }
  /** la scène du placement */
  private placing(now = false) { const st = this.st; this.veil(); st.radar = false; st.setTags([]); st.embers = []; st.setStorm(null); st.setAim(1, []); this.camos(); st.setVessels(1, [], true); st.setVessels(0, this.phase === 'rideau' ? [] : this.draft.map((s, i) => ({ i, s, hits: [], dead: false })), now); this.ghost(); void st.look_(0, 'mer', now); }
  private ghost() { const m = new Uint8Array(this.r.n ** 2); reefsOf(this.r).forEach(c => m[c] = 4); const h = this.hold; if (!h?.on && this.sel >= 0 && this.draft[this.sel]) for (const c of cellsOf(this.r.n, this.r.fleet[this.sel], this.draft[this.sel])) m[c] = 5; if (h?.on) for (const c of h.to ? cellsOf(this.r.n, this.r.fleet[h.i], h.to) : []) m[c] = h.no ? 6 : 5; this.st.setCells(0, m); this.st.setCells(1, m.map(x => x === 4 ? 4 : 0)); }
  lift() { if (this.phase !== 'rideau') return; this.phase = 'place'; this.deal(); sound.start(); this.emit(); }
  shuffle() { if (this.phase !== 'place') return; const o = this.draft; this.draft = randomFleet(this.r); void o; this.sel = -1; this.hold = null; this.st.setVessels(0, this.draft.map((s, i) => ({ i, s, hits: [], dead: false }))); this.ghost(); sound.slide(); this.draft.forEach((_, i) => this.st.bump(i)); this.emit(); }
  /** fait tourner un navire autour de son milieu, en cherchant la place libre la plus proche ; mirror le retourne */
  rotate(i = this.sel, mirror = false) {
    if (this.phase !== 'place' || i < 0) return; const n = this.r.n, l = this.r.fleet[i], s = this.draft[i], f = form(l, s.v), mx = s.c % n + f.w / 2, my = (s.c / n | 0) + f.h / 2; let best: Ship | null = null;
    /* quart de tour ; s'il n'y a la place nulle part à côté, demi-tour, puis trois quarts */
    for (const q of mirror ? [0] : [1, 2, 3]) { const v = (mirror ? s.v ^ 4 : s.v & 4 | s.v + q & 3) as Turn, g = form(l, v); let bd = 7; for (let c = 0; c < n * n; c++) { const d = (c % n + g.w / 2 - mx) ** 2 + ((c / n | 0) + g.h / 2 - my) ** 2; if (d < bd && !why(this.r, this.draft, i, { c, v })) { bd = d; best = { c, v }; } } if (best) break; }
    this.sel = i; if (!best) { sound.nope(); haptic.tap([8, 30, 8]); this.st.bump(i); this.say('Pas la place ici'); return; } this.draft[i] = best; this.st.setVessels(0, this.draft.map((x, j) => ({ i: j, s: x, hits: [], dead: false }))); this.st.bump(i); sound.slide(); haptic.tap(); this.ghost(); this.emit();
  }
  /** le navire choisi a-t-il un reflet différent de lui-même ? */
  get mirror() { return this.sel >= 0 && chiral(this.r.fleet[this.sel]); }
  nudge(dx: number, dy: number) { const i = this.sel, n = this.r.n; if (this.phase !== 'place' || i < 0) return; const s = this.draft[i], x = s.c % n + dx, y = (s.c / n | 0) + dy, t = { c: y * n + x, v: s.v }; if (x < 0 || y < 0 || x >= n || y >= n || why(this.r, this.draft, i, t)) { sound.nope(); this.st.bump(i); return; } this.draft[i] = t; this.st.setVessels(0, this.draft.map((q, j) => ({ i: j, s: q, hits: [], dead: false }))); sound.tap(); this.ghost(); this.emit(); }
  /** la flotte est en place */
  done() {
    if (this.phase !== 'place' || !okFleet(this.r, this.draft)) return; this.hold = null; this.sel = -1; this.fleets[this.seat] = this.draft.map(s => ({ ...s })); sound.horn(5); haptic.tap(14);
    if (this.mode === 'passe') { if (this.seat === this.me) { this.seat = other(this.me); this.phase = 'rideau'; this.placing(true); this.emit(); } else this.start(); }
    else if (this.far) { const n = this.n, f = packFleet(this.fleets[this.me]!); this.salt = newSalt(); this.phase = 'attente'; this.veil(); this.emit(); void sealFleet(f, this.salt).then(c => { if (this.dead || this.n !== n) return; this.pub.c = c; this.publish(); this.absorb(); }); }
    else this.start();
  }
  private start() { this.phase = 'jeu'; this.veil(); this.b = new Battle(this.r, this.first); this.d = new Battle(this.r, this.first); this.camos(); this.show(true); sound.start(); const s = this.first, mine = !(this.mode === 'passe') && s === this.me; this.say(mine ? 'Tu commences' : `${this.p[s].name || 'Joueur'} commence`, 1700, true); this.keep(); this.turn(); }

  /* ——— ce que la scène montre ——— */
  private sees(s: Side) { if (this.mode === 'revoir') return true; if (this.phase === 'fin') return !!this.fleets[s]; /* un seul téléphone : personne ne revoit une flotte avant la fin */ return this.mode !== 'passe' && s === this.me; }
  private vessels(s: Side, wreck: { i: number; s: Ship } | null = null): Vessel[] { const W = this.d.w[s], f = this.sees(s) ? this.fleets[s] : null, L: Vessel[] = []; this.r.fleet.forEach((l, i) => { const k = W.sunk.find(x => x.i === i), at = k?.s || (wreck?.i === i ? wreck.s : f?.[i]); if (at) L.push({ i, s: at, hits: cellsOf(this.r.n, l, at).filter(c => (this.live?.w === this.w(s) ? this.live.m : W.m)[c] >= HIT), dead: !!k }); }); return L; }
  /** remet la scène à l'état affiché */
  show(now = false) { const st = this.st; for (const s of [0, 1] as const) st.setVessels(this.w(s), this.vessels(s), now); this.cells(); this.sky(now); st.setTags(([0, 1] as const).flatMap(s => this.d.w[s].scans.map(x => ({ w: this.w(s), c: x.c, t: String(x.k) })))); }
  private cells() {
    const st = this.st, E: [W, number][] = [], storm = this.r.storm && !this.end ? stormCells(this.r, this.d.round) : null; for (const s of [0, 1] as const) { const w = this.w(s), m = (this.live?.w === w ? this.live.m : this.d.w[s].m).slice(); reefsOf(this.r).forEach(c => m[c] = 4); const seen = new Set(this.vessels(s).flatMap(v => cellsOf(this.r.n, this.r.fleet[v.i], v.s))); m.forEach((x, c) => { if (x === HIT && !seen.has(c)) E.push([w, c]); }); const tgt = s === other(this.hand), z = this.sonar && this.can && tgt && (this.hov >= 0 || this.aims.length) ? new Set(around(this.r.n, this.hov >= 0 ? this.hov : this.aims[0])) : null; st.setCells(w, m, storm, z); }
    st.embers = E; const t = this.w(other(this.hand)); st.setAim(t, this.can && !this.sonar ? this.aims : [], this.can && !this.sonar ? this.hov : -1); st.radar = this.phase === 'jeu' && this.mode !== 'revoir' && this.st.focus === 1;
  }
  look(w: W, now = false) { this.view = w; const go = this.st.look_(w, this.phase === 'fin' ? 'fin' : 'mer', now); this.sky(now); return go; }
  private sky(now = false) { const z = this.phase === 'jeu' && !this.end ? stormAt(this.r, this.d.round) : null; this.st.setStorm(z, now); }
  /** regarder sa propre flotte, puis revenir viser. Jamais l'inverse : la mer d'en face ne s'ouvre qu'à son tour. */
  get peeks() { return this.mode === 'revoir' ? !this.busy : this.mode !== 'passe' && this.can; }
  peek() { if (!this.peeks) return; const w = (1 - this.view) as W; sound.tap(); void this.look(w).then(() => { this.cells(); this.emit(); }); this.emit(); }

  /* ——— le tour ——— */
  private turn(now = false) {
    if (this.dead || this.phase !== 'jeu' || this.mode === 'revoir') return; this.aims = []; this.hov = -1; this.sonar = false; const s = this.d.turn; const go = this.look(this.w(other(s)), now); this.due = this.r.t && !this.end ? Date.now() + this.r.t * 1000 + 900 : 0; const ep = this.ep;
    void go.then(() => { if (this.dead || ep !== this.ep) return; this.cells(); this.emit(); if (this.mode === 'solo' && s !== this.me && this.b.win < 0 && this.b.turn === s && this.b.pending === null) { this.think = true; this.emit(); void this.pause(.5).then(() => { if (this.dead || ep !== this.ep) return; this.think = false; const a = choose(this.b, this.lv); this.act(a); }); } }); this.emit();
  }
  private pause(s: number) { return new Promise<void>(ok => setTimeout(ok, s * 1000 * (this.st.level ? this.st.pace : .4))); }
  private act(a: string) { const by = this.b.turn; if (!this.b.push(a)) return false; if (by === this.me && this.far) this.pub.sh = this.b.acts[this.me]; this.aims = []; this.hov = -1; this.sonar = false; this.pump(); return true; }
  /** répond aux tirs reçus, résout, puis met en scène */
  private pump() {
    for (let g = 0; g < 400; g++) { const a = this.b.pending; if (a === null) break; const d = other(this.b.turn), f = this.fleets[d], k = this.b.log.filter(e => e.by === this.b.turn).length; if (f && (!this.far || d === this.me) && this.b.ans[d][k] === undefined) { const q = this.b.reply(f); if (q !== null) this.b.ans[d].push(q); } const E = this.b.step(); for (const e of E) { const i = this.b.log.filter(x => x.by === e.by).indexOf(e); this.stageIt(e, { by: e.by, a: this.b.acts[e.by][i], q: this.b.ans[other(e.by)][i] }); } if (!E.length) break; }
    if (this.far) { this.pub.an = this.b.ans[this.me]; this.pub.sh = this.b.acts[this.me]; if (this.b.win >= 0 || this.b.bad >= 0) this.reveal(); this.publish(); } if (this.b.bad >= 0 && !this.end) this.finish(other(this.b.bad as Side), 'abandon', true); this.keep(); this.emit();
  }
  private stageIt(e: Entry, x: Beat) { const ep = this.ep; this.jobs++; this.q = this.q.then(async () => { if (this.dead || ep !== this.ep) return; this.busy = true; this.emit(); try { await this.play(e); } catch (er) { console.error(er); } if (this.dead || ep !== this.ep) return; this.live = null; feed(this.d, x); this.show(); this.jobs--; this.busy = this.jobs > 0; this.keep(); if (this.jobs) { this.emit(); return; } if (this.b.win >= 0) this.finish(this.b.win as Side, 'coule'); else this.turn(); }); }
  /** met en scène un coup résolu */
  private async play(e: Entry) {
    const s = other(e.by), w = this.w(s), st = this.st, ep = this.ep, gone = () => this.dead || ep !== this.ep, mine = this.mode !== 'passe' && this.mode !== 'revoir' && s === this.me; this.aims = []; st.wordK = e.c.length > 1 ? .72 : 1; st.setAim(w, e.kind === 't' ? e.c : []); await this.look(w); if (gone()) return;
    if (e.kind === 's') { await st.ping(w, e.c[0]); if (gone()) return; this.say(e.k ? `${e.k} case${e.k > 1 ? 's' : ''} occupée${e.k > 1 ? 's' : ''} autour de ${cellName(this.r.n, e.c[0])}` : `Rien autour de ${cellName(this.r.n, e.c[0])}`, 1900); await st.wait(.9); return; }
    const m = this.d.w[s].m.slice(); this.live = { w, m }; let hits = 0; await Promise.all(e.c.map((c, i) => st.shoot(w, c, e.res[i], i).then(() => { if (gone()) return; const r = e.res[i]; m[c] = r === MISS ? MISS : HIT; if (r >= HIT) { hits++; haptic.tap(mine ? [30, 40, 30] : 18); } else haptic.tap(5); st.setVessels(w, this.vessels(s)); this.cells(); st.setAim(w, e.c.filter(x => m[x] === SEA)); this.emit(); }))); if (gone()) return;
    const K = e.sunk.filter(Boolean) as { i: number; s: Ship }[]; for (const k of K) { const nom = shipName(st.wd.id, this.r.fleet, k.i); this.voice = `Coulé : ${nom}`; if (st.level) this.say(nom, 3000); else this.say(`Coulé ! ${nom}`, 1700, true); st.setVessels(w, this.vessels(s, k)); haptic.tap([40, 40, 40, 40, 90]); await st.wreck(w, k.i); if (gone()) return; for (const c of cellsOf(this.r.n, this.r.fleet[k.i], k.s)) m[c] = SUNK; this.cells(); }
    const rate = st.wd.rate || 'Plouf', dit = e.c.length > 1 ? hits ? `${hits} touché${hits > 1 ? 's' : ''}` : `${rate}, rien touché` : hits ? 'Touché !' : `${rate} !`; if (!K.length) { this.voice = `${dit} ${e.c.map(c => cellName(this.r.n, c)).join(', ')}`; if (!st.level || e.c.length > 1) this.say(dit, 1000, true); else this.emit(); } await st.wait(K.length ? .2 : hits ? .78 : .92);
  }

  /* ——— le doigt ——— */
  down(x: number, y: number, touch: boolean) {
    if (this.phase === 'place') { const g = this.st.ground(x, y); if (!g) return; let best = -1, bd = .8; this.draft.forEach((s, i) => { for (const c of cellsOf(this.r.n, this.r.fleet[i], s)) { const [cx, cz] = this.st.cell(0, c), d = Math.max(Math.abs(cx - g.x), Math.abs(cz - g.z)); if (d < bd) { bd = d; best = i; } } }); this.sel = best; if (best >= 0) { const b = this.st.boat(0, best)!; this.hold = { i: best, ox: b.x - g.x, oz: b.z - g.z, x, y, v: this.draft[best].v, t: touch, on: false, to: null, no: '' }; sound.tap(); } this.ghost(); this.emit(); return; }
    if (this.busy) { if (this.st.sinking) this.st.rush = 3.5; return; } if (!this.can) return; const t = this.w(other(this.hand)); const q = this.st.pick(x, y, .3); if (!q || q[0] !== t) { this.pt = null; if (this.st.wide || !q) return; return; } this.pt = { x, y, t: touch, on: false }; this.over(q[1]);
  }
  move(x: number, y: number) {
    const h = this.hold; if (this.phase === 'place' && h) { if (!h.on && Math.hypot(x - h.x, y - h.y) < (h.t ? SLIP : 6)) return; if (!h.on) { h.on = true; haptic.tap(8); } const g = this.st.ground(x, y); if (!g) return; this.drag(g.x + h.ox, g.z + h.oz); return; }
    if (!this.can) return; const p = this.pt, t = this.w(other(this.hand)); if (p && !p.on) { if (Math.hypot(x - p.x, y - p.y) < SLIP) return; p.on = true; } const q = this.st.pick(x, y - (p?.t && p.on ? 44 : 0), .3); this.over(q && q[0] === t ? q[1] : -1);
  }
  private drag(cx: number, cz: number) { const h = this.hold!, n = this.r.n, l = this.r.fleet[h.i], [x0, z0] = this.st.cell(0, 0), { w: lx, h: ly } = form(l, h.v); const gx = Math.max(-.4, Math.min(n - lx + .4, cx - x0 + .5 - lx / 2)), gy = Math.max(-.4, Math.min(n - ly + .4, cz - z0 + .5 - ly / 2)); const c = Math.max(0, Math.min(n - ly, Math.round(gy))) * n + Math.max(0, Math.min(n - lx, Math.round(gx))); const was = h.to?.c; h.to = { c, v: h.v }; h.no = why(this.r, this.draft, h.i, h.to); if (was !== c) { this.ghost(); haptic.tap(3); } this.st.drag(h.i, x0 - .5 + gx + lx / 2, z0 - .5 + gy + ly / 2, h.v); }
  up(x: number, y: number) {
    if (this.phase === 'place') { const h = this.hold; this.hold = null; if (!h) return; if (!h.on) { this.rotate(h.i); return; } if (h.to && !h.no) { this.draft[h.i] = h.to; sound.slide(); haptic.tap(8); } else { sound.nope(); haptic.tap([8, 30, 8]); this.say(NO[h.no]); } this.st.setVessels(0, this.draft.map((s, i) => ({ i, s, hits: [], dead: false }))); this.st.bump(h.i); this.ghost(); this.emit(); return; }
    const p = this.pt; this.pt = null; if (!p || !this.can) { this.over(-1); return; } const q = p.on ? this.st.pick(x, y - (p.t ? 44 : 0), .3) : this.st.pick(p.x, p.y, .3), c = q && q[0] === this.w(other(this.hand)) ? q[1] : -1; this.hov = -1; if (c < 0) { this.cells(); return; } this.aimAt(c, !p.on);
  }
  cancel() { if (this.hold) { this.hold = null; this.st.setVessels(0, this.draft.map((s, i) => ({ i, s, hits: [], dead: false }))); this.ghost(); } this.pt = null; this.over(-1); }
  over(c: number) { if (c >= 0 && !this.sonar && !this.d.open(other(this.hand)).includes(c)) c = -1; if (c === this.hov) return; this.hov = c; if (c >= 0) haptic.tap(3); this.cells(); this.emit(); }
  /** vise une case ; la viser une deuxième fois tire */
  aimAt(c: number, fire = true) {
    if (!this.can) return; if (this.sonar) { if (this.aims[0] === c && fire) { this.fire(); return; } this.aims = [c]; sound.aim(); this.cells(); this.emit(); if (store.d.direct) this.fire(); return; }
    const t = other(this.hand); if (!this.d.open(t).includes(c)) { const m = this.d.w[t].m[c]; sound.nope(); this.say(m ? 'Déjà tiré ici' : reefsOf(this.r).has(c) ? 'C’est un rocher' : 'La tempête cache cette case', 1100); this.cells(); return; }
    const i = this.aims.indexOf(c), N = this.need; if (i >= 0) { if (N === 1 && fire) { this.fire(); return; } if (N > 1) this.aims.splice(i, 1); } else { this.aims.push(c); while (this.aims.length > N) this.aims.shift(); } sound.aim(); haptic.tap(8); this.cells(); this.emit(); if (store.d.direct && N === 1 && this.ready && fire) this.fire();
  }
  fire() { if (!this.ready) return; this.act(this.sonar ? scanOf(this.aims[0]) : shotOf(this.aims)); }
  /** complète la visée au hasard */
  lucky() { if (!this.can) return; this.sonar = false; const L = this.d.open(other(this.hand)).filter(c => !this.aims.includes(c)); while (this.aims.length < this.need && L.length) this.aims.push(L.splice(dice() * L.length | 0, 1)[0]); sound.aim(); this.cells(); this.emit(); }
  scan() { if (!this.can || this.d.scansLeft(this.hand) < 1) return; this.sonar = !this.sonar; this.aims = []; this.hov = -1; sound.tap(); this.cells(); this.emit(); }

  /* ——— horloge, présence ——— */
  private tick() {
    if (this.dead) return; if (this.reco && Date.now() - this.recoT > (this.reco === 1 ? 9000 : 1800)) { this.reco = 0; this.emit(); } if (!this.due || this.phase !== 'jeu' || this.end) { if (this.left) { this.left = 0; this.emit(); } return; } if (this.busy || (this.far ? !this.alive : this.frozen || document.hidden)) { this.due += 250; return; } const l = Math.max(0, Math.min(this.r.t, Math.ceil((this.due - Date.now()) / 1000))); if (l !== this.left) { this.left = l; if (l <= 5 && l > 0 && this.can) sound.tick(); this.emit(); }
    if (l <= 0 && this.can) { this.sonar = false; this.aims = this.aims.slice(0, this.need); this.lucky(); this.say('Temps écoulé, tir au hasard', 1400); this.fire(); }
  }

  /* ——— fin ——— */
  resign() { if (this.end || this.phase === 'fin') return; const s = this.hand; if (this.far) { this.pub.q = true; this.reveal(); this.publish(); } this.finish(other(s), 'abandon'); }
  private reveal() { const f = this.fleets[this.me]; if (f && !this.pub.rv) this.pub.rv = { f: packFleet(f), s: this.salt }; }
  private finish(win: Side, w: Why, cheat = false) {
    if (this.end || this.mode === 'revoir') return; this.end = { win, why: w }; this.toast = ''; this.ep++; this.jobs = 0; this.busy = false; this.live = null; this.think = false; this.q = Promise.resolve(); if (cheat) this.verdict = -1; if (w === 'abandon') { this.st.sweepUp(); this.catchUp(); } this.phase = 'fin'; this.veil();
    if (this.scored !== this.n && this.mode !== 'guest') { this.scored = this.n; this.sc[win]++; } if (this.far) { this.reveal(); this.publish(); } this.check(); this.show(); void this.look(this.w(win)); const won = this.mode === 'passe' || win === this.me; if (won) sound.win(); else sound.lose(); haptic.tap(won ? [20, 40, 20, 40, 40] : [60]); this.st.partying = true; void this.st.party(this.w(win)); this.record(); store.up({ resume: null }); this.emit();
  }
  private catchUp() { this.d = new Battle(this.r, this.first); beats(this.b).forEach(x => feed(this.d, x)); }
  private record() { const f = this.fleets, e = this.end; if (!e || !f[0] || !f[1] || this.b.log.length < 4) return; const H = store.d.hist; if (H.some(x => x.id === this.id)) return; store.up({ hist: [{ id: this.id, d: Date.now(), p: [this.p[0], this.p[1]] as [Prof, Prof], s: this.b.save(), f: [packFleet(f[0]), packFleet(f[1])] as [string, string], win: e.win, why: e.why, n: [this.b.afloat(0), this.b.afloat(1)] as [number, number] }, ...H].slice(0, 40) }); }
  /** revanche : celui qui a perdu commence */
  rematch() { if (!this.end) return; if (this.far) { this.pub.ag = true; this.publish(); this.both(); this.emit(); return; } this.round(this.n + 1, other(this.end.win)); this.emit(); }
  private both() { if (this.mode === 'host' && this.pub.ag && this.op?.ag && this.op.n === this.n) { const f = other(this.end!.win); this.op = null; this.round(this.n + 1, f); this.publish(); this.emit(); } }
  private keep() { if ((this.mode === 'solo' || this.mode === 'passe') && this.phase === 'jeu' && !this.end && this.fleets[0] && this.fleets[1]) store.up({ resume: { mode: this.mode, s: this.b.save(), f: [packFleet(this.fleets[0]), packFleet(this.fleets[1])], p: this.p, lv: this.lv, sc: this.sc } }); }

  /* ——— à distance ——— */
  state(): State { return { v: 1, r: this.r, first: this.first, n: this.n, sc: this.sc, p: this.p[0], pub: this.pub }; }
  publish() { if (this.mode === 'host') this.link?.set(this.state()); else if (this.mode === 'guest') this.link?.setProf({ p: this.own, pub: this.pub }); }
  /** message de l'invité */
  heard(x: any) { if (this.mode !== 'host' || !x?.p) return; this.meet(1, okProf(x.p)); this.take(okPub(x.pub)); }
  /** message de l'hôte */
  follow(S: any) { if (this.mode !== 'guest' || !S?.r || !S.p) return; this.meet(0, okProf(S.p)); const n = k(S.n, 9999), a = S.sc; if (Array.isArray(a)) this.sc = [k(a[0], 9999), k(a[1], 9999)]; if (n !== this.n || !this.op) { const r = cleanRules(S.r), first: Side = S.first === 1 ? 1 : 0, same = n === this.n && this.pub.c && JSON.stringify(r) === JSON.stringify(this.r); this.op = null; if (!same) { this.r = r; this.round(n, first); this.publish(); } } this.take(okPub(S.pub)); }
  private meet(s: Side, q: Prof) { const p: [Prof, Prof] = s ? [this.own, apart(this.own, q)] : [q, apart(q, this.own)]; if (JSON.stringify(p) === JSON.stringify(this.p)) return; this.p = p; this.camos(); this.emit(); }
  private take(o: Pub) {
    if (o.n !== this.n) return; const w = this.op; if (w && w.c && o.c && w.c !== o.c && this.phase !== 'fin') { /* il a perdu sa flotte en route : on redonne une manche */ if (this.mode === 'host') { this.op = null; this.round(this.n + 1, this.first); this.publish(); this.emit(); } return; }
    if (w && (o.sh.length < w.sh.length || o.an.length < w.an.length)) { o.sh = w.sh; o.an = w.an; } const same = JSON.stringify(o) === JSON.stringify(w); this.op = o; if (!same) this.absorb();
  }
  private absorb() {
    const o = this.op, t = other(this.me); if (!o) { this.emit(); return; } if (this.phase === 'attente' && this.pub.c && o.c) this.start();
    if (this.phase === 'jeu') { if (o.sh.length > this.b.acts[t].length) this.b.acts[t] = o.sh.slice(); if (o.an.length > this.b.ans[t].length) this.b.ans[t] = o.an.slice(); this.pump(); if (o.q && !this.end) this.finish(this.me, 'abandon'); }
    if (o.rv && this.phase === 'fin') this.check(); if (this.phase === 'fin') { if (o.ag && !this.pub.ag) { sound.join(); } this.both(); } this.emit();
  }
  /** la flotte dévoilée doit correspondre à l'empreinte et à toutes les réponses */
  private check() { const o = this.op, t = other(this.me); if (!this.far || !o?.rv || this.fleets[t] || this.phase !== 'fin') return; const f = unpackFleet(o.rv.f), n = this.n; if (!okFleet(this.r, f)) { this.verdict = -1; this.emit(); return; } void sealFleet(o.rv.f, o.rv.s).then(h => { if (this.dead || this.n !== n) return; if (this.verdict >= 0) this.verdict = (h === o.c || h === 'x' || o.c === 'x') && honest(this.b, t, f) ? 1 : -1; this.fleets[t] = f; this.show(); this.record(); this.emit(); }); }
  hush(alive: boolean) { this.alive = alive; if (alive && this.reco === 1) { this.reco = 2; this.settle(); } if (!alive) { this.hov = -1; this.cells(); } this.emit(); }
  /** « Se reconnecter » : 1 en cours, 2 à jour */ reco: 0 | 1 | 2 = 0; private recoT = 0;
  resync() { if (!this.link || this.reco === 1) return; this.reco = 1; this.recoT = Date.now(); this.link.reconnect(); this.emit(); }
  /** l'affichage repart de l'état commun, sans attendre une animation restée en plan */
  private settle() { this.recoT = Date.now(); if (this.phase !== 'jeu' || this.end) return; this.ep++; this.st.sweepUp(); this.jobs = 0; this.busy = false; this.live = null; this.toast = ''; this.q = Promise.resolve(); this.catchUp(); this.show(true); if (this.b.win >= 0) this.finish(this.b.win as Side, 'coule'); else { const due = this.due; this.turn(true); if (due > Date.now()) this.due = due; this.pump(); } }
  wire(): Kept { const f = this.fleets[this.me]; return { r: this.r, first: this.first, n: this.n, sc: this.sc, p: this.p, pub: this.pub, op: this.op, f: f ? packFleet(f) : '', salt: this.salt }; }
  private restore(o: Kept) { this.r = cleanRules(o.r); this.sc = o.sc; this.p = o.p; this.round(o.n, o.first ? 1 : 0, true); if (!o.f) return; const f = unpackFleet(o.f); if (!okFleet(this.r, f)) return; this.fleets[this.me] = f; this.salt = o.salt; this.pub = okPub(o.pub); this.op = o.op ? okPub(o.op) : null; this.phase = 'attente'; this.veil(); this.st.setVessels(0, f.map((s, i) => ({ i, s, hits: [], dead: false })), true); if (!this.pub.c) { this.phase = 'place'; this.draft = f; this.fleets[this.me] = null; return; } if (!this.op?.c) return; const t = other(this.me); this.b = new Battle(this.r, this.first); this.b.acts[this.me] = [...this.pub.sh]; this.b.ans[this.me] = [...this.pub.an]; this.b.acts[t] = [...this.op.sh]; this.b.ans[t] = [...this.op.an]; this.b.step(); this.catchUp(); this.phase = 'jeu'; this.veil(); this.camos(); this.show(true); if (this.b.win >= 0) { this.scored = this.n; this.finish(this.b.win as Side, 'coule'); } else { this.turn(true); this.pump(); } }

  /* ——— revoir une partie ——— */
  get length() { return this.hist.length; }
  private jump(i: number) { this.ep++; this.st.sweepUp(); this.busy = false; this.live = null; this.d = new Battle(this.r, this.first); for (let j = 0; j < i; j++) feed(this.d, this.hist[j]); this.seek = i; this.show(true); const nx = this.hist[Math.min(i, this.hist.length - 1)]; if (nx) void this.look(this.w(other(nx.by)), true); this.emit(); }
  async go(i: number) { i = Math.max(0, Math.min(this.length, i)); if (i !== this.seek + 1 || !this.st.level || this.busy) { this.jump(i); return; } const ep = ++this.ep, x = this.hist[i - 1], t = Battle.load(this.d.save()), e = feed(t, x); if (!e) return; this.busy = true; this.seek = i; this.emit(); await this.play(e); if (ep !== this.ep || this.dead) return; this.live = null; feed(this.d, x); this.show(); this.busy = false; this.emit(); }
  async run(on: boolean) { this.auto = on; this.emit(); if (on && this.seek >= this.length) this.jump(0); while (this.auto && !this.dead && this.seek < this.length) { await this.go(this.seek + 1); await this.pause(.25); } if (this.auto) { this.auto = false; this.emit(); } }
}
