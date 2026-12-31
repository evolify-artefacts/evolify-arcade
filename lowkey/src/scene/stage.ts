/* LOWKEY — la scène : place les cartes, joue les événements, dessine. Elle ne connaît que la vue publique d'une partie. */
import { GL, type CardDraw } from './gl.ts'; import { back, family, type Family } from './cards.ts'; import { font } from './fonts.ts'; import { ctx, H, hue, mk, W } from './paint.ts'; import { table, type TableLook } from './tables.ts';
import { dec, type Ev, type Pub } from '../engine/rules.ts'; import { haptic, sound } from '../audio/sound.ts';
export interface Look { family: string; back: string; table: string }
type P2 = [number, number, number]; type Anchor = () => P2;
export interface Geo { w: number; h: number; cw: number; ch: number; gap: number; ps: number; cells: [number, number][]; deck: [number, number]; held: [number, number]; disc: [number, number]; sw: number; side: boolean }
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const io = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, eo = (t: number) => 1 - (1 - t) ** 3, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let ORD = 0;
export class Spr { ox = 0; oy = 0; z = 0; r = 0; f = Math.PI; b = 0; ba = 0; s = 1; br = 1; fl = 0; g = 0; gt = 0; gc = [1, 1, 1]; o = ++ORD; lift = 0; seed = Math.random() * 9; bob = 0; dead = false; busy = 0; constructor(public v: number | null, public at: Anchor, public p = -1) { } }
interface Bit { x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; t: number; life: number; col: number[]; sh: number; gy: number; dr: number }
interface Hop { v: number; x: number; y: number; vx: number; vy: number; r: number; vr: number; tr: [number, number, number][]; t: number }
export interface Marks { cells?: number[]; best?: number[]; deck?: boolean; disc?: boolean }

export class Stage {
  gl: GL; w = 1; h = 1; level = 2; ambient = true; geo: Geo; inset = { top: 60, bot: 60 }; shape = { cols: 3, rows: 3 }; n = 2; look: Look = { family: '', back: '', table: '' }; fam: Family = family(''); tab: TableLook = table(''); rate = 1; onGeo = () => { }; onSum: (p: number, s: number | null) => void = () => { }; onBanner: (k: string, p: number) => void = () => { }; onView: (p: number) => void = () => { };
  cells: (Spr | null)[][] = []; discs: Spr[] = []; held: Spr | null = null; free: Spr[] = []; deckN = 0; mode: 'libre' | 'jeu' = 'libre'; private last: Pub | null = null;
  private tws: { t: number; d: number; dl: number; f: (k: number) => void; ok: () => void }[] = []; private bits: Bit[] = []; private hops: Hop[] = []; private buf = new Float32Array(60 * 420); private raf = 0; private prev = 0; private hot = 0; private time = 0; private camA = 0; private camGen = 0; private dim = 0; private dimT = 0; private tilt = [0, 0]; private tiltT = [0, 0]; private gen = 0; private drawn = 0; private tex = 0; private shuf = 0; private shake = 0; private ac = [1, 1, 1];
  constructor(cv: HTMLCanvasElement) {
    this.gl = new GL(cv); this.geo = this.layout(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.gl.init(); this.gl.lost = false; const l = this.look; this.look = { family: '', back: '', table: '' }; void this.setLook(l); });
    addEventListener('pointermove', e => { this.tiltT = [e.clientX / this.w - .5, e.clientY / this.h - .5]; if (this.fam.foil) this.touch(1); }, { passive: true }); document.addEventListener('visibilitychange', () => { this.prev = 0; if (!document.hidden) this.touch(2); });
  }
  size(w: number, h: number) { this.w = w; this.h = h; this.gl.size(w, h, Math.min(3, devicePixelRatio || 1) * (w * h > 900000 ? .75 : 1)); this.geo = this.layout(); this.touch(1); this.onGeo(); }
  insets(top: number, bot: number) { if (this.inset.top === top && this.inset.bot === bot) return; this.inset = { top, bot }; this.geo = this.layout(); this.touch(1); this.onGeo(); }
  private layout(): Geo {
    const { w, h } = this, { cols, rows } = this.shape, top = this.inset.top, av = Math.max(120, h - top - this.inset.bot), side = w > h && av < 430, gap = w < 420 ? 9 : 12, ps = side ? .94 : .8; let ch = side ? (av - gap * (rows - 1) - 8) / rows : (av - gap * (rows - 1) - 26) / (rows + ps); let cw = ch * W / H; const mw = side ? w * .5 : Math.min(w, 760) - 36; if (cw * cols + gap * (cols - 1) > mw) { cw = (mw - gap * (cols - 1)) / cols; ch = cw * H / W; }
    const gw = cw * cols + gap * (cols - 1), gh = ch * rows + gap * (rows - 1), used = side ? gh : gh + ch * ps + 20, y0 = top + (av - used) / 2, gx = side ? w / 2 + ch * ps * .5 : w / 2, gy = side ? y0 : y0 + ch * ps + 20, cells: [number, number][] = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([gx - gw / 2 + cw / 2 + x * (cw + gap), gy + ch / 2 + y * (ch + gap)]);
    const px = side ? gx - gw / 2 - cw * ps - 34 : 0, dx = Math.max(cw * ps * 1.250, Math.min(gw / 2 - cw * ps / 2, 170)), py = y0 + ch * ps / 2; return { w, h, cw, ch, gap, ps, cells, side, deck: side ? [px, y0 + ch / 2] : [w / 2 - dx, py], held: side ? [px, y0 + ch * 1.500 + gap] : [w / 2, py], disc: side ? [px, y0 + ch * 2.500 + gap * 2] : [w / 2 + dx, py], sw: Math.max(!side && w > 700 ? 0 : w, gw + 90) };
  }
  async setLook(l: Look) {
    const o = this.look, f = family(l.family), b = back(l.back), t = table(l.table), faces = o.family !== l.family || o.back !== l.back, n = faces ? ++this.tex : this.tex; this.look = { ...l }; if (o.table !== l.table) { this.tab = t; const k = mk(1024, 1024); t.draw(ctx(k)); this.gl.load(this.gl.ground, k); this.ac = rgb(t.acc); }
    if (faces) { await font(f.font); if (n !== this.tex) return; /* un choix plus récent est en route */ const A = mk(W * 6, H * 3), M = mk(W * 3, H * 3 / 2), a = ctx(A), m = ctx(M); m.scale(.5, .5); for (let i = 0; i < 17; i++) { const x = i % 6 * W, y = (i / 6 | 0) * H; for (const c of [a, m]) { c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.translate(x, y); } if (i < 16) f.face(a, m, i - 3); else b.draw(a, m); a.restore(); m.restore(); } this.gl.load(this.gl.atlas, A); this.gl.load(this.gl.mat, M); this.fam = f; } this.touch(2);
  }
  /* ——— temps ——— */
  touch(s = .3) { this.hot = Math.max(this.hot, s); if (!this.raf) { this.prev = 0; this.raf = requestAnimationFrame(this.frame); } }
  private frame = (ms: number) => {
    this.raf = 0; const dt = this.prev ? Math.min(.12, (ms - this.prev) / 1000) : .016; const amb = this.ambient && this.level > 0 && (this.tab.live > 0 || this.mode === 'libre' || this.dim > .01), quiet = !this.tws.length && !this.bits.length && !this.hops.length && this.hot <= 0; if (quiet && !amb) return; this.raf = requestAnimationFrame(this.frame); if (quiet && ms - this.drawn < 32) return; this.prev = ms; this.drawn = ms; this.hot -= dt; this.step(dt); this.draw();
  };
  private step(dt: number) {
    this.time += dt; const q = dt * this.rate; for (const w of [...this.tws]) { if (w.dl > 0) { w.dl -= q; if (w.dl > 0) continue; } w.t = Math.min(1, w.t + q / w.d); w.f(w.t); if (w.t >= 1) { this.tws.splice(this.tws.indexOf(w), 1); w.ok(); } }
    const k = 1 - Math.exp(-dt * 12); for (const s of this.all()) { if (Math.abs(s.gt - s.g) > .01) { s.g += (s.gt - s.g) * k; this.hot = Math.max(this.hot, .1); } else s.g = s.gt; } if (Math.abs(this.dimT - this.dim) > .004) { this.dim += (this.dimT - this.dim) * (1 - Math.exp(-dt * 3.500)); this.hot = Math.max(this.hot, .1); } else this.dim = this.dimT; this.shake *= Math.exp(-dt * 9);
    for (let i = 0; i < 2; i++) this.tilt[i] += (this.tiltT[i] - this.tilt[i]) * k * .5;
    for (const b of this.bits) { b.t += dt; const e = Math.exp(-b.dr * dt); b.vx *= e; b.vy = b.vy * e + b.gy * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; } this.bits = this.bits.filter(b => b.t < b.life);
    for (const o of this.hops) { o.t += dt; if (o.t < 0) continue; o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt; const fl = this.h - this.geo.ch * .45; if (o.y > fl) { o.y = fl; o.vy = -Math.abs(o.vy) * .8; o.vr *= -.7; sound.land(o.x / this.w * 2 - 1, .5); } o.tr.unshift([o.x, o.y, o.r]); if (o.tr.length > 26) o.tr.pop(); } this.hops = this.hops.filter(o => o.x > -200 && o.x < this.w + 200 && o.t < 9);
  }
  tw(d: number, f: (k: number) => void, dl = 0) { if (!this.level || d <= 0 || document.hidden) { f(1); this.touch(); return Promise.resolve(); } return new Promise<void>(ok => { this.tws.push({ t: 0, d, dl, f, ok }); this.touch(); }); }
  wait(s: number) { return this.tw(s, () => { }); }
  /** termine tout de suite les mouvements en cours */
  flush() { for (let i = 0; i < 40 && this.tws.length; i++) for (const w of [...this.tws]) { this.tws.splice(this.tws.indexOf(w), 1); w.f(1); w.ok(); } this.touch(); }
  private *all(): Generator<Spr> { for (const g of this.cells) for (const s of g) if (s) yield s; yield* this.discs; if (this.held) yield this.held; yield* this.free; }
  /* ——— caméra : les grilles sont posées en cercle autour des piles ——— */
  /** la grille regardée, ou celle vers laquelle on va */
  view = 0;
  private off(p: number) { const n = this.n; if (n < 2) return p; let d = (p - this.camA) % n; if (d < -n / 2) d += n; if (d >= n / 2 + (n === 2 ? .001 : 0)) d -= n; return d; }
  private cellAt(p: number, i: number): Anchor { return () => { const c = this.geo.cells[i] || [0, 0]; return [c[0] + this.off(p) * this.geo.sw, c[1], 1]; }; }
  private spot(k: 'deck' | 'held' | 'disc'): Anchor { return () => [...this.geo[k], this.geo.ps] as P2; }
  pan(p: number, dir = 0) { const n = this.n, a0 = this.camA; if (n < 2) return Promise.resolve(); let d = ((p - a0) % n + n) % n; if (dir ? dir < 0 && d > 0 : d > n / 2) d -= n; this.view = p; if (Math.abs(d) < .001) return Promise.resolve(); const g = ++this.camGen; sound.slide(0, .7); const e = this.tw(.42, k => { if (g === this.camGen) this.camA = a0 + d * io(k); }); this.onView(p); return e; }
  jump(p: number) { this.camGen++; this.view = p; this.camA = p; this.onView(p); this.touch(); }
  /* ——— dessin ——— */
  private draw() {
    const { gl, geo: G } = this; if (gl.lost) return; const sh = this.shake > .3 ? [(Math.random() - .5) * this.shake, (Math.random() - .5) * this.shake] : [0, 0], sp = [this.w / 2, G.cells[4]?.[1] || this.h / 2, Math.max(this.w * .5, Math.min(this.h * .42, 420)), this.dim]; gl.view[2] = this.w / 2 + sh[0]; gl.view[3] = this.h / 2 + sh[1]; gl.begin([this.camA * G.sw * .55 + 20, 0], sp, this.time, this.level ? this.tab.live : 0);
    const f = this.fam, b = back(this.look.back), card = gl.cards(this.time, [f.gloss, f.foil, b.gloss, b.foil], [this.tilt[0] + Math.sin(this.time * .5) * .06 * +this.ambient, this.tilt[1]], sp), A = (v: number | null): number[] => { const i = v === null ? 0 : v + 3; return [(i % 6 * W + 1) / (W * 6), ((i / 6 | 0) * H + 1) / (H * 3), (W - 2) / (W * 6), (H - 2) / (H * 3)]; }, B = [(4 * W + 1) / (W * 6), (2 * H + 1) / (H * 3), (W - 2) / (W * 6), (H - 2) / (H * 3)];
    const shade = this.tab.dark ? .5 : .3, line = [...rgb(this.tab.on), this.tab.dark ? .2 : .17], shc = this.tab.dark ? [0, 0, .02] : rgb(this.tab.ink).map(x => x * .55);
    const one = (s: Spr, x: number, y: number, k: number, br = 1) => { const w = G.cw * k * s.s, h = G.ch * k * s.s, z = s.z + s.lift + (s.bob ? Math.sin(this.time * 2.400 + s.seed) * 5 * s.bob : 0), c = Math.abs(Math.cos(s.f)), bl = 5 + z * .16; if (x < -w * 1.500 || x > this.w + w * 1.500) return; gl.flat(x + 1 + z * .16, y + 3 + z * .34, w * (.12 + .88 * c) * (1 - z * .0004), h, s.r, [...shc, shade * (1 - Math.min(.5, z * .003)) * br], bl); const d: CardDraw = { x, y, z, r: s.r, f: s.f, b: s.b, ba: s.ba, w, h, face: A(s.v), back: B, glow: [...s.gc, s.g], br: br * s.br, fl: s.fl, a: 1 }; card(d); };
    if (this.mode === 'jeu') {
      for (let p = 0; p < this.cells.length; p++) { const d = this.off(p); if (Math.abs(d) * G.sw > this.w * .5 + G.cw * 2.500) continue; this.cells[p].forEach((s, i) => { if (!s || s.z > 12) { const a = this.cellAt(p, i)(); gl.flat(a[0], a[1], G.cw - 2, G.ch - 2, 0, line, 0, 2); } }); }
      for (const k of ['deck', 'disc'] as const) if (k === 'disc' || this.deckN < 1) gl.flat(G[k][0], G[k][1], G.cw * G.ps - 2, G.ch * G.ps - 2, 0, line, 0, 2);
      const n = Math.min(6, Math.ceil(this.deckN / 18)), dk = this.dkS; for (let i = 0; i < n; i++) { dk.o = 0; dk.z = 0; dk.r = Math.sin(i * 2.300) * .012; const q = this.shuf ? Math.sin(this.shuf * 12.560 + i) * 26 * (i % 2 ? 1 : -1) * Math.sin(this.shuf * 3.140) : 0; if (i < n - 1) { dk.g = 0; } else { dk.g += (dk.gt - dk.g) * .3; } const g = dk.g; if (i < n - 1) dk.g = 0; one(dk, G.deck[0] + q, G.deck[1] - i * 2.200, G.ps); dk.g = g; }
    }
    const L = [...this.all()].sort((a, c) => (a.z + a.lift > 8 ? 1 : 0) - (c.z + c.lift > 8 ? 1 : 0) || a.o - c.o); for (const s of L) { const a = s.at(), d = s.p >= 0 ? Math.min(1, Math.abs(this.off(s.p))) : 0; one(s, a[0] + s.ox, a[1] + s.oy, a[2], 1 - d * .3); }
    for (const o of this.hops) for (let i = o.tr.length - 1; i >= 0; i -= 2) { const [x, y, r] = o.tr[i]; card({ x, y, z: 0, r, f: 0, b: 0, ba: 0, w: G.cw, h: G.ch, face: A(o.v), back: B, glow: [0, 0, 0, 0], br: 1, fl: 0, a: 1 }); }
    let n = 0; for (const b2 of this.bits) { if (n >= 420) break; const u = b2.t / b2.life, a = b2.sh === 3 ? 1 - u : clamp((1 - u) * 2.500), s = b2.sh === 3 ? b2.s * (.3 + eo(u)) : b2.s * (b2.sh === 0 ? 1 - u * .6 : 1), fl = b2.sh === 1 ? Math.abs(Math.cos(b2.t * 6 + b2.vr)) * .8 + .2 : 1, c = Math.cos(b2.r), q = Math.sin(b2.r); [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(([x, y], j) => { const X = x * s, Y = y * s * fl; this.buf.set([b2.x + X * c - Y * q, b2.y + X * q + Y * c, 0, b2.sh, b2.col[0], b2.col[1], b2.col[2], a, x, y], n * 60 + j * 10); }); n++; } gl.parts(this.buf, n);
  }
  private dkS = new Spr(null, () => [0, 0, 1]);
  /* ——— particules ——— */
  burst(x: number, y: number, col: string[], n: number, o: Partial<Bit> & { sp?: number; up?: number } = {}) { if (this.level < 2) return; if (this.level > 2) n = n * 1.700 | 0; for (let i = 0; i < n && this.bits.length < 410; i++) { const a = Math.random() * 6.283, v = (o.sp || 160) * (.3 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), s: (o.s || 4) * (.5 + Math.random()), r: a, vr: (Math.random() - .5) * 10, t: 0, life: (o.life || .7) * (.6 + Math.random() * .7), col: rgb(col[i % col.length]), sh: o.sh ?? 0, gy: o.gy ?? 260, dr: o.dr ?? 2.200 }); } this.touch(); }
  private halo(x: number, y: number, col: string, s: number) { if (this.level < 2) return; this.bits.push({ x, y, vx: 0, vy: 0, s, r: 0, vr: 0, t: 0, life: .55, col: rgb(col), sh: 3, gy: 0, dr: 0 }); this.touch(); }
  /* ——— gestes de base ——— */
  private pos(s: Spr): P2 { const a = s.at(); return [a[0] + s.ox, a[1] + s.oy, a[2] * s.s]; }
  async fly(s: Spr, at: Anchor, o: { d?: number; up?: number; face?: boolean; rot?: number; z?: number; bend?: number; dl?: number; arc?: number; p?: number; quiet?: boolean } = {}) {
    const [x0, y0, k0] = this.pos(s), b = at(), f0 = s.f, r0 = s.r, z0 = s.z, f1 = o.face === undefined ? f0 : o.face ? 0 : Math.PI, dist = Math.hypot(x0 - b[0], y0 - b[1]), d = o.d || clamp(.24 + dist / 2600, .26, .5), up = o.up ?? 46 + dist * .1, z1 = o.z || 0, r1 = o.rot || 0, ba = Math.atan2(b[1] - y0, b[0] - x0), bend = (o.bend ?? .9) * (dist > 30 || f1 !== f0 ? 1 : 0); s.at = at; s.o = ++ORD; if (o.p !== undefined) s.p = o.p; const dx = x0 - b[0], dy = y0 - b[1], ks = k0 / b[2]; s.ox = dx; s.oy = dy; s.s = ks; s.busy++; let started = false;
    await this.tw(d, t => { if (!started) { started = true; if (!o.quiet) sound.slide((x0 + b[0]) / this.w - 1); } const e = io(t), a = Math.sin(Math.PI * t); s.ox = dx * (1 - e) - Math.sin(ba) * a * (o.arc || 0); s.oy = dy * (1 - e) - a * dist * .06; s.s = ks + (1 - ks) * e; s.z = z0 + (z1 - z0) * e + up * a; s.r = r0 + (r1 - r0) * e; s.f = f0 + (f1 - f0) * io(clamp((t - .08) / .8)); s.ba = f1 !== f0 ? 0 : ba; s.b = bend * a * (f1 !== f0 ? 1.200 : Math.sin(Math.PI * 2 * t) * .8); }, o.dl); s.busy--; s.ox = s.oy = s.b = 0; s.s = 1; if (!z1) this.land(s, o.quiet);
  }
  private land(s: Spr, quiet = false) { const a = this.pos(s); if (!quiet) sound.land(a[0] / this.w * 2 - 1, .8); void this.tw(.16, t => { if (!s.busy) s.s = 1 - Math.sin(Math.PI * t) * .025; }); }
  async turn(s: Spr, face: boolean, o: { dl?: number; d?: number; up?: number } = {}) { const f0 = s.f, f1 = face ? 0 : Math.PI; if (Math.abs(f0 - f1) < .01) return; let st = false; s.busy++; await this.tw(o.d || .42, t => { if (!st) { st = true; sound.turnover(this.pos(s)[0] / this.w * 2 - 1); s.o = ++ORD; } const a = Math.sin(Math.PI * t); s.z = a * (o.up || 74); s.f = f0 + (f1 - f0) * io(t); s.b = a * 1.300 * (t < .5 ? 1 : .6); s.ba = 0; s.r = a * .05; }, o.dl); s.b = s.z = s.r = 0; s.busy--; this.land(s); }
  /** réaction à la valeur : fraîche quand elle est basse, chaude quand elle est haute */
  private react(s: Spr, strong = 1) { const v = s.v; if (v === null) return; sound.value(v); const a = this.pos(s), c = hue(v); if (v <= 0) { this.halo(a[0], a[1], c, this.geo.cw * .8); this.burst(a[0], a[1], [c, '#ffffff'], 12 * strong, { gy: -130, sp: 110, life: .9 }); void this.tw(.4, t => { s.fl = Math.sin(Math.PI * t) * .16; }); haptic.tap(10); } else if (v >= 10) { this.burst(a[0], a[1], [c, '#5b1230'], 9 * strong, { sh: 2, gy: 520, sp: 170, s: 5 }); if (this.level > 1) void this.tw(.36, t => { s.ox = Math.sin(t * 34) * 5 * (1 - t); }).then(() => { s.ox = 0; }); haptic.tap([8, 20, 16]); } else haptic.tap(6); }
  /* ——— plateau ——— */
  /** remet la table exactement dans l'état donné, sans animation */
  sync(P: Pub, keepCam = true) {
    this.cutAll(); this.reset(P, keepCam); this.onSum(-1, null);
  }
  /* un mouvement abandonné ne reprend jamais : la promesse « cut » libère celui qui attendait la fin des animations */
  private cut = () => { }; private cutAll() { this.gen++; this.tws = []; this.shuf = 0; this.shake = 0; this.cut(); }
  private reset(P: Pub, keepCam = true) {
    this.mode = 'jeu'; this.free = []; this.hops = []; this.shuf = 0; const n = P.ps.length; this.view = Math.min(this.view, n - 1); if (this.n !== n || this.shape.cols !== P.cfg.cols) { this.n = n; this.shape = { cols: P.cfg.cols, rows: P.cfg.rows }; this.geo = this.layout(); this.onGeo(); } if (!keepCam) this.jump(Math.max(0, P.turn));
    this.cells = P.g.map((g, p) => dec(g).map((c, i) => { if (c.s === 2) return null; const s = new Spr(c.v, this.cellAt(p, i), p); s.f = c.s === 1 ? 0 : Math.PI; return s; })); this.discs = P.ds === null ? [] : [this.onDisc(new Spr(P.ds, this.spot('disc')))]; this.held = P.held ? this.lifted(new Spr(P.held[0], this.spot('held'))) : null; this.deckN = P.dk; this.dimT = P.call >= 0 && P.ph === 'play' ? 1 : 0; this.last = P; this.touch(.5);
  }
  private onDisc(s: Spr) { s.f = 0; s.r = Math.sin(s.o * 2.100) * .05; return s; } private lifted(s: Spr) { s.f = 0; s.lift = 34; s.bob = 1; return s; }
  private toDisc(s: Spr, o: { dl?: number; face?: boolean } = {}) { s.lift = 0; s.bob = 0; s.gt = 0; s.p = -1; this.discs.push(s); const e = this.fly(s, this.spot('disc'), { rot: Math.sin((s.o + 1) * 2.100) * .05, face: true, ...o }); void e.then(() => { if (this.discs.length > 3) this.discs.splice(0, this.discs.length - 3); }); return e; }
  private byFx(p: number, i: number) { return this.cells[p]?.[i] || null; }
  marks(m: Marks, p: number) { const a = rgb('#ffd83f'), b = ['marbre', 'vichy', 'terrazzo', 'sable'].includes(this.tab.id) ? this.ac : [1, 1, 1]; this.cells.forEach((g, q) => g.forEach((s, i) => { if (!s) return; const best = q === p && m.best?.includes(i); s.gt = best ? 1.500 : q === p && m.cells?.includes(i) ? .62 : 0; if (s.gt) s.gc = best ? a : b; })); this.dkS.gt = m.deck ? 1 : 0; this.dkS.gc = b; const d = this.discs[this.discs.length - 1]; this.discs.forEach(s => { s.gt = s === d && m.disc ? 1 : 0; s.gc = b; }); this.touch(.4); }
  /** joue une suite d'événements ; follow : suivre le joueur actif avec la caméra */
  play(evs: Ev[], P: Pub, o: { follow: boolean; me: number }) { return Promise.race([this.run(evs, P, o), new Promise<void>(r => { this.cut = r; })]); }
  private async run(evs: Ev[], P: Pub, o: { follow: boolean; me: number }) {
    let fin = false; this.gone.clear();
    const g0 = this.gen, ok = () => g0 === this.gen; if (!this.level || document.hidden) { for (const e of evs) { if (e.t === 'call') this.onBanner('call', e.p!); if (e.t === 'trio') this.onBanner(e.k || 'trio', e.p!); } this.sync(P); if (o.follow && P.turn >= 0) this.jump(P.turn); if (evs.length) sound.land(); return; }
    this.rate = evs.length > 9 && !evs.some(e => e.t === 'score') ? 1.800 : 1;
    for (const e of evs) {
      if (!ok()) return; const p = e.p ?? 0;
      switch (e.t) {
        case 'deal': await this.deal(P, o.follow ? 0 : Math.max(0, o.me)); break;
        case 'open': case 'flip': { const s = this.byFx(p, e.i!); if (!s) break; if (o.follow) await this.pan(p); s.v = e.v!; const t = this.turn(s, true); await this.wait(.3); this.react(s); await t; break; }
        case 'shuffle': { sound.shuffle(); this.discs = this.discs.slice(-1); await this.tw(.55, t => { this.shuf = t; }); this.shuf = 0; this.deckN = P.dk + 1; break; }
        case 'draw': { this.deckN--; const s = new Spr(e.v!, this.spot('deck')); s.lift = 0; this.held = s; if (o.follow) void this.pan(p); await this.fly(s, this.spot('held'), { face: true, z: 34, d: .46, up: 90, bend: 1.500 }); s.z = 0; this.lifted(s); this.react(s, .6); break; }
        case 'take': { const s = this.discs.pop() || new Spr(e.v!, this.spot('disc')); s.v = e.v!; this.held = s; if (!this.discs.length && P.dc > 0) { /* la carte du dessous n'est connue qu'à l'état suivant */ } if (o.follow) void this.pan(p); await this.fly(s, this.spot('held'), { z: 34, d: .28 }); s.z = 0; this.lifted(s); sound.value(e.v!); break; }
        case 'back': { const s = this.held; this.held = null; if (s) await this.toDisc(s); break; }
        case 'drop': { const s = this.held; this.held = null; if (s) await this.toDisc(s); break; }
        case 'swap': { const s = this.held || new Spr(e.v!, this.spot('held')), old = this.byFx(p, e.i!); this.held = null; s.z = s.lift; s.lift = 0; s.bob = 0; s.v = e.v!; if (o.follow) await this.pan(p); this.cells[p][e.i!] = s; const hid = old && old.f > 1; let q = Promise.resolve(); if (old) { old.v = e.o!; old.gt = 0; q = this.toDisc(old, { dl: .04 }); void this.wait(.34).then(() => { if (ok() && hid) this.react(old, .7); }); } await this.wait(.05); await this.fly(s, this.cellAt(p, e.i!), { p, up: 26, face: true }); await q; break; }
        case 'trio': { if (fin) this.gone.set(p, [...(this.gone.get(p) || []), e]); else await this.trio(p, e, P); break; }
        case 'reveal': fin = true; break;
        case 'hide': { await this.wait(.35); await Promise.all(e.c!.map((i, k) => { const s = this.byFx(p, i); return s ? this.turn(s, false, { dl: k * .05 }) : null; })); break; }
        case 'call': { this.dimT = 1; this.onBanner('call', p); sound.call(); haptic.tap([30, 60, 30, 60, 60]); if (o.follow) void this.pan(p); void this.wave(p); await this.wait(1.500); break; }
        case 'full': { this.dimT = 1; this.onBanner('full', p); sound.good(); void this.wave(p); await this.wait(1.100); break; }
        case 'turn': { if (o.follow || p === o.me) { await this.wait(.12); void this.pan(p); } break; }
        case 'score': await this.reveal(P); break;
      }
    }
    this.rate = 1; if (!ok()) return; this.settle(P);
  }
  /** corrige en douceur ce qui différerait encore de l'état annoncé */
  private settle(P: Pub) { let bad = P.g.length !== this.cells.length || !!this.held !== !!P.held; P.g.forEach((g, p) => dec(g).forEach((c, i) => { const s = this.cells[p]?.[i]; if ((c.s === 2) !== !s) bad = true; else if (s && c.s !== 2) { if (c.s === 1 && s.v !== c.v) s.v = c.v; if ((c.s === 1) !== (s.f < 1)) bad = true; if (!s.busy) { s.z = 0; s.b = 0; } } })); const d = this.discs[this.discs.length - 1]; if (P.ds !== null && d?.v !== P.ds) { this.discs.unshift(this.onDisc(new Spr(P.ds, this.spot('disc')))); this.discs = this.discs.slice(0, 1); this.discs[0].v = P.ds; } if (bad) { this.sync(P); return; } this.deckN = P.dk; this.dimT = P.call >= 0 && P.ph === 'play' ? 1 : 0; this.last = P; this.touch(); }
  private async deal(P: Pub, first: number) {
    const old = [...this.all()].filter(s => s.p >= 0 || this.discs.includes(s)); if (old.length && this.last) { sound.slide(); await Promise.all(old.map((s, i) => { const a = this.pos(s); return this.tw(.32, t => { s.oy = -(a[1] + 200) * t * t; s.r = t * .4; }, i * .008); })); } const g = this.gen; this.reset(P); this.discs = []; this.dimT = 0; const n = P.ps.length, N = P.cfg.cols * P.cfg.rows; this.jump(first); this.deckN = P.dk + n * N + 1; sound.shuffle(); await this.tw(.5, t => { this.shuf = t; }); this.shuf = 0;
    const gap = Math.min(.055, 1.300 / (n * N)), jobs: Promise<void>[] = []; const cells = this.cells; this.cells = cells.map(c => c.map(() => null)); for (let i = 0; i < N; i++) for (let q = 0; q < n; q++) { const p = (first + q) % n, s = cells[p][i] || new Spr(null, this.cellAt(p, i), p), dl = (i * n + q) * gap; const home = s.at; s.v = null; s.f = Math.PI; s.at = this.spot('deck'); s.p = -1; jobs.push(this.wait(dl).then(() => { if (g !== this.gen) return; this.deckN--; this.cells[p][i] = s; return this.fly(s, home, { p, d: .3, up: 30, bend: .5, quiet: q > 0 && n > 2 }); })); } await Promise.all(jobs);
    if (g !== this.gen) return; if (P.ds !== null) { const s = new Spr(P.ds, this.spot('deck')); this.deckN--; await this.toDisc(s); }
  }
  private async wave(p: number) { await Promise.all(this.cells[p].map((s, i) => s && this.tw(.5, t => { if (!s.busy) s.z = Math.sin(Math.PI * t) * 34; }, (i % this.shape.cols + (i / this.shape.cols | 0)) * .06))); }
  private async trio(p: number, e: Ev, P: Pub) {
    const L = e.c!.map(i => this.byFx(p, i)).filter(Boolean) as Spr[], vals = e.c!.map(i => dec(P.g[p])[i].v); L.forEach((s, k) => { if (s.v === null || s.f > 1) s.v = vals[k] ?? e.v!; }); await Promise.all(L.filter(s => s.f > 1).map(s => this.turn(s, true))); const col = hue(L[1]?.v ?? e.v!); this.onBanner(e.k || 'trio', p); sound.trio(e.v!); haptic.tap([12, 30, 12, 30, 24]);
    await Promise.all(L.map((s, k) => this.tw(.34, t => { s.z = eo(t) * 58; s.g = eo(t) * 1.300; s.gt = 1.300; s.gc = [1, 1, 1]; s.fl = Math.sin(Math.PI * t) * .3; }, k * .09))); const mid = this.pos(L[1] || L[0]); this.halo(mid[0], mid[1], col, this.geo.cw * 1.700); this.burst(mid[0], mid[1], [col, '#ffffff', hue(((L[1]?.v ?? 0) + 6) % 13)], 34, { sp: 330, s: 6, sh: 1, gy: 420, life: 1 });
    e.c!.forEach(i => { this.cells[p][i] = null; }); const score = P.ph !== 'play'; this.free.push(...L); await Promise.all(L.map((s, k) => { s.gt = 0; const q = mid; return this.fly(s, () => [q[0], q[1], 1], { z: 58, d: .24, rot: (k - 1) * .16, up: 6 }); })); if (score) await Promise.all(L.map((s, k) => this.tw(.34, t => { s.oy = -this.h * t * t; s.r = (k - 1) * .16 + t; }, k * .04))); else await Promise.all(L.map((s, k) => { s.z = 58; return this.toDisc(s, { dl: k * .06 }); })); this.free = this.free.filter(s => !L.includes(s));
  }
  /** fin de manche : chaque grille se retourne et se compte, celle qui a fermé passe en dernier */
  private async reveal(P: Pub) {
    const g = this.gen, n = P.ps.length, order = Array.from({ length: n }, (_, i) => (P.call + 1 + i) % n); this.dimT = 1; const quick = n > 4 ? 1.500 : 1;
    for (const p of order) { if (g !== this.gen) return; this.rate = quick; await this.pan(p); const C = dec(P.g[p]); let s = 0; this.onSum(p, 0); await this.wait(.15); for (let i = 0; i < C.length; i++) { const q = this.cells[p][i]; if (!q) continue; if (q.v === null || q.f > 1) { q.v = C[i].v; const t = this.turn(q, true, { d: .3 }); await this.wait(.17); this.react(q, .6); void t; } else { void this.tw(.2, t => { q.z = Math.sin(Math.PI * t) * 20; }); } if (C[i].s === 1) s += C[i].v!; this.onSum(p, s); if (q.f < 1) sound.tick(i); await this.wait(.1); } await this.wait(.2); if (this.gone.has(p)) for (const e of this.gone.get(p)!) await this.trio(p, e, P); await this.wait(p === P.call ? .7 : .45); }
    this.onSum(-1, null); this.dimT = 0; this.rate = 1;
  }
  /** trios formés à la révélation : joués pendant le décompte plutôt qu'avant */
  gone = new Map<number, Ev[]>();
  /* ——— accueil, réglages de style, victoire ——— */
  private demo = 0;
  show(at: { x: number; y: number; w: number; h: number }, vals: (number | null)[], kind: 'pente' | 'rang') {
    const id = ++this.demo; this.cutAll(); this.mode = 'libre'; this.cells = []; this.discs = []; this.held = null; this.hops = []; this.dimT = 0; this.shape = { cols: 3, rows: 3 }; const n = vals.length, box = { ...at }; const ch = () => kind === 'pente' ? Math.min(box.h * .52, box.w * .42) : Math.min(box.h * .8, (box.w - 40) / n * 1.500); const put = (i: number): Anchor => () => { const u = n > 1 ? i / (n - 1) : .5, h = ch(), w = h * W / H; return kind === 'pente' ? [box.x + w * .62 + u * (box.w - w * 1.240), box.y + h * .6 + u * (box.h - h * 1.200), h / this.geo.ch] : [box.x + box.w / 2 + (i - (n - 1) / 2) * Math.min(w + 12, (box.w - w - 24) / Math.max(1, n - 1)), box.y + box.h / 2, h / this.geo.ch]; };
    this.free = vals.map((v, i) => { const s = new Spr(v, put(i)); s.f = v === null ? Math.PI : 0; s.r = kind === 'pente' ? .1 + Math.sin(i * 1.900) * .07 : 0; s.bob = this.level ? .6 : 0; s.lift = 8; return s; }); if (this.level) this.free.forEach((s, i) => { const r = s.r; s.oy = -this.h; void this.tw(.6, t => { s.oy = -this.h * (1 - eo(t)); s.r = r + (1 - eo(t)) * .8; }, i * .07).then(() => { sound.land(0, .3); }); }); this.touch(1);
    return { move: (b: typeof at) => { Object.assign(box, b); this.touch(); }, alive: () => id === this.demo, flip: async (set: (number | null)[]) => { if (id !== this.demo) return; await Promise.all(this.free.map(async (s, i) => { const v = set[i], r = s.r, down = v === null; if (!down && s.f < 1) { if (s.v === v) return; await this.tw(.55, t => { const a = Math.sin(Math.PI * t); s.z = a * 80; s.f = io(t) * Math.PI * 2; if (t > .5 && s.v !== v) s.v = v; s.b = a; s.r = r; }, i * .08); s.f = 0; s.b = s.z = 0; return; } if (!down) s.v = v; const f0 = s.f, f1 = down ? Math.PI : 0; await this.tw(.5, t => { const a = Math.sin(Math.PI * t); s.z = a * 70; s.f = f0 + (f1 - f0) * io(t); s.b = a * 1.200; }, i * .08); s.b = s.z = 0; })); } };
  }
  celebrate(kind: string) { if (this.level < 1) return; const w = this.w, h = this.h; if (kind === 'cascade') { for (let i = 0; i < (this.level > 2 ? 13 : 8); i++) this.hops.push({ v: 12 - (i * 15 / 12 | 0), x: w * (.2 + Math.random() * .6), y: h * .18, vx: (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 170), vy: -Math.random() * 300, r: 0, vr: (Math.random() - .5) * 1.500, tr: [], t: -i * .28 }); } else { const C = ['#ff7a59', '#ffd83f', '#4fd3a6', '#5cc4f2', '#9b86f5', '#f94f68']; for (let k = 0; k < 5; k++) void this.wait(k * .35).then(() => this.burst(w * (.15 + Math.random() * .7), kind === 'pluie' ? -20 : h * (.2 + Math.random() * .3), C, 60, kind === 'pluie' ? { sp: 260, s: 7, sh: 1, gy: 240, life: 3, dr: .8 } : { sp: 460, s: 5, sh: k % 3, gy: 260, life: 1.300, dr: 2 })); } this.touch(1); }
  calm() { this.hops = []; this.bits = []; this.touch(); }
  /** la carte en main suit le doigt */
  drag(x: number, y: number) { const s = this.held; if (!s || s.busy) return false; const a = s.at(), dx = x - a[0] - s.ox; s.ox = x - a[0]; s.oy = y - a[1] - 18; s.r = clamp(s.r * .8 + dx * .004, -.3, .3); s.b = clamp(dx * .02, -.6, .6); s.ba = 0; this.touch(); return true; }
  dropHome() { const s = this.held; if (!s) return; const x = s.ox, y = s.oy, r = s.r; void this.tw(.22, t => { s.ox = x * (1 - eo(t)); s.oy = y * (1 - eo(t)); s.r = r * (1 - eo(t)); s.b = 0; }); }
}
