/* CHROMA — la table : relie les règles, la scène, les robots et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil tient l'état complet (celui de l'hôte) ; les autres reçoivent la vue publique et leur propre main, chiffrée. */
import { type Act, act, can, canPub, type Card, type Cfg, create, DECK, type Ev, fam, isTwin, isWild, legal, mates, next, playable, type Player, psit, type Pub, pub, ranking, type State, val, echoes, wantsWho } from './engine/rules.ts'; import { REACT, think } from './engine/bot.ts';
import type { Stage } from './scene/stage.ts'; import { haptic, sound } from './audio/sound.ts'; import { store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
/** d : la carte que je viens de piocher, seule jouable ce tour-ci */
export interface Mine { v: number; h: Card[]; d?: Card }
export interface Wire { P: Omit<Pub, 'cfg'> | null; ps: Player[]; cfg: Cfg; on: string[]; host: string; at: number; stop: boolean; rdy: string[] }
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 14), av: /^[a-z0-9-]{2,16}$/.test(p?.av) ? p.av : 'lemur', ...(p?.bot ? { bot: true } : {}) });
/* dix événements suffisent pour raconter le tour le plus chargé, et la vue tient dans les 4 Ko de la salle de Claude */
export const WIRE_EV = 10, REST = 16000;
export const order = (h: Card[], by = store.d.sort) => [...h].sort((a, b) => by === 'v' ? val(a) - val(b) || fam(a) - fam(b) || a - b : fam(a) - fam(b) || val(a) - val(b) || a - b);
export interface Note { id: number; e: Ev }
export class Table {
  P: Pub; hud: Pub; mine: Mine = { v: 0, h: [] }; hub: Hub<Wire, Mine> | null = null; on: string[] = []; rdy: string[] = []; dead = false; running = false; panel = false; hidden = false; at = 0; stop = false; note: Note | null = null;
  sel: Card[] = []; over: Card = -1; loupe = false; /** choix en attente : famille du Caméléon ou personne du Troc */ ask: { k: 'f' | 'q'; c: Card[] } | null = null; /** un seul téléphone : à qui le donner */ veil = -1;
  auto = new Set<string>(); onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null; onForce: ((S: State) => void) | null = null;
  /** course à l'annonce : quand j'ai vu la carte seule, et les gestes reçus en même temps */ private seenAt = 0; private rk = -1; private tried = false; private duel: { a: Act; r: number }[] = []; private dt = 0; private hot: number[] = []; private jmp = 0;
  /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0; private pid = 0;
  private subs = new Set<() => void>(); private shown = 0; private bot = 0; private loop = 0; private uid = 0; private rec = ''; private mv = 0; private pend: { c: Card[]; n: number; t: number } | null = null; private seat = -1; private kick = 0;
  constructor(public st: Stage, public mode: 'solo' | 'passe' | 'host' | 'guest', public S: State | null, P: Pub, public meId: string, mine: Mine | null, fresh: boolean) {
    this.P = this.hud = P; if (S) this.mv = S.n; if (mode === 'passe') this.seat = P.ph === 'jeu' ? this.human(P.turn) : this.human(0); this.mine = mine || this.part(this.me); st.clear(); st.onCount = () => this.emit();
    this.loop = window.setInterval(() => S ? this.tick() : this.stale(), 250); document.addEventListener('visibilitychange', this.vis); if (fresh) { if (mode === 'passe') { this.veil = -1; this.seat = this.human(P.turn); this.mine = { v: 0, h: [] }; } void this.pump(); } else { this.shown = P.n; if (mode === 'passe' && P.ph === 'jeu' && this.humans > 1) { this.veil = this.seat; this.mine = { v: 0, h: [] }; } if (P.ph === 'jeu') st.sync(P, this.me, this.hand); this.panel = P.ph !== 'jeu'; if (P.ph === 'fin') this.rec = P.sid + P.rd; if (P.ph === 'score') this.at = this.clk() + REST; this.after(); }
  }
  static local(st: Stage, ps: Player[], cfg: Cfg, meId: string, passe: boolean) { const S = create(ps, cfg); return new Table(st, passe ? 'passe' : 'solo', S, pub(S), meId, null, true); }
  private vis = () => { if (!document.hidden) this.st.touch(1); };
  destroy() { this.dead = true; clearInterval(this.loop); clearTimeout(this.bot); clearTimeout(this.dt); clearTimeout(this.jmp); this.hot.forEach(clearTimeout); this.hub?.close(); this.subs.clear(); this.st.onCount = null; this.st.onSeats = null; document.removeEventListener('visibilitychange', this.vis); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; } get N() { return this.P.ps.length; } get me() { return this.mode === 'passe' ? this.seat : this.P.ps.findIndex(p => p.id === this.meId); }
  private get dc() { return this.P.turn === this.me ? this.mine.d ?? -1 : -1; } get sit() { return psit(this.P, this.dc); } get mustPick() { return this.myTurn && this.P.fam > 3; }
  private get humans() { return this.P.ps.filter(p => !p.bot).length; } private human(p: number) { for (let i = 0; i < this.N; i++) { const q = (p + i) % this.N; if (!this.P.ps[q].bot) return q; } return 0; }
  isAuto(p: number) { const q = this.P.ps[p]; return !!q && (!!q.bot || this.auto.has(q.id)); }
  here(p: number) { return !this.far || p === this.me || this.isAuto(p) || this.on.includes(this.P.ps[p]?.id); }
  /** celui qu'on attend alors qu'il n'est plus relié ; -1 sinon */
  get lost() { const P = this.P; return this.far && P.ph === 'jeu' && !this.here(P.turn) ? P.turn : -1; }
  /** ma main, sans les cartes que je viens de poser */
  get hand() { const q = this.pend; return order(q ? this.mine.h.filter(c => !q.c.includes(c)) : this.mine.h); }
  get myTurn() { return this.P.ph === 'jeu' && this.P.turn === this.me && this.veil < 0 && !this.pend && !this.running; }
  /** ce que je peux poser, là, maintenant */
  /** une carte exactement pareille à celle de la pile, à poser hors de mon tour */
  get quick() { return this.P.turn !== this.me && this.P.ph === 'jeu' && this.ok.size > 0; }
  /** je suis dans la course : j'annonce, ou je contre */
  get chase(): 'say' | 'catch' | null { return this.P.risk < 0 || this.tried ? null : this.can('catch') ? 'catch' : this.P.risk === this.me && this.can('say') ? 'say' : null; }
  /** l'avance laissée à celui qui doit annoncer : ce qu'il en reste avant que je puisse contrer */
  get lead() { return this.P.risk < 0 ? 0 : Math.max(0, this.P.cfg.lead * 1000 - (now() - this.seenAt)); }
  /** mon geste est parti, l'hôte ne l'a pas encore confirmé */
  get sent() { return this.pend ? now() - this.pend.t : 0; }
  get ok(): Set<Card> { const P = this.P, s = this.sit, h = this.hand; if (P.ph !== 'jeu' || this.pend || this.veil >= 0) return new Set(); if (P.turn !== this.me) return new Set(P.drew ? [] : h.filter(c => isTwin(s, h, c))); if (this.sel.length) { const e = echoes(s, h, this.sel[0]); return new Set([...h.filter(c => playable(s, h, c)), ...e]); } return new Set(h.filter(c => playable(s, h, c))); }
  can(k: 'draw' | 'pass' | 'say' | 'catch' | 'contest') { return this.me >= 0 && this.veil < 0 && !this.pend && (!this.running || k === 'say' || k === 'catch') && canPub(this.P, this.hand, { k, p: this.me }, this.dc); }
  /** en passant le téléphone, on peut encore annoncer juste après avoir joué */
  get late() { return this.mode === 'passe' && this.P.risk === this.seat && this.P.ph === 'jeu'; }
  /* ——— mes gestes ——— */
  private paint() { if (this.hidden || this.dead) return; const live = this.P.ph === 'jeu' && (this.myTurn || this.ok.size > 0); this.st.setHold({ sel: this.sel, over: this.over, loupe: this.loupe, hints: store.d.hints, ok: live ? this.ok : null }); }
  redraw() { if (!this.running && !this.hidden) this.st.setHand(this.hand); this.paint(); this.emit(); }
  hover(c: Card) { if (c === this.over) return; this.over = c; if (c >= 0) { haptic.tap(3); sound.brush(); } this.paint(); }
  /** toucher une carte : la lever, l'ajouter à l'écho, ou la poser si elle l'était déjà */
  tap(c: Card) {
    this.over = -1; const P = this.P, s = this.sit, h = this.hand; if (!h.includes(c)) { this.paint(); return; } if (P.turn !== this.me && this.ok.has(c)) { this.play([c]); return; }
    if (this.sel.includes(c)) { if (this.myTurn && legal(s, h, this.sel)) { this.play(this.sel); return; } this.sel = this.sel.filter(x => x !== c); } else if (this.myTurn && this.sel.length && echoes(s, h, this.sel[0]).includes(c) && (playable(s, h, this.sel[0]) || playable(s, h, c))) this.sel = playable(s, h, this.sel[0]) ? [...this.sel, c] : [c, ...this.sel];
    else { this.sel = [c]; if (this.myTurn && store.d.quick && playable(s, h, c) && echoes(s, h, c).length === 1) { this.play([c]); return; } if (this.myTurn && !playable(s, h, c)) { this.sel = []; this.no([c]); return; } } sound.pick(); haptic.tap(5); this.paint(); this.emit();
  }
  /** lâcher une carte sur la table */
  fling(c: Card) { this.over = -1; const s = this.sit, h = this.hand; /* elle a une jumelle : on demande une ou deux, au lieu de décider à sa place */ if (this.myTurn && !this.sel.includes(c) && playable(s, h, c) && echoes(s, h, c).length > 1) { this.st.drop(); this.sel = [c]; sound.pick(); haptic.tap(5); this.paint(); this.emit(); return; } const l = this.sel.includes(c) ? this.sel : [c]; this.st.drop(); if (this.P.turn !== this.me ? this.ok.has(c) : this.myTurn && legal(s, h, l)) this.play(this.P.turn !== this.me ? [c] : l); else { this.sel = []; this.no([c]); } }
  private no(c: Card[]) { sound.nope(); haptic.tap([12, 30, 12]); this.st.nope(c); this.paint(); this.emit(); }
  play(c: Card[], o: { f?: number; q?: number } = {}) {
    const l = c[c.length - 1], v = val(l), P = this.P; if (this.pend) return; if (isWild(v) && o.f === undefined) { this.ask = { k: 'f', c }; this.sel = c; sound.pick(); this.paint(); this.emit(); return; } if (wantsWho(P.cfg, l) && o.q === undefined && this.hand.length > c.length) { if (this.N === 2) o = { ...o, q: 1 - this.me }; else { this.ask = { k: 'q', c }; this.sel = c; this.paint(); this.emit(); return; } }
    const a: Act = { k: 'play', p: this.me, c, ...o }; if (!canPub(P, this.hand, a, this.dc)) { this.no(c); return; } this.ask = null; this.sel = []; this.loupe = false; this.pend = { c, n: P.n, t: now() }; haptic.tap(12); if (!this.hidden) this.st.throw(this.me, c, isWild(v) ? o.f! : fam(l)); this.go(a); this.emit();
  }
  cancel() { this.ask = null; this.sel = []; this.paint(); this.emit(); }
  /** la première carte était un Caméléon : je choisis la famille de départ */
  pick(f: number) { if (!this.mustPick) return; haptic.tap(12); this.go({ k: 'pick', p: this.me, f }); }
  do(k: 'draw' | 'pass' | 'say' | 'catch' | 'contest') { const p = this.me; if (k === 'say' && this.late) { this.go({ k, p }); return; } if (!this.can(k) || (k === 'catch' && this.lead > 0)) return; haptic.tap(k === 'say' || k === 'catch' ? [18, 30, 30] : 8); this.sel = []; if (this.P.risk >= 0 && (k === 'say' || k === 'catch')) this.tried = true; this.go({ k, p }); this.emit(); }
  private go(a: Act) { const r = Math.round(now() - this.seenAt), race = this.P.risk >= 0 && (a.k === 'say' || a.k === 'catch'); if (!this.S && !this.pend && a.k !== 'say' && a.k !== 'catch') this.pend = { c: [], n: this.P.n, t: now() }; if (this.S) this.apply(a, r); else this.hub?.act(race ? { ...a, r } : { ...a, n: this.P.n }); }
  toggle() { this.loupe = !this.loupe; this.over = -1; sound.slide(0, .7); this.paint(); this.emit(); }
  /* ——— recevoir et raconter ——— */
  private say = (e: Ev) => { if (e.t === 'deal') this.panel = false; if (e.t === 'draw' && e.q !== 1) return; if (e.t === 'play' || e.t === 'mix' || e.t === 'end') { this.emit(); return; } const id = ++this.uid; this.note = { id, e }; if (['say', 'oubli', 'contest'].includes(e.t)) haptic.tap([20, 40, 30]); this.emit(); setTimeout(() => { if (this.note?.id === id) { this.note = null; this.emit(); } }, ['say', 'oubli', 'contest'].includes(e.t) ? 1500 : 1300); };
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Mine | null) { if (this.dead) return; if (this.recal === 1 && this.role === 'guest') { if (!mine) return; this.recal = 2; this.recT = now(); if (P.risk !== this.P.risk) { this.seenAt = now(); this.tried = false; } this.P = P; this.mine = mine; this.reset(); return; } const fresh = P.sid !== this.P.sid; if (fresh) { this.shown = 0; this.pend = null; this.mine = { v: 0, h: [] }; } else if (P.n < this.P.n) return; /* même numéro, mais un autre tour : l'hôte a toujours raison */ const same = P.n === this.P.n && P.turn === this.P.turn && P.ph === this.P.ph && P.fam === this.P.fam && P.pen === this.P.pen && P.drew === this.P.drew && P.risk === this.P.risk && P.nc.join() === this.P.nc.join(); if (mine && mine.v >= this.mine.v) this.mine = mine; if (same && !fresh) { this.emit(); return; } if (P.risk !== this.P.risk) { this.seenAt = now(); this.tried = false; } this.P = P; if (this.pend && (P.n > this.pend.n || P.turn !== this.me)) this.pend = null; void this.pump(); }
  private get role() { return this.S ? 'host' : 'guest'; }
  /** on oublie ce qui était en train de se raconter et on se cale sur l'état connu */
  private reset() { this.pid++; this.st.halt(); this.running = false; this.pend = null; this.ask = null; this.sel = []; this.shown = this.P.n; this.hud = this.P; if (this.P.ph === 'jeu') { this.panel = false; if (!this.hidden) this.st.sync(this.P, this.me, this.hand); } this.after(); }
  /** « Se reconnecter » : l'invité attend l'état de l'hôte, l'hôte renvoie le sien à tous */
  resync() { if (!this.hub) return; this.recal = 1; this.recT = now(); this.hub.reconnect(); if (this.S) { this.settle(); this.P = pub(this.S); this.mine = this.part(this.me); this.reset(); this.sync(); } this.emit(); }
  private relink() { if (!this.recal) return; const dt = now() - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } }
  private async pump() {
    if (this.running) { this.emit(); return; } this.running = true; const id = ++this.pid; clearTimeout(this.bot); this.paint(); this.emit();
    while (!this.dead && this.P.n > this.shown) { const P = this.P, evs = P.ev.filter(e => e.n > this.shown), hole = !evs.length || (evs[0].n > this.shown + 1 && evs[0].t !== 'deal'); this.shown = P.n; if (evs.some(e => e.t === 'deal')) { this.panel = false; this.sel = []; this.ask = null; } if (this.hidden) { /* un autre écran occupe la scène */ } else if (hole) this.st.sync(P, this.me, this.hand); else await this.st.play(evs, P, this.me, this.hand, this.say, () => this.dead || this.hidden || id !== this.pid); if (this.dead || id !== this.pid) return; this.hud = P; this.emit(); }
    this.running = false; this.after();
  }
  private after() {
    const P = this.P; this.hud = P; this.over = -1; const h = this.hand; this.sel = this.sel.filter(c => h.includes(c)); if (P.ph !== 'jeu') { if (!this.panel) { this.panel = true; if (this.S) { this.at = this.clk() + REST; this.stop = false; this.rdy = []; this.sync(); } } this.ask = null; if (!this.hidden) this.st.clear(); this.finish(); }
    else if (this.mode === 'passe' && this.humans > 1 && !P.ps[P.turn].bot) { if (P.turn !== this.seat || this.veil === -1 && !this.mine.h.length && P.nc[P.turn]) { if (this.veil !== P.turn) { this.veil = P.turn; this.mine = { v: this.mv, h: [] }; this.sel = []; if (!this.hidden) this.st.setHand([], undefined, this.st.seat(this.seat)); } } } else if (this.mode === 'passe') { this.mine = this.part(this.seat); if (!this.hidden) this.st.setHand(this.hand); }
    if (this.myTurn && this.kick !== P.n && !this.hidden) { this.kick = P.n; sound.turn(); if (this.far) haptic.tap([14, 40, 14]); } if (this.S && P.ph === 'jeu') { const c = P.cfg.clock; this.at = c ? this.clk() + (this.mode === 'passe' && this.veil >= 0 ? 1e9 : c * 1000 + 600) : 0; if (this.mode === 'host') this.sync(); } this.paint(); this.emit(); this.plan();
  }
  /** celui qui a le téléphone en main se découvre */
  unveil() { const p = this.veil; if (p < 0 || !this.S) return; this.veil = -1; const old = this.seat; this.seat = p; this.mine = this.part(p); this.st.turnTo(p, old); this.st.sync(this.P, p, []); this.st.setHand(this.hand, [this.st.w / 2, this.st.h + 160]); this.st.tense = this.P.nc.includes(1) ? 1 : 0; this.after(); }
  private finish() {
    const P = this.P, R = P.res; if (!R || this.rec === P.sid + P.rd) return; this.rec = P.sid + P.rd; const me = this.me, T = { ...store.d.tally }; if (this.mode !== 'passe') { T.rounds++; if (mates(P, R.w, me)) { T.won++; T.pts += R.pts; } store.up({ tally: T }); }
    if (P.ph === 'fin') { const r = ranking(P), won = this.mode === 'passe' || r[0].m.includes(me); if (won) sound.win(); else sound.bad(); if (!this.hidden) this.st.party(store.d.victory); store.up({ resume: null, hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won: this.mode !== 'passe' && won, r: r.map(g => ({ s: g.s, ps: g.m.map(p => ({ name: P.ps[p].name, av: P.ps[p].av })) })) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); } this.keep();
  }
  /** un autre écran prend la scène ; la partie locale attend, l'autre continue */
  cover(v: boolean) { if (this.hidden === v) return; this.hidden = v; clearTimeout(this.bot); if (!v) { if (this.S && this.S.risk >= 0) this.race(); if (this.P.ph === 'jeu') this.st.sync(this.P, this.me, this.hand); else this.st.tint(this.P.fam); if (!this.running) this.after(); else this.emit(); } }
  /** l'hôte fait jouer un robot à la place d'un absent */
  stand(p: number) { const id = this.P.ps[p]?.id; if (this.S && id) { this.auto.add(id); this.emit(); this.plan(); } }
  /* ——— demandes à l'hôte ——— */
  ready() { this.want('p'); } pause() { this.want('h'); } again() { this.want('r'); }
  private want(t: string) { if (this.S) this.order(this.meId, t); else this.hub?.act({ k: t }); }
  get isReady() { return this.rdy.includes(this.meId); }
  hostNow() { return this.S ? this.clk() : now() + (this.hub?.clock.off || 0); }
  /* ——— l'hôte ——— */
  private clk() { return now(); }
  private part(p: number): Mine { return { v: this.mv, h: this.S && p >= 0 ? [...(this.S.hands[p] || [])] : [], ...(this.S?.drew && this.S.turn === p ? { d: this.S.dc } : {}) }; }
  wire(): Wire { const { cfg: _, ...P } = pub(this.S!, WIRE_EV); return { P: { ...P, ps: [] }, ps: this.P.ps, cfg: this.S!.cfg, on: this.on, host: this.meId, at: this.at > 1e8 ? 0 : Math.round(this.at), stop: this.stop, rdy: this.rdy }; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; this.hub.set(this.wire(), new Map(this.P.ps.flatMap((p, i) => p.bot || i === this.me ? [] : [[p.id, this.part(i)] as [string, Mine]]))); }
  /** « Chroma ! » contre « Contre ! » : entre téléphones, le plus rapide à réagir gagne, pas celui qui a le meilleur réseau. On attend juste le temps qu'un geste plus rapide puisse encore arriver */
  private grace() { const S = this.S!, rtt = Math.max(0, ...S.ps.map(p => p.bot ? 0 : this.hub?.link(p.id)?.rtt || 0)), best = Math.min(...this.duel.map(x => x.r)); return Math.max(0, Math.min(600, this.seenAt + best + rtt + 120 - now())); }
  private apply(a: Act, r = 0): boolean { const S = this.S!; if (this.mode === 'host' && S.risk >= 0 && (a.k === 'catch' || (a.k === 'say' && a.p === S.risk))) { if (!can(S, a) || (a.k === 'catch' && r < S.cfg.lead * 1000 - 60)) return false; this.duel.push({ a, r: Math.max(80, r) }); clearTimeout(this.dt); this.dt = window.setTimeout(() => this.settle(), this.grace()); return true; } this.settle(); return this.done(a); }
  private settle() { clearTimeout(this.dt); const l = this.duel; if (!l.length) return; this.duel = []; l.sort((x, y) => x.r - y.r); if (!this.dead && this.S!.ph === 'jeu') this.done(l[0].a); }
  /** une personne n'a plus qu'une carte et ne l'a pas dit : les robots se lancent aussi */
  private race() {
    this.hot.forEach(clearTimeout); this.hot = []; const S = this.S!, p = S.risk, lv = store.d.skill, t0 = now(); if (p < 0 || S.ph !== 'jeu') return; const L = S.cfg.lead * 1000, at = (ms: number, a: Act) => this.hot.push(window.setTimeout(() => { if (!this.dead && this.S === S && S.risk === p && !(this.hidden && !this.far)) this.apply(a, now() - t0); }, ms + Math.random() * 800));
    if (this.isAuto(p)) { if (Math.random() < [.7, .85, .95][lv]) at(REACT.say[lv], { k: 'say', p }); } const q = S.ps.map((_, i) => i).filter(i => this.isAuto(i) && !mates(S, i, p)); if (q.length && Math.random() < [.25, .5, .8][lv]) at(Math.max(REACT.catch[lv], L + 500) + (this.isAuto(p) ? 700 : 0), { k: 'catch', p: q[Math.random() * q.length | 0] });
  }
  private done(a: Act) { const S = this.S!; if (!act(S, a)) { this.pend = null; if (!this.hidden && !this.running) this.st.sync(this.P, this.me, this.hand); this.emit(); return false; } this.commit(); return true; }
  private commit() { const S = this.S!; this.mv = S.n; if (S.risk !== this.rk) { this.rk = S.risk; this.seenAt = now(); this.tried = false; this.race(); } this.P = pub(S); this.pend = null; if (this.mode !== 'passe') this.mine = this.part(this.me); else if (this.veil < 0 && this.P.turn === this.seat) this.mine = this.part(this.seat); this.sync(); this.keep(); void this.pump(); }
  private keep() { if (!this.S) return; if (!this.far) store.up({ resume: this.S.ph === 'fin' ? null : { S: structuredClone(this.S), passe: this.mode === 'passe', me: this.meId } }); this.onKeep?.(); }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    if (!this.S || !a || typeof a.k !== 'string') return; if (['p', 'h', 'r'].includes(a.k)) { this.order(id, a.k); return; } const p = this.P.ps.findIndex(x => x.id === id); if (p < 0) return; if (a.k === 'say' || a.k === 'catch') { this.apply({ k: a.k, p }, Number.isFinite(a.r) ? a.r : 0); return; } this.settle(); /* un geste décidé avant que la table ait bougé ne compte plus : on renvoie l'état */ if (Number.isInteger(a.n) && this.S.ev.some(e => e.n > a.n && e.t !== 'say' && e.t !== 'oubli')) { this.S.n++; this.commit(); return; } const int = (x: unknown) => Number.isInteger(x) ? x as number : undefined;
    if (a.k === 'play') { if (!Array.isArray(a.c) || a.c.length > 16 || !a.c.every((c: unknown) => Number.isInteger(c) && (c as number) >= 0 && (c as number) < DECK.length)) return; if (!act(this.S, { k: 'play', p, c: a.c, ...(int(a.f) === undefined ? {} : { f: int(a.f) }), ...(int(a.q) === undefined ? {} : { q: int(a.q) }) })) { this.S.n++; this.commit(); return; } this.commit(); } else if (a.k === 'pick' && int(a.f) !== undefined) { if (act(this.S, { k: 'pick', p, f: a.f })) this.commit(); } else if (['draw', 'pass', 'contest'].includes(a.k)) { if (!act(this.S, { k: a.k, p })) this.S.n++; this.commit(); }
  }
  private order(id: string, t: string) {
    const S = this.S!; if (t === 'p' && S.ph === 'score') { if (!this.rdy.includes(id)) this.rdy = [...this.rdy, id]; if (!this.far || S.ps.every((p, i) => this.isAuto(i) || !this.here(i) || this.rdy.includes(p.id))) this.force(); else this.sync(); } else if (t === 'h' && S.ph === 'score') { this.stop = !this.stop; if (!this.stop) this.at = Math.max(this.at, this.clk() + 4000); this.sync(); }
    else if (t === 'r' && S.ph === 'fin') { const ps = this.nextPs?.() || S.ps; if (ps.length < 2) return; this.auto.clear(); this.S = create(ps, { ...S.cfg }); this.shown = 0; this.at = 0; if (this.mode === 'passe') { this.P = pub(this.S); this.seat = this.human(this.P.turn); this.mine = { v: 0, h: [] }; this.veil = -1; } this.commit(); } this.emit();
  }
  /** lance la manche suivante */
  force() { const S = this.S; if (!S || S.ph !== 'score') return; this.onForce?.(S); if (next(S)) { this.stop = false; this.at = 0; this.rdy = []; this.veil = -1; if (this.mode === 'passe') { this.seat = this.human(S.turn); this.mine = { v: 0, h: [] }; } this.commit(); } }
  /** le robot qui doit agir, après un temps de réflexion lisible */
  private plan() {
    clearTimeout(this.bot); const S = this.S; if (!S || this.dead || this.running || S.ph !== 'jeu' || (this.hidden && !this.far)) return; const p = S.turn, lv = store.d.skill, slow = store.d.level ? 1 : .55; const risk = S.risk;
    clearTimeout(this.jmp);
    /* un robot peut lui aussi poser une jumelle hors de son tour */
    if (S.cfg.jump && !S.drew && !S.pen) { const P = pub(S), n = S.n, w = S.ps.flatMap((_, q) => q !== p && this.isAuto(q) ? S.hands[q].filter(c => isTwin(psit(P), S.hands[q], c)).slice(0, 1).map(c => ({ q, c })) : [])[0]; if (w && Math.random() < [.4, .7, .95][lv]) this.jmp = window.setTimeout(() => { if (this.dead || this.S !== S || S.n !== n || this.running || (this.hidden && !this.far)) return; const o = P.nc.map((x, i) => ({ x, i })).filter(x => x.i !== w.q).sort((a, b) => a.x - b.x)[0].i; this.apply({ k: 'play', p: w.q, c: [w.c], ...(wantsWho(S.cfg, w.c) ? { q: o } : {}) }); }, REACT.jump[lv] + Math.random() * 700); }
    if (!this.isAuto(p)) return; const P = pub(S), h = S.hands[p], n = S.n; let d = (S.drew ? 420 : 640 + Math.random() * 480) * slow; if (risk >= 0) d = Math.max(d, 3600); if (S.ps.some((_, q) => !this.isAuto(q) && S.cfg.jump && S.hands[q].some(c => isTwin(psit(P), S.hands[q], c)))) d = Math.max(d, 1500);
    this.bot = window.setTimeout(() => { if (this.dead || this.S !== S || S.n !== n || this.running) { if (!this.dead) this.plan(); return; } const a = think(P, p, h, lv, Math.random, S.dc); this.apply(a); }, d);
  }
  /** chez l'invité : un geste resté sans réponse est repris, pour ne jamais bloquer */
  private stale() { this.relink(); const q = this.pend; if (q && now() - q.t > 900) this.emit(); if (q && !this.running && now() - q.t > 5000 && this.hub?.alive) { this.pend = null; if (!this.hidden) this.st.sync(this.P, this.me, this.hand); this.paint(); this.emit(); } }
  /** les limites de temps, tenues par l'hôte */
  private tick() { this.relink(); const S = this.S!; if (this.dead || (this.hidden && !this.far)) return; const t = this.clk(); if (S.ph === 'score') { if (this.far && this.panel && !this.stop && t > this.at) this.force(); return; } if (S.ph !== 'jeu' || this.running || !this.at || !S.cfg.clock || this.isAuto(S.turn) || t < this.at) return; const p = S.turn; this.ask = null; this.sel = []; if (this.veil >= 0) return; const auto = () => act(S, { k: S.drew ? 'pass' : 'draw', p }) || act(S, think(pub(S), p, S.hands[p], 0, Math.random, S.dc)); if (S.fam > 3) auto(); auto(); if (S.ph === 'jeu' && S.turn === p && S.drew) auto(); this.commit(); }
}
