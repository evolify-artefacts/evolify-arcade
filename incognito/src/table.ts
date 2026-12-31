/* INCOGNITO — la table : relie les règles, le tirage des mots et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil connaît tout (celui de l'hôte) ; chaque autre reçoit ce qui est public et, chiffré pour lui seul, son propre mot. */
import { type Act, act, type Cfg, create, handVote, judge, leave, next, type Pair, type Player, type Pub, pub, ranking, type Secret, secret, type State, stop } from './engine/rules.ts'; import { packPs, packPub, type Packed } from './engine/wire.ts'; import { draw, pool } from './content/mots.ts'; import { store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
export interface Wire { P: Packed | null; ps: unknown[]; on: string[]; host: string; cfg?: unknown; /** millisecondes de débat restantes */ left?: number }
/** tire une paire selon les réglages de cet appareil, et la note comme sortie */
export function fresh(): Pair { const d = store.d; let P = pool({ cats: d.cats, lv: d.lv, packs: d.packs }); if (!P.length) P = pool({ cats: ['animaux', 'objets', 'cuisine'], lv: ['facile', 'intermediaire'], packs: [] }); const p = draw(P, d.used); store.up({ used: [...d.used.filter(x => x !== p.id), p.id].slice(-6000) }); return p; }
/** l'étape où un geste a été fait : arrivé trop tard, après une coupure, il ne doit pas compter pour la suivante */
export const stage = (P: Pub) => [P.sid, P.rd, P.tour, P.ph, ...(P.ph === 'clue' ? [P.lap, P.spk] : []), P.cand ? 'd' : ''].join('.');
export class Table {
  P: Pub; hub: Hub<Wire, Secret> | null = null; on: string[] = []; host = ''; dead = false; /** fin du débat, en temps de cet appareil */ until = 0;
  onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null;
  private subs = new Set<() => void>(); private loop = 0; private rec = ''; private wasTalk = '';
  constructor(public mode: 'passe' | 'host' | 'guest', public S: State | null, P: Pub, public meId: string, public mine: Secret | null = null) { this.P = P; if (S) this.mine = this.part(this.me); this.loop = window.setInterval(() => this.tick(), 500); if (P.ph === 'end' || P.ph === 'fin') this.rec = P.sid + P.rd + P.ph; this.clock(); }
  static make(mode: 'passe' | 'host', ps: Player[], cfg: Cfg, meId: string) { const S = create(ps, cfg, fresh, mode === 'passe' && store.d.poll === 'main'); return new Table(mode, S, pub(S), meId); }
  destroy() { this.dead = true; clearInterval(this.loop); this.hub?.close(); this.subs.clear(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode !== 'passe'; } get boss() { return this.mode !== 'guest'; }
  get me() { return this.far ? this.P.ps.findIndex(p => p.id === this.meId) : -1; }
  /** mon geste est parti, l'hôte ne l'a pas encore confirmé */ get sent() { return !this.S && !!this.hub?.pending.some(a => ['seen', 'said', 'vote'].includes(a.k) && a.c === stage(this.P)); }
  here(p: number) { const id = this.P.ps[p]?.id; return !this.far || id === this.meId || id === this.host || this.on.includes(id); }
  /** les personnes attendues qui ne sont plus reliées */
  get lost() { const P = this.P; return this.far && !['end', 'fin'].includes(P.ph) ? P.ps.flatMap((_, p) => P.alive[p] && !this.here(p) ? [p] : []) : []; }
  private part(p: number) { return this.S && p >= 0 ? secret(this.S, p) : null; }
  /** sur un seul téléphone : le secret de la personne qui le tient */
  peek(p: number) { return this.mode === 'passe' ? this.part(p) : null; }
  /* ——— gestes ——— */
  do(a: Act) { if (this.S) { if (act(this.S, a)) this.commit(); } else { this.hub?.act({ ...a, c: stage(this.P) }); this.emit(); } }
  /** passer à l'étape suivante. Entre deux manches, tout le monde peut le demander ; le reste revient à l'hôte */
  step() { if (this.S) { const ps = this.S.ph === 'end' ? this.nextPs?.() : undefined; if (next(this.S, fresh, ps)) this.commit(); } else this.hub?.act({ k: 'step', n: this.P.n }); }
  hand(q: number, tie: number[] = []) { if (this.S && handVote(this.S, q, tie)) this.commit(); }
  judge(ok: boolean) { if (this.S && judge(this.S, ok)) this.commit(); }
  out(p: number) { if (this.S && leave(this.S, p)) this.commit(); }
  stop() { if (this.S && stop(this.S)) this.commit(); }
  again() { if (this.S) { const ps = this.nextPs?.() || this.S.ps; if (ps.length < 3) return; this.S = create(ps, this.S.cfg, fresh, this.mode === 'passe' && store.d.poll === 'main'); this.commit(); } else this.hub?.act({ k: 'again' }); }
  /** ajoute du temps au débat */
  more(s: number) { if (this.S && this.until) { this.until = Math.max(now(), this.until) + s * 1000; this.sync(); this.emit(); } }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    const S = this.S, p = this.P.ps.findIndex(x => x.id === id); if (!S || p < 0 || !a) return; if (a.c !== undefined && a.c !== stage(this.P)) { this.sync(); return; } const q = Number.isInteger(a.q) ? a.q as number : -1;
    if (a.k === 'step') { if (a.n === S.n && S.ph === 'end') this.step(); return; } if (a.k === 'again') { if (S.ph === 'fin') this.again(); return; }
    const o: Act | null = a.k === 'seen' || a.k === 'said' || a.k === 'ready' ? { k: a.k, p } : a.k === 'look' || a.k === 'vote' ? { k: a.k, p, q } : a.k === 'guess' ? { k: 'guess', p, w: String(a.w || '') } : null; if (o && act(S, o)) this.commit(); else this.sync();
  }
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, mine: Secret | null, left: number) { if (this.dead) return; if (P.sid === this.P.sid && P.n < this.P.n && !this.hub?.force) return; if (mine) this.mine = mine; this.P = P; this.until = left > 0 ? now() + left : 0; this.finish(); this.emit(); }
  private commit() { this.P = pub(this.S!); this.mine = this.part(this.me); this.clock(); this.finish(); this.sync(); this.keep(); this.emit(); }
  private clock() { if (!this.S) return; const S = this.S, k = S.ph === 'talk' ? S.sid + S.rd + '.' + S.tour : S.ph === 'clue' && S.cfg.tic ? [S.sid, S.rd, S.tour, S.lap, S.spk, S.cand ? 'e' : ''].join('.') : '', d = S.ph === 'talk' ? S.cfg.clock : S.cfg.tic; if (k !== this.wasTalk) { this.wasTalk = k; this.until = k && d ? now() + d * 1000 : 0; } }
  private tick() { if (this.S && this.until && (this.S.ph === 'talk' || this.S.ph === 'clue') && now() > this.until && !document.hidden) this.step(); else if (this.until) this.emit(); }
  wire(): Wire { return { P: packPub(this.P), ps: packPs(this.P.ps), on: this.on, host: this.meId, left: this.left() }; }
  /** millisecondes restantes, 0 sans compte à rebours */ left() { return this.until ? Math.max(1, Math.round(this.until - now())) : 0; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; const show = !['end', 'fin'].includes(this.S.ph); this.hub.set(this.wire(), new Map(show ? this.P.ps.flatMap((p, i) => p.id === this.meId ? [] : [[p.id, this.part(i)!] as [string, Secret]]) : [])); }
  keep() { if (!this.S) return; if (!this.far) store.up({ resume: this.S.ph === 'fin' ? null : { S: structuredClone(this.S) } }); this.onKeep?.(); }
  private finish() {
    const P = this.P, E = P.end, id = P.sid + P.rd + P.ph; if (!E || this.rec === id) return; this.rec = id;
    if (P.ph === 'end') { const m = this.me; if (m >= 0) { const T = { ...store.d.tally }, c = E.camps[m], w = E.win === 'c' ? c === 'c' : E.win === 'i' ? c !== 'c' : E.win === 'f' ? c === 'f' && E.pts[m] >= 5 : false; T.rounds++; if (w) T.wins++; if (c !== 'c') { T.inc++; if (w) T.incw++; } T.flair += E.flair[m] || 0; store.up({ tally: T }); } }
    else { const r = ranking(P); store.up({ hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won: this.me >= 0 && r.some(g => g.r === 1 && g.p === this.me), r: r.map(g => ({ s: g.s, name: P.ps[g.p].name, av: P.ps[g.p].av })) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); }
  }
}
