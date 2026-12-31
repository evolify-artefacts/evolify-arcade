/* LOWKEY — une étoile : un hôte, jusqu'à sept invités. L'hôte fait autorité et diffuse l'état public complet ; les invités proposent.
   Tout message est absolu et répété : une perte se répare au suivant. Module réutilisable (ne connaît pas les cartes). */
import { type Bus, inClaude, openBus } from './bus.ts'; import { Peer, canRtc } from './rtc.ts';
export interface Hooks<S> { state?(s: S): void; act?(id: string, a: any): void; guest?(id: string, prof: unknown): void; peers?(alive: string[]): void; net(n: number, direct: number): void; host?(alive: boolean): void; bye?(): void }
const rid = () => Math.random().toString(36).slice(2, 10);
interface G { id: string; f: string; ack: number; last: number; alive: boolean; peer: Peer | null; offer: string; tries: number }
export class Hub<S> {
  private bus: Bus | null = null; private f = rid(); private e = Date.now(); private n = 0; private S: S | null = null; private q: { n: number; a: unknown }[] = []; private an = 0; private G = new Map<string, G>(); private seen = new Map<string, [number, number]>(); private timer = 0; private iv: number; private closed = false; private lastIn = 0; private loose: Peer[] = []; private mine: Peer | null = null; private ans = ''; private ansFor = '';
  alive = false;
  constructor(public role: 'host' | 'guest', private h: Hooks<S>, private me: { id: string; prof: unknown }) { this.iv = window.setInterval(() => this.beat(), 2000); }
  async open(code: string) { this.bus = await openBus(code, m => this.got(m, null), () => this.net()); if (this.closed) { this.bus.close(); return; } this.net(); this.push(); }
  /** liaison directe négociée par QR codes */
  peer(): Peer { const p: Peer = new Peer(m => this.got(m, p), () => { this.net(); if (p.up()) this.push(); }); if (this.role === 'host') this.loose.push(p); else { this.mine?.close(); this.mine = p; } return p; }
  drop(p: Peer) { p.close(); this.loose = this.loose.filter(x => x !== p); }
  private peers() { return this.role === 'host' ? [...this.loose, ...[...this.G.values()].flatMap(g => g.peer ? [g.peer] : [])] : this.mine ? [this.mine] : []; }
  net() { const d = this.peers().filter(p => p.up()).length; this.h.net((this.bus?.up() || 0) + d, d); }
  set(S: S) { this.S = S; this.soon(); }
  act(a: unknown) { this.q.push({ n: ++this.an, a }); if (this.q.length > 6) this.q.shift(); this.push(); }
  setProf(p: unknown) { this.me.prof = p; this.soon(); }
  get pending() { return this.q.length > 0; }
  private soon() { if (!this.timer) this.timer = window.setTimeout(() => { this.timer = 0; this.push(); }, 20); }
  private push(bye = false) {
    if (this.closed && !bye) return; const m: any = { r: this.role === 'host' ? 'h' : 'g', f: this.f, e: this.e, n: ++this.n, bye: bye ? 1 : undefined };
    if (this.role === 'host') { const ack: Record<string, number> = {}; for (const g of this.G.values()) if (g.ack && g.alive) ack[g.f] = g.ack; m.S = this.S; m.ack = ack; if (!inClaude()) { const ro: Record<string, string> = {}; for (const g of this.G.values()) if (g.offer && !g.peer?.up()) ro[g.id] = g.offer; if (Object.keys(ro).length) m.ro = ro; } }
    else Object.assign(m, { id: this.me.id, prof: this.me.prof, q: this.q.length ? this.q : undefined, ra: this.ans || undefined, rf: this.ansFor || undefined });
    for (const p of this.peers()) if (p.up()) p.send(m); this.bus?.send(m);
  }
  private beat() { if (this.closed) return; this.push(); const t = Date.now(); if (this.role === 'guest') { if (this.alive && t - this.lastIn > 9000) { this.alive = false; this.h.host?.(false); } return; } let ch = false; for (const g of this.G.values()) if (g.alive && t - g.last > 9000) { g.alive = false; ch = true; } if (ch) this.tell(); }
  private tell() { this.h.peers?.([...this.G.values()].filter(g => g.alive).map(g => g.id)); }
  private got(m: any, via: Peer | null) {
    if (this.closed || !m || typeof m !== 'object' || typeof m.f !== 'string' || m.r === (this.role === 'host' ? 'h' : 'g')) return; const a = this.seen.get(m.f); if (a && (m.e < a[0] || (m.e === a[0] && m.n <= a[1]))) return; this.seen.set(m.f, [+m.e, +m.n]);
    if (this.role === 'guest') { if (m.bye) { this.alive = false; this.h.host?.(false); this.h.bye?.(); return; } this.lastIn = Date.now(); if (!this.alive) { this.alive = true; this.h.host?.(true); } const k = m.ack?.[this.f]; if (k) this.q = this.q.filter(x => x.n > k); if (m.S) this.h.state?.(m.S); const o = m.ro?.[this.me.id]; if (typeof o === 'string' && o !== this.ansFor && canRtc() && !inClaude()) void this.reply(o); return; }
    const id = String(m.id || '').slice(0, 24); if (!id || id === this.me.id) return; let g = this.G.get(id); if (!g) { if (m.bye || this.G.size > 23) return; g = { id, f: m.f, ack: 0, last: 0, alive: false, peer: null, offer: '', tries: 0 }; this.G.set(id, g); }
    if (g.f !== m.f) { g.f = m.f; g.ack = 0; g.peer?.close(); g.peer = null; g.offer = ''; g.tries = 0; } if (via && this.loose.includes(via)) { this.loose = this.loose.filter(x => x !== via); g.peer?.close(); g.peer = via; } if (m.bye) { g.alive = false; this.tell(); return; }
    g.last = Date.now(); const back = !g.alive; g.alive = true; this.h.guest?.(id, m.prof); if (back) { this.tell(); this.soon(); }
    if (Array.isArray(m.q)) for (const x of m.q.slice(0, 6)) if (x && x.n > g.ack) { g.ack = +x.n; this.h.act?.(id, x.a); this.soon(); }
    if (this.bus && !inClaude() && canRtc() && !g.peer && g.tries < 2) void this.upgrade(g); if (m.ra && g.offer && m.rf === g.offer && g.peer && !g.peer.up()) void g.peer.accept(m.ra).catch(() => { });
  }
  /* passage en direct : l'offre et la réponse voyagent par le relais ; si la liaison directe échoue, le relais continue */
  private async upgrade(g: G) { g.tries++; const p: Peer = g.peer = new Peer(m => this.got(m, p), n => { if (!n && g.peer === p) { p.close(); g.peer = null; g.offer = ''; } this.net(); }); try { const o = await p.offer(); if (g.peer !== p) return; g.offer = o; this.push(); setTimeout(() => { if (g.peer === p && !p.up()) { p.close(); g.peer = null; g.offer = ''; } }, 15000); } catch { g.peer = null; } }
  private async reply(o: string) { this.ansFor = o; this.ans = ''; const p = this.peer(); try { const a = await p.answer(o); if (this.mine === p) { this.ans = a; this.push(); } } catch { this.mine = null; } }
  wake() { this.bus?.wake(); this.push(); }
  close(bye = true) { if (this.closed) return; if (bye) this.push(true); this.closed = true; clearInterval(this.iv); clearTimeout(this.timer); const b = this.bus, p = this.peers(); setTimeout(() => { b?.close(); p.forEach(x => x.close()); }, 350); }
}
