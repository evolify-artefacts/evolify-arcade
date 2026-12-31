/* FLEET — une liaison à deux : l'hôte fait autorité et diffuse l'état complet, l'invité propose.
   Tout message est absolu et répété : une perte se répare au suivant. Module réutilisable (ne connaît pas la bataille navale). */
import { type Bus, inClaude, openBus, testing } from './bus.ts'; import { Peer, canRtc } from './rtc.ts';
export interface Act { id: string; k: string; [x: string]: unknown }
export interface Hooks { state?(s: any): void; act?(a: Act): void; guest?(prof: unknown, id: string): void; peer(alive: boolean): void; net(n: number, direct: boolean): void; full?(): void; /** l'autre est parti de lui-même */ bye?(): void; /** la même partie est rouverte ailleurs sur ce téléphone */ twin?(): void }
/** au-delà, l'autre est tenu pour absent */ const QUIET = 5200;
const rid = () => Math.random().toString(36).slice(2, 10);
export class Link {
  private bus: Bus | null = null; private p2p: Peer | null = null; private f = rid(); private e = Date.now(); private n = 0; private seen: Record<string, [number, number]> = {}; private S: unknown = null; private A: Act | null = null; private ack = ''; private timer = 0; private iv: number; private lastIn = Date.now(); private lastP = 0; private woke = 0; private deep = false; private hid = 0; private hE = 0; private ask = ''; private asked = ''; private closed = false; private offer = ''; private ans = ''; private ansFor = ''; private tries = 0;
  alive = false; gid = ''; direct = false;
  constructor(public role: 'host' | 'guest', private h: Hooks, private me: { id: string; prof: unknown }) { this.iv = window.setInterval(() => this.beat(), 1600); document.addEventListener('visibilitychange', this.vis); addEventListener('online', this.back); addEventListener('pageshow', this.back); }
  /* au retour de veille ou d'une autre app, les liaisons ont souvent été coupées sans prévenir */
  private vis = () => { if (document.hidden) { this.hid = Date.now(); return; } if (!this.hid) return; const long = Date.now() - this.hid > 2500; this.hid = 0; this.check(); this.wake(long ? 1 : 0); }; private back = () => { this.check(); this.wake(1); };
  /** le bouton « Se reconnecter » : tout est refait, et l'autre renvoie son état aussitôt */
  reconnect() { this.ask = rid(); this.tries = 0; if (this.bus) this.cut(); this.woke = Date.now(); if (this.alive) { this.alive = false; this.h.peer(false); } this.wake(2); }
  /** oublie la liaison directe ; le relais en proposera une autre */
  private cut() { const p = this.p2p; this.p2p = null; this.offer = ''; this.ans = ''; this.lastP = 0; if (p) { p.close(); this.net(); } }
  /** par code court : relais publics ou salle Claude, avec passage en direct dès que possible */
  async open(code: string) { this.bus = await openBus(code, m => this.got(m, false), () => this.net()); if (this.closed) { this.bus.close(); return; } this.net(); this.push(); }
  /** liaison directe déjà négociée à la main par QR code */
  attach(p: Peer) { const o = this.p2p; this.p2p = p; if (o && o !== p) o.close(); this.net(); this.push(); }
  incoming(m: any) { this.got(m, true); }
  net() { this.direct = !!this.p2p?.up(); this.h.net((this.bus?.up() || 0) + (this.direct ? 1 : 0), this.direct); if (this.direct || this.bus?.up()) this.soon(); }
  set(S: unknown) { this.S = S; this.soon(); }
  act(a: Omit<Act, 'id'> & { k: string }) { this.A = { ...a, id: rid() } as Act; this.push(); return this.A.id; }
  setProf(p: unknown) { this.me.prof = p; this.soon(); }
  private soon() { if (!this.timer) this.timer = window.setTimeout(() => { this.timer = 0; this.push(); }, 20); }
  private push(bye = false) {
    if (this.closed && !bye) return; const m: any = { r: this.role === 'host' ? 'h' : 'g', f: this.f, e: this.e, n: ++this.n, bye: bye ? 1 : undefined, ask: this.ask || undefined };
    if (this.role === 'host') Object.assign(m, { hi: this.me.id, S: this.S, gid: this.gid, ack: this.ack, ro: this.offer || undefined }); else Object.assign(m, { id: this.me.id, prof: this.me.prof, act: this.A || undefined, ra: this.ans || undefined, rf: this.ansFor || undefined });
    if (this.p2p?.up()) this.p2p.send(m); this.bus?.send(m);
  }
  private beat() {
    if (this.closed) return; if (this.bus || this.p2p?.up()) this.push(); this.check(); const t = Date.now(), quiet = t - this.lastIn;
    if (this.bus && this.lastP && this.p2p?.up() && t - this.lastP > QUIET) { this.tries = 0; this.cut(); } /* le canal direct se dit ouvert mais ne transmet plus */
    if (!this.bus || document.hidden || !this.seenAny) return;
    if (quiet > 9000 && !this.deep) { this.deep = true; this.woke = t; this.bus.wake(2); } else if (quiet > 3400 && t - this.woke > 6000) { this.woke = t; this.bus.wake(1); }
  }
  private seenAny = false;
  /** l'autre se tait depuis trop longtemps : on le dit tout de suite, sans laisser croire que la partie avance */
  private check() { if (this.alive && Date.now() - this.lastIn > QUIET) { this.alive = false; this.h.peer(false); } }
  private got(m: any, d: boolean) {
    if (!this.closed && this.role === 'host' && m?.r === 'h' && m.hi === this.me.id && m.f !== this.f && +m.e > this.e || !this.closed && this.role === 'guest' && m?.r === 'g' && m.id === this.me.id && m.f !== this.f && +m.e > this.e) { this.close(false); this.h.twin?.(); return; }
    if (this.closed || !m || typeof m !== 'object' || typeof m.f !== 'string' || m.r === (this.role === 'host' ? 'h' : 'g')) return; const a = this.seen[m.f]; if (a && (m.e < a[0] || (m.e === a[0] && m.n <= a[1]))) { if (d && a && m.e === a[0]) this.lastP = Date.now(); return; } if (+m.e < this.hE) return; /* un ancien onglet de l'autre */ this.seen[m.f] = [+m.e, +m.n]; if (d) this.lastP = Date.now();
    if (this.role === 'host') {
      const id = String(m.id || '').slice(0, 24); if (!id) return; if (!this.gid && !m.bye) this.gid = id; if (id !== this.gid) { this.soon(); return; } this.hE = +m.e || 0; this.heed(m);
      if (m.bye) { if (this.alive) { this.alive = false; this.h.peer(false); } return; } this.live(); this.h.guest?.(m.prof, id);
      if (m.act && m.act.id !== this.ack && typeof m.act.k === 'string') { this.ack = String(m.act.id).slice(0, 16); this.h.act?.(m.act); this.soon(); }
      if (this.bus && !inClaude() && !testing() && canRtc() && !this.p2p && !this.offer && this.tries < 3) void this.upgrade(); if (m.ra && m.rf === this.offer && this.p2p && !this.p2p.up()) void this.p2p.accept(m.ra).catch(() => { });
    } else {
      if (m.bye) { this.alive = false; this.h.peer(false); this.h.bye?.(); return; } if (m.gid && m.gid !== this.me.id) { this.h.full?.(); return; } this.hE = +m.e || 0; this.heed(m); this.live(); if (this.A && m.ack === this.A.id) this.A = null;
      if (m.S) this.h.state?.(m.S); if (m.ro && m.ro !== this.ansFor && !inClaude() && canRtc()) void this.reply(m.ro);
    }
  }
  private heed(m: any) { if (typeof m.ask === 'string' && m.ask !== this.asked) { this.asked = m.ask; this.tries = 0; this.soon(); } }
  private live() { this.lastIn = Date.now(); this.seenAny = true; this.deep = false; if (!this.alive) { this.alive = true; this.h.peer(true); } }
  /* passage en direct : l'offre et la réponse voyagent par le relais ; si la liaison directe échoue, le relais continue */
  private async upgrade() { this.tries++; const p = this.p2p = new Peer(m => this.got(m, true), n => { if (!n && this.p2p === p) { p.close(); this.p2p = null; this.offer = ''; } this.net(); }); try { const o = await p.offer(); if (this.p2p === p) { this.offer = o; this.push(); setTimeout(() => { if (this.p2p === p && !p.up()) { p.close(); this.p2p = null; this.offer = ''; } }, 15000); } } catch { this.p2p = null; } }
  private async reply(o: string) { this.ansFor = o; this.ans = ''; this.p2p?.close(); const p = this.p2p = new Peer(m => this.got(m, true), () => this.net()); try { const a = await p.answer(o); if (this.p2p === p) { this.ans = a; this.push(); } } catch { this.p2p = null; } }
  get pending() { return !!this.A; }
  kick() { this.gid = ''; this.alive = false; }
  wake(k: 0 | 1 | 2 = 0) { this.bus?.wake(k); this.push(); }
  close(bye = true) { if (this.closed) return; if (bye) this.push(true); this.closed = true; document.removeEventListener('visibilitychange', this.vis); removeEventListener('online', this.back); removeEventListener('pageshow', this.back); clearInterval(this.iv); clearTimeout(this.timer); const b = this.bus, p = this.p2p; setTimeout(() => { b?.close(); p?.close(); }, 350); }
}
