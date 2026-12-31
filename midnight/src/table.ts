/* MIDNIGHT — la table : relie les règles, les joueurs simples de l'essai et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil connaît tout (celui de l'hôte) ; chaque autre reçoit ce qui est public et, chiffré pour lui seul, son propre secret. */
import { type Act, act, blows, campOf, type Cfg, create, handVote, keyOf, leave, next, nightReady, type Player, type Pub, pub, type Secret, secret, type State } from './engine/rules.ts'; import { gagne } from './engine/loup.ts'; import { packPs, packPub, type Packed } from './engine/wire.ts'; import { decide, type Memory, type Say, speak } from './engine/bot.ts'; import { store, won } from './store.ts'; import { type Hub, now } from './net/hub.ts';
export interface Wire { P: Packed | null; ps: unknown[]; on: string[]; host: string; uni?: string; cfg?: unknown; /** millisecondes de débat restantes */ left?: number }
export type Mode = 'passe' | 'solo' | 'host' | 'guest';
/** un seul téléphone : posé au centre, une voix appelle les rôles ; sinon il passe de main en main */
export const centre = () => store.d.nuit !== 'main';
export class Table {
  P: Pub; hub: Hub<Wire, Secret> | null = null; on: string[] = []; host = ''; dead = false; /** fin du débat, en temps de cet appareil */ until = 0; /** mon geste est parti, l'hôte ne l'a pas encore pris */ sent = false; private sentAt = 0; /** reconnexion demandée : 1 en cours, 2 c'est fait, 3 sans réponse */ recal: 0 | 1 | 2 | 3 = 0; private recT = 0; uni = store.d.uni; /** paroles des joueurs simples, pour l'essai */ says: Say[] = []; seats = 0; fresh = true; /** partie reprise : on ne rejoue pas l'annonce */ revu = false; /** sur un seul téléphone : quelqu'un lit encore son secret, la nuit attend */ busy = false;
  /** gestes d'un seul téléphone au centre */ fais(f: (S: State) => void) { if (this.S) { f(this.S); this.S.n++; this.commit(); } }
  onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null;
  private subs = new Set<() => void>(); private loop = 0; private rec = ''; private was = ''; private ready = 0; private M: Memory = { says: [], outs: [], salt: Math.random() * 99 }; private due = new Map<string, number>();
  constructor(public mode: Mode, public S: State | null, P: Pub, public meId: string, public mine: Secret | null = null) { this.P = P; if (S) this.mine = this.part(this.me); this.loop = window.setInterval(() => this.tick(), 400); if (P.ph === 'end') this.rec = P.sid + P.game; this.clock(); }
  static make(mode: 'passe' | 'solo' | 'host', ps: Player[], cfg: Cfg, meId: string) { const S = create(ps, cfg, undefined, mode === 'passe' && store.d.poll === 'main'); S.eyes = mode === 'passe' && !!cfg.b && centre(); const t = new Table(mode, S, pub(S), meId); t.fresh = false; return t; }
  destroy() { this.dead = true; clearInterval(this.loop); this.hub?.close(); this.subs.clear(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; } get boss() { return this.mode !== 'guest'; }
  /** ma place, -1 quand le téléphone est à tout le monde */ get me() { return this.mode === 'passe' ? -1 : this.P.ps.findIndex(p => p.id === this.meId); }
  here(p: number) { const id = this.P.ps[p]?.id; return !this.far || id === this.meId || id === this.host || this.on.includes(id); }
  /** les personnes attendues qui ne sont plus reliées */
  get lost() { const P = this.P; return this.far && P.ph !== 'end' ? P.ps.flatMap((_, p) => P.alive[p] && !this.here(p) ? [p] : []) : []; }
  private part(p: number) { return this.S && p >= 0 ? secret(this.S, p) : null; }
  /** sur un seul téléphone : le secret de la personne qui le tient */ peek(p: number) { return this.mode === 'passe' ? this.part(p) : null; }
  /* ——— gestes ——— */
  do(a: Act) { if (this.S) { if (act(this.S, a)) this.commit(); } else { if (['vote', 'seen', 'pick', 'bell', 'bet'].includes(a.k)) { this.sent = true; this.sentAt = now(); } this.hub?.act({ ...a, w: this.pas }); this.emit(); } }
  /** le moment précis où un geste a un sens : un vote resté en route pendant une veille ne doit pas compter au tour suivant */
  private get pas() { const P = this.P; return [P.game, P.night, P.ph, P.st, P.round, +!!P.el, P.cand?.length || 0, P.bell?.p ?? '', P.bell?.k || ''].join('.'); }
  /** vrai quand ce que montre l'écran est à jour */
  get lie() { return this.mode !== 'guest' || (!!this.hub?.alive && this.recal !== 1); }
  /** « Se reconnecter » : l'invité reprend l'état de l'hôte tel quel, l'hôte renvoie le sien à tous */
  resync() { if (!this.hub || this.recal === 1) return; this.recal = 1; this.recT = now(); this.hub.reconnect(); if (this.S) { this.P = pub(this.S); this.mine = this.part(this.me); this.sync(); } this.emit(); }
  private relink() {
    const t = now(); if (this.sent && this.hub?.alive && this.hub.idle && t - this.sentAt > 5000) { /* geste reçu mais refusé : on peut recommencer */ this.sent = false; this.emit(); }
    if (!this.recal) return; const dt = t - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = t; this.emit(); } else if (this.recal === 1 ? dt > 12000 : dt > (this.recal === 3 ? 6000 : 1800)) { this.recal = this.recal === 1 ? 3 : 0; this.recT = t; this.emit(); }
  }
  step() { if (this.S) { if (next(this.S)) this.commit(); } else this.hub?.act({ k: 'step', n: this.P.n }); }
  hand(q: number, tie: number[] = []) { if (this.S && handVote(this.S, q, tie)) this.commit(); }
  out(p: number) { if (this.S && leave(this.S, p)) this.commit(); }
  again() { if (this.S) { const ps = this.nextPs?.() || this.S.ps; this.S = create(ps, this.S.cfg, this.S, this.mode === 'passe' && store.d.poll === 'main'); this.S.eyes = this.mode === 'passe' && !!this.S.cfg.b && centre(); this.M = { says: [], outs: [], salt: Math.random() * 99 }; this.says = []; this.uni = store.d.uni; this.commit(); } else this.hub?.act({ k: 'again' }); }
  more(s: number) { if (this.S && this.S.ph === 'day') { this.until = Math.max(now(), this.until) + s * 1000; this.sync(); this.emit(); } }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    const S = this.S, p = this.P.ps.findIndex(x => x.id === id); if (!S || p < 0 || !a) return; if (a.k === 'step') { if (a.n === S.n && (['dawn', 'dusk'].includes(S.ph) || (S.ph === 'bell' && S.bell?.q !== -1))) this.step(); return; } if (a.k === 'again') { if (S.ph === 'end') this.again(); return; } if (typeof a.w === 'string' && a.w !== this.pas) { this.sync(); return; }
    const q = Number.isInteger(a.q) ? a.q as number : -9, o: Act | null = a.k === 'seen' || a.k === 'ready' || a.k === 'use' ? { k: a.k, p } : ['pick', 'gaze', 'vote', 'bell', 'bet'].includes(a.k) && q > -9 && q < (a.k === 'pick' && S.cfg.b ? 256 : S.ps.length) ? { k: a.k, p, q } : null; if (o && act(S, o)) this.commit(); else this.sync();
  }
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Secret | null, left: number) { if (this.dead) return;
    if (this.recal === 1) { const k = keyOf(P), me = P.ps.findIndex(p => p.id === this.meId); this.P = P; this.sent = false; this.until = left > 0 ? now() + left : 0; if (mine) this.mine = mine; else if (this.mine && this.mine.k !== k) this.mine = null; if (mine || P.ph === 'end' || me < 0) { this.recal = 2; this.recT = now(); } this.finish(); this.emit(); return; }
    if (P.sid === this.P.sid && P.n < this.P.n) return; if (P.ph !== this.P.ph || P.night !== this.P.night || P.game !== this.P.game || P.round !== this.P.round || P.st !== this.P.st || P.el !== this.P.el || P.bell?.p !== this.P.bell?.p || P.bell?.k !== this.P.bell?.k || (P.cand?.length || 0) !== (this.P.cand?.length || 0)) this.sent = false; if (mine) { if (mine.q !== this.mine?.q) this.sent = false; this.mine = mine; } this.P = P; this.until = left > 0 ? now() + left : 0; this.finish(); this.emit(); }
  private commit() { this.P = pub(this.S!); this.mine = this.part(this.me); this.clock(); this.finish(); this.sync(); this.keep(); this.emit(); }
  private clock() {
    const S = this.S; if (!S) return; const k = S.ph === 'day' ? S.game + '.' + S.night : ''; if (k !== this.was) { this.was = k; const c = S.moon === 'orage' ? 60 : S.cfg.clock; this.until = k && c ? now() + c * 1000 : 0; if (k && this.mode === 'solo') { this.says = this.says.filter(x => x.night === S.night); this.due.clear(); } }
    if (this.mode === 'solo' && S.ph === 'dusk' && S.out && !S.el && this.M.outs[this.M.outs.length - 1]?.votes !== S.out.votes) this.M.outs.push({ p: S.out.p, votes: S.out.votes });
  }
  private tick() {
    this.relink(); const S = this.S; if (!S || document.hidden) { if (this.until) this.emit(); return; } const t = now();
    if (S.ph === 'night' && !this.busy) { const r = nightReady(S); if (r === 'non') this.ready = 0; else { this.ready ||= t; if (t - this.ready > (r === 'oui' || this.mode === 'passe' ? this.mode === 'passe' ? 0 : 1300 : 12000)) { this.ready = 0; this.step(); } } } else this.ready = 0;
    if (this.mode === 'solo') this.bots(t); if (this.until && S.ph === 'day' && t > this.until) this.step(); else if (this.until) this.emit();
  }
  /** la partie d'essai : les autres jouent seuls, chacun à son rythme */
  private bots(t: number) {
    const S = this.S!, k = S.ph + S.night + S.round + (S.cand ? 'e' : '') + S.game + '.' + S.st + +S.el + (S.bell?.k || ''); for (let p = 0; p < S.ps.length; p++) { if (p === this.me) continue; const key = k + '.' + p; if (!this.due.has(key)) { this.due.set(key, t + (S.ph === 'day' ? 1500 + Math.random() * 9000 : 900 + Math.random() * 3200)); continue; } if (t < this.due.get(key)!) continue; const P = pub(S), s = secret(S, p);
      if (S.ph === 'day') { if (S.alive[p] && !this.says.some(x => x.p === p && x.night === S.night)) { const y = speak(P, s, p, this.M); if (y) { this.says.push(y); this.M.says = [...this.M.says.filter(x => !(x.p === p && x.night === y.night)), y]; S.gaze[p] = y.q === p ? -1 : y.q; this.due.set(key, t + 5000); this.commit(); return; } } else if (S.alive[p] && !S.rdy[p] && (S.rdy[this.me] || !S.alive[this.me])) { act(S, { k: 'ready', p }); this.commit(); return; } continue; }
      const a = decide(P, s, p, this.M); if (a) { if (act(S, a)) { this.commit(); return; } } }
  }
  /** un souffleur attend encore l'accord des siens */
  get split() { const S = this.S; return !!S && nightReady(S) === 'split' && this.me >= 0 && blows(S, this.me); }
  wire(): Wire { return { P: packPub(this.P), ps: packPs(this.P.ps), on: this.on, host: this.meId, uni: this.uni, left: this.left() }; }
  /** millisecondes restantes, 0 sans compte à rebours */ left() { return this.until ? Math.max(1, Math.round(this.until - now())) : 0; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; this.hub.set(this.wire(), new Map(this.S.ph !== 'end' ? this.P.ps.flatMap((p, i) => p.id === this.meId ? [] : [[p.id, this.part(i)!] as [string, Secret]]) : [])); }
  keep() { if (!this.S) return; if (this.mode === 'passe') store.up({ resume: this.S.ph === 'end' ? null : { S: structuredClone(this.S) } }); this.onKeep?.(); }
  private finish() {
    const P = this.P, E = P.end, id = P.sid + P.game; if (!E || this.rec === id) return; this.rec = id; if (this.mode === 'solo') return; const m = this.me, c = m >= 0 ? campOf(E.roles[m]) : 'v', w = m >= 0 && (P.cfg.b ? gagne(m, E.roles, E.win, E.love) : won(c, E.win, E.moth)); if (m >= 0) { const T = { ...store.d.tally }; T.games++; if (w) T.wins++; if (c === 's') { T.s++; if (w) T.sw++; } T.flair += c === 'v' && !P.cfg.b ? E.pts[m] - (w ? 3 : 0) : 0; store.up({ tally: T }); }
    store.up({ hist: [{ id, d: Date.now(), n: P.ps.length, nights: P.night, win: E.win, uni: this.uni, mode: P.cfg.mode, b: P.cfg.b ? 1 as const : undefined, me: m >= 0 ? { r: E.roles[m], won: w } : undefined, ps: P.ps.map((p, i) => ({ name: p.name, av: p.av, r: E.roles[i], pts: E.pts[i] })) }, ...store.d.hist.filter(h => h.id !== id)].slice(0, 40) });
  }
}
