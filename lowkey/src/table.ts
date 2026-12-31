/* LOWKEY — la table : relie les règles, la scène et la liaison entre téléphones. L'interface ne fait que lire et demander. */
import { type Act, act, canPub, type Cfg, create, type Player, type Pub, pub, type State, totals } from './engine/rules.ts'; import { think, type Mem } from './engine/bot.ts';
import type { Stage } from './scene/stage.ts'; import { sound, haptic } from './audio/sound.ts'; import { store } from './store.ts'; import type { Hub } from './net/hub.ts';
export interface Wire { P: Pub | null; ps: Player[]; cfg: Cfg; on: string[]; host: string }
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 14), av: /^[a-z0-9-]{2,16}$/.test(p?.av) ? p.av : 'sieste', ...(p?.bot ? { bot: true } : {}) });
/* 24 événements suffisent pour animer la fin de manche la plus chargée, et la vue tient dans les 4 Ko de la salle de Claude */
export const WIRE_EV = 24;
export class Table {
  P: Pub; hud: Pub; running = false; peek = false; on: string[] | null = null; hub: Hub<Wire> | null = null; auto = new Set<string>(); sum: { p: number; s: number } | null = null; dead = false; hold = false;
  private subs = new Set<() => void>(); private shown = 0; private bot = 0; private mem: Mem = {}; private at = 0; private rec = '';
  constructor(public st: Stage, public mode: 'local' | 'host' | 'guest', public S: State | null, P: Pub, public meId: string, fresh: boolean) {
    this.P = this.hud = P; st.onSum = (p, s) => { this.sum = s === null ? null : { p, s }; this.emit(); }; st.onView = () => this.emit(); this.learn(P);
    if (fresh) { this.shown = 0; this.hud = P; void this.pump(); } else { this.shown = P.n; st.sync(P); st.jump(this.home); this.rec = P.ph === 'end' ? P.sid : ''; this.after(); } document.addEventListener('visibilitychange', this.vis);
  }
  static local(st: Stage, ps: Player[], cfg: Cfg) { const S = create(ps, cfg); return new Table(st, 'local', S, pub(S), '', true); }
  private vis = () => { if (!document.hidden) this.st.touch(1); };
  /** invité : l'hôte ne répond plus, l'état affiché est peut-être dépassé */ get cut() { return this.mode === 'guest' && !!this.hub && !this.hub.alive; }
  /** geste parti, pas encore confirmé par l'hôte (heure de l'envoi) */ pend = 0;
  /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0; private recI = 0; private trust = false; private pid = 0;
  /** « Se reconnecter » : l'invité attend l'état de l'hôte, l'hôte renvoie le sien à tous */
  resync() { if (!this.hub) return; this.recal = 1; this.recT = Date.now(); this.hub.reconnect(); if (this.S) { this.reset(pub(this.S)); this.sync(); } clearInterval(this.recI); this.recI = window.setInterval(() => this.relink(), 250); this.emit(); }
  private relink() { const dt = Date.now() - this.recT, h = this.hub!; if (this.recal === 1 && this.S && dt > 700 && (h.heard > this.recT + 300 || (dt > 1500 && h.links > 0))) { this.recal = 2; this.recT = Date.now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; clearInterval(this.recI); this.emit(); } }
  /** la liaison revient ou tombe : on ne montre plus de coups possibles sur la foi d'un vieil état */
  linked(v: boolean) { if (v) this.trust = true; if (!this.running && !this.hold) this.marks(); this.emit(); }
  /** on oublie ce qui était en train de se jouer et on se cale sur l'état donné */
  private reset(P: Pub) { this.pid++; this.running = false; if (!this.hub?.pending) this.pend = 0; this.P = P; this.learn(P); this.shown = P.n; this.hud = P; this.sum = null; if (!this.hold) { this.st.calm(); this.st.sync(P); this.st.jump(this.home); } this.after(); }
  destroy() { this.dead = true; clearInterval(this.recI); clearTimeout(this.bot); clearTimeout(this.tm); this.hub?.close(); this.subs.clear(); this.st.onSum = () => { }; this.st.onView = () => { }; this.st.onBanner = () => { }; document.removeEventListener('visibilitychange', this.vis); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode !== 'local'; }
  /** ma place ; -1 si je regarde seulement */
  get me() { return this.far ? this.P.ps.findIndex(p => p.id === this.meId) : -1; }
  isBot(p: number) { const q = this.P.ps[p]; return !!q?.bot || this.auto.has(q?.id); }
  /** celui qu'on attend alors qu'il n'est plus relié ; -1 sinon */
  get lost() { const P = this.P; if (!this.far || !this.on) return -1; const q = (p: number) => p !== this.me && !this.isBot(p) && !this.on!.includes(P.ps[p]?.id); return P.ph === 'open' ? P.g.findIndex((g, p) => q(p) && [...g].filter(c => c !== '?').length < P.cfg.shown) : P.ph === 'play' && q(P.turn) ? P.turn : -1; }
  /** qui peut jouer sur cet écran, là, maintenant ; -1 sinon */
  get actor() { const P = this.P; if (this.cut) return -1; if (P.ph === 'open') { const o = (p: number) => p >= 0 && !this.isBot(p) && [...P.g[p]].filter(c => c !== '?').length < P.cfg.shown; if (this.far) return o(this.me) ? this.me : -1; return o(P.turn) ? P.turn : -1; } if (P.ph !== 'play') return -1; return this.far ? (P.turn === this.me ? P.turn : -1) : this.isBot(P.turn) ? -1 : P.turn; }
  /** la grille à retrouver quand on touche « Ma grille » */
  get home() { if (this.far) return this.me >= 0 ? this.me : Math.max(0, this.P.turn); const P = this.P; if (!this.isBot(P.turn)) return P.turn; const h = P.ps.findIndex((_, p) => !this.isBot(p)); return h < 0 ? P.turn : h; }
  can(a: Act) { return !this.cut && !this.pend && canPub(this.P, a) && !(this.running && this.P.ph === 'play' && Date.now() - this.at < (a.k === 'back' || a.k === 'drop' || a.k === 'call' ? 360 : 120)); }
  do(a: Act): boolean { if (!this.can(a)) return false; this.at = Date.now(); if (this.mode === 'guest') { if (this.P.ph === 'play') { this.pend = this.at; this.marks(); setTimeout(() => { if (this.pend) this.emit(); }, 950); this.hub?.act({ ...a, n: this.P.n }); this.emit(); } else this.hub?.act(a); return true; } return this.apply(a); }
  private apply(a: Act) { if (!this.S || !act(this.S, a)) return false; this.set(pub(this.S)); return true; }
  /** ordre reçu d'un invité : la place est relue ici, jamais crue sur parole */
  guestAct(id: string, a: any) { if (!a || typeof a.k !== 'string') return; if (a.k === 'encore') { if (this.P.ph === 'end') this.again(); return; } const p = this.P.ps.findIndex(x => x.id === id); if (p < 0 || !this.S) return; /* geste resté en route pendant une coupure : le jeu a avancé, il ne compte plus */ if (this.S.ph === 'play' && a.n !== undefined && +a.n !== this.S.n) return; const i = a.i === undefined ? undefined : +a.i; if (i !== undefined && !(i >= 0 && i < 15 && i % 1 === 0)) return; this.apply({ k: a.k, p, ...(i === undefined ? {} : { i }) } as Act); }
  private learn(P: Pub) { for (const e of P.ev) { if (e.t === 'deal') this.mem = {}; if (e.t === 'open' || e.t === 'flip' || e.t === 'swap') this.mem[e.p + ':' + e.i] = e.v!; } }
  set(P: Pub) { this.P = P; this.learn(P); this.keep(); this.sync(); void this.pump(); }
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub) { if (this.pend && !this.hub?.pending) { this.pend = 0; if (P.n <= this.P.n && !this.running && !this.hold) this.marks(); } const back = this.trust; this.trust = false; if (this.recal === 1) { this.recal = 2; this.recT = Date.now(); this.reset(P); return; } if (back && P.sid === this.P.sid && P.n < this.P.n) { this.reset(P); return; } if (P.sid !== this.P.sid) { this.shown = 0; this.rec = ''; this.st.calm(); } else if (P.n <= this.P.n) return; this.P = P; this.learn(P); void this.pump(); }
  private async pump() {
    if (this.running) return; this.running = true; const id = ++this.pid; clearTimeout(this.bot); if (this.P.ph !== 'open') this.st.marks({}, -1); this.emit();
    while (!this.dead && this.P.n > this.shown) { const P = this.P, evs = P.ev.filter(e => e.n > this.shown), hole = !evs.length || (evs[0].n > this.shown + 1 && evs[0].t !== 'deal'); if (evs.some(e => e.t === 'deal')) { this.peek = false; this.hud = { ...P }; } if (P.turn === this.me) this.peek = false; this.shown = P.n; if (this.hold) { /* un autre écran occupe la scène */ } else if (hole) this.st.sync(P); else await this.st.play(evs, P, { follow: !this.far || (store.d.follow && !this.peek && !(P.ph === 'open' && this.me >= 0)), me: this.me }); if (this.dead || id !== this.pid) return; this.hud = P; this.emit(); }
    this.running = false; this.after();
  }
  /** retour d'un autre écran : la scène reprend l'état du moment */
  wakeUp() { this.hold = false; this.ck = ''; this.st.sync(this.P); this.st.jump(this.home); if (!this.running) this.after(); }
  private after() {
    const P = this.P; this.hud = P; if (this.hold) { this.emit(); if (this.far) this.think(); return; } this.marks(); if (this.actor >= 0 && this.st.view !== this.actor && !this.peek) void this.st.pan(this.actor); if (this.actor >= 0 && P.ph === 'play' && !P.held && !P.must && P.ev[P.ev.length - 1]?.t === 'turn') { sound.turn(); if (this.far) haptic.tap([14, 40, 14]); } if (P.ph === 'end') this.finish(); this.clock(); this.emit(); this.think();
  }
  /** temps limité : à la fin, le tour est joué tout seul, par l'appareil qui tient la partie */
  due = 0; private ck = ''; private tm = 0;
  private clock() {
    clearTimeout(this.tm); const P = this.P, T = P.cfg.time; if (!T || P.ph !== 'play' || this.isBot(P.turn)) { this.ck = ''; this.due = 0; return; } const k = P.sid + P.rd + ':' + P.turn + ':' + P.ev.filter(e => e.t === 'turn').pop()?.n; if (k !== this.ck) { this.ck = k; this.due = Date.now() + T * 1000; }
    if (this.S) this.tm = window.setTimeout(() => { if (this.dead || this.P.ph !== 'play') return; if (this.hold && !this.far) return; if (this.running) { this.clock(); return; } const Q = this.P, a = think({ ...Q, cfg: { ...Q.cfg, call: false } }, Q.turn, Math.random, this.mem); if (a) this.apply(a); }, Math.max(450, this.due - Date.now()));
  }
  /** les joueurs automatiques, et ceux que l'hôte fait jouer en leur absence */
  think() { clearTimeout(this.bot); if (!this.S || this.dead || this.running || (this.hold && !this.far)) return; const P = this.P, p = P.ph === 'open' ? P.g.findIndex((g, q) => this.isBot(q) && [...g].filter(c => c !== '?').length < P.cfg.shown) : P.ph === 'play' && this.isBot(P.turn) ? P.turn : -1; if (p < 0 || (P.ph === 'open' && !this.far && p !== P.turn)) return; this.bot = window.setTimeout(() => { if (this.dead || this.running) return; const a = think(this.P, p, Math.random, this.mem); if (a) this.apply(a); }, store.d.level ? (P.ph === 'open' ? 160 : P.held ? 620 : 520) : 260); }
  marks() {
    const P = this.P, p = this.actor; if (p < 0 || !store.d.hints || this.running || this.pend) { this.st.marks({}, -1); return; } const N = P.g[p].length, all = Array.from({ length: N }, (_, i) => i); if (P.ph === 'open') { this.st.marks({ cells: all.filter(i => canPub(P, { k: 'open', p, i })) }, p); return; }
    if (P.held) this.st.marks({ cells: all.filter(i => canPub(P, { k: 'swap', p, i })), disc: true, best: this.pick >= 0 ? [this.pick] : [] }, p); else if (P.must) this.st.marks({ cells: all.filter(i => canPub(P, { k: 'flip', p, i })) }, p); else this.st.marks({ deck: true, disc: true }, p);
  }
  /** case choisie, en attente de confirmation ou survolée par la carte tenue */
  pick = -1; setPick(i: number) { if (i !== this.pick) { this.pick = i; if (i >= 0) haptic.tap(4); this.marks(); this.emit(); } }
  look(p: number, dir = 0) { this.peek = p !== this.home; void this.st.pan(p, dir); this.emit(); }
  again() { if (!this.S) { this.hub?.act({ k: 'encore' }); return; } const ps = this.nextPs ? this.nextPs() : this.P.ps; this.rec = ''; this.shown = 0; this.st.calm(); this.S = create(ps, this.S.cfg); this.set(pub(this.S)); }
  nextPs: (() => Player[]) | null = null;
  private finish() { const P = this.P; if (this.rec === P.sid) return; this.rec = P.sid; const t = totals(P.hist, P.ps.length), best = Math.min(...t), w = this.far ? t[this.me] === best : true; if (w) sound.win(); else sound.bad(); this.st.celebrate(store.d.victory); store.up({ resume: null, hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far || undefined, r: P.ps.map((p, i) => ({ name: p.name, av: p.av, s: t[i] })).sort((a, b) => a.s - b.s) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); }
  private keep() { if (this.mode === 'local') store.up({ resume: this.P.ph === 'end' ? null : this.S }); this.onKeep?.(); } onKeep: (() => void) | null = null;
  wire(): Wire { const w = this.S ? pub(this.S, WIRE_EV) : this.P; return { P: { ...w, ps: [] }, ps: this.P.ps, cfg: this.P.cfg, on: this.on || [], host: this.meId }; }
  sync() { if (this.mode === 'host') this.hub?.set(this.wire()); }
}
