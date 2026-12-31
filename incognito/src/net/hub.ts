/* INCOGNITO — une étoile : un hôte, jusqu'à dix-neuf invités. L'hôte fait autorité ; il diffuse l'état public et, à chacun, sa part privée chiffrée.
   Tout message est absolu et répété : une perte se répare au suivant. À vingt, tout ne tient pas dans un message (4 Ko dans la salle de Claude) :
   l'hôte n'envoie les parts privées qu'à ceux qui ne les ont pas encore confirmées, par petits groupes.
   Module réutilisable : il ne connaît ni les mots ni les rôles. */
import { type Bus, inClaude, openBus, testing } from './bus.ts'; import { canRtc, Peer } from './rtc.ts'; import { type Keys, myKeys, pair, seal, unseal } from './secret.ts';
export interface Hooks<S, V> { state?(s: S, mine: V | null): void; act?(id: string, a: any): void; guest?(id: string, prof: unknown): void; peers?(alive: string[]): void; /** relais ouverts, liaisons directes, et « Se reconnecter » : 1 en cours, 2 c'est fait */ net(n: number, direct: number, recal: 0 | 1 | 2): void; host?(alive: boolean): void; /** remet à l'heure ce qui dépend du temps : le même état est renvoyé toutes les deux secondes */ fresh?(s: S): S; bye?(): void }
export const now = () => performance.now();
const rid = () => Math.random().toString(36).slice(2, 7), rtc = () => canRtc() && !inClaude() && !testing(), QUIET = 5000;
export const GROUP = 6, SEATS = 19;
interface G { id: string; f: string; /** naissance de cet onglet */ e: number; K: string; key: CryptoKey | null; ack: number; last: number; alive: boolean; peer: Peer | null; offer: string; tries: number; /** part privée : clair, chiffré, confirmée */ pj: string; pc: string; pok: boolean }
export class Hub<S, V> {
  private bus: Bus | null = null; private f = rid(); private e = Date.now(); private n = 0; private S: S | null = null; private V = new Map<string, V>(); private q: { n: number; a: unknown }[] = []; private an = 0; private G = new Map<string, G>(); private seen = new Map<string, [number, number]>(); private timer = 0; private iv = 0; private closed = false; private lastIn = 0; private loose: Peer[] = []; private mine: Peer | null = null; private ans = ''; private ansFor = ''; private keys: Keys | null = null; private hk: { K: string; key: CryptoKey } | null = null; private line: Promise<unknown> = Promise.resolve(); private turn = 0;
  alive = false; /** l'état qui vient fait foi, même s'il paraît plus ancien : on se reconnecte, ou l'hôte a rouvert la partie */ force = false; private recal: 0 | 1 | 2 = 0; private recT = 0; private heard = 0; private woke = 0; private deep = 0; private hE = 0; private hid = 0;
  constructor(public role: 'host' | 'guest', private h: Hooks<S, V>, private me: { id: string; prof: unknown }) { this.iv = window.setInterval(() => this.beat(), 2000); document.addEventListener('visibilitychange', this.vis); addEventListener('online', this.back); addEventListener('pageshow', this.back); }
  /* au retour de veille ou d'une autre app, les liaisons ont souvent été coupées sans prévenir. Tant que l'hôte n'a pas reparlé, l'écran d'avant ne vaut rien */
  private vis = () => { if (document.hidden) this.hid = Date.now(); else if (this.hid) { const long = Date.now() - this.hid > 2500; this.hid = 0; if (this.role === 'guest' && this.alive && Date.now() - this.lastIn > 3500) this.off(); this.wake(long ? 1 : 0); } }; private back = () => this.wake(1);
  private off() { this.alive = false; this.h.host?.(false); }
  /** le bouton « Se reconnecter » : tout est refait, et l'état reçu ensuite fait foi */
  reconnect() { if (this.closed) return; this.seen.clear(); this.hk = null; this.pvIn = ''; this.force = this.role === 'guest'; for (const g of this.G.values()) { g.pj = ''; g.tries = 0; if (g.peer && !g.peer.up()) { g.peer.close(); g.peer = null; g.offer = ''; } } this.recal = 1; const t = this.recT = Date.now(); this.net(); this.wake(2); if (this.q.length) this.again();
    const w = setInterval(() => { if (this.closed || this.recT !== t) { clearInterval(w); return; } const dt = Date.now() - t; if (this.recal === 1 && this.role === 'host' && dt > 700 && (this.heard > t || ![...this.G.values()].some(g => g.alive)) && this.up() > 0) this.done(); else if (dt > 12000 && this.recal === 1) { this.recal = 0; this.net(); } if (this.recal !== 1) clearInterval(w); }, 250); }
  private done() { this.recal = 2; this.net(); const t = this.recT; setTimeout(() => { if (this.recal === 2 && this.recT === t && !this.closed) { this.recal = 0; this.net(); } }, 1800); }
  private up() { return (this.bus?.up() || 0) + this.peers().filter(p => p.up()).length; }
  /** les gestes partis que l'hôte n'a pas encore confirmés */ get pending(): any[] { return this.q.map(x => x.a); }
  async open(code: string) { this.keys = await myKeys(); const b = await openBus(code, m => this.got(m, null), () => { this.net(); if (this.bus?.up()) void this.push(); }); if (this.closed) { b.close(); return; } this.bus = b; this.net(); void this.push(); }
  /** liaison directe négociée par QR codes */
  async direct() { this.keys = await myKeys(); return this.peer(); }
  private peer(): Peer { const p: Peer = new Peer(m => this.got(m, p), () => { this.net(); if (p.up()) void this.push(); }); if (this.role === 'host') this.loose.push(p); else { this.mine?.close(); this.mine = p; } return p; }
  drop(p: Peer) { p.close(); this.loose = this.loose.filter(x => x !== p); }
  private peers() { return this.role === 'host' ? [...this.loose, ...[...this.G.values()].flatMap(g => g.peer ? [g.peer] : [])] : this.mine ? [this.mine] : []; }
  net() { const d = this.peers().filter(p => p.up()).length; this.h.net((this.bus?.up() || 0) + d, d, this.recal); }
  set(S: S, V?: Map<string, V>) { this.S = S; if (V) this.V = V; this.soon(); }
  act(a: unknown) { this.q.push({ n: ++this.an, a }); if (this.q.length > 6) this.q.shift(); void this.push(); this.again(); }
  /** un geste sans accusé repart vite, au lieu d'attendre le battement suivant */
  private rt = 0; private again() { clearTimeout(this.rt); this.rt = window.setTimeout(() => { if (this.q.length && !this.closed) { void this.push(); this.again(); } }, 700); }
  setProf(p: unknown) { this.me.prof = p; this.soon(); }
  private soon() { if (!this.timer) this.timer = window.setTimeout(() => { this.timer = 0; void this.push(); }, 12); }
  private async push(bye = false) {
    if ((this.closed && !bye) || !this.keys) return; const m: any = { r: this.role === 'host' ? 'h' : 'g', f: this.f, e: this.e, K: this.keys.pub, bye: bye ? 1 : undefined };
    if (this.role === 'host') {
      m.S = this.S && this.h.fresh ? this.h.fresh(this.S) : this.S; const ack: Record<string, number> = {}, pv: Record<string, string> = {}, ro: Record<string, string> = {}, L = [...this.G.values()].filter(g => g.alive), wait: G[] = [];
      /* les accusés partent avec l'état qui contient déjà ces gestes : on les relève ensemble, avant tout chiffrement */ for (const g of L) if (g.ack) ack[g.f] = g.ack;
      for (const g of L) { const v = this.V.get(g.id); if (v !== undefined && g.key) { const j = JSON.stringify(v); if (j !== g.pj) { g.pc = await seal(g.key, v); g.pj = j; g.pok = false; } if (!g.pok) wait.push(g); } if (g.offer && !g.peer?.up()) ro[g.id] = g.offer; }
      for (let i = 0; i < Math.min(GROUP, wait.length); i++) { const g = wait[(this.turn + i) % wait.length]; pv[g.id] = g.pc; } if (wait.length > GROUP) this.turn += GROUP; else this.turn = 0;
      Object.assign(m, { ack, pv }); if (Object.keys(ro).length) m.ro = ro;
    } else Object.assign(m, { id: this.me.id, prof: this.me.prof, q: this.q.length && this.hk ? await seal(this.hk.key, this.q) : undefined, /* sans nouvelles depuis un moment : l'hôte répond tout de suite */ w: this.lastIn && Date.now() - this.lastIn > 2500 ? 1 : undefined, va: this.pvIn.slice(0, 10) || undefined, ra: this.ans || undefined, rf: this.ansFor || undefined });
    m.n = ++this.n; for (const p of this.peers()) if (p.up()) p.send(m); this.bus?.send(m);
  }
  private beat() { if (this.closed) return; void this.push(); const t = Date.now(); if (this.role === 'guest') { /* l'hôte se tait : on n'attend pas, on refait les liaisons muettes */ if (this.lastIn && t - this.lastIn > 3500 && t - this.woke > 6000) { this.woke = t; /* un long silence : on refait tout, la salle de Claude comprise, mais pas trop souvent */ const deep = t - this.lastIn > 12000 && t - this.deep > 30000; if (deep) this.deep = t; this.bus?.wake(deep ? 2 : 1); } if (this.alive && t - this.lastIn > QUIET) this.off(); return; } let ch = false; for (const g of this.G.values()) if (g.alive && t - g.last > QUIET) { g.alive = false; ch = true; } if (ch) this.tell(); }
  private tell() { this.h.peers?.([...this.G.values()].filter(g => g.alive).map(g => g.id)); }
  private got(m: any, via: Peer | null) {
    /* la même partie rouverte ailleurs sur ce téléphone : la plus récente la tient, l'ancienne s'efface */
    if (!this.closed && this.role === 'host' && m?.r === 'h' && m.K === this.keys?.pub && m.f !== this.f && +m.e > this.e) { this.close(false); this.h.bye?.(); return; }
    if (this.closed || !m || typeof m !== 'object' || typeof m.f !== 'string' || typeof m.K !== 'string' || m.r === (this.role === 'host' ? 'h' : 'g')) return; this.heard = Date.now();
    const a = this.seen.get(m.f); if (a && (m.e < a[0] || (m.e === a[0] && m.n <= a[1]))) return; this.seen.set(m.f, [+m.e, +m.n]);
    this.line = this.line.then(() => this.closed ? undefined : this.role === 'guest' ? this.fromHost(m) : this.fromGuest(m, via)).catch(e => console.warn('message ignoré', e));
  }
  private pvIn = ''; private pvOut: V | null = null;
  private async fromHost(m: any) {
    if ((this.hk && this.hk.K !== m.K) || +m.e < this.hE) return; if (this.hE && +m.e > this.hE) this.force = true; this.hE = +m.e; if (m.bye) { this.alive = false; this.h.host?.(false); this.h.bye?.(); return; }
    if (!this.hk) { this.hk = { K: m.K, key: await pair(this.keys!, m.K) }; if (this.q.length) this.soon(); } this.lastIn = Date.now();
    const back = !this.alive; if (back) { this.alive = true; void this.push(); } const k = m.ack?.[this.f]; if (k) this.q = this.q.filter(x => x.n > k);
    const pv = m.pv?.[this.me.id]; if (typeof pv === 'string') { if (pv !== this.pvIn) await unseal(this.hk.key, pv).then(x => { this.pvIn = pv; this.pvOut = x; }, () => { }); if (pv === this.pvIn) this.soon(); } if (m.S) { this.h.state?.(m.S, this.pvOut); this.force = false; if (this.recal === 1) this.done(); } /* seulement une fois l'état à jour, pour ne jamais rallumer un écran périmé */ if (back) this.h.host?.(true);
    const o = m.ro?.[this.me.id]; if (typeof o === 'string' && o !== this.ansFor && rtc()) void this.reply(o);
  }
  private async fromGuest(m: any, via: Peer | null) {
    const id = String(m.id || '').slice(0, 10); if (!id || id === this.me.id) return; let g = this.G.get(id);
    if (!g) { if (m.bye || this.G.size >= 40) return; g = { id, f: m.f, e: +m.e || 0, K: m.K, key: null, ack: 0, last: 0, alive: false, peer: null, offer: '', tries: 0, pj: '', pc: '', pok: false }; this.G.set(id, g); }
    if (g.K !== m.K) return; /* une place est liée à la première clé vue : personne ne peut s'y asseoir à la place d'un autre */ g.key ||= await pair(this.keys!, m.K);
    if (g.f !== m.f) { /* un vieux message, ou un ancien onglet de la même personne */ if (+m.e < g.e) return; g.f = m.f; g.e = +m.e || 0; g.ack = 0; g.pok = false; g.peer?.close(); g.peer = null; g.offer = ''; g.tries = 0; }
    if (via && this.loose.includes(via)) { this.loose = this.loose.filter(x => x !== via); g.peer?.close(); g.peer = via; } if (m.bye) { g.alive = false; this.tell(); return; }
    g.last = Date.now(); const back = !g.alive; g.alive = true; this.h.guest?.(id, m.prof); if (back) { this.tell(); this.soon(); } else if (m.w) this.soon();
    if (g.pc) { const ok = m.va === g.pc.slice(0, 10); if (ok && !g.pok) { g.pok = true; if ([...this.G.values()].some(x => x.alive && x.pc && !x.pok)) this.soon(); } else if (!ok && g.pok) { g.pok = false; this.soon(); } }
    if (typeof m.q === 'string') { const q = await unseal(g.key, m.q); if (Array.isArray(q)) { if (q.length && q.every(x => x?.n <= g.ack)) this.soon(); for (const x of q.slice(0, 6)) if (x && x.n > g.ack) { g.ack = +x.n; this.h.act?.(id, x.a); this.soon(); } } }
    if (this.bus && rtc() && !g.peer && g.tries < 2 && [...this.G.values()].filter(x => x.offer && !x.peer?.up()).length < 3) void this.upgrade(g); if (m.ra && g.offer && m.rf === g.offer && g.peer && !g.peer.up()) void g.peer.accept(m.ra).catch(() => { });
  }
  /* passage en direct : l'offre et la réponse voyagent par le relais ; si la liaison directe échoue, le relais continue */
  private async upgrade(g: G) { g.tries++; const p: Peer = g.peer = new Peer(m => this.got(m, p), n => { if (!n && g.peer === p) { p.close(); g.peer = null; g.offer = ''; } this.net(); }); try { const o = await p.offer(); if (g.peer !== p) return; g.offer = o; void this.push(); setTimeout(() => { if (g.peer === p && !p.up()) { p.close(); g.peer = null; g.offer = ''; } }, 15000); } catch { g.peer = null; } }
  private async reply(o: string) { this.ansFor = o; this.ans = ''; const p = this.peer(); try { const a = await p.answer(o); if (this.mine === p) { this.ans = a; void this.push(); } } catch { this.mine = null; } }
  wake(k: 0 | 1 | 2 = 0) { this.bus?.wake(k); void this.push(); }
  close(bye = true) { if (this.closed) return; if (bye) void this.push(true); this.closed = true; document.removeEventListener('visibilitychange', this.vis); removeEventListener('online', this.back); removeEventListener('pageshow', this.back); clearInterval(this.iv); clearTimeout(this.timer); clearTimeout(this.rt); const b = this.bus, p = this.peers(); setTimeout(() => { b?.close(); p.forEach(x => x.close()); }, 350); }
}
