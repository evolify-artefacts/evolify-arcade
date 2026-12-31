/* SIGNAL — la table : relie les règles, l'arbitre, les robots, la scène et la liaison. Le même code sert à l'hôte, à l'invité et à la partie solo.
   Principe : un geste se voit tout de suite sur son propre écran, puis l'arbitre confirme ou annule. */
import { Arbiter, type Verdict } from './engine/arbiter.ts'; import { Bots } from './engine/bot.ts';
import { call, type CallKind, type Card, type Cfg, create, isSquare, mate, members, next, okCfg, open, type Player, type Pub, pub, rank, ready, type State, stop as halt, swap, sweep, teamOf, vote, winners } from './engine/rules.ts';
import { haptic, sound } from './audio/sound.ts'; import { TEAMS } from './scene/flags.ts'; import type { From, Stage } from './scene/stage.ts'; import { store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
/** la part privée d'un joueur : sa main, le signe de son partenaire robot, la réponse à son dernier geste */
export interface Mine { v: number; h: Card[]; sg: number; r: [number, 0 | 1, number, number] | null; /** deux cartes montrées à mon équipe après un contre faux */ pk?: { p: number; cs: Card[]; n: number } | null }
export interface Wire { P: Pub | null; ps: Player[]; cfg: Cfg; on: string[]; host: string; at: number; /** quand la table va changer, à l'heure de l'hôte ; 0 : rien de prévu */ sw: number; stop: boolean }
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 14), av: /^[a-z0-9-]{2,16}$/.test(p?.av) ? p.av : 'nino', ...(p?.bot ? { bot: true } : {}) });
export const COUNT = 3000;
/** les trois fins de partie au choix */
export function celebrate(st: Stage, t = 0, k = store.d.victory) {
  const c = [TEAMS[t].c, '#ffffff', '#ffd21a', '#ea1c2c', '#1546d6'], w = Math.min(54, st.w / 9); if (k === 'bouquet') { for (let i = 0; i < 6; i++) setTimeout(() => st.burst(st.w * (.15 + Math.random() * .7), st.h * (.12 + Math.random() * .4), c, 46, { sp: 330, s: 6, life: 1.500, gy: 260 }), i * 260); return; }
  st.hoist(['K', 'E', 'M', 'S', TEAMS[t].f, 'W', 'I', 'N'], st.h * .03 + 8, w, { tag: 'x' }); if (k === 'cascade') { st.cascade(); st.burst(st.w / 2, st.h * .2, c, 40, { sp: 380, s: 6, life: 1.400, gy: 420 }); } else if (k === 'largage') { setTimeout(() => { st.strike(); st.bang(8); }, 2300); st.burst(st.w / 2, st.h * .2, c, 60, { sp: 460, s: 7, life: 1.600, gy: 420 }); } else st.rain(c, 130);
}
export interface Reveal { rows: { p: number; good: boolean; n: number }[]; done: boolean }
export class Table {
  P: Pub; mine: Mine = { v: 0, h: [], sg: -1, r: null }; hub: Hub<Wire, Mine> | null = null; on: string[] = []; dead = false;
  sel = -1; want = -1; called = 0; panel = false; rev: Reveal | null = null; note: { id: number; t: string; k: '' | 'non' | 'oui' } | null = null; gest = new Map<number, { g: number; id: number }>(); took = new Map<number, number>(); countAt = 0; calmAt = now(); at = 0; sw = 0; stop = false;
  auto = new Set<string>(); hidden = false; box = () => ({ x: 0, y: 0, w: 300, h: 300 }); onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null; /** juste avant une manche : un nouveau venu peut prendre la place d'un robot */ onForce: ((S: State) => void) | null = null;
  private subs = new Set<() => void>(); private pend: { k: number; give: Card; take: Card; t: number } | null = null; private queue: { give: Card; take: Card }[] = []; /** autres cartes de la main choisies en même temps */ more: Card[] = []; peek: { p: number; cs: Card[]; id: number } | null = null; private pn = -1; private shown = 0; private kn = 0; private seen = new Map<Card, number>(); private rec = ''; private sq = false; private uid = 0; private rd = '';
  private arb: Arbiter; private bots: Bots; private res = new Map<number, Mine['r']>(); private loop = 0; private due = 0; private last = 0; private lastSweep = 0; private voteAt = 0; private triAt = 0; private openAt = 0; private off = 0; private pauseT = 0; /** version des mains : part de l'heure, pour que l'hôte qui recharge sa page ne reparte pas derrière ses invités */ private mv = Math.floor((Date.now() - 1.79e12) / 250);
  constructor(public st: Stage, public mode: 'local' | 'host' | 'guest', public S: State | null, P: Pub, public meId: string, mine?: Mine) {
    this.P = P; this.arb = new Arbiter({ rtt: p => this.link(p)?.rtt || 0, jit: p => this.link(p)?.jit || 0, far: () => this.P.ps.flatMap((x, p) => this.link(p) && !this.isAuto(p) && x ? [p] : []) }); this.bots = new Bots(store.d.skill);
    if (mode !== 'local') this.rl = window.setInterval(() => this.relink(), 300); if (S?.ph === 'score') this.at = now() + 14000; if (S) this.loop = window.setInterval(() => this.tick(), 70); if (P.ph === 'score' || P.ph === 'fin') { this.panel = true; this.rec = P.ph === 'fin' ? P.sid : ''; } this.shown = P.n; this.rd = P.sid + P.rd; this.calmAt = now(); this.follow(P, S ? this.part(this.me) : mine || null, true); document.addEventListener('visibilitychange', this.vis);
  }
  static local(st: Stage, ps: Player[], cfg: Cfg, meId: string) { const S = create(ps, cfg); return new Table(st, 'local', S, pub(S), meId); }
  private vis = () => { if (document.hidden) { if (this.mode === 'local') this.pause(true); } else { if (this.mode === 'local' && !this.hidden) this.pause(false); this.st.touch(1); } };
  destroy() { this.dead = true; clearInterval(this.rl); clearInterval(this.loop); clearTimeout(this.due); this.hub?.close(); this.subs.clear(); document.removeEventListener('visibilitychange', this.vis); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode !== 'local'; } get N() { return this.P.ps.length; } get me() { return this.P.ps.findIndex(p => p.id === this.meId); } get partner() { return mate(this.me, this.N); } get team() { return teamOf(this.me, this.N); }
  isAuto(p: number) { const q = this.P.ps[p]; return !!q && (!!q.bot || this.auto.has(q.id)); }
  private link(p: number) { return this.mode === 'host' ? this.hub?.link(this.P.ps[p]?.id) || null : null; }
  /** joueurs absents que rien ne remplace */
  get lost() { return this.far ? this.P.ps.flatMap((p, i) => i !== this.me && !this.isAuto(i) && !this.on.includes(p.id) ? [i] : []) : []; }
  /** aller-retour vers l'hôte, ou vers l'invité le plus lointain */
  get ping() { return !this.far ? 0 : this.hub?.role === 'guest' ? this.hub.clock.rtt : Math.max(0, ...this.P.ps.map((_, p) => this.link(p)?.rtt || 0)); }

  /* ——— mon écran ——— */
  /** ma main et la table, avec mon geste en attente déjà appliqué */
  get view() { const h = [...this.mine.h], m = [...this.P.mk], q = this.pend; if (q && this.P.ph === 'jeu') { const j = h.indexOf(q.give), i = m.indexOf(q.take); if (j >= 0 && i >= 0) { h[j] = q.take; m[i] = q.give; } } return { h, m }; }
  private paint(from?: From, to?: From) {
    if (this.hidden || this.rev || this.dead) return; const { h, m } = this.view, d = store.d, play = this.P.ph === 'jeu' || this.P.ph === 'compte'; if (!play) return; const ranks = new Set(h.map(rank)); this.sq = isSquare(h);
    this.st.update({ hand: h, mk: m, slots: this.P.cfg.market, sel: this.sel, also: this.more, want: this.want, square: this.sq && d.square, hints: d.hints && this.P.ph === 'jeu' ? m.filter(c => ranks.has(rank(c))) : [], blind: false, mode: 'jeu', deck: { n: this.P.st, last: this.P.last, brl: this.P.brl } }, from, to);
  }
  /** durée du compte. Trois pareilles : toujours un temps pour comprendre */
  private get cd() { const P = this.S || this.P; return Math.max(P.tri ? 1500 : 0, P.cfg.cd * 1000); }
  /** secondes avant la nouvelle table : 3, 2, 1, ou 0 si rien ne presse */
  get turn() { const d = this.sw - this.hostNow(); return this.P.ph === 'jeu' && this.sw && d <= this.cd ? Math.max(1, Math.ceil(d / 1000)) : 0; }
  get square() { return isSquare(this.view.h); }
  say(t: string, k: '' | 'non' | 'oui' = '') { const id = ++this.uid; this.note = { id, t, k }; setTimeout(() => { if (this.note?.id === id) { this.note = null; this.emit(); } }, k === 'non' ? 1900 : 2600); this.emit(); }
  /** touche une carte de la main ; rend vrai si un échange est parti */
  tapHand(c: Card) { if (this.P.ph !== 'jeu' || this.called) return false; if (this.want >= 0) return this.trade(c, this.want); if (store.d.multi && this.sel >= 0) { if (this.sel === c) this.sel = this.more.shift() ?? -1; else this.more = this.more.includes(c) ? this.more.filter(x => x !== c) : [...this.more, c]; } else this.sel = this.sel === c ? -1 : c; if (this.sel >= 0) { sound.pick(); haptic.tap(4); } this.paint(); this.emit(); return false; }
  tapMarket(c: Card) { if (this.P.ph !== 'jeu' || this.called) return false; if (this.sel >= 0) return this.trade(this.sel, c); this.want = this.want === c ? -1 : c; if (this.want >= 0) { sound.pick(); haptic.tap(4); } this.paint(); this.emit(); return false; }
  trade(give: Card, take: Card): boolean {
    if (this.P.ph !== 'jeu' || this.called || this.mute) return false; if (this.P.tri) { this.sel = this.want = -1; sound.nope(); this.st.nope(take); this.paint(); return false; } const { h, m } = this.view, j = h.indexOf(give); if (j < 0 || !m.includes(take)) return false; this.want = -1; this.more = this.more.filter(x => x !== give); this.sel = this.more.shift() ?? (store.d.quick ? take : -1);
    if (this.pend) { this.queue.push({ give, take }); this.paint(); this.emit(); return true; } this.send(give, take); sound.swap(); haptic.tap(8); if (!this.far && !store.d.taught) { store.up({ taught: true }); this.say('Bien ! Vise quatre cartes pareilles', 'oui'); } return true;
  }
  private send(give: Card, take: Card) { const t = now(), k = ++this.kn, rt = Math.round(t - (this.seen.get(take) ?? t)); this.pend = { k, give, take, t }; this.paint(); this.emit(); if (this.S) this.claim(this.me, { k, give, take, rt, at: this.clk() }, this.clk()); else this.hub?.act({ t: 's', k, give, take, rt, at: Math.round(t + this.hub.clock.off) }); }
  announce(kind: CallKind, team = -1) { if (this.P.ph !== 'jeu' || this.called || this.me < 0 || (kind === 'contre' && this.muted(this.me)) || this.mute) return; if (kind === 'contre' && team < 0) team = 1 - this.team; const id = this.called = ++this.uid; this.sel = this.want = -1; this.more = []; sound.shout(); haptic.tap([20, 30, 40]); if (this.S) this.shout(this.me, kind, team, this.clk(), this.clk()); else this.hub?.act({ t: 'a', kind, team, at: Math.round(now() + this.hub.clock.off) }); setTimeout(() => { if (this.called === id) { this.called = 0; this.emit(); } }, 2500); this.paint(); this.emit(); }
  sweepVote() { if (this.P.ph !== 'jeu' || this.voted(this.me) || this.turn) return; sound.tap(); haptic.tap(6); this.ask({ t: 'b' }); }
  muted(p: number) { return !!(this.P.mute >> p & 1); }
  voted(p: number) { return !!(this.P.votes >> p & 1); } isReady(p: number) { return !!(this.P.ready >> p & 1) || this.isAuto(p); }
  ready() { this.ask({ t: 'p' }); } hold() { this.ask({ t: 'h' }); } again() { this.ask({ t: 'r' }); }
  private ask(a: any) { if (this.S) this.order(this.me, a); else this.hub?.act(a); }
  private tell(evs: Pub['ev'], quiet: boolean) { const from: From = new Map(), to: From = new Map(); for (const e of evs) { if (e.t === 'swap') { from.set(e.give, e.p); to.set(e.take, e.p); if (e.p >= 0 && e.p !== this.me) this.took.set(e.p, ++this.uid); if (e.p === this.me && e.vs?.length && !quiet) { this.say(`Raflée sous le nez de ${this.P.ps[e.vs[0]]?.name}`, 'oui'); store.up({ tally: { ...store.d.tally, duels: store.d.tally.duels + 1 } }); } } else if (e.t === 'sweep') { this.queue = []; if (!quiet) { sound.sweep(); if (e.mix) { sound.riffle(); this.say('Paquet fini, on remélange'); } } } else if (e.t === 'rend') this.say(`${e.p === this.me ? 'Tu avais' : (this.P.ps[e.p]?.name || 'Quelqu’un') + ' avait'} ${e.cs.length > 3 ? 'quatre' : 'trois'} cartes pareilles, rendues`); else if (e.t === 'montre') { if (!quiet) { sound.bad(); if (e.p === this.me) this.called = 0; this.say(e.p === this.me ? 'Contre faux : ils voient deux de tes cartes' : e.team === this.team ? `Contre faux : ${this.P.ps[e.p]?.name || 'un joueur'} te montre deux cartes` : `Contre faux de ${this.P.ps[e.p]?.name || 'quelqu’un'}`, 'non'); } } else if (e.t === 'geste') { const id = ++this.uid; if (!this.far && e.p === this.partner && e.g === this.mine.sg && this.guide < 1 && !store.d.lu) { this.guide = 1; store.up({ lu: true }); this.say(`Regarde ${this.P.ps[e.p]?.name} : c’est son signe`, 'oui'); } this.gest.set(e.p, { g: e.g, id }); setTimeout(() => { if (this.gest.get(e.p)?.id === id) { this.gest.delete(e.p); this.emit(); } }, 1500); } if (e.t === 'swap' || e.t === 'sweep') this.calmAt = now(); } return [from, to] as const; }
  /** se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Mine | null, first = false) {
    if (this.dead) return; const snap = this.recal === 1 && !this.S; if (snap) { if (!mine) return; this.recal = 2; this.recT = now(); this.rd = ''; this.mine = { v: -1, h: [], sg: -1, r: null }; first = true; } const o = this.P, fresh = P.sid !== o.sid; if (!snap && !fresh && P.n < o.n) return; const rd = P.sid + P.rd, turn = rd !== this.rd || fresh; if (turn) { this.rd = rd; this.shown = 0; this.pend = null; this.queue = []; this.more = []; this.peek = null; this.sel = this.want = -1; this.called = 0; this.panel = false; this.rev = null; this.gest.clear(); this.seen.clear(); if (fresh) this.mine = { v: 0, h: [], sg: -1, r: null }; }
    const evs = snap ? [] : P.ev.filter(e => e.n > this.shown); this.shown = P.n; this.P = P; if (mine && mine.v >= this.mine.v) this.mine = mine; const [from, to] = this.tell(evs, first || turn), t = now(); for (const c of P.mk) if (!this.seen.has(c)) this.seen.set(c, t + 8); const got = this.pend && this.mine.r && this.mine.r[0] >= this.pend.k; /* une carte prise puis rendue réapparaît : son temps repart de zéro */ for (const c of [...this.seen.keys()]) if (!P.mk.includes(c) && (got || this.pend?.take !== c)) this.seen.delete(c);
    const r = this.mine.r, q = this.pend; if (q && r && r[0] >= q.k) { this.pend = null; if (r[0] === q.k && !r[1]) { sound.nope(); haptic.tap([12, 30, 12]); this.st.nope(q.give); this.say(r[2] >= 0 ? `${P.ps[r[2]]?.name || 'Quelqu’un'} l’a eue${r[3] ? `, à ${r[3]} ms près` : ''}` : 'Trop tard, la carte est partie', 'non'); if (this.sel === q.take) this.sel = -1; } for (let n; P.ph === 'jeu' && !this.pend && (n = this.queue.shift());) { const v = this.view; if (v.h.includes(n.give) && v.m.includes(n.take)) this.send(n.give, n.take); } }
    this.more = this.more.filter(c => this.view.h.includes(c)); if (this.sel >= 0 && !this.view.h.includes(this.sel)) this.sel = this.more.shift() ?? -1;
    const k = this.mine.pk; if (k && k.n !== this.pn && P.ph === 'jeu') { const id = ++this.uid; this.pn = k.n; this.peek = { p: k.p, cs: k.cs, id }; setTimeout(() => { if (this.peek?.id === id) { this.peek = null; this.emit(); } }, 4200); } if (this.want >= 0 && !this.view.m.includes(this.want)) this.want = -1;
    if (P.ph === 'compte' && (o.ph !== 'compte' || turn || first)) { this.countAt = now(); this.st.dimT = 0; if (!this.hidden && !first) sound.riffle(); if (!this.hidden && !first) this.st.clear(); this.hub?.fast(true); } if (P.ph === 'jeu' && o.ph !== 'jeu') { this.calmAt = now(); if (!first) { sound.count(0); haptic.tap(20); } }
    if ((P.ph === 'score' || P.ph === 'fin') && !this.panel && !this.rev) { this.pend = null; this.queue = []; this.peek = null; this.called = 0; this.hub?.fast(false); if (this.hidden || snap) { this.panel = true; if (!this.hidden) this.st.clear(); this.finish(); } else void this.reveal(); } else this.paint(from, to); this.emit();
  }
  private async reveal() {
    const P = this.P, R = P.res!, H = P.hands!, N = this.N, ps = R.k === 'kems' ? [mate(R.by, N)] : R.k === 'double' ? [R.by, mate(R.by, N)] : members(R.team, N), key = this.rd; if (R.k === 'contre' && R.by !== undefined) this.st.bang(16); this.rev = { rows: ps.map(p => ({ p, good: isSquare(H[p]), n: 0 })), done: false }; const rev = this.rev; this.emit(); await new Promise(r => setTimeout(r, store.d.level ? 60 : 10)); if (this.dead || this.rd !== key) return;
    if (R.k === 'contre') sound.contre(); else sound.roll(); const ok = await this.st.reveal(rev.rows.map(r => ({ cards: H[r.p], good: r.good })), this.box(), (k, i) => { rev.rows[k].n = i + 1; haptic.tap(5); this.emit(); }, R.k === 'contre' ? [1, .16, .2] : undefined); if (!ok || this.dead || this.rd !== key) return;
    rev.done = true; const b = this.box(), cols = R.pts.flatMap((x, t) => x && !P.cfg.letters ? [TEAMS[t].c] : []); if (R.ok) { if (R.k === 'contre') this.st.strike(); else this.st.hoist(['K', 'E', 'M', 'S'], Math.max(8, b.y - 214), Math.min(62, this.st.w / 6.500)); if (R.k === 'double') sound.double(); else if (R.k === 'kems') sound.kems(); else sound.shout(); this.st.bang(R.k === 'contre' ? 20 : 10); this.st.burst(b.x + b.w / 2, b.y + b.h / 2, ['#ffd21a', '#ffffff', ...cols], R.k === 'double' ? 90 : 50, { sp: 420, s: 6, life: 1.300, gy: 420, up: 120 }); haptic.tap([30, 40, 60]); } else { sound.bad(); haptic.tap([60, 40, 60]); }
    this.emit(); await new Promise(r => setTimeout(r, store.d.level ? 2000 : 900)); if (this.dead || this.rd !== key) return; this.rev = null; this.panel = true; this.st.clear(); this.finish(); this.emit();
  }
  /** première partie contre des robots : une indication à la fois, puis plus jamais */
  get tip() { if (this.far || store.d.taught || this.P.ph !== 'jeu' || this.P.tri) return ''; return this.want >= 0 ? 'Puis une carte de ta main' : this.sel >= 0 ? 'Puis celle que tu veux au milieu' : 'Touche une de tes cartes'; }
  private guide = 0;
  /** « Se reconnecter » : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0; private rl = 0;
  /** la liaison avec l'hôte vient de tomber : ce qui n'est pas confirmé est annulé, à l'écran comme dans la file */
  cut() { this.hub?.forget(a => a?.t === 's' || a?.t === 'a'); this.pend = null; this.queue = []; this.more = []; this.sel = this.want = -1; this.called = 0; this.paint(); this.emit(); }
  /** invité sans hôte : rien de ce qu'on ferait n'arriverait */
  private get mute() { if (this.S || !this.hub || (this.hub.alive && this.recal !== 1)) return false; sound.nope(); this.say('Connexion en cours, attends un instant', 'non'); return true; }
  /** l'invité reprend l'état de l'hôte tel quel ; l'hôte renvoie le sien à tous */
  resync() { if (!this.hub || this.recal === 1) return; this.recal = 1; this.recT = now(); if (!this.S) this.cut(); this.hub.reconnect(); this.sync(); this.emit(); }
  private relink() { if (!this.recal) return; const dt = now() - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { if (this.recal === 1) this.say(this.S ? 'Personne ne répond pour l’instant' : 'L’hôte ne répond pas encore', 'non'); this.recal = 0; this.emit(); } }
  redraw() { this.paint(); this.emit(); }
  /** l'heure de l'hôte, vue d'ici */
  hostNow() { return this.S ? this.clk() : now() + (this.hub?.clock.off || 0); }
  /** referme la révélation et passe aux scores */
  skip() { if (this.rev?.done) { this.rev = null; this.panel = true; this.st.clear(); this.finish(); this.emit(); } }
  private finish() {
    const P = this.P, R = P.res; if (!R || this.rec === this.rd) return; this.rec = this.rd; const me = this.me; if (R.by === me) { const T = { ...store.d.tally }; if (!R.ok) T.faux++; else T[R.k]++; store.up({ tally: T }); }
    if (P.ph !== 'fin') return; const w = winners(P), won = w.includes(this.team); if (won) sound.win(); this.party(w[0]); store.up({ resume: null, hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won, t: P.sc.map((s, t) => ({ f: t, s, ps: members(t, this.N).map(p => ({ name: P.ps[p].name, av: P.ps[p].av })) })) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); this.onKeep?.();
  }
  party(t: number) { celebrate(this.st, t); }
  /** un autre écran prend la scène ; la partie solo s'arrête, l'autre continue */
  cover(v: boolean) { if (this.hidden === v) return; this.hidden = v; if (this.mode === 'local') this.pause(v); if (!v) { this.st.clear(); if (this.rev) { this.rev = null; this.panel = true; this.finish(); } this.paint(); this.emit(); } }

  /* ——— l'hôte ——— */
  /** horloge de l'hôte, arrêtée pendant une pause solo */
  private clk() { return (this.pauseT || now()) - this.off; }
  pause(v: boolean) { if (this.far) return; if (v && !this.pauseT) this.pauseT = now(); else if (!v && this.pauseT) { const d = now() - this.pauseT; this.off += d; this.pauseT = 0; this.calmAt += d; this.countAt += d; for (const [c, t] of this.seen) this.seen.set(c, t + d); } }
  get paused() { return this.pauseT > 0; }
  private part(p: number): Mine { const S = this.S!, m = mate(p, S.ps.length); return p < 0 ? { v: 0, h: [], sg: -1, r: null } : { v: this.mv, h: [...S.hands[p]], sg: this.isAuto(m) ? S.sign[m] : -1, r: this.res.get(p) || null, ...(S.peek && S.ph === 'jeu' && teamOf(p, S.ps.length) === S.peek.team ? { pk: { p: S.peek.by, cs: S.peek.cs, n: S.peek.n } } : {}) }; }
  wire(): Wire { return { P: { ...this.view0(), ps: [], cfg: 0 as never }, ps: this.P.ps, cfg: this.S!.cfg, on: this.on, host: this.meId, at: Math.round(this.at), sw: this.sw = this.plan(), stop: this.stop }; }
  /** pendant le décompte, les cartes communes n'existent encore pour personne */
  private view0(): Pub { const P = pub(this.S!); return P.ph === 'compte' ? { ...P, mk: [] } : P; }
  sync() { if (this.mode !== 'host' || !this.hub) return; this.hub.set(this.wire(), new Map(this.P.ps.flatMap((p, i) => p.bot || i === this.me ? [] : [[p.id, this.part(i)] as [string, Mine]]))); }
  /** heure de la prochaine table : trois pareilles, vote de tous, calme ou cadence */
  private plan() { const S = this.S!, C = S.cfg; if (S.ph !== 'jeu') return 0; if (S.tri) return Math.round(this.triAt + this.cd); const c = this.voteAt ? [this.voteAt + this.cd] : []; if (C.calm) c.push(Math.max(this.last, this.lastSweep) + C.calm * 1000); if (C.beat) c.push(this.lastSweep + C.beat * 1000); return c.length ? Math.round(Math.min(...c)) : 0; }
  private commit() { const S = this.S!; this.mv++; if (S.cfg.ask === 'un' && this.voteAt && S.ph === 'jeu' && !S.votes) this.voteAt = 0; if (!S.tri) this.triAt = 0; else this.triAt ||= this.clk(); this.sw = this.plan(); const P = this.view0(); if (P.ph === 'jeu') this.arb.show(P.mk, this.clk()); if (this.mode === 'host') { const o = this.P; this.P = P; this.sync(); this.P = o; } this.follow(P, this.part(S.ps.findIndex(p => p.id === this.meId))); if (S.ph === 'score' || S.ph === 'signe' || S.ph === 'fin') this.keep(); }
  private keep() { if (this.mode === 'local') store.up({ resume: this.S!.ph === 'fin' ? null : structuredClone(this.S) }); this.onKeep?.(); }
  /** geste reçu d'un invité : tout est relu ici, rien n'est cru sur parole */
  guestAct(id: string, a: any, arr: number) {
    const p = this.P.ps.findIndex(x => x.id === id); if (p < 0 || !a || !this.S) return; const n = (x: unknown) => Number.isFinite(x) ? x as number : NaN;
    if (a.t === 's') { const c = { k: n(a.k), give: n(a.give), take: n(a.take), rt: n(a.rt), at: n(a.at) }; if (Object.values(c).some(Number.isNaN)) return; this.claim(p, c, arr); } else if (a.t === 'a') { if (!['kems', 'double', 'contre'].includes(a.kind) || Number.isNaN(n(a.at))) return; this.shout(p, a.kind, Number.isInteger(a.team) ? a.team : -1, a.at, arr); } else this.order(p, a);
  }
  private claim(p: number, c: { k: number; give: Card; take: Card; rt: number; at: number }, arr: number) { const S = this.S!; if (S.ph !== 'jeu' || !S.hands[p].includes(c.give) || !this.arb.claim({ p, ...c }, arr)) { this.res.set(p, [c.k, 0, -1, 0]); this.commit(); return; } this.judge(); }
  private shout(p: number, kind: CallKind, team: number, at: number, arr: number) { const S = this.S!, T = S.ps.length / 2; if (S.ph !== 'jeu' || (kind === 'contre' && (!(team >= 0 && team < T) || team === teamOf(p, S.ps.length))) || (kind === 'double' && S.cfg.double !== 'dit') || (kind === 'contre' && S.mute >> p & 1)) return; this.arb.shout({ p, kind, team, at }, arr); this.judge(); }
  private apply(V: Verdict[]) { const S = this.S!; for (const v of V) { const c = v.claim, ok = v.ok && swap(S, c.p, c.give, c.take, { vs: v.vs, d: v.d }); this.res.set(c.p, [c.k, ok ? 1 : 0, ok ? c.p : v.by, v.d]); if (ok) this.last = this.clk(); } }
  private judge() {
    const S = this.S!, t = this.clk(), before = S.n; let any = false; const V = this.arb.verdict(t); if (V) { this.apply(V.before); any = true; const Q = [V.first, ...V.late]; let i = 0; for (; i < Q.length && S.ph === 'jeu'; i++) call(S, Q[i].kind, Q[i].p, Q[i].team); this.arb.reset(); if (S.ph !== 'jeu') { const f = Q[i - 1], l = Q[i]; if (l) { S.res!.late = l.p; S.res!.ms = Math.round(l.at - f.at); } this.at = t + (f.kind === 'kems' ? 5600 : 7400) + 14000; this.stop = false; } } else { const W = this.arb.settle(t); if (W.length) { this.apply(W); any = true; } }
    if (any || S.n !== before) this.commit(); clearTimeout(this.due); if (Number.isFinite(this.arb.due)) this.due = window.setTimeout(() => { if (!this.dead) this.judge(); }, Math.max(0, this.arb.due - this.clk()));
  }
  private order(p: number, a: any) {
    const S = this.S!, n = S.n; if (a.t === 'b') vote(S, p); else if (a.t === 'p') ready(S, p); else if (a.t === 'h' && S.ph === 'score') { this.stop = !this.stop; if (!this.stop) this.at = Math.max(this.at, this.clk() + 4000); S.n++; } else if (a.t === 'r' && S.ph === 'fin') { const ps = this.nextPs?.() || S.ps, N = create(ps, S.cfg); N.n = 1; this.S = N; this.res.clear(); this.arb.reset(); this.at = 0; this.commit(); return; } if (this.S!.n !== n) { this.commit(); this.tick(); }
  }
  /** lance la manche sans attendre les retardataires */
  force() { const S = this.S; if (!S) return; this.onForce?.(S); if (next(S)) { this.fresh(); this.commit(); } }
  private fresh() { this.stop = false; this.at = 0; this.voteAt = this.triAt = 0; this.res.clear(); this.arb.reset(); this.openAt = this.clk() + COUNT + 150; }
  private tick() {
    const S = this.S!; if (this.dead || this.paused) return; const t = this.clk(), here = (p: number) => p === this.me || this.on.includes(S.ps[p].id), all = (m: number) => S.ps.every((_, p) => this.isAuto(p) || (m >> p & 1) || !here(p));
    if (S.ph === 'signe') { if (all(S.ready)) this.force(); return; } if (S.ph === 'score') { if (all(S.ready) || (!this.stop && t > this.at)) this.force(); return; } if (S.ph === 'compte') { if (t >= this.openAt) { open(S); this.last = this.lastSweep = t; this.voteAt = 0; this.commit(); } return; } if (S.ph !== 'jeu') return;
    const n = S.n; for (const a of this.bots.tick(S, p => this.isAuto(p), t)) { if (a.k === 'swap') { if (!S.tri && this.arb.claim({ p: a.p, k: 0, give: a.give!, take: a.take!, rt: 700, at: t }, t)) this.judge(); } else if (a.k === 'balaye') { if (!this.voteAt && !S.tri && (S.cfg.ask === 'tous' || t - Math.max(this.last, this.lastSweep) > (store.d.skill ? 1300 : 2000))) vote(S, a.p); } else this.shout(a.p, a.k, a.team ?? -1, t, t); if (S.ph !== 'jeu') return; }
    if (!this.voteAt && S.votes && (S.cfg.ask === 'un' ? this.arb.idle : all(S.votes)) && (S.cfg.ask === 'un' || S.ps.some((_, p) => S.votes >> p & 1 && !this.isAuto(p)))) { this.voteAt = t; S.n++; }
    if (this.arb.idle) { const at = this.plan(), C = S.cfg; if (at && t >= at && S.tri && S.cfg.tri === 'stop') { halt(S); this.fresh(); } else if (at && t >= at) { const why = S.tri ? 'triple' : this.voteAt && t >= this.voteAt + this.cd ? 'vote' : C.beat && t >= this.lastSweep + C.beat * 1000 ? 'cadence' : 'calme'; sweep(S, why); this.lastSweep = t; this.voteAt = this.triAt = 0; } } if (S.n !== n) this.commit();
  }
}
/** reprend une partie gardée : la manche interrompue se rejoue, les scores restent */
export const rewind = (S: State): State => { const c = structuredClone(S); c.cfg = okCfg(c.cfg); c.mute = 0; c.peek = null; c.st = 0; c.last = -1; c.brl = -2; c.tri = false; if (c.ph === 'compte' || c.ph === 'jeu') { c.ph = 'signe'; c.hands = c.ps.map(() => []); c.mk = []; } c.ready = 0; c.votes = 0; c.ev = []; /* une manche longue dépasse la centaine de gestes : il faut repartir bien au-delà */ c.n += 5000; return c; };
