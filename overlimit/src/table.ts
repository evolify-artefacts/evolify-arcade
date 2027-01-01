/* OVERLIMIT — la table : relie les règles, la scène, les robots et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil tient la pioche (celui de l'hôte) ; les autres reçoivent ce que tout le monde voit, et chacun la carte qu'il a écoutée, chiffrée pour lui seul. */
import { type Act, act, can, type Card, type Cfg, create, danger, type Ev, KINDS, next, type Player, type Pub, pub, ranking, type State, tally } from './engine/rules.ts'; import { BKIND } from './engine/base.ts'; import { think } from './engine/bot.ts';
import type { Stage } from './scene/stage.ts'; import { haptic, sound } from './audio/sound.ts'; import { music } from './audio/music.ts'; import { store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
/** la carte écoutée, -1 sinon */ export interface Mine { v: number; c: Card }
export interface Wire { P: Pub | null; ps: Player[]; cfg: Cfg; on: string[]; host: string; at: number; stop: boolean; rdy: string[] }
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || 'Joueur').slice(0, 14), av: /^[a-z0-9-]{2,16}$/.test(p?.av) ? p.av : 'enceinte', ...(p?.bot ? { bot: true } : {}) });
/* une donne simultanée à huit tient dans dix-huit événements, et la vue dans les 4 Ko de la salle de Claude */
export const WIRE_EV = 18, REST = 15000;
export interface Note { id: number; e: Ev; mine: boolean }
export class Table {
  P: Pub; mine: Mine = { v: 0, c: -1 }; hub: Hub<Wire, Mine> | null = null; on: string[] = []; rdy: string[] = []; dead = false; running = false; panel = false; hidden = false; at = 0; stop = false; note: Note | null = null; /** la carte qu'on vient de retourner */ last: Ev | null = null;
  /** jeu que je regarde, -1 : le bon */ eye = -1; /** atout en cours de choix */ ask: 'purge' | 'larsen' | 'aim' | null = null;
  auto = new Set<string>(); onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null; onForce: ((S: State) => void) | null = null;
  private subs = new Set<() => void>(); private shown = 0; private bot = 0; private loop = 0; private uid = 0; private rec = ''; private mv = 0; private pend: { n: number; t: number } | null = null; private kick = -1;
  /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0; private pid = 0; private was = true;
  constructor(public stg: Stage, public mode: 'solo' | 'passe' | 'host' | 'guest', public S: State | null, P: Pub, public meId: string, mine: Mine | null, fresh: boolean) {
    this.P = P; if (S) this.mv = S.n; this.mine = mine || this.part(this.me); stg.clear(); stg.onChange = () => this.emit(); this.loop = window.setInterval(() => S ? this.tick() : this.stale(), 250); document.addEventListener('visibilitychange', this.vis);
    if (fresh) { this.keep(); void this.pump(); } else { this.shown = P.n; if (P.ph === 'jeu') { stg.sync(P, this.view); music.play(true); stg.sync(P, this.view); } this.panel = P.ph !== 'jeu'; if (P.ph === 'fin') this.rec = P.sid + P.rd; if (P.ph === 'score') this.at = now() + REST; this.after(); }
  }
  static local(st: Stage, ps: Player[], cfg: Cfg, meId: string, passe: boolean) { const S = create(ps, cfg); return new Table(st, passe ? 'passe' : 'solo', S, pub(S), meId, null, true); }
  private vis = () => { if (document.hidden) music.play(false); else { this.stg.touch(1); if (!this.running && !this.hidden && this.P.ph === 'jeu') { music.play(true); this.stg.sync(this.P, this.view); } } };
  destroy() { this.dead = true; clearInterval(this.loop); clearTimeout(this.bot); this.stg.hurry = this.stg.call = false; this.stg.run = 0; this.hub?.close(); this.subs.clear(); this.stg.onChange = null; document.removeEventListener('visibilitychange', this.vis); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; } get N() { return this.P.ps.length; }
  /** ma place ; sur un seul téléphone, celle de la personne dont c'est le tour */
  get me() { return this.mode === 'passe' ? this.P.turn : this.P.ps.findIndex(p => p.id === this.meId); }
  isAuto(p: number) { const q = this.P.ps[p]; return !!q && (!!q.bot || this.auto.has(q.id)); }
  here(p: number) { return !this.far || this.P.ps[p]?.id === this.meId || this.isAuto(p) || this.on.includes(this.P.ps[p]?.id); }
  /** sur un seul téléphone, le mur suit la personne qui joue ; sinon il garde mon jeu, les cartes des autres sont toujours visibles au-dessus */
  private follows = () => this.eye < 0 && this.mode === 'passe';
  get view() { if (this.eye >= 0) return this.eye; const P = this.P; return P.ph === 'jeu' && this.mode === 'passe' && P.st[P.turn] === 'in' ? P.turn : Math.max(0, this.me); }
  /** celui qu'on attend alors qu'il n'est plus relié ; -1 sinon */
  get lost() { const P = this.P; if (!this.far || P.ph !== 'jeu') return -1; if (P.cfg.sync) return P.ps.findIndex((_, p) => P.st[p] === 'in' && !P.ch[p] && !this.here(p)); return this.here(P.turn) ? -1 : P.turn; }
  /** faux quand la liaison est coupée ou en train de revenir : ce que montre l'écran est peut-être dépassé */
  get sure() { return this.mode !== 'guest' || (this.recal !== 1 && (!this.hub || this.hub.sure)); }
  /** depuis quand mon geste attend la confirmation de l'hôte */ get sent() { return this.pend ? now() - this.pend.t : 0; }
  /** est-ce à moi de choisir, là, maintenant ? */
  get myTurn() { const P = this.P, p = this.me; return this.sure && !this.running && !this.pend && p >= 0 && !this.isAuto(p) && (P.aim ? P.aim.p === p : can(P, { k: 'go', p })); }
  /** plus personne d'humain ne joue cette manche : on peut accélérer */
  get idle() { const P = this.P; return !this.far && P.ph === 'jeu' && !P.ps.some((_, p) => !this.isAuto(p) && P.st[p] === 'in') && !(P.aim && !this.isAuto(P.aim.p)); }
  rush() { this.stg.hurry = !this.stg.hurry; this.emit(); this.plan(); }
  get peek(): Card { return this.mine.c; }
  /** ce que montre l'écran, au rythme des animations */
  get shownView() { return this.stg.P ? this.stg.view : this.view; }
  tally(p: number) { return tally(this.stg.racks[p] || this.P.racks[p] || [], this.P.cfg); }
  risk(p: number) { return danger({ ...this.P, racks: this.stg.racks.length ? this.stg.racks : this.P.racks }, p); }
  /* ——— mes gestes ——— */
  do(k: 'go' | 'safe' | 'peek') { if (!this.myTurn) return; const a: Act = { k, p: this.me }; if (!can(this.P, a)) { sound.nope(); return; } this.ask = null; haptic.tap(k === 'go' ? 14 : [8, 20, 8]); this.go(a); }
  tool(k: 'peek' | 'purge' | 'larsen') { if (!this.myTurn) return; if (k === 'peek') { this.do('peek'); return; } this.eye = -1; this.ask = this.ask === k ? null : k; sound.brush(); this.emit(); }
  /** termine un atout : carte à jeter, ou personne visée */
  pick(x: number) { const p = this.me, a: Act = this.ask === 'purge' ? { k: 'purge', p, c: x } : { k: this.ask === 'aim' ? 'aim' : 'larsen', p, q: x }; if (!this.ask || !this.myTurn || !can(this.P, a)) return; this.ask = null; this.go(a); }
  /** joue un Échange, un Vol, une Défausse ou un Cadeau */ card(c: Card, d?: Card, q?: number) { const a: Act = { k: 'card', p: this.me, c, ...(d === undefined ? {} : { d }), ...(q === undefined ? {} : { q }) }; if (this.ask !== 'aim' || !this.myTurn || !can(this.P, a)) return; this.ask = null; haptic.tap([14, 30, 14]); this.go(a); }
  private go(a: Act) { if (this.S) { if (!act(this.S, a)) return; this.commit(); } else { this.pend = { n: this.P.n, t: now() }; this.hub?.act({ ...a, n: this.P.n, l: this.P.racks[a.p]?.length }); this.emit(); } }
  look(p: number) { if (this.running || this.P.ph !== 'jeu') return; this.eye = p === this.view || p === (this.mode === 'passe' ? this.P.turn : this.me) ? -1 : p; sound.slide(); this.stg.sync(this.P, this.view); music.play(true); this.stg.sync(this.P, this.view); this.emit(); }
  /* ——— recevoir et raconter ——— */
  private say = (e: Ev) => { if (e.t === 'deal') { this.panel = false; this.last = null; } if (e.t === 'draw') { this.last = e.k === -1 ? null : e; this.emit(); return; } if (e.t === 'end') return; const id = ++this.uid; this.note = { id, e, mine: e.p === this.stg.view || e.q === this.stg.view }; this.emit(); setTimeout(() => { if (this.note?.id === id) { this.note = null; this.emit(); } }, e.t === 'bust' ? 1500 : e.t === 'over' ? 1900 : 1200); };
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Mine | null) {
    if (this.dead) return; const fresh = P.sid !== this.P.sid, back = !!this.hub?.back; if (this.hub) this.hub.back = false;
    /* de retour après une coupure : l'état de l'hôte fait foi, on ne rejoue pas ce qui a été manqué */
    if (this.recal === 1 || (back && (fresh || P.n !== this.P.n))) { if (this.recal === 1) { this.recal = 2; this.recT = now(); } this.P = P; this.mine = mine || { v: 0, c: -1 }; this.reset(); return; }
    if (fresh) { this.shown = 0; this.pend = null; this.mine = { v: 0, c: -1 }; this.panel = false; } else if (P.n < this.P.n) return; if (mine && mine.v >= this.mine.v) this.mine = mine; if (P.n === this.P.n && !fresh) { this.emit(); return; } this.P = P; if (this.pend && P.n > this.pend.n) this.pend = null; void this.pump();
  }
  private reset() { this.pid++; this.running = false; this.pend = this.pend && this.hub?.waiting ? { n: this.P.n, t: now() } : null; this.ask = null; this.eye = -1; this.last = null; this.note = null; this.shown = this.P.n; this.stg.run = 0; this.stg.hurry = false; this.was = true; if (this.P.ph === 'jeu') { this.panel = false; if (!this.hidden) { this.stg.sync(this.P, this.view); music.play(true); this.stg.sync(this.P, this.view); } } this.after(); }
  /** « Se reconnecter » : l'invité attend l'état de l'hôte, l'hôte renvoie le sien à tous */
  resync() { if (!this.hub || this.recal === 1) return; this.recal = 1; this.recT = now(); this.hub.reconnect(); if (this.S) { this.P = pub(this.S); this.mine = this.part(this.me); this.reset(); this.sync(); } this.emit(); }
  private relink() { if (!this.recal) return; const dt = now() - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } }
  private async pump() {
    if (this.running) { this.emit(); return; } this.running = true; const id = ++this.pid; clearTimeout(this.bot); this.emit();
    while (!this.dead && this.P.n > this.shown) { const P = this.P, evs = P.ev.filter(e => e.n > this.shown), hole = evs.length >= WIRE_EV && evs.length === P.ev.length && evs[0].n > this.shown + 1 && !evs.some(e => e.t === 'deal'); this.shown = P.n; if (!evs.length) continue; if (evs.some(e => e.t === 'deal')) { this.panel = false; this.ask = null; this.eye = -1; } const v0 = this.stg.P && this.eye < 0 && !evs.some(e => e.t === 'deal') ? this.stg.view : this.view, start = this.mode !== 'passe' && !this.follows() && this.eye < 0 ? Math.max(0, this.me) : v0; if (this.hidden) { /* un autre écran occupe la scène */ } else if (hole) this.stg.sync(P, this.view); else await this.stg.play(evs, P, evs.some(e => e.t === 'deal') ? (this.mode === 'passe' ? evs.find(e => e.t === 'deal')!.p : Math.max(0, this.me)) : start, this.say, () => this.dead || this.hidden || id !== this.pid, this.follows, () => P.ph === 'jeu' ? this.view : this.stg.view); if (this.dead || id !== this.pid) return; this.emit(); }
    this.running = false; this.after();
  }
  private after() {
    const P = this.P; if (P.ph !== 'jeu') { this.stg.hurry = false; if (!this.panel) { this.panel = true; if (this.S) { this.at = now() + REST; this.stop = false; this.rdy = []; this.sync(); } } this.ask = null; this.eye = -1; if (!this.hidden) this.stg.clear(); this.finish(); }
    else { const mine = !this.sure ? false : P.cfg.sync ? this.me >= 0 && P.st[this.me] === 'in' && !P.ch[this.me] : P.turn === this.me && !this.isAuto(P.turn); if (this.stg.hurry && (this.far || !this.idle)) this.stg.hurry = false; if (mine && this.eye >= 0) this.eye = -1; this.ask = mine && P.aim ? 'aim' : null; if (!this.hidden && this.stg.view !== this.view) this.stg.sync(P, this.view); if (mine && this.kick !== P.n && !this.hidden) { this.kick = P.n; if (this.mode !== 'passe') sound.turn(); if (this.far) haptic.tap([14, 40, 14]); } if (this.S) { const c = P.cfg.clock; this.at = c ? now() + c * 1000 + 400 : 0; if (this.mode === 'host') this.sync(); } }
    this.emit(); this.plan();
  }
  private finish() {
    const P = this.P, R = P.res; if (!R || this.rec === P.sid + P.rd) return; this.rec = P.sid + P.rd; const T = { ...store.d.tally }, me = P.ps.findIndex(p => p.id === this.meId); if (this.mode !== 'passe' && me >= 0) { T.rounds++; if (R.got[me]) T.safe++; T.best = Math.max(T.best, R.got[me]); store.up({ tally: T }); }
    if (P.ph === 'fin') { const r = ranking(P), won = r[0].p === me; if (won || this.mode === 'passe') sound.win(); else sound.lose(); if (!this.hidden) this.stg.party(store.d.victory); store.up({ resume: null, hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won: this.mode !== 'passe' && won, r: r.map(g => ({ s: g.s, name: P.ps[g.p].name, av: P.ps[g.p].av })) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); } this.keep();
  }
  /** un autre écran prend la scène ; la partie locale attend, l'autre continue */
  cover(v: boolean) { if (this.hidden === v) return; this.hidden = v; clearTimeout(this.bot); if (!v) { this.stg.clear(); if (this.P.ph === 'jeu') { music.play(true); this.stg.sync(this.P, this.view); } if (!this.running) this.after(); else this.emit(); } }
  /** l'hôte fait jouer un robot à la place d'un absent */
  stand(p: number) { const id = this.P.ps[p]?.id; if (this.S && id) { this.auto.add(id); this.emit(); this.plan(); } }
  /* ——— demandes à l'hôte ——— */
  ready() { this.want('p'); } pause() { this.want('h'); } again() { this.want('r'); }
  private want(t: string) { if (this.S) this.order(this.meId, t); else this.hub?.act({ k: t }); } get isReady() { return this.rdy.includes(this.meId); } hostNow() { return this.S ? now() : now() + (this.hub?.clock.off || 0); }
  /* ——— l'hôte ——— */
  private part(p: number): Mine { const k = this.S?.peek; return { v: this.mv, c: k && k.p === p ? k.c : -1 }; }
  wire(): Wire { return { P: { ...pub(this.S!, WIRE_EV), ps: [] }, ps: this.P.ps, cfg: this.S!.cfg, on: this.on, host: this.meId, at: Math.round(this.at), stop: this.stop, rdy: this.rdy }; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; this.hub.set(this.wire(), new Map(this.S.cfg.tools ? this.P.ps.flatMap((p, i) => p.bot || i === this.me ? [] : [[p.id, this.part(i)] as [string, Mine]]) : [])); }
  private commit() { const S = this.S!; this.mv = S.n; this.P = pub(S); this.mine = this.part(this.me); this.sync(); this.keep(); void this.pump(); }
  private keep() { if (!this.S) return; if (!this.far) store.up({ resume: this.S.ph === 'fin' ? null : { S: structuredClone(this.S), passe: this.mode === 'passe', me: this.meId } }); this.onKeep?.(); }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    if (!this.S || !a || typeof a.k !== 'string') return; if (['p', 'h', 'r'].includes(a.k)) { this.order(id, a.k); return; } const p = this.P.ps.findIndex(x => x.id === id); if (p < 0) return; const o: Act | null = ['go', 'safe', 'peek'].includes(a.k) ? { k: a.k, p } : a.k === 'purge' && Number.isInteger(a.c) ? { k: 'purge', p, c: a.c } : (a.k === 'larsen' || a.k === 'aim') && Number.isInteger(a.q) ? { k: a.k, p, q: a.q } : a.k === 'card' && Number.isInteger(a.c) ? { k: 'card', p, c: a.c, ...(Number.isInteger(a.d) ? { d: a.d } : {}), ...(Number.isInteger(a.q) ? { q: a.q } : {}) } : null;
    /* un geste décidé sur un état dépassé ne compte pas : personne ne retourne une carte sans l'avoir voulu */ const late = (Number.isInteger(a.l) && a.l !== this.S.racks[p].length) || (!this.S.cfg.sync && Number.isInteger(a.n) && a.n !== this.S.n);
    if (o && !late && act(this.S, o)) this.commit(); else this.sync();
  }
  private order(id: string, t: string) {
    const S = this.S!; if (t === 'p' && S.ph === 'score') { if (!this.rdy.includes(id)) this.rdy = [...this.rdy, id]; if (!this.far || S.ps.every((p, i) => this.isAuto(i) || !this.here(i) || this.rdy.includes(p.id))) this.force(); else this.sync(); } else if (t === 'h' && S.ph === 'score') { this.stop = !this.stop; if (!this.stop) this.at = Math.max(this.at, now() + 4000); this.sync(); }
    else if (t === 'r' && S.ph === 'fin') { const ps = this.nextPs?.() || S.ps; if (ps.length < 2) return; this.auto.clear(); this.S = create(ps, { ...store.d.cfg, ...S.cfg, cup: S.cfg.cup || (this.far && store.d.cfg.cup) }); this.shown = 0; this.at = 0; this.eye = -1; this.commit(); } this.emit();
  }
  /** lance la manche suivante */
  force() { const S = this.S; if (!S || S.ph !== 'score') return; this.onForce?.(S); if (next(S)) { this.stop = false; this.at = 0; this.rdy = []; this.commit(); } }
  /** le robot qui doit agir, après un temps de réflexion lisible */
  private plan() {
    clearTimeout(this.bot); const S = this.S; if (!S || this.dead || this.running || S.ph !== 'jeu' || (this.hidden && !this.far)) return; const sy = S.cfg.sync, p = sy ? S.st.findIndex((s, q) => s === 'in' && !S.ch[q] && this.isAuto(q)) : S.turn; if (p < 0 || !this.isAuto(p)) return; const n = S.n, P = pub(S), hot = tally(P.racks[p]).hot, d = (S.todo?.length ? 900 : 0) + (sy ? 160 + Math.random() * 340 : 420 + hot * 260 + Math.random() * 420) * (store.d.level ? 1 : .6) * (this.stg.hurry ? .15 : 1);
    this.bot = window.setTimeout(() => { if (this.dead || this.S !== S || S.n !== n || this.running) { if (!this.dead) this.plan(); return; } if (act(S, think(P, p, store.d.skill, S.peek?.p === p ? S.peek.c : null))) this.commit(); }, d);
  }
  /** chez l'invité : un geste resté sans réponse est repris, pour ne jamais bloquer */
  private stale() {
    this.relink(); const s = this.sure, q = this.pend; if (s !== this.was && !this.running) { this.was = s; if (this.P.ph === 'jeu') this.after(); else this.emit(); }
    if (q && now() - q.t > 900) this.emit(); if (q && !this.running && s && !this.hub?.waiting && now() - q.t > 1200) { this.pend = null; this.after(); }
  }
  /** les limites de temps, tenues par l'hôte : sans choix, on met à l'abri */
  private tick() { this.relink(); const S = this.S!; if (this.dead || (this.hidden && !this.far)) return; const t = now(); if (S.ph === 'score') { if (this.far && this.panel && !this.stop && t > this.at) this.force(); return; } if (this.running || !this.at || !S.cfg.clock || t < this.at) return; if (S.cfg.sync) { let ok = false; S.ps.forEach((_, p) => { if (S.ph === 'jeu' && S.st[p] === 'in' && !S.ch[p] && !this.isAuto(p)) ok = act(S, { k: 'safe', p }) || ok; }); if (ok) this.commit(); } else if (!this.isAuto(S.turn) && (act(S, { k: 'safe', p: S.turn }) || (S.cfg.base && act(S, S.todo.length ? think(pub(S), S.turn, 1, null) : { k: 'go', p: S.turn })))) this.commit(); }
}
/** le jeu de base : exemplaires restants, dans l'ordre de BKIND */ export const bcounts = (L: number[]) => BKIND.map((k, i) => ({ ...k, n: Math.max(0, L[i]) }));
/** cartes encore dans la pioche, voie par voie : pour le relevé */
export const counts = (L: number[]) => Array.from({ length: 7 }, (_, f) => KINDS.reduce((a, k, i) => a + (k.f === f ? L[i] : 0), 0)); 
