/* OVERLIMIT — une étoile : un hôte, jusqu'à sept invités. L'hôte fait autorité ; il diffuse l'état public et, à chacun, sa part privée chiffrée.
   Tout message est absolu et répété : une perte se répare au suivant. Les deux bouts mesurent sans cesse leur aller-retour et le décalage de leurs horloges.
   Module réutilisable (ne connaît pas les cartes). */
import { type Bus, inClaude, openBus, testing } from './bus.ts'; import { canRtc, Peer } from './rtc.ts'; import { type Keys, myKeys, pair, seal, unseal } from './secret.ts';
export interface Hooks<S, V> { state?(s: S, mine: V | null): void; act?(id: string, a: any, arr: number): void; guest?(id: string, prof: unknown): void; peers?(alive: string[]): void; net(n: number, direct: number): void; host?(alive: boolean): void; bye?(): void }
export const now = () => performance.now();
const rid = () => Math.random().toString(36).slice(2, 10), rtc = () => canRtc() && !inClaude() && !testing(), QUIET = 5000;
/** aller-retour lissé, irrégularité, et décalage d'horloge pris sur le meilleur échange récent */
export class Clock { rtt = 0; jit = 0; off = 0; private s: [number, number][] = []; add(rtt: number, off: number) { if (!(rtt >= 0 && rtt < 5000)) return; this.jit = this.s.length ? this.jit * .8 + Math.abs(rtt - this.rtt) * .2 : 0; this.rtt = this.s.length ? this.rtt * .8 + rtt * .2 : rtt; this.s.push([rtt, off]); if (this.s.length > 12) this.s.shift(); this.off = this.s.reduce((a, b) => b[0] < a[0] ? b : a)[1]; } }
interface G { id: string; f: string; e: number; K: string; key: CryptoKey | null; ack: number; last: number; alive: boolean; peer: Peer | null; offer: string; tries: number; ck: Clock; ping: [number, number] | null; pj: string; pc: string }
export class Hub<S, V> {
  private bus: Bus | null = null; private f = rid(); private e = Date.now(); private n = 0; private S: S | null = null; private V = new Map<string, V>(); private q: { n: number; a: unknown }[] = []; private an = 0; private G = new Map<string, G>(); private seen = new Map<string, [number, number]>(); private timer = 0; private iv = 0; private closed = false; private lastIn = 0; private loose: Peer[] = []; private mine: Peer | null = null; private ans = ''; private ansFor = ''; private keys: Keys | null = null; private hk: { K: string; key: CryptoKey } | null = null; private ping: [number, number] | null = null; private line: Promise<unknown> = Promise.resolve();
  /** chez l'invité : l'état affiché est-il encore sûr ? non dès que l'hôte se tait ou qu'on sort de veille, jusqu'à son prochain message */ get sure() { return this.role === 'host' || (this.alive && this.lastIn >= this.since); } /** la liaison vient de revenir : l'état reçu se prend tel quel */ back = false; /** des gestes que l'hôte n'a pas encore confirmés */ get waiting() { return this.q.length > 0; } private since = 0;
  alive = false; /** dernier message reçu, de qui que ce soit */ heard = 0; private woke = 0; private hE = 0; private hid = 0; /** chez l'invité : horloge de l'hôte */ clock = new Clock();
  constructor(public role: 'host' | 'guest', private h: Hooks<S, V>, private me: { id: string; prof: unknown }) { this.fast(false); document.addEventListener('visibilitychange', this.vis); addEventListener('online', this.net2); addEventListener('pageshow', this.net2); }
  /* au retour de veille ou d'une autre app, les liaisons ont souvent été coupées sans prévenir */
  private vis = () => { if (document.hidden) this.hid = Date.now(); else if (this.hid) { const long = Date.now() - this.hid > 2500; this.hid = 0; if (long) this.since = now(); this.wake(long ? 1 : 0); } }; private net2 = () => { this.since = now(); this.wake(1); };
  /** le bouton « Se reconnecter » : tout est refait, et l'état reçu ensuite fait foi */
  reconnect() { this.since = now(); this.seen.clear(); this.hk = null; this.pvIn = ''; for (const g of this.G.values()) { g.pj = ''; g.tries = 0; if (g.peer && !g.peer.up()) { g.peer.close(); g.peer = null; g.offer = ''; } } this.wake(2); this.again(); }
  /** pendant une manche, on mesure la liaison plus souvent */
  fast(v: boolean) { clearInterval(this.iv); if (!this.closed) this.iv = window.setInterval(() => this.beat(), v ? 900 : 2000); }
  async open(code: string) { this.keys = await myKeys(); const b = await openBus(code, m => this.got(m, null), () => this.net()); if (this.closed) { b.close(); return; } this.bus = b; this.net(); void this.push(); }
  /** liaison directe négociée par QR codes */
  async direct() { this.keys = await myKeys(); return this.peer(); }
  private peer(): Peer { const p: Peer = new Peer(m => this.got(m, p), () => { this.net(); if (p.up()) void this.push(); }); if (this.role === 'host') this.loose.push(p); else { this.mine?.close(); this.mine = p; } return p; }
  drop(p: Peer) { p.close(); this.loose = this.loose.filter(x => x !== p); }
  private peers() { return this.role === 'host' ? [...this.loose, ...[...this.G.values()].flatMap(g => g.peer ? [g.peer] : [])] : this.mine ? [this.mine] : []; }
  net() { const d = this.peers().filter(p => p.up()).length; this.h.net((this.bus?.up() || 0) + d, d); }
  set(S: S, V?: Map<string, V>) { this.S = S; if (V) this.V = V; this.soon(); }
  act(a: unknown) { this.q.push({ n: ++this.an, a }); if (this.q.length > 6) this.q.shift(); void this.push(); this.again(); }
  /** un geste sans accusé repart vite, au lieu d'attendre le battement suivant */
  private rt = 0; private again() { clearTimeout(this.rt); this.rt = window.setTimeout(() => { if (this.q.length && !this.closed) { void this.push(); this.again(); } }, Math.min(900, Math.max(160, this.clock.rtt * 1.300 + 60))); }
  setProf(p: unknown) { this.me.prof = p; this.soon(); }
  link(id: string): Clock | null { const g = this.G.get(id); return g?.alive ? g.ck : null; }
  private soon() { if (!this.timer) this.timer = window.setTimeout(() => { this.timer = 0; void this.push(); }, 4); }
  private async push(bye = false) {
    if ((this.closed && !bye) || !this.keys) return; const m: any = { r: this.role === 'host' ? 'h' : 'g', f: this.f, e: this.e, K: this.keys.pub, bye: bye ? 1 : undefined };
    if (this.role === 'host') {
      m.S = this.S; const ack: Record<string, number> = {}, pg: Record<string, number[]> = {}, pv: Record<string, string> = {}, ro: Record<string, string> = {};
      for (const g of this.G.values()) if (g.alive) { if (g.ack) ack[g.f] = g.ack; if (g.ping) pg[g.f] = [g.ping[0], Math.round(now() - g.ping[1])]; const v = this.V.get(g.id); if (v !== undefined && g.key) { const j = JSON.stringify(v); if (j !== g.pj) { const c = await seal(g.key, v); g.pj = j; g.pc = c; } pv[g.id] = g.pc; } if (g.offer && !g.peer?.up()) ro[g.id] = g.offer; }
      Object.assign(m, { ack, pg, pv }); if (Object.keys(ro).length) m.ro = ro;
    } else Object.assign(m, { id: this.me.id, prof: this.me.prof, q: this.q.length && this.hk ? await seal(this.hk.key, this.q) : undefined, pg: this.ping ? [this.ping[0], Math.round(now() - this.ping[1])] : undefined, ra: this.ans || undefined, rf: this.ansFor || undefined });
    m.n = ++this.n; m.t = Math.round(now() * 10) / 10; for (const p of this.peers()) if (p.up()) p.send(m); this.bus?.send(m);
  }
  private beat() { if (this.closed) return; void this.push(); const t = now(); if (this.role === 'guest') { /* l'hôte se tait : on n'attend pas, on refait les liaisons muettes */ if (this.lastIn && t - this.lastIn > 3500 && t - this.woke > 6000) { this.woke = t; this.bus?.wake(1); } if (this.alive && t - this.lastIn > QUIET) { this.alive = false; this.h.host?.(false); } return; } /* plus aucun invité ne se fait entendre : la coupure est peut-être de ce côté */ if (this.G.size && t - this.heard > 3500 && t - this.woke > 6000) { this.woke = t; this.bus?.wake(1); } let ch = false; for (const g of this.G.values()) if (g.alive && t - g.last > QUIET) { g.alive = false; ch = true; } if (ch) this.tell(); }
  private tell() { this.h.peers?.([...this.G.values()].filter(g => g.alive).map(g => g.id)); }
  private got(m: any, via: Peer | null) {
    /* la même partie rouverte ailleurs sur ce téléphone : le plus récent la tient, l'ancien s'efface, sinon il y aurait deux parties en une */
    if (!this.closed && this.role === 'host' && m?.r === 'h' && m.K === this.keys?.pub && m.f !== this.f && +m.e > this.e) { this.close(false); this.h.bye?.(); return; }
    if (this.closed || !m || typeof m !== 'object' || typeof m.f !== 'string' || typeof m.K !== 'string' || m.r === (this.role === 'host' ? 'h' : 'g')) return;
    this.heard = now(); const a = this.seen.get(m.f); if (a && (m.e < a[0] || (m.e === a[0] && m.n <= a[1]))) return; this.seen.set(m.f, [+m.e, +m.n]); const arr = now();
    this.line = this.line.then(() => this.closed ? undefined : this.role === 'guest' ? this.fromHost(m, arr) : this.fromGuest(m, arr, via)).catch(e => console.warn('message ignoré', e));
  }
  private async fromHost(m: any, arr: number) {
    if ((this.hk && this.hk.K !== m.K) || +m.e < this.hE) return; this.hE = +m.e; if (m.bye) { this.alive = false; this.h.host?.(false); this.h.bye?.(); return; }
    if (!this.hk) { this.hk = { K: m.K, key: await pair(this.keys!, m.K) }; if (this.q.length) this.soon(); } if (!this.alive || this.lastIn < this.since) this.back = true; this.lastIn = arr; this.ping = [+m.t, arr]; const pg = m.pg?.[this.f]; if (pg) { const r = arr - pg[0] - pg[1]; this.clock.add(r, +m.t + r / 2 - arr); }
    if (!this.alive) { this.alive = true; this.h.host?.(true); void this.push(); } const k = m.ack?.[this.f]; if (k) this.q = this.q.filter(x => x.n > k);
    const pv = m.pv?.[this.me.id]; let v: V | null = null; if (typeof pv === 'string') v = pv === this.pvIn ? this.pvOut : await unseal(this.hk.key, pv).then(x => { this.pvIn = pv; return this.pvOut = x; }, () => null); if (m.S) this.h.state?.(m.S, v);
    const o = m.ro?.[this.me.id]; if (typeof o === 'string' && o !== this.ansFor && rtc()) void this.reply(o);
  }
  private pvIn = ''; private pvOut: V | null = null;
  private async fromGuest(m: any, arr: number, via: Peer | null) {
    const id = String(m.id || '').slice(0, 24); if (!id || id === this.me.id) return; let g = this.G.get(id);
    if (!g) { if (m.bye || this.G.size > 23) return; g = { id, f: m.f, e: +m.e || 0, K: m.K, key: null, ack: 0, last: 0, alive: false, peer: null, offer: '', tries: 0, ck: new Clock(), ping: null, pj: '', pc: '' }; this.G.set(id, g); }
    if (g.K !== m.K) return; /* une place est liée à la première clé vue : personne ne peut s'y asseoir à la place d'un autre */ g.key ||= await pair(this.keys!, m.K);
    if (g.f !== m.f) { /* un vieux message, ou un ancien onglet du même joueur */ if (+m.e < g.e) return; g.f = m.f; g.e = +m.e || 0; g.ack = 0; g.peer?.close(); g.peer = null; g.offer = ''; g.tries = 0; g.ck = new Clock(); g.ping = null; }
    if (via && this.loose.includes(via)) { this.loose = this.loose.filter(x => x !== via); g.peer?.close(); g.peer = via; } if (m.bye) { g.alive = false; this.tell(); return; }
    g.last = arr; g.ping = [+m.t, arr]; if (Array.isArray(m.pg)) g.ck.add(arr - m.pg[0] - m.pg[1], 0); const back = !g.alive; g.alive = true; this.h.guest?.(id, m.prof); if (back) { this.tell(); this.soon(); }
    if (typeof m.q === 'string') { const q = await unseal(g.key, m.q); if (Array.isArray(q)) { if (q.length && q.every(x => x?.n <= g.ack)) this.soon(); for (const x of q.slice(0, 6)) if (x && x.n > g.ack) { g.ack = +x.n; this.h.act?.(id, x.a, arr); this.soon(); } } }
    if (this.bus && rtc() && !g.peer && g.tries < 2) void this.upgrade(g); if (m.ra && g.offer && m.rf === g.offer && g.peer && !g.peer.up()) void g.peer.accept(m.ra).catch(() => { });
  }
  /* passage en direct : l'offre et la réponse voyagent par le relais ; si la liaison directe échoue, le relais continue */
  private async upgrade(g: G) { g.tries++; const p: Peer = g.peer = new Peer(m => this.got(m, p), n => { if (!n && g.peer === p) { p.close(); g.peer = null; g.offer = ''; } this.net(); }); try { const o = await p.offer(); if (g.peer !== p) return; g.offer = o; void this.push(); setTimeout(() => { if (g.peer === p && !p.up()) { p.close(); g.peer = null; g.offer = ''; } }, 15000); } catch { g.peer = null; } }
  private async reply(o: string) { this.ansFor = o; this.ans = ''; const p = this.peer(); try { const a = await p.answer(o); if (this.mine === p) { this.ans = a; void this.push(); } } catch { this.mine = null; } }
  wake(k: 0 | 1 | 2 = 0) { this.bus?.wake(k); void this.push(); }
  close(bye = true) { if (this.closed) return; if (bye) void this.push(true); this.closed = true; document.removeEventListener('visibilitychange', this.vis); removeEventListener('online', this.net2); removeEventListener('pageshow', this.net2); clearInterval(this.iv); clearTimeout(this.timer); const b = this.bus, p = this.peers(); setTimeout(() => { b?.close(); p.forEach(x => x.close()); }, 350); }
}
