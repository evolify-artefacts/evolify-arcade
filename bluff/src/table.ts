/* BLUFF — la table : relie les règles, la scène, les robots et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil connaît tous les dés (celui de l'hôte) ; chaque autre reçoit ce qui est public et, chiffrés pour lui seul, ses propres dés. */
import { type Act, act, alive, type Bid, can, create, last, least, leave, next, odds, type Player, type Pub, pub, ranking, type State, total, wild } from './engine/rules.ts'; import { cut, think } from './engine/bot.ts'; import { handKey, type Mine, packCfg, packPs, packPub, type Packed } from './engine/wire.ts';
import type { Stage } from './scene/stage.ts'; import { haptic, sound } from './audio/sound.ts'; import { modeOf, store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
export interface Wire { P: Packed | null; ps: unknown[]; cfg: unknown; on: string[]; host: string; at: number; stop: number; rdy: string[] }
export const REST = 14000;
/** ce que l'écran raconte pendant une révélation */
export interface Show { k: 'dudo' | 'calza' | 'oral'; by: number; bid: Bid | null; n: number; step: 'elan' | 'cri' | 'compte' | 'verdict' }
/** passe : un seul téléphone, il change de main */
export type Mode = 'solo' | 'passe' | 'host' | 'guest';
export class Table {
  P: Pub; hub: Hub<Wire, Mine> | null = null; on: string[] = []; rdy: string[] = []; dead = false; hidden = false; /** fin du tour ou du repos, en temps de l'hôte */ at = 0; stop = false;
  /** où en est mon écran */ step: 'secoue' | 'jeu' | 'montre' | 'bilan' | 'fin' = 'jeu'; show: Show | null = null; /** sur un seul téléphone : attend que la bonne personne le prenne */ hand = false; auto = new Set<string>(); peeking = false; /** la personne qui vient d'être éliminée */ ko = -1;
  onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null; onForce: ((S: State) => void) | null = null;
  private subs = new Set<() => void>(); private loop = 0; private bot = 0; private busy = false; private drawn = ''; private said = -1; private rec = ''; private pend: { n: number; t: number } | null = null; private kick = -1; private pv = -1; private slammed = ''; private pid = 0; private recT = 0; /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0;
  constructor(public stg: Stage, public mode: Mode, public S: State | null, P: Pub, public meId: string, public mine: Mine | null, resume = false) {
    this.P = P; if (S) this.mine = this.part(this.me); this.pv = Math.max(0, this.me); this.loop = window.setInterval(() => this.tick(), 250); document.addEventListener('visibilitychange', this.vis); this.seat(); stg.tidy();
    if (resume || (P.ph === 'jeu' && P.bids.length)) this.catchUp(); void this.pump();
  }
  private vis = () => { if (document.hidden) { sound.groove(false); if (this.mode === 'passe' && this.step === 'jeu' && this.P.ph === 'jeu' && !this.hand && !this.busy && !this.hidden) { /* le téléphone a pu changer de main : on recouvre et on redemande */ this.peeking = false; this.at = 0; clearTimeout(this.bot); this.stg.give(this.dice); this.hand = !this.isAuto(this.pv); this.emit(); if (!this.hand) this.plan(); } } else { this.hub?.wake(); this.stg.touch(2); this.beat(); } };
  destroy() { this.dead = true; clearInterval(this.loop); clearTimeout(this.bot); this.hub?.close(); this.subs.clear(); sound.groove(false); document.removeEventListener('visibilitychange', this.vis); this.stg.fast = 1; this.stg.turn(-1); this.stg.orbit(0); this.stg.sweep(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { const P = this.P; if (!this.hidden) this.stg.turn(!this.dead && this.step === 'jeu' && P.ph === 'jeu' && !P.cfg.oral && !this.cut ? P.turn : -1); this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; }
  /** ma place ; sur un seul téléphone, celle de la personne qui joue */
  get me() { if (this.mode !== 'passe') return this.P.ps.findIndex(p => p.id === this.meId); return this.P.ph === 'jeu' ? this.P.turn : this.pv < 0 ? 0 : this.pv; }
  /** liaison coupée ou en cours de reprise : ce qu'on voit est peut-être dépassé */
  get cut() { return this.mode === 'guest' && !!this.hub && (!this.hub.alive || this.recal === 1); } /** depuis quand un geste attend sa confirmation */ get sent() { return this.pend ? now() - this.pend.t : 0; }
  get view() { return Math.max(0, this.mode === 'passe' ? this.pv : this.me); }
  isAuto(p: number) { const q = this.P.ps[p]; return !!q && (!!q.bot || this.auto.has(q.id)); }
  here(p: number) { return !this.far || this.P.ps[p]?.id === this.meId || this.isAuto(p) || this.on.includes(this.P.ps[p]?.id); }
  get lost() { const P = this.P; return this.far && P.ph === 'jeu' && !P.cfg.oral && !this.here(P.turn) ? P.turn : -1; }
  /** mes dés de cette manche, ou rien */
  get dice(): number[] { const p = this.mode === 'passe' ? this.pv : this.me; if (this.S) return this.S.hand[p] || []; return this.mine && this.mine.k === handKey(this.P) ? [...this.mine.h].map(Number) : []; }
  get alive() { return this.me >= 0 && alive(this.P, this.me); }
  get myTurn() { const P = this.P; return !this.cut && this.step === 'jeu' && !this.hand && P.ph === 'jeu' && !P.cfg.oral && P.turn === this.me && this.alive && !this.isAuto(this.me) && !this.pend; }
  get canDoubt() { return !this.cut && !this.pend && !this.hand && this.step === 'jeu' && this.mode !== 'passe' && this.me >= 0 && this.P.turn !== this.me && can(this.P, { k: 'dudo', p: this.me, b: this.P.bids.length }); }
  get canCalza() { return !this.cut && !this.pend && !this.hand && this.step === 'jeu' && this.mode !== 'passe' && this.me >= 0 && can(this.P, { k: 'calza', p: this.me, b: this.P.bids.length }); }
  chance(q: number, v: number) { return odds(this.P, this.peeking || this.stg.opened ? this.dice : [], q, v); }
  /** l'audace de l'annonce, vue de personne : 0 raisonnable, 1 insensée */
  get heat() { const b = last(this.P); return b && this.P.ph === 'jeu' ? Math.max(0, Math.min(1, (1 - odds(this.P, [], b.q, b.v)) * 1.1)) : 0; }
  /* ——— mes gestes ——— */
  do(a: Act) { if (this.dead || this.pend) return; if (this.cut || a.p !== this.me || !can(this.P, a)) { sound.nope(); return; } if (a.k !== 'bid') haptic.tap([20, 30, 40]); else haptic.tap(12); if (this.S) { if (act(this.S, a)) this.commit(); } else { this.pend = { n: this.P.n, t: now() }; this.hub?.act({ ...a, w: this.P.n }); this.emit(); } }
  bid(q: number, v: number) { this.do({ k: 'bid', p: this.me, q, v }); } dudo() { this.do({ k: 'dudo', p: this.me, b: this.P.bids.length }); } calza() { this.do({ k: 'calza', p: this.me, b: this.P.bids.length }); }
  /** mes dés : montrer ou cacher */
  async peek(v: boolean) { if (this.busy || this.step !== 'jeu' || this.hand || !this.dice.length || this.peeking === v) return; this.peeking = v; this.emit(); await this.stg.open(v); this.emit(); }
  /** je relâche le gobelet */
  async release(auto = 0) { if (this.step !== 'secoue' || this.slammed === this.key || !this.dice.length) return; this.slammed = this.key; this.emit(); const id = this.pid; await this.stg.slam(this.dice, auto); if (this.dead || this.pid !== id || this.step !== 'secoue') return; await this.settle(); }
  private get key() { return handKey(this.P) + '.' + this.pv; }
  private async settle() { const id = this.pid; this.step = 'jeu'; if (!this.hidden) this.stg.setShot('jeu'); this.emit(); if (store.d.show && this.mode !== 'passe') { this.peeking = true; await this.stg.wait(.12); await this.stg.open(true); } else this.peeking = false; if (this.dead || this.pid !== id) return; this.busy = false; void this.pump(); }
  /** sur un seul téléphone : la personne attendue l'a en main */
  took() { if (!this.hand) return; this.hand = false; this.stg.mood(this.pv, 'calme'); this.emit(); this.after(); }
  /* ——— recevoir et raconter ——— */
  private seat() { const P = this.P; this.stg.setSeats('jeu', P.ps, P.left.map((n, i) => P.ph === 'jeu' || !P.hands ? n : P.hands[i].length), this.view); this.stg.setShot('jeu'); }
  private catchUp() { this.drawn = handKey(this.P); this.said = this.P.bids.length; this.slammed = this.key; if (this.P.ph === 'jeu') { if (this.dice.length) this.stg.give(this.dice); this.step = 'jeu'; if (this.mode === 'passe') this.hand = !this.isAuto(this.pv); else if (store.d.show && this.dice.length) { this.peeking = true; void this.stg.open(true); } } else { this.step = this.P.ph === 'fin' ? 'fin' : 'bilan'; const R = this.P.res; if (R) this.show = { k: R.k, by: R.by, bid: R.bid, n: R.n, step: 'verdict' }; this.stg.setShot('verite'); if (this.P.ph === 'fin') this.rec = this.P.sid; } }
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Mine | null) { if (this.dead) return; if (this.recal === 1 && this.mode === 'guest') { const p = P.ps.findIndex(x => x.id === this.meId); if (!mine && P.ph === 'jeu' && P.left[p] > 0) return; this.recal = 2; this.recT = now(); this.P = P; this.mine = mine; this.reset(); return; }
    if (P.sid !== this.P.sid) { this.said = -1; this.pend = null; this.show = null; } else if (P.n < this.P.n) return; if (mine) this.mine = mine; if (P.n === this.P.n && P.sid === this.P.sid) { this.emit(); if (this.step === 'secoue') void this.pump(); return; } this.P = P; if (this.pend && P.n > this.pend.n) this.pend = null; void this.pump(); }
  /** l'écran repart de l'état connu, sans rejouer ce qui a été manqué */
  private reset() { this.pid++; this.busy = false; this.show = null; this.ko = -1; this.peeking = false; this.stg.fast = 1; this.pend = this.hub?.owing ? { n: this.P.n, t: now() } : null; if (this.hidden) { this.emit(); return; } const k = handKey(this.P), fresh = this.P.ph === 'jeu' && this.alive && !this.P.bids.length && this.dice.length > 0 && this.slammed !== this.key; this.stg.orbit(0); this.stg.sweep(); this.seat(); this.stg.tidy(); if (fresh) { this.drawn = k; this.said = 0; this.step = 'secoue'; this.busy = true; this.hold(); return; } this.catchUp(); this.emit(); void this.pump(); }
  /** « Se reconnecter » : l'invité attend l'état de l'hôte, l'hôte renvoie le sien à tous */
  resync() { if (!this.hub || this.recal === 1) return; this.recal = 1; this.recT = now(); this.hub.reconnect(); if (this.S) { this.P = pub(this.S); this.mine = this.part(this.me); this.sync(); this.reset(); } this.emit(); }
  private relink() { if (!this.recal) return; const dt = now() - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } }
  private commit() { this.at = 0; this.P = pub(this.S!); this.mine = this.part(this.me); this.sync(); this.keep(); this.emit(); void this.pump(); }
  /** amène l'écran jusqu'à l'état connu, une étape à la fois */
  private async pump() {
    if (this.busy || this.dead || this.hidden) { this.emit(); return; } this.busy = true; clearTimeout(this.bot); const P = this.P, st = this.stg, id = this.pid, gone = () => this.dead || this.hidden || this.pid !== id, quit = () => { if (this.pid === id) this.busy = false; };
    if (this.drawn !== handKey(P)) {
      /* nouvelle manche */ this.drawn = handKey(P); this.said = 0; this.ko = -1; this.show = null; this.peeking = false; this.rdy = []; this.stop = false; st.sweep(); if (this.mode === 'passe') this.pv = P.turn; st.setSeats('jeu', P.ps, P.left, this.view, st.seats.length !== P.ps.length || st.view !== this.view || !st.level); sound.groove(false); const mine = this.alive && this.dice.length > 0;
      if (P.ph === 'jeu') { if (this.mode === 'passe') { this.step = 'jeu'; st.setShot('jeu'); this.hand = !this.isAuto(this.pv); this.emit(); await st.deal(P.left, false); st.give(this.dice); } else if (this.me >= 0 && alive(P, this.me)) { this.step = 'secoue'; this.emit(); void st.deal(P.left, true); if (mine) this.hold(); return; } else { this.step = 'jeu'; st.setShot('jeu'); this.emit(); await st.deal(P.left, false); } }
      if (gone()) { quit(); return; }
    }
    if (P.ph === 'jeu' && this.step !== 'jeu' && this.step !== 'secoue') { this.step = 'jeu'; this.show = null; st.setShot('jeu'); }
    if (P.ph !== 'jeu' && this.step === 'secoue') { st.give(this.dice); this.step = 'jeu'; }
    if (this.said < P.bids.length) { /* seule la dernière annonce compte à l'écran */ this.said = P.bids.length; const b = last(P)!; if (this.step === 'jeu' && (P.ph === 'jeu' || !this.show)) { st.say(b.p, 3 + Math.min(3, String(b.q).length + 1)); this.emit(); await st.wait(P.ph === 'jeu' ? .35 : .7); } }
    if (gone()) { quit(); return; }
    if (P.ph === 'jeu') {
      if (this.mode === 'passe' && this.pv !== P.turn && !P.cfg.oral) { /* le téléphone change de main : tout se recouvre avant de tourner */ if (this.peeking) { this.peeking = false; await st.open(false); } await st.wait(.75); if (gone()) { quit(); return; } this.pv = P.turn; this.hand = !this.isAuto(P.turn); st.setSeats('jeu', P.ps, P.left, this.view); st.give(this.dice); this.emit(); }
      if (this.P !== P) { this.busy = false; void this.pump(); return; } if (last(P)) st.stare(last(P)!.p); else st.stare(P.turn); this.busy = false; this.after(); return;
    }
    const R = P.res; if (R && this.step !== 'montre' && this.rec !== P.sid + P.rd + P.ph) { await this.reveal(); if (gone()) { quit(); return; } } else if (!R) this.step = 'fin';
    this.busy = false; if (this.P !== P) { void this.pump(); return; } this.after();
  }
  /** je prends mon gobelet ; en automatique, il se secoue tout seul */
  private hold() { this.stg.take(); this.emit(); const id = this.key; if (store.d.quick) setTimeout(() => { if (this.key === id) void this.release(.55); }, 300); }
  private async reveal() {
    const P = this.P, R = P.res!, st = this.stg, H = P.hands!, n = P.ps.length, id = this.pid, gone = () => this.dead || this.hidden || this.pid !== id; sound.groove(false);
    if (P.ph === 'juge' || !this.show || this.show.k !== 'oral') {
      this.step = 'montre'; this.hand = false; this.show = { k: R.k, by: R.by, bid: R.bid, n: 0, step: 'elan' }; st.calm(); st.stare(R.bid ? R.bid.p : R.by); this.emit(); if (R.k === 'dudo' && R.bid) { st.mood(R.bid.p, 'peur'); await st.clash(R.by, R.bid.p); if (gone()) return; } else st.hop(R.by, 1.3); this.show = { ...this.show, step: 'cri' }; if (R.k === 'dudo') { sound.accuse(); st.jolt(.8); haptic.tap([30, 40, 60]); st.mood(R.by, 'doute'); if (R.bid) st.mood(R.bid.p, 'peur'); } else { sound.exact(); st.mood(R.by, 'parle'); } this.emit(); await st.wait(1.05); if (gone()) return;
      this.show = { ...this.show, step: 'compte' }; this.emit(); const from = R.bid ? R.bid.p : R.by, order = Array.from({ length: n }, (_, i) => (from + 1 + i) % n).filter(p => H[p]?.length), b = R.bid; await st.reveal(H, order, b ? d => d === b.v || (d === 1 && wild(P)) : null, b ? b.q : 0, k => { if (this.show) this.show = { ...this.show, n: k }; this.emit(); }, gone); if (gone()) return;
    }
    if (P.ph === 'juge') { this.step = 'bilan'; this.show = { ...this.show!, step: 'verdict' }; this.emit(); return; }
    this.show = { k: R.k, by: R.by, bid: R.bid, n: R.n, step: 'verdict' }; this.step = 'montre'; const me = this.mode === 'passe' ? -1 : this.me, bad = R.lose, joy = bad >= 0 ? (R.k === 'dudo' ? (bad === R.by ? R.bid!.p : R.by) : R.bid && bad === R.by ? R.bid.p : -1) : R.gain; st.calm(); st.dance(); this.ko = -1; if (joy >= 0) { st.mood(joy, 'rit'); st.hop(joy); } if (me >= 0 && (bad === me || joy === me)) sound.verdict(joy === me); this.emit(); haptic.tap(bad === me && me >= 0 ? [50, 50, 80] : 10);
    if (bad >= 0) { if (P.cfg.rounds) { st.mood(bad, 'triste'); await st.wait(.8); } else { await st.wait(.55); await st.lose(bad, R.d, R.out.includes(bad), joy, () => { this.ko = bad; haptic.tap([60, 40, 120]); this.emit(); }); } } else await st.gain(R.gain, P.cfg.rounds ? 0 : R.d); if (gone()) return; await st.wait(.35); st.fast = 1; this.step = P.ph === 'fin' ? 'fin' : 'bilan'; this.emit();
  }
  private after() {
    const P = this.P; if (P.ph !== 'jeu') { if (this.S && !this.at && P.ph !== 'juge') { this.at = now() + REST; this.stop = false; this.rdy = []; this.sync(); } this.finish(); }
    else { const mine = this.myTurn; if (mine && this.kick !== P.n) { this.kick = P.n; if (this.mode !== 'passe') { sound.turn(); haptic.tap([14, 40, 14]); } } if (this.S && this.step === 'jeu' && !this.at) { this.at = P.cfg.clock && !this.hand ? now() + P.cfg.clock * 1000 + 300 : 0; if (this.mode === 'host') this.sync(); } }
    this.beat(); this.emit(); this.plan();
  }
  private beat() { sound.groove(this.step === 'jeu' && this.P.ph === 'jeu' && !this.P.cfg.oral && !this.hidden && !document.hidden, this.heat); }
  private finish() {
    const P = this.P, id = P.sid + P.rd + P.ph, R = P.res; if (this.rec === id || (P.ph !== 'bilan' && P.ph !== 'fin')) return; this.rec = id; const me = P.ps.findIndex(p => p.id === this.meId), T = { ...store.d.tally }, solo = this.mode !== 'passe' && me >= 0;
    if (solo && R) { if (R.k === 'dudo' && R.by === me) { T.doubt++; if (R.lose !== me) T.caught++; } if (R.k === 'dudo' && R.bid?.p === me) { T.held0++; if (R.lose !== me) T.held++; } if (R.k === 'calza' && R.by === me && R.gain === me) T.pile++; }
    if (P.ph === 'fin') { const r = ranking(P), w = r[0].p, won = solo && w === me; if (solo) { T.games++; if (won) T.wins++; } if (won || !solo) sound.win(); else sound.lose(); if (!this.hidden) void this.stg.party(w, store.d.decor.fete); store.up({ resume: null, hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won, mode: modeOf(P.cfg), r: r.map(g => { const p = P.ps[g.p]; return { r: g.r, name: p.name, ch: p.ch, co: p.co, ma: p.ma, de: p.de }; }) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); } if (solo) store.up({ tally: T }); this.keep();
  }
  /** un doigt posé pendant la révélation l'accélère */
  hurry() { if (this.step === 'montre') this.stg.fast = 3.2; }
  /** un autre écran prend la scène ; la partie locale attend, l'autre continue */
  cover(v: boolean) { if (this.hidden === v) return; this.hidden = v; clearTimeout(this.bot); this.pid++; this.busy = false; if (v) { sound.groove(false); return; } this.stg.fast = 1; this.seat(); this.stg.tidy(); if (this.drawn === handKey(this.P)) { const fresh = this.step === 'secoue' && this.P.ph === 'jeu' && this.slammed !== this.key; if (fresh) { this.busy = true; this.hold(); return; } this.catchUp(); } void this.pump(); }
  /** l'hôte fait jouer un robot à la place d'un absent */
  stand(p: number) { const id = this.P.ps[p]?.id; if (this.S && id) { this.auto.add(id); this.emit(); this.plan(); } }
  /** l'hôte retire quelqu'un de la partie */
  out(p: number) { if (this.S && leave(this.S, p)) { this.at = 0; this.commit(); } }
  /* ——— demandes à l'hôte ——— */
  ready() { this.want('p'); } pause() { this.want('h'); } again() { this.want('r'); }
  private want(t: string) { if (this.S) this.order(this.meId, t); else this.hub?.act({ k: t, w: this.P.n }); } get isReady() { return this.rdy.includes(this.meId); } hostNow() { return this.S ? now() : now() + (this.hub?.clock.off || 0); }
  /* ——— l'hôte ——— */
  private part(p: number): Mine | null { return this.S && p >= 0 ? { k: handKey(this.S), h: (this.S.hand[p] || []).join('') } : null; }
  wire(): Wire { return { P: packPub(pub(this.S!)), ps: packPs(this.P.ps), cfg: packCfg(this.S!.cfg), on: this.on, host: this.meId, at: Math.round(this.at), stop: +this.stop, rdy: this.rdy }; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; this.hub.set(this.wire(), new Map(this.S.ph === 'jeu' ? this.P.ps.flatMap((p, i) => p.bot || p.id === this.meId || !this.S!.left[i] ? [] : [[p.id, this.part(i)!] as [string, Mine]]) : [])); }
  private keep() { if (!this.S) return; if (!this.far) store.up({ resume: this.S.ph === 'fin' ? null : { S: structuredClone(this.S), passe: this.mode === 'passe', me: this.meId } }); this.onKeep?.(); }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    if (!this.S || !a || typeof a.k !== 'string') return; /* un geste resté en file pendant une coupure ne vaut que pour le moment où il a été fait */ if (a.w !== undefined && a.w !== this.S.n) { this.sync(); return; } if (['p', 'h', 'r'].includes(a.k)) { this.order(id, a.k); return; } const p = this.P.ps.findIndex(x => x.id === id), I = Number.isInteger; if (p < 0) return;
    const o: Act | null = a.k === 'bid' && I(a.q) && I(a.v) ? { k: 'bid', p, q: a.q, v: a.v } : (a.k === 'dudo' || a.k === 'calza') && I(a.b) ? { k: a.k, p, b: a.b } : a.k === 'lift' ? { k: 'lift', p } : (a.k === 'lose' || a.k === 'gain') && I(a.q) ? { k: a.k, p, q: a.q } : null; if (o && act(this.S, o)) { this.at = 0; this.commit(); } else this.sync();
  }
  private order(id: string, t: string) {
    const S = this.S!; if (t === 'p' && S.ph === 'bilan') { if (!this.rdy.includes(id)) this.rdy = [...this.rdy, id]; if (!this.far || S.ps.every((p, i) => this.isAuto(i) || !this.here(i) || this.rdy.includes(p.id))) this.force(); else this.sync(); } else if (t === 'h' && S.ph === 'bilan') { this.stop = !this.stop; if (!this.stop) this.at = Math.max(this.at, now() + 4000); this.sync(); }
    else if (t === 'r' && S.ph === 'fin') { const ps = this.nextPs?.() || S.ps; if (ps.length < 2) return; const w = ranking(this.P)[0], f = ps.findIndex(p => p.id === S.ps[w.p].id); this.auto.clear(); this.S = create(ps, this.far ? store.d.cfg : S.cfg, undefined, f >= 0 ? f : undefined); this.at = 0; this.rec = ''; this.pv = this.mode === 'passe' ? this.S.turn : this.pv; this.commit(); } this.emit();
  }
  /** lance la manche suivante */
  force() { const S = this.S; if (!S || S.ph !== 'bilan' || this.busy) return; this.onForce?.(S); if (next(S)) { this.stop = false; this.at = 0; this.rdy = []; this.commit(); } }
  /** le robot qui doit agir, après un temps de réflexion lisible */
  private plan() {
    clearTimeout(this.bot); const S = this.S; if (!S || this.dead || this.busy || S.ph !== 'jeu' || S.cfg.oral || this.hidden && !this.far || this.step !== 'jeu') return; const n = S.n, P = pub(S), lv = store.d.skill, c = this.mode === 'passe' ? undefined : S.ps.map((_, q) => this.isAuto(q) ? cut(P, q, S.hand[q], lv) : null).find(Boolean), go = (a: () => Act, d: number) => { this.bot = window.setTimeout(() => { if (this.dead || this.S !== S || S.n !== n || this.busy || this.hidden && !this.far) return; if (act(S, a())) { this.at = 0; this.commit(); } }, d); };
    if (c) { go(() => c, 900 + Math.random() * 900); return; } if (!this.isAuto(S.turn)) return; const hot = this.heat; this.stg.mood(S.turn, hot > .45 ? 'doute' : 'calme'); go(() => think(P, S.turn, S.hand[S.turn], lv), (750 + hot * 900 + Math.random() * 700) * (store.d.level ? 1 : .6));
  }
  /** les délais, tenus par l'hôte ; chez l'invité, un geste resté sans réponse est repris */
  private tick() {
    const t = now(); if (this.dead) return; this.relink(); const q = this.pend; if (q && t - q.t > 900) { /* reçu par l'hôte mais sans effet : on rend la main ; pas encore reçu : on attend */ if (t - q.t > 2500 && this.hub?.alive && !this.hub.owing) this.pend = null; this.emit(); } if (this.at && (this.P.cfg.clock || this.P.ph !== 'jeu')) this.emit(); const S = this.S; if (!S || this.hidden && !this.far) return; if (S.ph === 'bilan') { if (this.far && this.step === 'bilan' && !this.stop && this.at && t > this.at) this.force(); return; }
    if (S.ph !== 'jeu' || !S.cfg.clock || !this.at || t < this.at || this.isAuto(S.turn) || this.busy) return; /* temps écoulé : la plus petite surenchère possible, sinon on conteste */ const p = S.turn, P = this.P, b = last(P), o = [2, 3, 4, 5, 6, 1].map(v => ({ v, q: least(P, v) })).filter(x => x.q).sort((x, y) => (x.v === 1 ? x.q * 2 : x.q) - (y.v === 1 ? y.q * 2 : y.q))[0]; if (act(S, o ? { k: 'bid', p, ...o } : { k: 'dudo', p, b: S.bids.length })) { this.at = 0; this.commit(); } void b; void total;
  }
}
