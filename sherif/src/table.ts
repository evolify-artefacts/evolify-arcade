/* SHÉRIF — la table : relie les règles, la scène, les robots et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil connaît toutes les jetons (celui de l'hôte) ; chaque autre reçoit ce qui est public et, chiffré pour lui seul, ce qu'il a en main. */
import { type Act, act, alive, can, create, idle, laid, leave, next, type Player, type Pub, pub, ranking, type State, top, total, type V } from './engine/rules.ts'; import { think } from './engine/bot.ts'; import { handKey, type Mine, packCfg, packPs, packPub, type Packed, part } from './engine/wire.ts';
import type { Stage } from './scene/stage.ts'; import { haptic, sound } from './audio/sound.ts'; import { modeOf, store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
export interface Wire { P: Packed | null; ps: unknown[]; cfg: unknown; on: string[]; host: string; at: number; stop: number; rdy: string[] }
export const REST = 12000;
/** ce que l'écran raconte pendant que ça s'ouvre */
export interface Show { k: 'defi' | 'ouvre' | 'pan' | 'touche' | 'perd' | 'etoile'; n: number; /** le dernier jeton retourné : chez qui, et quoi */ last?: { q: number; v: V } }
/** passe : un seul téléphone, il change de main */
export type Mode = 'solo' | 'passe' | 'host' | 'guest';
export class Table {
  P: Pub; hub: Hub<Wire, Mine> | null = null; on: string[] = []; rdy: string[] = []; dead = false; hidden = false; /** fin du tour ou du repos, en temps de l'hôte */ at = 0; stop = false;
  show: Show | null = null; /** sur un seul téléphone : attend que la bonne personne le prenne */ hand = false; auto = new Set<string>(); /** la personne qui vient d'être éliminée */ ko = -1; /** l'écran a rattrapé l'état : on peut jouer */ calm = false; /** étoiles déjà gagnées à l'écran */ stars: number[]; /** jetons possédées, à l'écran */ own: number[];
  onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null; onForce: ((S: State) => void) | null = null;
  private subs = new Set<() => void>(); private loop = 0; private bot = 0; private busy = false; private drawn = ''; private said = 0; private spied = 0; private nl = 0; private told = { sting: false, lose: false, star: false }; private rec = ''; private pend: { n: number; t: number } | null = null; private kick = ''; pv = -1; private open = ''; private pid = 0; /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0;
  constructor(public stg: Stage, public mode: Mode, public S: State | null, P: Pub, public meId: string, public mine: Mine | null, resume = false) {
    this.P = P; this.stars = [...P.stars]; this.own = [...P.c]; this.pv = mode === 'passe' ? this.actor() : -1; if (S) this.mine = part(S, this.view); this.loop = window.setInterval(() => this.tick(), 250); document.addEventListener('visibilitychange', this.vis); this.seat(); if (resume || P.n > 0) this.catchUp(); void this.pump();
  }
  private vis = () => { if (document.hidden) { sound.groove(false); if (this.mode === 'passe' && this.secret() && !this.isAuto(this.pv)) { /* le téléphone a pu changer de main : on recouvre et on redemande */ this.hand = true; this.at = 0; this.emit(); } } else { this.stg.touch(2); this.beat(); } };
  destroy() { this.dead = true; clearInterval(this.loop); clearTimeout(this.bot); this.hub?.close(); this.subs.clear(); sound.groove(false); document.removeEventListener('visibilitychange', this.vis); this.stg.fast = 1; this.stg.turn(-1); this.stg.offer([]); this.stg.orbit(0); this.stg.sweep(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; }
  /** qui doit agir maintenant */
  due(P: Pub = this.P): number[] { if (P.ph === 'pose') return P.ps.map((_, i) => i).filter(i => alive(P, i) && !laid(P, i)); return P.ph === 'bilan' || P.ph === 'fin' ? [] : [P.turn]; }
  /** sur un seul téléphone : la prochaine personne qui le tient */
  private actor(P: Pub = this.P) { const n = P.ps.length, d = this.due(P).filter(i => !this.isAuto(i)); if (!d.length) return this.pv < 0 ? Math.max(0, P.ps.findIndex(p => !p.bot)) : this.pv; return d.sort((a, b) => (a - P.first + n) % n - (b - P.first + n) % n)[0]; }
  /** ce moment montre-t-il quelque chose de secret ? */
  private secret(P: Pub = this.P) { return P.ph === 'pose' || P.ph === 'tour' || (P.ph === 'perte' && P.turn === P.by); }
  get me() { return this.mode === 'passe' ? this.pv : this.P.ps.findIndex(p => p.id === this.meId); }
  /** chez l'invité : l'hôte ne répond plus, ce qu'on voit est peut-être dépassé */
  get cut() { return this.mode === 'guest' && !!this.hub && !this.hub.alive; }
  /** mon geste est parti et n'est pas encore confirmé : depuis combien de temps */
  get sent() { return this.pend ? now() - this.pend.t : 0; }
  get view() { return Math.max(0, this.me); }
  isAuto(p: number) { const q = this.P.ps[p]; return !!q && (!!q.bot || this.auto.has(q.id)); }
  here(p: number) { return !this.far || this.P.ps[p]?.id === this.meId || this.isAuto(p) || this.on.includes(this.P.ps[p]?.id); }
  get lost() { return this.far && this.calm ? this.due().find(p => !this.here(p)) ?? -1 : -1; }
  /** ce que je sais seul, si c'est bien de cette manche */
  get know(): Mine | null { const m = this.S ? part(this.S, this.view) : this.mine; return m && m.k === handKey(this.P) && !this.hand ? m : null; }
  get tiles(): V[] { return [...(this.know?.h || '')].map(Number) as V[]; }
  get alive() { return this.me >= 0 && alive(this.P, this.me); }
  /** c'est à moi, et l'écran est prêt */
  get myTurn() { /* la première pose est simultanée : l'animation d'un autre ne doit pas retirer ma main */ const libre = this.calm || (this.mode !== 'passe' && this.P.ph === 'pose' && this.drawn === handKey(this.P) && !this.show); return libre && !this.cut && !this.hand && !this.pend && this.me >= 0 && !this.isAuto(this.me) && this.due().includes(this.me); }
  /** à l'écran, la pile de celui qui a parié est entièrement retournée */
  get pile() { const P = this.P; return P.by >= 0 && P.lifts.slice(0, this.nl).filter(l => l.q === P.by).length >= P.s[P.by]; }
  /** l'audace du pari, vue de personne : 0 raisonnable, 1 insensée */
  get heat() { const P = this.P, b = top(P); return !b ? P.ph === 'tour' ? Math.min(.3, total(P) / count_(P) * .3) : 0 : P.ph === 'mise' || P.ph === 'leve' ? Math.min(1, (b.q / Math.max(1, total(P))) ** 1.2 + .15) : 0; }
  /* ——— mes gestes ——— */
  do(a: Act) { if (this.dead) return; if (a.p !== this.me || !can(this.P, a)) { sound.nope(); return; } haptic.tap(12); if (this.S) { if (act(this.S, a)) this.commit(); } else { this.pend = { n: this.P.n, t: now() }; this.hub?.act({ ...a, w: moment(this.P) }); this.stg.offer([]); this.emit(); } }
  put(v: V) { this.do({ k: 'put', p: this.me, v }); } bid(q: number) { this.do({ k: 'bid', p: this.me, q }); } pass() { this.do({ k: 'pass', p: this.me, b: this.P.bids.length }); } lift(q: number) { this.do({ k: 'lift', p: this.me, q, i: this.P.lifts.length }); } spy(q: number) { this.do({ k: 'spy', p: this.me, q }); }
  /** sur un seul téléphone : la personne attendue l'a en main */
  took() { if (!this.hand) return; this.hand = false; this.emit(); this.after(); }
  /* ——— recevoir et raconter ——— */
  private seat() { const P = this.P; this.stg.start = P.cfg.chap + P.cfg.balle; this.stg.setSeats('jeu', P.ps, this.own, P.s.map((n, i) => n - P.lifts.slice(0, this.nl).filter(l => l.q === i).length), this.stars, P.cfg.stars, this.view); this.stg.setShot('jeu'); }
  /** l'écran saute directement à l'état connu, sans rien rejouer */
  private catchUp() { const P = this.P, R = P.res; this.drawn = handKey(P); this.said = P.bids.length; this.spied = P.spied.filter(Boolean).length; this.nl = P.lifts.length; this.told = { sting: !!R && R.w >= 0, lose: !!R?.lost, star: !!R?.ok }; this.stars = [...P.stars]; this.own = [...P.c]; this.show = P.lifts.length || P.ph === 'leve' ? { k: 'ouvre', n: P.got } : null; this.seat(); if (this.show && !P.res?.ok) this.stg.opened(P.lifts, P.need); if (P.ph === 'fin') this.rec = P.sid + P.rd + P.ph; if (this.mode === 'passe') this.hand = this.secret() && this.due().includes(this.pv) && !this.isAuto(this.pv); }
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Mine | null) {
    if (this.dead) return; const autre = P.sid !== this.P.sid, same = !autre && P.n === this.P.n, recule = !autre && P.n < this.P.n, demande = this.recal === 1; if (demande) { this.recal = 2; this.recT = now(); }
    if (mine) this.mine = mine; if (autre) { this.pend = null; this.show = null; this.drawn = ''; } if (same && (!demande || this.calm)) { this.emit(); return; } this.P = P; if (this.pend && P.n !== this.pend.n) this.pend = null;
    /* l'état de l'hôte fait foi, même s'il est revenu en arrière : on s'y cale sans rien rejouer */ if (demande || recule) this.reset(); else void this.pump();
  }
  private reset() { this.pid++; this.busy = false; this.calm = false; if (this.hidden) return; this.stg.fast = 1; this.stg.tidy(); this.catchUp(); void this.pump(); }
  /** « Se reconnecter » : l'invité reprend l'état de l'hôte tel quel, l'hôte renvoie le sien à tous */
  resync() { if (!this.hub || this.recal === 1) return; this.recal = 1; this.recT = now(); this.hub.reconnect(); this.sync(); this.emit(); }
  /** la liaison est tombée ou revenue */
  relink() { if (this.calm && !this.dead && !this.hidden) this.after(); else this.emit(); }
  private commit() { this.at = 0; this.P = pub(this.S!); this.mine = part(this.S!, this.view); this.sync(); this.keep(); void this.pump(); }
  /** amène l'écran jusqu'à l'état connu, une étape à la fois */
  private async pump() {
    if (this.busy || this.dead || this.hidden) { this.emit(); return; } this.busy = true; this.calm = false; clearTimeout(this.bot); const P = this.P, st = this.stg, id = ++this.pid, gone = () => this.dead || this.hidden || id !== this.pid, bye = () => { if (!gone()) return false; if (id === this.pid) this.busy = false; return true; }; this.emit();
    if (this.drawn !== handKey(P)) {
      /* nouvelle manche : tout le monde reprend ses jetons */ const fresh = !this.drawn; this.drawn = handKey(P); this.said = this.spied = this.nl = 0; this.spied = P.spied.filter(Boolean).length; this.told = { sting: false, lose: false, star: false }; this.ko = -1; this.show = null; this.rdy = []; this.stop = false; st.fast = 1; this.stars = [...P.stars]; this.own = [...P.c]; st.setShot('jeu'); if (!fresh && P.rd > 1) await st.clear(); if (bye()) return; if (this.mode === 'passe') this.pv = this.actor(P); st.sweep(); st.start = P.cfg.chap + P.cfg.balle; st.setSeats('jeu', P.ps, P.c, P.ps.map(() => 0), P.stars, P.cfg.stars, this.view, true); st.setShot('jeu'); if (this.mode === 'passe') this.hand = this.secret(P) && this.due(P).includes(this.pv) && !this.isAuto(this.pv); this.emit();
    }
    /* les jetons posés */ await Promise.all(P.s.map((n, i) => { const k = n - (this.nl ? P.lifts.slice(0, this.nl).filter(l => l.q === i).length : 0); return st.seats[i] && st.seats[i].stack.length < k ? st.lay(i, k) : null; })); if (bye()) return;
    { const s = P.spied.filter(Boolean).length; if (s > this.spied && P.peek) { this.spied = s; await st.puff(P.peek.p, P.peek.q); if (bye()) return; } }
    if (this.said < P.bids.length) { /* seul le dernier pari compte à l'écran */ this.said = P.bids.length; const b = top(P)!; st.say(b.p, 3 + (b.q > 5 ? 2 : 0), this.heat); this.emit(); await st.wait(P.ph === 'mise' ? .5 : .85); if (bye()) return; }
    if (P.by >= 0 && P.res?.nul !== true) {
      /* le défi : on ouvre une à une */ if (!this.show) { this.show = { k: 'defi', n: 0 }; sound.groove(false); sound.dare(); st.places(P.need); st.hush(P.by); st.hop(P.by, 1.3); haptic.tap([20, 40, 20]); this.emit(); await st.wait(1.05); if (bye()) return; this.show = { k: 'ouvre', n: 0 }; st.setShot('jeu'); this.emit(); }
      while (this.nl < P.lifts.length) { const i = this.nl, l = P.lifts[i], got = P.lifts.slice(0, i).reduce((a, x) => a + (x.v === 2 ? 0 : x.v === 3 ? 2 : 1), 0), left = P.need - got, own = l.q === P.by; await st.lift(l.q, l.v, i, P.need, own ? .12 : Math.min(1, .25 + .75 * (1 - (left - 1) / Math.max(2, P.need))), P.by); if (bye()) return; this.nl = i + 1; this.show = { k: 'ouvre', n: got + (l.v === 2 ? 0 : l.v === 3 ? 2 : 1), last: { q: l.q, v: l.v } }; this.emit(); await st.wait(own ? .12 : .3); if (bye()) return; }
      const R = P.res; if (R && !R.ok && R.w >= 0 && !this.told.sting) { this.told.sting = true; await st.wait(.25); for (const [d, k] of [[.55, 'pan'], [2.4, 'touche']] as const) void st.wait(st.level ? d : 0).then(() => { if (!gone()) { this.show = { k, n: P.got }; this.emit(); } }); await st.sting(R.w, R.by, gone); if (bye()) return; this.show = { k: 'touche', n: P.got }; this.emit(); await st.wait(.4); if (bye()) return; }
      if (R?.lost && !this.told.lose) { this.told.lose = true; this.show = { k: 'perd', n: P.got }; this.emit(); st.setShot('qui', R.by); await st.lose(R.by, P.c[R.by], R.out); if (R.out) { this.ko = R.by; haptic.tap([60, 40, 120]); } this.own = [...P.c]; this.emit(); await st.wait(R.out ? 1 : .35); if (bye()) return; }
      if (R?.ok && !this.told.star) { this.told.star = true; this.show = { k: 'etoile', n: P.need }; this.emit(); await st.wait(.35); if (this.mode !== 'passe' && R.by === this.me) haptic.tap([20, 30, 20, 30, 60]); await st.award(R.by, P.stars[R.by] - 1); if (bye()) return; this.stars = [...P.stars]; this.emit(); await st.wait(.4); if (bye()) return; }
    } else if (P.res?.nul) { this.own = [...P.c]; this.seat(); }
    st.fast = 1; if (this.P !== P) { this.busy = false; void this.pump(); return; }
    if (this.mode === 'passe' && this.due(P).length) { const a = this.actor(P), v = this.isAuto(this.due(P)[0]) && P.ph !== 'pose' ? this.pv : a; if (v !== this.pv) { this.pv = v; this.hand = this.secret(P); this.emit(); await st.wait(.3); if (bye()) return; this.seat(); } else if (this.secret(P) && !this.isAuto(v) && this.due(P).includes(v) && this.open !== this.gate(P)) this.hand = true; if (this.hand) this.open = this.gate(P); }
    if (P.ph !== 'fin') st.setShot('jeu');
    this.busy = false; this.calm = true; this.after();
  }
  /** une demande « c'est moi » par personne et par moment secret */
  private gate(P: Pub) { return [P.sid, P.rd, P.ph, this.pv, P.ph === 'tour' ? P.n : 0].join(); }
  private after() {
    const P = this.P, st = this.stg; if (P.ph === 'bilan' || P.ph === 'fin') { st.turn(-1); st.offer([]); if (this.S && !this.at && P.ph === 'bilan') { this.at = now() + REST; this.stop = false; this.rdy = []; this.sync(); } this.finish(); }
    else {
      const d = this.due(), k = P.sid + P.rd + P.ph + P.turn + (P.ph === 'pose' ? '' : P.n); st.turn(this.cut ? -1 : P.ph === 'pose' ? (d.includes(this.me) ? this.me : d[0] ?? -1) : P.turn); if (P.ph === 'tour' || P.ph === 'mise') { st.stare(P.turn); if (!this.isAuto(P.turn)) st.mood(P.turn, 'calme'); } if (this.myTurn && this.kick !== k) { this.kick = k; st.hop(this.me, .8); if (this.mode !== 'passe') { sound.turn(); haptic.tap([14, 40, 14]); } }
      st.offer(P.ph === 'leve' && this.myTurn ? P.ps.map((_, i) => i).filter(i => can(P, { k: 'lift', p: this.me, q: i, i: P.lifts.length })) : []);
      if (this.S && !this.at) { this.at = P.cfg.clock && !this.hand && d.some(p => !this.isAuto(p)) ? now() + P.cfg.clock * 1000 + 300 : 0; if (this.mode === 'host') this.sync(); }
    }
    this.beat(); this.emit(); this.plan();
  }
  private beat() { const p = this.P.ph; sound.groove((p === 'pose' || p === 'tour' || p === 'mise') && !this.show && !this.dead && !this.hidden && !document.hidden, this.heat); }
  private finish() {
    const P = this.P, id = P.sid + P.rd + P.ph, R = P.res; if (this.rec === id) return; this.rec = id; const me = P.ps.findIndex(p => p.id === this.meId), T = { ...store.d.tally }, solo = this.mode !== 'passe' && me >= 0;
    if (solo && R && !R.nul) { if (R.by === me) { T.dares++; if (R.ok) T.made++; else T.ouch++; } else if (R.w === me) T.shots++; }
    if (P.ph === 'fin') { const r = ranking(P), w = r[0].p, won = solo && r.some(x => x.p === me && x.r === 1); if (solo) { T.games++; if (won) T.wins++; } if (won || !solo) sound.win(); else sound.lose(); if (!this.hidden) void this.stg.party(w, store.d.decor.fete); store.up({ resume: null, hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won, mode: modeOf(P.cfg), r: r.map(g => { const p = P.ps[g.p]; return { r: g.r, name: p.name, an: p.an, co: p.co, ac: p.ac, al: p.al, gu: p.gu }; }) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); } if (solo) store.up({ tally: T }); this.keep();
  }
  /** un doigt posé pendant l'ouverture l'accélère */
  hurry() { if (this.show && !this.calm) this.stg.fast = 2.6; }
  /** un autre écran prend la scène ; la partie locale attend, l'autre continue */
  cover(v: boolean) { if (this.hidden === v) return; this.hidden = v; clearTimeout(this.bot); if (v) { sound.groove(false); this.stg.offer([]); return; } this.reset(); }
  /** l'hôte fait jouer un robot à la place d'un absent */
  stand(p: number) { const id = this.P.ps[p]?.id; if (this.S && id) { this.auto.add(id); this.emit(); this.plan(); } }
  /** l'hôte retire quelqu'un de la partie */
  out(p: number) { if (this.S && leave(this.S, p)) this.commit(); }
  /* ——— demandes à l'hôte ——— */
  ready() { this.want('p'); } pause() { this.want('h'); } again() { this.want('r'); }
  private want(t: string) { if (this.S) this.order(this.meId, t); else this.hub?.act({ k: t }); } get isReady() { return this.rdy.includes(this.meId); } hostNow() { return this.S ? now() : now() + (this.hub?.clock.off || 0); }
  /* ——— l'hôte ——— */
  wire(): Wire { return { P: packPub(pub(this.S!)), ps: packPs(this.P.ps), cfg: packCfg(this.S!.cfg), on: this.on, host: this.meId, at: Math.round(this.at), stop: +this.stop, rdy: this.rdy }; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; const S = this.S; this.hub.set(this.wire(), new Map(S.ph === 'fin' ? [] : this.P.ps.flatMap((p, i) => p.bot || p.id === this.meId || !S.own[i].length ? [] : [[p.id, part(S, i)!] as [string, Mine]]))); }
  private keep() { if (!this.S) return; if (!this.far) store.up({ resume: this.S.ph === 'fin' ? null : { S: structuredClone(this.S), passe: this.mode === 'passe', me: this.meId } }); this.onKeep?.(); }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    if (!this.S || !a || typeof a.k !== 'string') return; if (['p', 'h', 'r'].includes(a.k)) { this.order(id, a.k); return; } const p = this.P.ps.findIndex(x => x.id === id), I = Number.isInteger; if (p < 0) return; /* fait pendant une coupure et arrivé trop tard : il ne doit pas compter pour un autre tour */ if (a.w !== undefined && a.w !== moment(this.S)) { this.sync(); return; }
    const o: Act | null = a.k === 'put' && I(a.v) ? { k: 'put', p, v: a.v } : a.k === 'bid' && I(a.q) ? { k: 'bid', p, q: a.q } : a.k === 'pass' && I(a.b) ? { k: 'pass', p, b: a.b } : a.k === 'spy' && I(a.q) ? { k: 'spy', p, q: a.q } : a.k === 'lift' && I(a.q) && I(a.i) ? { k: 'lift', p, q: a.q, i: a.i } : a.k === 'draw' && I(a.i) ? { k: 'draw', p, i: a.i } : a.k === 'drop' && I(a.v) ? { k: 'drop', p, v: a.v } : a.k === 'name' && I(a.q) ? { k: 'name', p, q: a.q } : null; if (o && act(this.S, o)) this.commit(); else this.sync();
  }
  private order(id: string, t: string) {
    const S = this.S!; if (t === 'p' && S.ph === 'bilan') { if (!this.rdy.includes(id)) this.rdy = [...this.rdy, id]; if (!this.far || S.ps.every((p, i) => this.isAuto(i) || !this.here(i) || this.rdy.includes(p.id))) this.force(); else this.sync(); } else if (t === 'h' && S.ph === 'bilan') { this.stop = !this.stop; if (!this.stop) this.at = Math.max(this.at, now() + 4000); this.sync(); }
    else if (t === 'r' && S.ph === 'fin') { const ps = this.nextPs?.() || S.ps; if (ps.length < 2) return; const w = ranking(this.P)[0], f = ps.findIndex(p => p.id === S.ps[w.p].id); this.auto.clear(); this.S = create(ps, this.far ? store.d.cfg : S.cfg, undefined, f >= 0 ? f : undefined); this.drawn = ''; this.rec = ''; this.stg.star = -1; this.commit(); } this.emit();
  }
  /** lance la manche suivante */
  force() { const S = this.S; if (!S || S.ph !== 'bilan' || this.busy) return; this.onForce?.(S); if (next(S)) { this.stop = false; this.rdy = []; this.commit(); } }
  /** le robot qui doit agir, après un temps de réflexion lisible */
  private plan() {
    clearTimeout(this.bot); const S = this.S; if (!S || this.dead || this.busy || (this.hidden && !this.far)) return; if (this.mode === 'passe' && this.hand && S.ph !== 'pose') return; const P = pub(S), d = this.due(P).filter(p => this.isAuto(p)); if (!d.length) return; const n = S.n, p = d[Math.random() * d.length | 0], lv = store.d.skill, hot = this.heat, q = store.d.level ? 1 : .6;
    this.stg.mood(p, S.ph === 'mise' && hot > .5 ? 'doute' : 'calme'); const t = S.ph === 'pose' ? 260 + Math.random() * 500 : S.ph === 'leve' ? (P.s[p] > P.lifts.filter(l => l.q === p).length ? 420 : 1000 + Math.random() * 700) : S.ph === 'mise' ? 750 + hot * 900 + Math.random() * 600 : 700 + Math.random() * 700;
    this.bot = window.setTimeout(() => { if (this.dead || this.S !== S || S.n !== n || this.busy || (this.hidden && !this.far)) return; const a = think(P, p, part(S, p)!, lv) || idle(S, p); if (a && act(S, a)) this.commit(); else { const b = idle(S, p); if (b && act(S, b)) this.commit(); } }, t * q);
  }
  /** les délais, tenus par l'hôte ; chez l'invité, un geste resté sans réponse est repris */
  private tick() {
    const t = now(), S0 = this.S; if (this.dead) return; const q = this.pend, H = this.hub; /* confirmé par l'hôte sans que rien ne change : le geste a été refusé, on rend la main */ if (q && H?.alive && !H.waiting && t - q.t > 1500) { this.pend = null; this.relink(); } else if (q && t - q.t > 900) this.emit();
    if (this.recal === 1 && S0 && H && H.heard > this.recT + 300) { this.recal = 2; this.recT = t; this.emit(); } else if (this.recal && t - this.recT > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } if (this.at) this.emit(); const S = this.S; if (!S || (this.hidden && !this.far)) return; if (S.ph === 'bilan') { if (this.far && this.calm && !this.stop && this.at && t > this.at) this.force(); return; }
    if (S.ph === 'fin' || !S.cfg.clock || !this.at || t < this.at || this.busy) return; let ok = false; for (const p of this.due(pub(S))) if (!this.isAuto(p)) { const a = idle(S, p); if (a && act(S, a)) ok = true; } if (ok) this.commit();
  }
}
/** le moment exact d'un geste ; la première pose est simultanée, les autres coups se suivent */
export const moment = (P: { sid: string; rd: number; ph: string; n: number }) => [P.sid, P.rd, P.ph, P.ph === 'pose' ? '' : P.n].join();
const count_ = (P: Pub) => Math.max(1, P.c.reduce((a, b) => a + b, 0));
