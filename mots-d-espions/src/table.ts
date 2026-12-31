/* MOTS D'ESPIONS — la table : relie les règles, le tirage des mots et la liaison entre téléphones. L'interface ne fait que lire et demander.
   Un seul appareil connaît tout (celui de l'hôte). Le registre part chiffré vers les chefs, et vers eux seuls. */
import { abort, type Act, act, type Cfg, create, enter, next, norm, type Player, type Pub, pub, relay, type Secret, secret, size, skip, type State } from './engine/rules.ts'; import { packPs, packPub, type Packed, packSecret } from './engine/wire.ts'; import { draw, pool } from './content/mots.ts'; import { conseil, essai } from './content/essais.ts'; import { store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
export type Sealed = ReturnType<typeof packSecret>;
export interface Wire { P: Packed | null; ps: unknown[]; on: string[]; host: string; cfg?: unknown; left?: number }
/** plus la grille est large, plus les étiquettes sont étroites : on écarte les mots qui s'y liraient mal */
const lisibles = (l: string[][], c: Cfg) => { const max = c.cols > 5 ? 9 : c.cols > 4 ? 11 : 14, k = l.map(x => x.filter(w => w.split(/[-’'\s]+/).every(p => p.length <= max))); return k.reduce((n, x) => n + x.length, 0) >= size(c) * 4 ? k : l; };
export function fresh(c: Cfg): string[] { const d = store.d, w = draw(lisibles(pool(d.cats, d.packs), c), d.used, size(c)), k = w.map(norm); store.up({ used: [...d.used.filter(x => !k.includes(x)), ...k].slice(-6000) }); return w; }
export class Table {
  P: Pub; hub: Hub<Wire, Sealed> | null = null; on: string[] = []; host = ''; dead = false; until = 0; onKeep: (() => void) | null = null; nextPs: (() => Player[] | null) | null = null;
  /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0;
  private subs = new Set<() => void>(); private loop = 0; private rec = ''; private was = ''; private auto = 0;
  constructor(public mode: 'passe' | 'host' | 'guest' | 'essai', public S: State | null, P: Pub, public meId: string, public mine: Secret | null = null) { this.P = P; if (S) this.mine = this.part(this.me); this.loop = window.setInterval(() => this.tick(), 500); if (P.ph === 'end') this.rec = P.sid + P.rd; this.clock(); this.teach(); }
  static make(mode: 'passe' | 'host', ps: Player[], cfg: Cfg, meId: string) { const S = create(ps, cfg, fresh(cfg)); return new Table(mode, S, pub(S), meId); }
  static train(i: number) { const S = essai(i, store.d.cfg.tm); return new Table('essai', S, pub(S), ''); }
  destroy() { this.dead = true; clearInterval(this.loop); clearTimeout(this.auto); this.hub?.close(); this.subs.clear(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; } get boss() { return this.mode !== 'guest'; }
  get me() { return this.far ? this.P.ps.findIndex(p => p.id === this.meId) : -1; }
  here = (p: number) => { const id = this.P.ps[p]?.id; return !this.far || id === this.meId || id === this.host || this.on.includes(id); };
  /** qui manque pour que le tour avance */
  get lost(): number { const P = this.P; if (!this.far || P.ph === 'end') return -1; if (P.ph === 'clue') return P.ps.findIndex((x, p) => x.chef && x.t === P.turn && !this.here(p)); const l = P.ps.flatMap((x, p) => x.tab || x.t === P.turn && !x.chef ? [p] : []); return l.length && !l.some(this.here) ? l[0] : -1; }
  private part(p: number) { return this.S && p >= 0 ? secret(this.S, p) : null; }
  /** sur un seul téléphone : le registre, pour le chef qui le tient */
  peek() { return this.mode === 'passe' && this.S ? this.S.key : null; }
  do(a: Act) { if (this.S) { if (act(this.S, a, this.here)) this.commit(); } else this.hub?.act({ ...a, z: this.pas }); }
  /** le moment du jeu où un geste a été fait. Un geste resté en route pendant une coupure ne doit pas compter au tour suivant */
  private get pas() { const P = this.P; return [P.sid, P.rd, P.ph, P.turn, P.log.length].join('.'); }
  /** « Se reconnecter » : l'invité attend l'état de l'hôte et le prend tel quel ; l'hôte renvoie le sien à tous */
  resync() { if (!this.hub) return; this.recal = 1; this.recT = now(); this.hub.reconnect(); this.sync(); this.emit(); }
  private relink() { if (!this.recal) return; const dt = now() - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } }
  step() { const S = this.S; if (!S) { this.hub?.act({ k: 'next', n: this.P.n }); return; } if (this.mode === 'essai') { this.S = essai(S.rd, S.cfg.tm); this.commit(); return; } if (S.ph !== 'end') return; const c = store.d.cfg, ps = this.nextPs ? this.nextPs() : S.ps; if (ps && next(S, fresh(c), c, ps)) this.commit(); }
  skip() { if (this.S && skip(this.S)) this.commit(); } stop() { if (this.S && abort(this.S)) this.commit(); }
  enter(p: Player) { if (this.S && enter(this.S, p)) this.commit(); }
  /** remplace un chef absent par quelqu'un de son réseau ; sinon le tour passe */
  relay(p: number) { const S = this.S; if (!S) return; const f = relay(S, p); if (f && f(this.here)) this.commit(); else this.skip(); }
  more(s: number) { if (this.S && this.until) { this.until = Math.max(now(), this.until) + s * 1000; this.sync(); this.emit(); } }
  /** ordre reçu d'un invité : relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) { const S = this.S, p = this.P.ps.findIndex(x => x.id === id); if (!S || p < 0 || !a) return; if (a.k === 'next') { if (S.ph === 'end' && a.n === S.n) this.step(); return; } if (a.z !== undefined && a.z !== this.pas) { this.sync(); return; } const o: Act | null = a.k === 'clue' ? { k: 'clue', p, w: String(a.w || ''), n: Number(a.n) } : a.k === 'mark' || a.k === 'open' ? { k: a.k, p, c: Number(a.c) } : a.k === 'stop' || a.k === 'void' ? { k: a.k, p } : null; if (o && act(S, o, this.here)) this.commit(); else this.sync(); }
  follow(P: Pub, mine: Secret | null, left: number) { if (this.dead) return; if (this.recal === 1) { this.recal = 2; this.recT = now(); } else if (P.sid === this.P.sid && P.n < this.P.n) return; if (mine) this.mine = mine; this.P = P; this.until = left > 0 ? now() + left : 0; this.finish(); this.emit(); }
  private commit() { this.P = pub(this.S!); this.mine = this.part(this.me); this.clock(); this.finish(); this.sync(); this.keep(); this.emit(); this.teach(); }
  private teach() { if (this.mode !== 'essai' || this.S?.ph !== 'clue') return; clearTimeout(this.auto); this.auto = window.setTimeout(() => { const q = this.S && conseil(this.S); if (q && !this.dead) this.do({ k: 'clue', p: -1, ...q }); }, 2600); }
  private clock() { const S = this.S; if (!S) return; const d = S.ph === 'clue' ? S.cfg.tc : S.ph === 'guess' ? S.cfg.tg : 0, k = [S.sid, S.rd, S.ph, S.log.length, S.turn].join('.'); if (k !== this.was) { this.was = k; this.until = d ? now() + d * 1000 : 0; } }
  private tick() { this.relink(); if (this.mode === 'guest' && this.hub && this.hub.wait > 1400) this.emit(); if (!this.until) return; if (this.S && now() > this.until && !document.hidden) this.skip(); else this.emit(); }
  wire(): Wire { return { P: packPub(this.P), ps: packPs(this.P.ps), on: this.on, host: this.meId, left: this.until ? Math.max(1, Math.round(this.until - now())) : 0 }; }
  sync() { if (this.mode !== 'host' || !this.hub || !this.S) return; this.hub.set(this.wire(), new Map(this.P.ps.flatMap((p, i) => { const s = p.id !== this.meId && this.part(i); return s ? [[p.id, packSecret(s)] as [string, Sealed]] : []; }))); }
  keep() { if (!this.S || this.mode === 'essai') return; if (!this.far) store.up({ resume: { S: structuredClone(this.S) } }); this.onKeep?.(); }
  private finish() { const P = this.P, id = P.sid + P.rd; if (P.ph !== 'end' || this.rec === id) return; this.rec = id; if (this.mode === 'essai' || P.win < 0) return; store.up({ hist: [{ id, d: Date.now(), win: P.win, why: P.why, far: this.far, me: this.me < 0 ? -1 : P.ps[this.me].t, tm: P.cfg.tm, turns: P.log.length }, ...store.d.hist.filter(h => h.id !== id)].slice(0, 80) }); }
}
