/* BAC — la table : relie les règles, le tirage des colonnes, l'horloge et la liaison entre téléphones. L'interface ne fait que lire et demander.
   L'appareil de l'hôte reçoit les mots de chacun, chiffrés ; il ne diffuse que la colonne en cours de tri, jamais les autres. */
import { BASE } from './content/colonnes.ts'; import { absent, act, type Act, type Cfg, create, defaut, etape, next, type Player, type Pub, pub, ranking, rnd, type State, stop, type Tire } from './engine/rules.ts'; import { packPs, packPub, type Packed } from './engine/wire.ts'; import { tirer } from './content/tirage.ts'; import { idees } from './content/lexique.ts'; import { DRAFT_KEY, store } from './store.ts'; import { type Hub, now } from './net/hub.ts';
export interface Wire { P: Packed | null; ps: unknown[]; on: string[]; host: string; cfg?: unknown; cols?: string[]; /** millisecondes restantes */ left?: number }
/** secondes de cérémonie avant d'écrire : la lettre tombe, chacun la voit */ export const LEVER = 2600;
export const fresh: Tire = (c: Cfg, avant) => { const d = store.d; if (c.src === 'choix' && d.cols.length) return d.cols.slice(0, 12); const l = tirer(c.nb, d.mel, d.vues, avant); store.up({ vues: [...d.vues.filter(t => !l.includes(t)), ...l].slice(-400) }); return l; };
/** l'entraînement ne tire que des colonnes où les pigeons ont du répondant */
const connues: Tire = (c, avant) => { if (c.src === 'choix') return [...BASE]; const d = store.d, l = tirer(c.nb, { fam: [], mix: 0, own: [], sur: true }, d.vues, avant); store.up({ vues: [...d.vues.filter(t => !l.includes(t)), ...l].slice(-400) }); return l; };
export type Kind = 'passe' | 'host' | 'guest' | 'solo';
interface Plan { p: number; w: string[]; at: number[]; stop: number }
export class Table {
  P: Pub; hub: Hub<Wire, null> | null = null; on: string[] = []; host = ''; dead = false; /** fin de l'étape, en temps de cet appareil */ until = 0; /** quand l'écriture commence vraiment */ start = 0;
  onKeep: (() => void) | null = null; nextPs: (() => Player[]) | null = null; draft: string[] = []; /** mes contestations et mon cœur, tout de suite à l'écran */ mask = 0; love = -1; oked = '';
  /** les colonnes déjà triées de la manche, pour la relire au bilan */ seen: { t: string; W: string[]; st: string[]; pts: number[] }[] = [];
  /** reconnexion demandée : 1 en cours, 2 c'est fait */ recal: 0 | 1 | 2 = 0; private recT = 0;
  private subs = new Set<() => void>(); private loop = 0; private rec = ''; private st = ''; private dk = ''; private sentAt = 0; private plans: Plan[] = []; private tire: Tire;
  constructor(public mode: Kind, public S: State | null, P: Pub, public meId: string) { this.P = P; this.tire = mode === 'solo' ? connues : fresh; this.loop = window.setInterval(() => this.tick(), 250); if (P.ph === 'bilan' || P.ph === 'fin') this.rec = P.sid + P.rd + P.ph; this.turn(); }
  static make(mode: Kind, ps: Player[], cfg: Cfg, meId: string) { const S = create(ps, cfg, mode === 'solo' ? connues : fresh, mode === 'passe'); return new Table(mode, S, pub(S), meId); }
  destroy() { this.dead = true; clearInterval(this.loop); this.hub?.close(); this.subs.clear(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; } emit() { this.subs.forEach(f => f()); }
  get far() { return this.mode === 'host' || this.mode === 'guest'; } get boss() { return this.mode !== 'guest'; }
  /** ma place ; sur un seul téléphone, la personne qui le tient */
  get me() { return this.mode === 'passe' ? this.P.who : this.P.ps.findIndex(p => p.id === this.meId); }
  /** l'hôte ne répond plus : l'état à l'écran est peut-être dépassé, on n'annonce le tour de personne */
  get coupe() { return this.mode === 'guest' && !!this.hub && !this.hub.alive; }
  here(p: number) { const id = this.P.ps[p]?.id; return !this.far || id === this.meId || id === this.host || this.on.includes(id); }
  /* ——— gestes ——— */
  do(a: Act) { if (this.S) { if (act(this.S, a)) this.commit(); } else { this.hub?.act(a); this.emit(); } }
  /** une frappe : gardée ici tout de suite, envoyée peu après */
  type(i: number, v: string) { this.draft[i] = v; this.save(); if (!this.sentAt) this.sentAt = window.setTimeout(() => { this.sentAt = 0; if (this.P.ph === 'ecrit') this.send(false); }, 450); }
  private save() { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify([this.dk, this.draft])); } catch { /* stockage refusé */ } }
  private send(f: boolean) { this.do({ k: 'mots', p: this.me, rd: this.P.rd, w: [...this.draft], f }); }
  halt() { this.do({ k: 'stop', p: this.me, rd: this.P.rd, w: [...this.draft] }); }
  dry(on: boolean) { this.do({ k: 'seche', p: this.me, rd: this.P.rd, on }); }
  contest(a: number) { const b = 2 ** a, on = Math.floor(this.mask / b) % 2 === 1; this.mask += on ? -b : b; this.do({ k: 'jury', p: this.me, c: this.P.c, m: this.mask }); return !on; }
  heart(q: number) { this.love = this.love === q ? -1 : q; this.do({ k: 'love', p: this.me, c: this.P.c, q: this.love }); }
  okay() { this.oked = etape(this.P); this.do({ k: 'ok', p: this.me, n: this.oked }); if (this.mode === 'solo' && this.S?.ph === 'tri' && etape(this.S) === this.oked) this.step(); }
  /** passer à l'étape suivante. Entre deux manches, tout le monde peut le demander ; le reste revient à l'hôte */
  step() { if (this.S) { if (this.S.ph === 'ecrit' && this.S.pass) act(this.S, { k: 'mots', p: this.S.who, rd: this.S.rd, w: [...this.draft] }); const ps = this.S.ph === 'bilan' ? this.nextPs?.() : undefined; if (next(this.S, this.tire, ps)) this.commit(); } else this.hub?.act({ k: 'step', n: etape(this.P) }); }
  stop() { if (this.S && stop(this.S)) this.commit(); }
  again() { if (this.S) { const ps = this.nextPs?.() || this.S.ps; if (ps.length < 2) return; const m = this.mode; this.S = create(ps, m === 'solo' ? this.S.cfg : { ...store.d.cfg }, this.tire, m === 'passe'); this.commit(); } else this.hub?.act({ k: 'again' }); }
  /** ordre reçu d'un invité : tout est relu ici, jamais cru sur parole */
  guestAct(id: string, a: any) {
    const S = this.S, p = this.P.ps.findIndex(x => x.id === id); if (!S || p < 0 || !a) return; const i = (x: unknown) => Number.isInteger(x) ? x as number : -9;
    if (a.k === 'step') { if (a.n === etape(S) && S.ph === 'bilan') this.step(); return; } if (a.k === 'again') { if (S.ph === 'fin') this.again(); return; }
    const o: Act | null = a.k === 'tire' ? (S.post === p ? { k: 'tire', p } : null) : a.k === 'mots' ? { k: 'mots', p, rd: i(a.rd), w: Array.isArray(a.w) ? a.w : [], f: !!a.f } : a.k === 'stop' ? { k: 'stop', p, rd: i(a.rd), w: Array.isArray(a.w) ? a.w : [] } : a.k === 'seche' ? { k: 'seche', p, rd: i(a.rd), on: !!a.on } : a.k === 'jury' ? { k: 'jury', p, c: i(a.c), m: Number(a.m) } : a.k === 'love' ? { k: 'love', p, c: i(a.c), q: i(a.q) } : a.k === 'ok' ? { k: 'ok', p, n: String(a.n) } : null;
    if (o && act(S, o)) this.commit(); else this.sync();
  }
  /** « Se reconnecter » : l'invité renvoie sa feuille et prend l'état de l'hôte tel quel ; l'hôte renvoie le sien à tous */
  resync() { if (!this.hub) return; this.recal = 1; this.recT = now(); if (this.mode === 'guest' && this.P.ph === 'ecrit' && this.me >= 0) this.send(false); this.hub.reconnect(); this.sync(); this.emit(); }
  private relink() { if (!this.recal) return; const dt = now() - this.recT; if (this.recal === 1 && this.S && this.hub && this.hub.heard > this.recT + 300) { this.recal = 2; this.recT = now(); this.emit(); } else if (dt > (this.recal === 1 ? 12000 : 1800)) { this.recal = 0; this.emit(); } }
  /** l'invité se cale sur l'état de l'hôte */
  follow(P: Pub, left: number) { if (this.dead) return; if (this.recal === 1) { this.recal = 2; this.recT = now(); } else if (P.sid === this.P.sid && P.n < this.P.n) return; this.P = P; this.turn(left); this.note(); this.finish(); this.emit(); }
  /** l'hôte : qui est là ? Un absent ne bloque pas la table */
  presence() { const S = this.S; if (!S || !this.far) return; if (absent(S, S.ps.map((_, p) => !this.here(p)))) this.commit(); }
  private commit() { this.P = pub(this.S!); this.turn(); this.note(); this.finish(); this.sync(); this.keep(); this.emit(); }
  private note() { const P = this.P; if (P.ph === 'lettre' || P.ph === 'tour' || P.ph === 'ecrit') this.seen = []; if (P.J) this.seen[P.c] = { t: P.cols[P.c], W: P.W, st: P.J.st, pts: P.J.pts }; }
  /** changement d'étape : on remet les compteurs, on lance ou on suit l'horloge */
  private turn(left?: number) {
    const P = this.P, k = P.sid + etape(P) + (P.pass ? P.who : '') + (P.ph === 'ecrit' && P.stop >= 0 ? '!' : ''), neuf = k !== this.st;
    if (neuf) {
      const reste = this.st.startsWith(P.sid + P.rd + '.ecrit'); this.st = k; this.mask = 0; this.love = -1; this.oked = ''; const dk = P.sid + P.rd + '.' + (P.pass ? P.who : '');
      if (dk !== this.dk) { this.dk = dk; this.draft = P.cols.map(() => ''); try { const j = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null'); if (j?.[0] === dk && Array.isArray(j[1])) this.draft = P.cols.map((_, i) => String(j[1][i] || '')); } catch { /* rien à reprendre */ } }
      if (P.ph === 'ecrit' && !reste) this.start = now() + LEVER;
      if (P.ph === 'stop' && this.far && !P.got[this.me]) setTimeout(() => { if (!this.dead && this.P.ph === 'stop') this.send(true); }, 0);
      /* l'arrêt est passé pendant une coupure : la feuille part quand même */ if (P.ph === 'tri' && this.mode === 'guest' && !P.got[this.me] && this.draft.some(Boolean)) setTimeout(() => { if (!this.dead && this.P.ph === 'tri') this.send(true); }, 0);
      if (this.S) { const c = this.S.cfg; this.until = P.ph === 'lettre' ? now() + (c.draw ? 1900 : 14000) : P.ph === 'ecrit' ? P.stop >= 0 ? now() + c.grace * 1000 : P.pass ? now() + LEVER + (c.timer || 90) * 1000 : c.timer ? now() + LEVER + c.timer * 1000 : 0 : P.ph === 'stop' ? now() + (this.far ? 3500 : 1700) : 0; if (this.mode === 'solo') this.pigeons(neuf); }
    }
    if (left !== undefined) { const u = left > 0 ? now() + left : 0; if (!u || !this.until || Math.abs(u - this.until) > 350) this.until = u; }
  }
  private tick() {
    this.relink();
    const S = this.S; if (!S) return; if (this.mode === 'solo' && S.ph === 'ecrit') this.vol(); if (!this.until || now() < this.until) return;
    if (S.ph === 'ecrit' && !S.pass) { this.until = 0; if (this.me >= 0) act(S, { k: 'mots', p: this.me, rd: S.rd, w: [...this.draft] }); } if (S.ph === 'stop' && this.mode === 'solo') act(S, { k: 'mots', p: this.me, rd: S.rd, w: [...this.draft] });
    if (['lettre', 'ecrit', 'stop'].includes(S.ph)) this.step();
  }
  /* ——— les pigeons de l'entraînement ——— */
  private pigeons(neuf: boolean) {
    const S = this.S!; if (!neuf) return; if (S.ph === 'tri') { /* ils ne contestent pas : à toi de juger */ S.ok = S.ok.map((_, p) => p !== this.me); return; } if (S.ph !== 'ecrit' || S.stop >= 0) return;
    const f = store.d.force; this.plans = S.ps.flatMap((x, p) => { if (x.id === this.meId) return []; let t = LEVER / 1000 + 1; const w = S.cols.map(c => { const l = idees(c, S.L).filter(m => !defaut(m, c, S.L, S.ban)); return l.length && Math.random() < [.62, .8, .95][f] ? l[rnd(l.length)] : ''; }), at = S.cols.map(() => t += [9, 6, 3.6][f] * (.5 + Math.random())); return [{ p, w, at, stop: at[at.length - 1] + 1.5 }]; });
  }
  private vol() {
    const S = this.S!, t = (now() - this.start + LEVER) / 1000; let ch = false;
    for (const b of this.plans) { if (S.ph !== 'ecrit') break; const w = b.w.map((x, i) => b.at[i] <= t ? x : ''); if (w.join() !== S.words[b.p].join()) { S.words[b.p] = w; ch = true; } if (t > b.stop) { if (S.cfg.stop && S.stop < 0 && w.every(Boolean)) ch = act(S, { k: 'stop', p: b.p, rd: S.rd, w }) || ch; else if (!S.sec[b.p]) ch = act(S, { k: 'seche', p: b.p, rd: S.rd, on: true }) || ch; } }
    if (ch) { S.n++; this.commit(); }
  }
  wire(): Wire { return { P: packPub(this.P), ps: packPs(this.P.ps), on: this.on, host: this.meId, left: this.left() }; }
  left() { return this.until ? Math.max(1, Math.round(this.until - now())) : 0; }
  sync() { if (this.mode === 'host' && this.hub && this.S) this.hub.set(this.wire()); }
  keep() { if (!this.S) return; if (!this.far) store.up({ resume: this.S.ph === 'fin' || this.mode === 'solo' ? null : { S: structuredClone(this.S) } }); this.onKeep?.(); }
  private finish() {
    const P = this.P, id = P.sid + P.rd + P.ph; if ((P.ph !== 'bilan' && P.ph !== 'fin') || this.rec === id) return; this.rec = id; const m = this.me;
    if (P.ph === 'bilan') { if (m < 0 || P.pass) return; const T = { ...store.d.tally }, tot = P.pts.map((x, p) => x.reduce((a, b) => a + b, 0) + P.bonus[p]); T.rounds++; if (tot[m] > 0 && tot[m] === Math.max(...tot)) T.wins++; if (P.stop === m) T.stops++; for (const c of this.seen) if (c) { if ('psu'.includes(c.st[m])) T.words++; if (c.st[m] === 's') T.seuls++; } store.up({ tally: T }); }
    else if (P.sc.some(Boolean)) { const r = ranking(P); store.up({ hist: [{ id: P.sid, d: Date.now(), rd: P.rd, far: this.far, won: !P.pass && r.some(g => g.r === 1 && g.p === m), r: r.map(g => ({ s: g.s, name: P.ps[g.p].name, av: P.ps[g.p].av })) }, ...store.d.hist.filter(h => h.id !== P.sid)].slice(0, 60) }); }
  }
}
