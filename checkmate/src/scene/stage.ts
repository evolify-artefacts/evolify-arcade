/* CHECKMATE — la scène : plateau, pièces, caméra, gestes et mise en scène des coups. */
import * as T from 'three';
import { B, K, N, P, Q, R, type Move, type Side, castleSquares } from '../engine/chess.ts';
import { type Mat, type Skin, clockU, matter } from './matter.ts';
import { HEIGHT, shape } from './shapes.ts';
import { bevelBox } from './geo.ts';
import { Backdrop, particles } from './decors.ts';
import { type BoardDef, type DecorDef, type Fx as FxKind, type Snd, type FormId, type Matter, getBoard, getDecor, getMatter } from './themes.ts';
import { Fx } from './fx.ts';

/** le choix de style ; les champs facultatifs personnalisent un camp, une couleur ou un effet */
export interface Look { form: FormId; matter: string; board: string; decor: string; formB?: FormId; matterB?: string; tint?: Partial<Record<Tint, string>>; fx?: FxKind; size?: number }
export type Tint = 'w' | 'aw' | 'b' | 'ab' | 'l' | 'd' | 'f';
export interface Marks { sel?: number; last?: number[]; dots?: number[]; caps?: number[]; check?: number; hint?: number[]; hover?: number; hill?: number[] }
export type Shot = 'accueil' | 'jeu' | 'vitrine';
export interface Pc { g: T.Group; in: T.Group; sq: number; p: number; blob: T.Mesh; yaw: number; busy?: boolean; seed: number; up?: number }
export interface Cue { kind: 'pose' | 'prise' | 'saut' | 'glisse' | 'choc' | 'promo' | 'chute' | 'roque'; x: number; piece: number; /** camp de la pièce prise */ side?: number }
export const X = (s: number) => (s & 7) - 3.5, Z = (s: number) => 3.5 - (s >> 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, cl = (x: number) => Math.max(0, Math.min(1, x));
export const E = { io: (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out: (t: number) => 1 - (1 - t) ** 3, in3: (t: number) => t * t * t, soft: (t: number) => t * t * (3 - 2 * t), back: (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, lin: (t: number) => t };

/** moment du coup porté, selon la pièce qui prend */
const HIT: Record<number, number> = { [P]: .90, [N]: .95, [B]: .74, [R]: .84, [Q]: .66, [K]: .86 };

export class Stage {
  r: T.WebGLRenderer; scene = new T.Scene(); cam = new T.PerspectiveCamera(19, 1, 2, 120); back: Backdrop; fx: Fx;
  pcs: Pc[] = []; look!: Look; m!: Matter; bd!: BoardDef; dc!: DecorDef;
  level = 2; plat = false; flip = false; face = false; coords = true; shot: Shot = 'jeu'; ambient = true; onCue: (c: Cue) => void = () => { };
  private mats: Mat[][][] = []; private ink = matter({ k: 'mat', a: '#17141c', rough: .25 }); private wht = matter({ k: 'mat', a: '#ffffff', rough: .3 });
  private world = new T.Group(); private board = new T.Group(); private key = new T.DirectionalLight('#fff', 3); private hemi = new T.HemisphereLight('#fff', '#888', .25);
  private W = 1; private H = 1; private ins = { t: 0, r: 0, b: 0, l: 0 }; private gen = 0;
  private c = { el: .9, yaw: 0, lay: 0, home: 0, zoom: 1, ox: 0, oy: 0 }; private orbit = { yaw: 0, el: 0 }; private tw: { t0: number; d: number; f: (t: number) => void; r: () => void }[] = [];
  private dirty = 2; private last = 0; private raf = 0; private marks = new T.DataTexture(new Uint8Array(256), 8, 8); private mm: T.ShaderMaterial; private coord = new T.Mesh(new T.PlaneGeometry(8.84, 8.84)); private part: T.Points | null = null; private blobT = blob(); private shakeV = 0; private dpr = 1; private slow = 0; private dead = false;
  constructor(public cv: HTMLCanvasElement, thumb = false) {
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: thumb });
    this.r.toneMapping = T.NeutralToneMapping; this.r.autoClear = false; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    this.back = new Backdrop(this.r); this.scene.add(this.world, this.key, this.key.target, this.hemi); this.world.add(this.board);
    const k = this.key; k.castShadow = true; k.shadow.mapSize.set(1024, 1024); const s = k.shadow.camera; s.left = s.bottom = -6.2; s.right = s.top = 6.2; s.near = 1; s.far = 26; k.shadow.bias = -.0006; k.shadow.normalBias = .025; k.shadow.radius = 3;
    this.marks.magFilter = this.marks.minFilter = T.NearestFilter; this.mm = marksMat(this.marks);
    const mg = new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), mp = new T.Mesh(mg, this.mm); mp.position.y = .006; mp.renderOrder = 1; this.world.add(mp);
    /* les cases possibles restent visibles derrière les grandes pièces */ this.mo = new T.Mesh(mg, marksMat(this.marks, this.mm.uniforms)); this.mo.position.y = .008; this.mo.renderOrder = 7; this.mo.visible = false; this.world.add(this.mo);
    const ch = new T.ConeGeometry(.13, .22, 4).rotateX(Math.PI); this.tg = new T.InstancedMesh(ch, new T.MeshBasicMaterial({ color: '#ff2338', toneMapped: false, depthTest: false }), 32); this.th = new T.InstancedMesh(ch, new T.MeshBasicMaterial({ color: '#fff', toneMapped: false, depthTest: false }), 32); for (const [i, m] of [this.th, this.tg].entries()) { m.count = 0; m.frustumCulled = false; m.renderOrder = 8 + i; this.world.add(m); }
    this.lamp = new T.Mesh(new T.PlaneGeometry(8.84, .115).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffb02e', toneMapped: false, transparent: true })); this.lamp.position.y = .034; this.lamp.renderOrder = 1; this.lamp.visible = false; this.world.add(this.lamp);
    this.coord.rotation.x = -Math.PI / 2; this.coord.position.y = .030; this.world.add(this.coord);
    this.fx = new Fx(this.world); this.run = this.run.bind(this); this.raf = requestAnimationFrame(this.run);
    cv.addEventListener('webglcontextrestored', () => { this.r.shadowMap.needsUpdate = true; this.touch(8); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.touch(4); });
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.r.dispose(); }
  touch(n = 2) { this.dirty = Math.max(this.dirty, n); this.r.shadowMap.needsUpdate = true; }

  /* ——— apparence ——— */
  setLook(l: Look) {
    const o = this.look, k = (x: Look | undefined, ...f: (keyof Look)[]) => x && JSON.stringify(f.map(y => x[y])); this.look = { ...l }; const nt = k(o, 'tint') !== k(l, 'tint'), nm = !o || nt || k(o, 'matter', 'matterB') !== k(l, 'matter', 'matterB'), nf = !o || k(o, 'form', 'formB') !== k(l, 'form', 'formB'), nb = !o || nt || o.board !== l.board, nd = !o || o.decor !== l.decor, T0 = l.tint || {};
    if (nm) { const w = getMatter(l.matter), b = getMatter(l.matterB || l.matter); this.m = { ...w, w: dye(w.w, T0.w), aw: dye(w.aw, T0.aw), b: dye(b.b, T0.b), ab: dye(b.ab, T0.ab), spark: [T0.w || w.spark[0], T0.b || b.spark[1]] }; this.fxs = [w.fx, b.fx]; this.snds = [w.snd, b.snd]; this.mats = [[this.m.w, this.m.aw], [this.m.b, this.m.ab]].map(s => [0, 1, 2, 3].map(v => s.map(k => { const m = matter(k); m.u.uSeed.value.set(v * 3.7, v * 1.9, v * 5.3); return m; }))); this.fx.setMatter(this.m); }
    if (nd) { this.dc = getDecor(l.decor); this.back.set(this.dc.id); this.scene.environment = this.back.environment(this.dc.id); this.scene.environmentIntensity = this.dc.env * .62; this.key.color.set(this.dc.key); this.key.intensity = this.dc.keyI * .82; if (this.part) { this.world.remove(this.part); this.part = null; } if (this.dc.part) { this.part = particles(this.dc.part); this.world.add(this.part); } }
    if (nb) this.buildBoard(paint(getBoard(l.board), T0));
    if (o && (o.size || 1) !== (l.size || 1)) for (const p of this.pcs) if (!p.busy) this.rest(p);
    if (nm || nf) for (const p of this.pcs) this.dress(p);
    this.touch(3);
  }
  /** photo du plateau pour la liste des styles */
  photo() { this.frame(0, this.last || 1); const c = document.createElement('canvas'); c.width = 252; c.height = 189; const I = this.ins, k = this.cv.width / this.W, w = this.W - I.l - I.r, h = this.H - I.t - I.b, W = Math.min(w, h * 4 / 3), H = W * .75; c.getContext('2d')!.drawImage(this.cv, (I.l + (w - W) / 2) * k, (I.t + (h - H) / 2) * k, W * k, H * k, 0, 0, 252, 189); return c.toDataURL('image/webp', .8); }
  /** montre l'effet de prise sur une pièce, puis remet la position */
  async demo() { if (this.shot !== 'vitrine' || !this.level) return; const g = ++this.gen, B = new Int8Array(64); for (const p of this.pcs) if (p.sq >= 0) B[p.sq] = p.p; const v = this.pcs.filter(p => p.sq >= 0 && !p.busy && Math.abs(p.p) < 6).sort((a, b) => Math.hypot(X(a.sq), Z(a.sq)) - Math.hypot(X(b.sq), Z(b.sq)))[0]; if (!v) return; v.sq = -1; v.busy = true; await this.kill(v, new T.Vector2(.7, -.7), P); await this.wait(500); if (g === this.gen) this.setPosition(B); }
  private fxs: FxKind[] = ['projection', 'projection']; snds: Snd[] = ['bois', 'bois'];
  /** effet de prise : celui de la matière prise, sauf choix du joueur */ fxOf(side = 0) { return this.look?.fx || this.fxs[side]; }
  private dress(p: Pc) { p.in.clear(); const s = p.p > 0 ? 0 : 1, M = this.mats[s][p.seed & 3]; shape(p.p > 0 ? this.look.form : this.look.formB || this.look.form, Math.abs(p.p)).forEach((g, i) => { if (!g) return; const m = new T.Mesh(g, i === 0 ? M[0] : i === 1 ? M[1] : i === 2 ? this.ink : this.wht); m.castShadow = true; m.receiveShadow = true; p.in.add(m); }); }
  private buildBoard(d: BoardDef) {
    this.bd = d; const g = this.board; g.children.forEach(c => { const m = c as T.Mesh; m.geometry?.dispose(); (m.material as T.Material)?.dispose?.(); }); g.clear(); const D = new T.Object3D(), box = bevelBox(.982, .14, .982, .014, 2);
    [d.d, d.l].forEach((s, i) => { const im = new T.InstancedMesh(box, matter(s, { inst: true, lay: true }), 32); let n = 0; for (let q = 0; q < 64; q++) if ((((q & 7) + (q >> 3)) & 1) === i) { D.position.set(X(q), -.07, Z(q)); D.rotation.set(0, 0, 0); D.updateMatrix(); im.setMatrixAt(n++, D.matrix); } im.receiveShadow = true; im.frustumCulled = false; g.add(im); });
    const o = 4.42, r = .16, sh = new T.Shape(); sh.moveTo(-o + r, -o); sh.lineTo(o - r, -o); sh.quadraticCurveTo(o, -o, o, -o + r); sh.lineTo(o, o - r); sh.quadraticCurveTo(o, o, o - r, o); sh.lineTo(-o + r, o); sh.quadraticCurveTo(-o, o, -o, o - r); sh.lineTo(-o, -o + r); sh.quadraticCurveTo(-o, -o, -o + r, -o);
    const i = 4.03, ho = new T.Path(); ho.moveTo(-i, -i); ho.lineTo(-i, i); ho.lineTo(i, i); ho.lineTo(i, -i); ho.closePath(); sh.holes.push(ho);
    const fg = new T.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelSize: .022, bevelThickness: .022, bevelSegments: 3, curveSegments: 6 }); fg.rotateX(-Math.PI / 2); const fr = new T.Mesh(fg, matter(d.f, { lay: true })); fr.position.y = -.28; fr.receiveShadow = true; fr.castShadow = true; g.add(fr);
    const jo = new T.Mesh(new T.PlaneGeometry(8.1, 8.1).rotateX(-Math.PI / 2), d.line ? new T.MeshBasicMaterial({ color: d.line }) : matter({ ...d.f, coat: 0 })); jo.position.y = d.line ? -.010 : -.045; g.add(jo);
    const gm = new T.Mesh(new T.PlaneGeometry(13.6, 13.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.blobT, transparent: true, depthWrite: false, opacity: .62, color: '#000' })); gm.position.set(0, -.32, 0); gm.renderOrder = -1; g.add(gm);
    const u = this.mm.uniforms; u.cSel.value.set(d.sel); u.cLast.value.set(d.last); u.cDot.value.set(d.go || '#12d18e'); this.drawCoords();
  }
  private drawCoords() {
    const m = this.coord.material as T.MeshBasicMaterial, S = 1024, u = S / 8.84; if (!this.bd) return; this.coord.visible = this.coords; if (!this.coords) return;
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; x.fillStyle = this.bd.ink; x.font = `700 ${Math.round(u * .24)}px "Schibsted Grotesk",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const put = (t: string, wx: number, wz: number, up: boolean) => { x.save(); x.translate((wx + 4.42) * u, (wz + 4.42) * u); if (up) x.rotate(Math.PI); x.fillText(t, 0, u * .015); x.restore(); };
    for (let i = 0; i < 8; i++) { const f = 'abcdefgh'[i], k = String(i + 1); if (this.face) { put(f, i - 3.5, 4.215, false); put(f, i - 3.5, -4.215, true); put(k, -4.215, 3.5 - i, false); put(k, 4.215, 3.5 - i, true); } else { put(f, i - 3.5, this.flip ? -4.215 : 4.215, this.flip); put(k, this.flip ? 4.215 : -4.215, 3.5 - i, this.flip); } }
    m.map?.dispose(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; this.coord.material = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); m.dispose();
  }

  /* ——— position ——— */
  private make(p: number, sq: number): Pc {
    const g = new T.Group(), inn = new T.Group(), b = new T.Mesh(blobGeo, new T.MeshBasicMaterial({ map: this.blobT, transparent: true, depthWrite: false, color: '#000', opacity: .5 })); b.renderOrder = 2; b.position.y = .010; g.add(inn, b);
    const o: Pc = { g, in: inn, sq, p, blob: b, yaw: this.yawOf(p), seed: (sq * 5 + (sq >> 3) * 3) }; g.position.set(X(sq), 0, Z(sq)); this.dress(o); this.world.add(g); this.pcs.push(o); this.rest(o); return o;
  }
  private yawOf(p: number) { return this.face ? (p > 0 ? 0 : Math.PI) : this.flip ? Math.PI : 0; }
  /** pose de repos, selon la vue en relief ou à plat */
  private rest(o: Pc, lift = 0) { const l = this.c.lay; o.g.rotation.y = o.yaw; o.in.rotation.set(-Math.PI / 2 * l, 0, 0); const s = lerp(1.10, .605, l) * (this.look.size || 1) * (1 + lift * .18); o.in.scale.setScalar(s); o.in.position.set(0, lerp(lift, .235 + lift * .3, l), .465 * l); (o.blob.material as T.MeshBasicMaterial).opacity = .5 * (1 - l * .6) * (1 - cl(lift) * .5); o.blob.scale.setScalar((Math.abs(o.p) === P ? .86 : 1.04) * (1 + lift * .5)); }
  private drop(o: Pc) { this.world.remove(o.g); (o.blob.material as T.Material).dispose(); this.pcs = this.pcs.filter(x => x !== o); this.touch(); }
  at(s: number) { return this.pcs.find(p => p.sq === s); }
  setPosition(b: Int8Array) {
    this.gen++; this.fx.clear(); this.tw = this.tw.filter(t => { t.r(); return false; }); this.drag = null;
    /* on garde les pièces déjà en place, on complète le reste */
    const need: [number, number][] = [], keep = new Set<Pc>(); for (let s = 0; s < 64; s++) if (b[s]) { const h = this.pcs.find(p => p.sq === s && p.p === b[s] && !p.busy && !keep.has(p)); if (h) keep.add(h); else need.push([s, b[s]]); }
    for (const o of [...this.pcs]) if (!keep.has(o)) this.drop(o); for (const [s, p] of need) this.make(p, s);
    for (const o of this.pcs) { o.g.position.set(X(o.sq), 0, Z(o.sq)); o.g.visible = o.blob.visible = true; o.g.scale.setScalar(1); o.yaw = this.yawOf(o.p); this.rest(o); } this.touch(3);
  }
  /** mise en place animée : les pièces descendent en vague */
  async arrive() { if (!this.level) return; const g = this.gen; for (const o of this.pcs) o.in.position.y = 9; await Promise.all(this.pcs.map(o => { const d = Math.hypot(X(o.sq), Math.abs(Z(o.sq)) - 3.5) * 55; return this.tween(420 + d, t => { const q = cl((t * (420 + d) - d) / 420); this.rest(o, 0); o.in.position.y += (1 - E.out(q)) * 3.4; const k = q > .8 ? Math.sin((q - .8) * 5 * Math.PI) * .06 : 0; o.in.scale.y *= 1 - k; o.g.visible = q > 0; }); })); if (g === this.gen) this.onCue({ kind: 'pose', x: 0, piece: P }); }

  /* ——— animation ——— */
  tween(d: number, f: (t: number) => void, e: (t: number) => number = E.lin): Promise<void> { return new Promise(r => { if (d <= 0) { f(1); r(); return; } f(e(0)); this.tw.push({ t0: performance.now(), d, f: t => f(e(t)), r }); this.touch(); }); }
  wait(ms: number) { return this.tween(ms, () => { }); }
  /** cadence rapide : tout s'accélère */ rush = false; private k() { return [0, .72, 1, 1.25][this.level] * (this.rush ? .55 : 1); }

  async move(m: Move, after: Int8Array) {
    const g = ++this.gen, live = () => g === this.gen; const o = this.at(m.from); if (!o || !this.level) { this.setPosition(after); this.gen = g; this.onCue({ kind: m.capt ? 'prise' : m.promo ? 'promo' : 'pose', x: X(m.to) / 4, piece: Math.abs(m.piece) }); return; }
    const c = Math.sign(m.piece) as Side, a = Math.abs(m.piece);
    if (m.flag === 'oo' || m.flag === 'ooo') {
      const d = castleSquares(c, m.flag), rk = this.at(m.to)!; o.sq = d.king; rk.sq = d.rook; this.onCue({ kind: 'roque', x: X(d.king) / 4, piece: K });
      await Promise.all([this.travel(o, d.king, K, .9), this.wait(140 * this.k()).then(() => this.travel(rk, d.rook, N, .95))]); if (live()) this.settle(after); return;
    }
    const v = m.capt ? this.at(m.flag === 'ep' ? m.to - 8 * c : m.to) : undefined; if (v) { v.sq = -1; v.busy = true; } o.sq = m.to;
    const dir = new T.Vector2(X(m.to) - X(m.from), Z(m.to) - Z(m.from)).normalize(); let hit: Promise<void> | null = null;
    const strike = () => { if (hit || !v || !live()) return; this.onCue({ kind: 'prise', x: X(m.to) / 4, piece: a, side: c01(v.p) }); hit = this.kill(v, dir, a); };
    await this.travel(o, m.to, a, 1, t => { if (t > HIT[a]) strike(); }, !!v); strike(); if (hit) await hit; if (!live()) return;
    if (m.promo) await this.promote(o, m.promo * c); if (live()) this.settle(after);
  }
  private settle(after: Int8Array) { for (const o of this.pcs) if (!o.busy && o.sq >= 0) { o.g.position.set(X(o.sq), 0, Z(o.sq)); this.rest(o); } for (let s = 0; s < 64; s++) if ((this.at(s)?.p || 0) !== after[s]) { this.setPosition(after); break; } this.touch(); }

  /** le caractère de chaque pièce : élan, trajet, arrivée */
  private async travel(o: Pc, to: number, kind: number, sp = 1, on: (t: number) => void = () => { }, cap = false) {
    const x0 = o.g.position.x, z0 = o.g.position.z, x1 = X(to), z1 = Z(to), L = Math.hypot(x1 - x0, z1 - z0); if (L < .02) { this.rest(o); return; }
    const k = this.k() * sp, lv = this.level, big = lv > 1, flat = this.c.lay > .5, dx = (x1 - x0) / L, dz = (z1 - z0) / L, side = c01(o.p), y0 = Math.max(0, flat ? 0 : o.in.position.y), bk = .30 / L;
    const lean = (a: number, b = 0) => this.tilt(o, dx * a - dz * b, dz * a + dx * b), squash = (s: number) => { o.in.scale.x *= 1 + s * .55; o.in.scale.z *= 1 + s * .55; o.in.scale.y *= 1 - s; };
    const cue = (q: Cue['kind']) => this.onCue({ kind: q, x: x1 / 4, piece: kind }); o.busy = true; o.up = 0;
    const go = (t: number, e: number, w = 0) => { o.g.position.x = lerp(x0, x1, e) - dz * w; o.g.position.z = lerp(z0, z1, e) + dx * w; on(t); }, at = o.g.position;
    const line = !flat && lv && kind !== N && kind !== P && kind !== K ? this.fx.streak(x0, z0, this.bd.last) : null;
    if (flat) { await this.tween((210 + L * 42) * k, t => { const e = E.io(t); go(t, e); this.rest(o, Math.sin(Math.PI * t) * (kind === N ? 1.1 : .5)); }); cue('pose'); if (big) this.fx.shock(x1, z1, this.bd.last, .9); }
    else if (kind === N) {
      /* se ramasse, bondit en se cabrant, retombe de tout son poids */
      await this.tween(130 * k, t => { this.rest(o); o.in.position.y = y0 * (1 - t); squash(.20 * E.out(t)); lean(-.26 * E.out(t)); });
      cue('saut'); if (big) this.fx.dust(x0, z0, 10); const h = 1.35 + L * .16 + (cap ? .55 : 0), tw = dx > 0 ? -1 : 1;
      await this.tween((500 + L * 28) * k, t => { const e = lerp(t, E.soft(t), .6), j = 4 * t * (1 - t); go(t, e); this.rest(o); o.in.position.y = h * Math.pow(j, .86); squash(-.16 * Math.sin(Math.PI * t)); lean(lerp(-.62, .50, E.soft(t)) * Math.min(1, j * 2.2)); o.g.rotation.y = o.yaw + tw * .28 * Math.sin(Math.PI * t); this.air(o, j); if (lv > 2) this.fx.trail(at.x, o.in.position.y + .3, at.z, side); });
      cue('pose'); if (big) { this.fx.dust(x1, z1, cap ? 30 : 20, 1.35); this.fx.shock(x1, z1, this.bd.last, cap ? 2.1 : 1.45); this.shakeV = cap ? .13 : .07; }
      await this.tween(230 * k, t => { this.rest(o); squash(Math.sin(t * Math.PI * 1.5) * .26 * (1 - t)); });
    } else if (kind === R) {
      /* gronde sur place, charge, s'arrête net en basculant */
      const z = (cap ? .42 : .24) / L; cue('glisse');
      await this.tween(190 * k, t => { go(0, -z * E.out(t)); this.rest(o); o.in.position.y = y0 * (1 - t); o.in.position.x = Math.sin(t * 60) * .022; lean(-.13 * E.out(t)); if (big && t > .4) this.fx.puff(at.x, at.z, -dx, -dz); });
      await this.tween((250 + L * 50) * k, t => { go(t, lerp(-z, 1, Math.pow(t, cap ? 2.4 : 1.9))); this.rest(o); o.in.position.x = Math.sin(t * 70) * .014; lean(lerp(-.13, -.05, t)); line?.(at.x, at.z); if (big) this.fx.puff(at.x, at.z, -dx, -dz); });
      cue('choc'); if (big) { this.shakeV = cap ? .22 : .11; this.fx.dust(x1 + dx * .3, z1 + dz * .3, cap ? 32 : 22, 1.3); this.fx.shock(x1, z1, this.bd.last, cap ? 2.3 : 1.5); }
      await this.tween(330 * k, t => { this.rest(o); lean(.30 * Math.cos(t * Math.PI * 2) * (1 - t) ** 1.7); });
    } else if (kind === B) {
      /* file en virages penchés, comme un patineur */
      const am = Math.min(.34, L * .085); cue('glisse');
      if (cap) await this.tween(140 * k, t => { go(0, -bk * E.out(t)); this.rest(o); o.in.position.y = y0; lean(-.22 * E.out(t)); });
      await this.tween((360 + L * 68) * k * (cap ? .74 : 1), t => { const e = cap ? lerp(-bk, 1, E.soft(Math.pow(t, 1.5))) : E.io(t), w = cap ? 0 : Math.sin(e * Math.PI * 2) * am; go(t, e, w); this.rest(o); const u = Math.sin(Math.PI * t); o.in.position.y = .16 * u + y0 * (1 - cl(t * 4)); lean(.34 * u, cap ? 0 : -Math.cos(e * Math.PI * 2) * .30 * u); line?.(at.x, at.z); if (big) this.fx.trail(at.x, .12 + Math.random() * .8, at.z, side); });
      cue('pose'); if (big) this.fx.shock(x1, z1, this.bd.last, 1.1); await this.tween(210 * k, t => { this.rest(o); lean(-.16 * Math.sin(t * Math.PI * 2) * (1 - t)); });
    } else if (kind === Q) {
      /* s'élève, tournoie, se pose dans un halo */
      const sd = Math.min(.42, L * .09), q = Math.PI * 2 * (L > 3.2 ? 2 : 1), up = cap ? .85 : .52; cue('glisse');
      await this.tween((470 + L * 56) * k, t => { const e = E.io(t), u = Math.sin(Math.PI * t); go(t, e, u * sd); this.rest(o); o.g.rotation.y = o.yaw + q * E.io(t); o.in.position.y = up * Math.sin(Math.PI * Math.pow(t, .8)) + y0 * (1 - cl(t * 4)); lean(.16 * u); this.air(o, u * .5); line?.(at.x, at.z); if (big) { const a = t * 26; for (let i = 0; i < 2; i++) this.fx.trail(at.x + Math.cos(a + i * Math.PI) * .34, o.in.position.y + .2 + t * .5, at.z + Math.sin(a + i * Math.PI) * .34, side, .13); } });
      cue('pose'); if (big) { this.fx.shock(x1, z1, this.bd.last, 1.9); this.fx.burst(x1, .12, z1, side, lv > 2 ? 26 : 14, 1.7); this.shakeV = .045; } await this.tween(200 * k, t => { this.rest(o); squash(Math.sin(t * Math.PI) * .13); });
    } else if (kind === K) {
      /* deux pas lourds, l'un après l'autre */
      if (cap) await this.tween(170 * k, t => { this.rest(o); o.in.position.y = y0 + .22 * E.out(t); lean(-.20 * E.out(t)); }); const yy = cap ? y0 + .22 : y0; let n = 0;
      await this.tween((620 + L * 80) * k, t => { const s = t * 2, i = Math.min(1, s | 0), u = s - i; go(t, (i + E.soft(cl(u * 1.12))) / 2); this.rest(o); o.in.position.y = .26 * Math.sin(Math.PI * cl(u * 1.12)) + yy * (1 - cl(t * 3)); lean(.12 * Math.sin(Math.PI * u), (i ? -1 : 1) * .17 * Math.sin(Math.PI * cl(u * 1.12))); if (i > n) { n = i; cue('pose'); if (big) { this.fx.dust((x0 + x1) / 2, (z0 + z1) / 2, 10); this.shakeV = .04; } } });
      cue('choc'); if (big) { this.fx.shock(x1, z1, this.bd.last, cap ? 2.2 : 1.6); this.fx.dust(x1, z1, 18, 1.1); this.shakeV = cap ? .15 : .08; } await this.tween(170 * k, t => { this.rest(o); squash(Math.sin(t * Math.PI) * .11); });
    } else {
      /* sautille d'une case à l'autre, fonce quand il prend */
      if (cap) { await this.tween(170 * k, t => { go(0, -bk * E.out(t)); this.rest(o); o.in.position.y = y0 * (1 - t); squash(.12 * E.out(t)); lean(-.36 * E.out(t)); }); await this.tween(190 * k, t => { go(t, lerp(-bk, 1, E.in3(t))); this.rest(o); o.in.position.y = .30 * Math.sin(Math.PI * t); lean(lerp(-.36, .55, t)); }); cue('pose'); }
      else { const n = L > 1.6 && L < 2.1 ? 2 : 1; for (let i = 0; i < n; i++) { await this.tween((n > 1 ? 235 : 330) * k, t => { go(t, (i + E.soft(t)) / n); this.rest(o); const j = 4 * t * (1 - t); o.in.position.y = .46 * j + (i ? 0 : y0 * (1 - cl(t * 3))); squash(-.10 * j); lean(.20 * Math.sin(Math.PI * 2 * t)); this.air(o, j * .5); }); cue('pose'); if (big) this.fx.dust(lerp(x0, x1, (i + 1) / n), lerp(z0, z1, (i + 1) / n), 9); if (i < n - 1) await this.tween(60 * k, t => { this.rest(o); squash(.17 * Math.sin(t * Math.PI)); }); } }
      if (big && cap) this.shakeV = .07; await this.tween(170 * k, t => { this.rest(o); squash(Math.sin(t * Math.PI) * .17); if (cap) lean(.30 * (1 - t) * Math.cos(t * 7)); });
    }
    o.busy = false; this.rest(o); this.touch();
  }
  /** penche une pièce vers une direction du plateau, quelle que soit son orientation */
  private tilt(o: Pc, wx: number, wz: number) { const c = Math.cos(-o.yaw), s = Math.sin(-o.yaw), lx = wx * c + wz * s, lz = -wx * s + wz * c; o.in.rotation.z = -lx; o.in.rotation.x = lz - Math.PI / 2 * this.c.lay; }
  /** ombre d'une pièce en l'air */
  private air(o: Pc, j: number) { o.blob.scale.setScalar(1.04 + j * .5); (o.blob.material as T.MeshBasicMaterial).opacity = .5 - .32 * Math.min(1, j); }
  private own(o: Pc) { const s = o.p > 0 ? [this.m.w, this.m.aw] : [this.m.b, this.m.ab], l: Mat[] = []; for (const c of o.in.children as T.Mesh[]) { const i = this.mats.flat(1).findIndex(M => M[0] === c.material) >= 0 ? 0 : 1; const m = matter(i ? s[1] : s[0]); (m as Mat & { skin: unknown }).skin = i ? s[1] : s[0]; m.u.uEdge.value.set(this.m.spark[o.p > 0 ? 0 : 1]); c.material = m; l.push(m); } return l; }
  /** la prise : le geste vient de la pièce qui prend, la fin vient de la matière */
  private async kill(v: Pc, d: T.Vector2, by: number) {
    const lv = this.level, k = this.k(), x = v.g.position.x, z = v.g.position.z, h = HEIGHT[Math.abs(v.p)] * 1.1, flat = this.c.lay > .5, side = c01(v.p), f = this.fxOf(c01(v.p)), big = lv > 1, at = v.g.position, ms = this.own(v), end = () => { ms.forEach(m => m.dispose()); this.drop(v); };
    /* la matière cède : éclats, coulure, confettis, gouttes ou poussière de lumière */
    const burst = (px: number, py: number, pz: number, q = 1) => { if (!lv) return; const n = (lv > 2 ? 1.4 : lv > 1 ? 1 : .4) * q; if (f === 'eclats') this.fx.shards(px, pz, h, side, d, 38 * n | 0, .8, py); else if (f === 'pop') this.fx.burst(px, py + h * .4, pz, side, 46 * n | 0, 2.9, true); else if (f === 'eau') this.fx.splash(px, pz, side, 60 * n | 0); else if (f === 'fusion') { this.fx.burst(px, py + h * .3, pz, side, 40 * n | 0, 2.3); } else if (f === 'dissolution') this.fx.rise(px, pz, h, side, 54 * n | 0, py); else { this.fx.shards(px, pz, h * .6, side, d, 16 * n | 0, .7, py); this.fx.burst(px, py + h * .3, pz, side, 18 * n | 0, 2); } };
    const glow = (a: number) => { for (const m of ms) m.emissive.set(this.m.spark[1]).multiplyScalar(a); }, away = (t: number) => { for (const m of ms) m.u.uDis.value = cl(t); };
    if (flat) { burst(x, .1, z); await this.tween(280 * k, t => { this.rest(v); v.in.scale.multiplyScalar(1 + .35 * t); v.g.rotation.y = v.yaw + t * 1.2; away(t); }); end(); return; }
    const fling = async (sp: number, vy: number, turn: number, ms1: number, a: number) => { const ux = d.x * Math.cos(a) - d.y * Math.sin(a), uz = d.x * Math.sin(a) + d.y * Math.cos(a); v.blob.visible = false; await this.tween(ms1 * k, t => { const s = t * ms1 / 1000; at.set(x + ux * sp * s, 0, z + uz * sp * s); this.rest(v); v.in.position.y = Math.max(-1.5, vy * s - 6.4 * s * s); this.tilt(v, ux * turn * s, uz * turn * s); if (big) this.fx.trail(at.x, v.in.position.y + .4, at.z, side, .12); away((t - .72) / .28); }); };
    if (by === N) {
      /* piétinée : écrasée sous les sabots, puis la matière cède */
      if (big) this.shakeV = .15; await this.tween(110 * k, t => { this.rest(v); v.in.scale.multiply(new T.Vector3(1 + t * .75, 1 - t * .90, 1 + t * .75)); }); burst(x, 0, z, 1.15); await this.tween(240 * k, t => { this.rest(v); v.in.scale.multiply(new T.Vector3(1.75 + t * .3, .10, 1.75 + t * .3)); away(t); (v.blob.material as T.MeshBasicMaterial).opacity *= 1 - t; });
    } else if (by === B) {
      /* tranchée en biais : le haut glisse, le bas s'efface */
      const cut = h * .44, top: Pc = { ...v, g: v.g.clone(), in: null as unknown as T.Group }; top.in = top.g.children[0] as T.Group; const mt = ms.map(m => { const n = this.twin(m); n.u.uLow.value = cut; return n; }); (top.in.children as T.Mesh[]).forEach((c, i) => { c.material = mt[i]; }); this.world.add(top.g); top.g.children[1].visible = false; for (const m of ms) m.u.uTop.value = cut;
      this.fx.slash(x, h * .52, z, d, this.c.yaw); if (big) { this.shakeV = .06; this.fx.burst(x, cut, z, side, 22, 2.2); } const px = -d.y, pz = d.x;
      await this.tween(90 * k, () => { }); await this.tween(480 * k, t => { const s = E.in3(t) * .5 + t * .5; top.g.position.set(x + (px * .75 + d.x * .5) * s, 0, z + (pz * .75 + d.y * .5) * s); this.rest(top); top.in.position.y = .10 * Math.sin(Math.PI * Math.min(1, t * 2)) - h * .55 * t * t; this.tilt(top, (px * .9 + d.x * .5) * s * 1.5, (pz * .9 + d.y * .5) * s * 1.5); this.rest(v); this.tilt(v, -px * .22 * s, -pz * .22 * s); for (const m of [...ms, ...mt]) m.u.uDis.value = cl((t - .45) / .55); (v.blob.material as T.MeshBasicMaterial).opacity *= 1 - t; });
      burst(x + px * .5, 0, z + pz * .5, .5); mt.forEach(m => m.dispose()); this.world.remove(top.g);
    } else if (by === R) {
      /* percutée : projetée loin, au ras du plateau */
      if (big) this.shakeV = .22; burst(x, 0, z, .75); await fling(9.5, 2.7, 15, 620, (Math.random() - .5) * .35);
    } else if (by === Q) {
      /* aspirée dans un tourbillon au-dessus de la dame */
      v.blob.visible = false; await this.tween(560 * k, t => { const e = E.in3(t), a = t * t * 16, r = .42 * Math.sin(Math.PI * Math.min(1, t * 1.2)); at.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); this.rest(v); v.in.position.y = 1.75 * E.out(t); v.g.rotation.y = v.yaw + a; v.in.scale.multiplyScalar(1 - .92 * e); glow(.5 * t); if (big) for (let i = 0; i < 2; i++) this.fx.trail(x + Math.cos(a + i * 3.1) * .5 * (1 - t * .6), .2 + t * 1.8, z + Math.sin(a + i * 3.1) * .5 * (1 - t * .6), side, .14); }); burst(x, 1.7, z, .8);
    } else if (by === K) {
      /* renversée d'un coup d'épaule, elle s'abat puis s'efface */
      await this.tween(440 * k, t => { const e = t < .72 ? E.in3(t / .72) : 1 - .10 * Math.sin((t - .72) / .28 * Math.PI); at.set(x + d.x * .62 * E.out(t), 0, z + d.y * .62 * E.out(t)); this.rest(v); v.in.position.y = .24 * Math.min(1, e); this.tilt(v, d.x * 1.5 * e, d.y * 1.5 * e); }); if (big) this.shakeV = Math.max(this.shakeV, .08); burst(at.x + d.x * .4, 0, at.z + d.y * .4, .7); await this.tween(300 * k, t => { away(t); (v.blob.material as T.MeshBasicMaterial).opacity *= 1 - t; });
    } else { /* pion : bousculée, elle s'envole en tournant */ if (big) { this.fx.burst(x, .5, z, side, 14, 2); } await fling(3.9, 4.6, 9.5, 760, (Math.random() - .5) * .9); burst(at.x, Math.max(0, v.in.position.y), at.z, .5); }
    end();
  }
  private twin(m: Mat) { const s = (m as Mat & { skin: Parameters<typeof matter>[0] }).skin, n = matter(s); n.u.uSeed.value.copy(m.u.uSeed.value); n.u.uEdge.value.copy(m.u.uEdge.value); return n; }
  private async promote(o: Pc, np: number) {
    const lv = this.level, k = this.k(), g = this.gen, x = o.g.position.x, z = o.g.position.z, side = c01(o.p); this.onCue({ kind: 'promo', x: x / 4, piece: Math.abs(np) }); const up = lv > 1 ? .75 : .1; o.busy = true;
    let ms = this.own(o); if (lv > 1) this.fx.column(x, z, side, lv > 2 ? 90 : 45);
    await this.tween(520 * k, t => { this.rest(o); o.in.position.y += up * E.out(t); o.g.rotation.y = o.yaw + E.in3(t) * Math.PI * (lv > 1 ? 4 : 0); for (const m of ms) m.u.uDis.value = cl((t - .35) / .65); }); ms.forEach(m => m.dispose()); if (g !== this.gen) return;
    o.p = np; this.dress(o); ms = this.own(o); if (lv > 1) this.fx.ring(x, z, side);
    await this.tween(620 * k, t => { this.rest(o); const e = E.back(t); o.in.position.y += up * (1 - e); o.in.scale.multiplyScalar(.8 + .2 * e); o.g.rotation.y = o.yaw + (1 - E.out(t)) * Math.PI * (lv > 1 ? 3 : 0); for (const m of ms) m.u.uDis.value = 1 - cl(t * 1.25); });
    this.dress(o); ms.forEach(m => m.dispose()); o.busy = false; if (lv > 2) this.shakeV = .06; this.onCue({ kind: 'pose', x: x / 4, piece: Q });
  }
  /** le roi maté se couche */
  async topple(sq: number) { const o = this.at(sq); if (!o) return; const g = this.gen, k = Math.max(.6, this.k()), a = this.flip ? -1 : 1; if (!this.level) { o.in.rotation.z = -1.52; o.in.position.y = .2; this.touch(); return; } if (this.c.lay > .5) { await this.tween(700 * k, t => { this.rest(o); o.g.rotation.y = o.yaw - 1.35 * E.back(t); }); return; }
    await this.tween(420 * k, t => { this.rest(o); o.in.rotation.z = .09 * Math.sin(t * Math.PI * 3) * t; });
    await this.tween(980 * k, t => { if (g !== this.gen) return; this.rest(o); const e = t < .55 ? E.in3(t / .55) : 1 - .14 * Math.abs(Math.sin((t - .55) / .45 * Math.PI * 2)) * (1 - (t - .55) / .45); o.in.rotation.z = -1.5 * a * e; o.in.position.set(.12 * a * e, .30 * Math.sin(Math.min(1, e) * Math.PI / 2) * .85, 0); if (t > .54 && !(o as { f?: boolean }).f) { (o as { f?: boolean }).f = true; this.onCue({ kind: 'chute', x: X(sq) / 4, piece: K }); if (this.level > 1) { this.shakeV = .09; this.fx.dust(X(sq) + .6 * a, Z(sq), 18); } } });
  }
  /** le roi en échec tressaille */
  shiver(sq: number) { const o = this.at(sq); if (!o || !this.level || o.busy) return; void this.tween(420, t => { if (o.busy) return; this.rest(o); o.in.rotation.z = Math.sin(t * Math.PI * 6) * .07 * (1 - t); }); }
  celebrate(side: Side, style: string) { if (!this.level || style === 'sobre') return; const n = this.level > 2 ? 3 : 2; for (let i = 0; i < n; i++) void this.wait(i * 420).then(() => this.fx.party(style, c01(side))); }

  /* ——— repères ——— */
  setMarks(m: Marks) {
    const d = this.marks.image.data as Uint8Array; d.fill(0); const put = (s: number | undefined, ch: number, v: number) => { if (s !== undefined && s >= 0) d[s * 4 + ch] = v; };
    m.last?.forEach(s => put(s, 0, 2)); m.hint?.forEach(s => put(s, 0, 4)); put(m.sel, 0, 1); put(m.check, 0, 3); m.dots?.forEach(s => put(s, 1, 1)); m.caps?.forEach(s => put(s, 1, 2)); put(m.hover, 2, 1); m.hill?.forEach(s => put(s, 3, 1)); this.marks.needsUpdate = true; const sig = [m.sel, m.dots, m.caps].join(); if (sig !== this.sig) { this.sig = sig; const u = this.mm.uniforms.uP; if (this.level) { u.value = 0; void this.tween(190, t => { u.value = t; }, E.out); } else u.value = 1; } this.pulse = m.check !== undefined; this.sel = m.sel ?? -1; this.caps = m.caps || []; this.mo.visible = !!(m.dots?.length || m.caps?.length); this.touch();
  }
  private sig = ''; private pulse = false; private shook = false; private mo: T.Mesh; private tg: T.InstancedMesh; private th: T.InstancedMesh; private lamp: T.Mesh; private sel = -1; private caps: number[] = []; private lampZ = 0;
  /** camp au trait : le bord du plateau s'allume de son côté ; 0 = éteint */ turn: Side | 0 = 0;

  /* ——— caméra ——— */
  setInsets(t: number, r: number, b: number, l: number) { const i = this.ins; if (i.t === t && i.r === r && i.b === b && i.l === l) return; this.ins = { t, r, b, l }; this.touch(30); }
  setView(o: { plat?: boolean; flip?: boolean; face?: boolean; coords?: boolean; shot?: Shot }) {
    const turn = o.flip !== undefined && o.flip !== this.flip, ch = turn || (o.face !== undefined && o.face !== this.face) || (o.coords !== undefined && o.coords !== this.coords); if (o.shot && o.shot !== this.shot) this.orbit = { yaw: 0, el: 0 }; Object.assign(this, o);
    if (ch) { this.drawCoords(); for (const p of this.pcs) { const a = p.yaw, b = this.yawOf(p.p); if (a === b) continue; void this.tween(this.level ? 620 : 0, t => { p.yaw = lerp(a, b, t); if (!p.busy) p.g.rotation.y = p.yaw; }, E.io); } } this.touch(60);
  }
  nudge(dx: number, dy: number) { const o = this.orbit; o.yaw = Math.max(-1.1, Math.min(1.1, o.yaw - dx * .005)); o.el = Math.max(-.62, Math.min(.42, o.el + dy * .004)); this.touch(40); }
  recenter() { this.orbit = { yaw: 0, el: 0 }; this.touch(60); }
  size(w: number, h: number) { if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.dpr = Math.min(window.devicePixelRatio || 1, 2); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; if (this.part) (this.part.material as T.ShaderMaterial).uniforms.uPx.value = this.dpr; this.snap = true; this.touch(4); }
  /** vrai quand une page opaque couvre la scène : rien n'est calculé */
  hold = false; private snap = true; private yawT = 0;
  private camera(dt: number, now: number) {
    const c = this.c, land = this.W - this.ins.l - this.ins.r > (this.H - this.ins.t - this.ins.b) * 1.05, home = this.shot === 'accueil' ? 1 : 0;
    const goal = this.flip && !home ? Math.PI : 0; this.yawT = goal + this.orbit.yaw + (home ? .62 + (this.ambient && this.level ? Math.sin(now * .00011) * .30 : 0) : this.shot === 'vitrine' && this.ambient && this.level ? Math.sin(now * .00025) * .28 : 0);
    const el = home ? .235 : this.plat && this.shot === 'jeu' ? 1.565 : (this.shot === 'vitrine' ? .74 : land ? .86 : 1.03) + this.orbit.el, k = this.snap ? 1 : 1 - Math.exp(-dt * 6.2); const lay = this.plat && !home ? 1 : 0;
    const mv = Math.abs(c.el - el) + Math.abs(c.yaw - this.yawT) + Math.abs(c.lay - lay) + Math.abs(c.home - home); c.el = lerp(c.el, el, k); c.yaw = lerp(c.yaw, this.yawT, k); c.home = lerp(c.home, home, k); const l0 = c.lay; c.lay = Math.abs(c.lay - lay) < .002 ? lay : lerp(c.lay, lay, k); if (l0 !== c.lay) for (const p of this.pcs) if (!p.busy) this.rest(p);
    this.snap = false; const cam = this.cam, W = this.W, H = this.H, dir = new T.Vector3(Math.sin(c.yaw) * Math.cos(c.el), Math.sin(c.el), Math.cos(c.yaw) * Math.cos(c.el)), I = this.ins, rw = Math.max(80, W - I.l - I.r), rh = Math.max(80, H - I.t - I.b), up = c.el > 1.5 ? new T.Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)) : new T.Vector3(0, 1, 0);
    cam.clearViewOffset(); cam.up.copy(up); const n = Math.cos(c.yaw) >= 0 ? 1 : -1, sq = Math.abs(Math.sin(c.yaw * 2)), e = 4.47 - sq * .55, pts = [[-e, -.1, e], [e, -.1, e], [-e, 0, -e], [e, 0, -e], [-3.3, lerp(1.0, 0, c.lay), -3.5 * n], [3.3, lerp(1.0, 0, c.lay), -3.5 * n]]; const v = new T.Vector3();
    const box = (D: number) => { cam.position.copy(dir).multiplyScalar(D); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { v.set(p[0], p[1], p[2]).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return [x0, x1, y0, y1]; };
    let lo = 12, hi = 120, b = [0, 0, 0, 0]; for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2; b = box(m); if ((b[1] - b[0]) * W / 2 > rw || (b[3] - b[2]) * H / 2 > rh) lo = m; else hi = m; }
    b = box(hi); let ox = (b[0] + b[1]) / 2 * W / 2 - (I.l - I.r) / 2, oy = -(b[2] + b[3]) / 2 * H / 2 - (I.t - I.b) / 2;
    if (c.home > .001) { const h = c.home, D = lerp(hi, Math.max(13, 9.2 / Math.min(1.25, cam.aspect) + 4.4), h), tx = new T.Vector3(.3 * h, .55 * h, 1.0 * h); cam.position.copy(dir).multiplyScalar(D).add(tx); cam.lookAt(tx); ox *= 1 - h; oy = lerp(oy, -(I.t - I.b) / 2, h); }
    if (this.shakeV > .001) { cam.position.y += Math.sin(now * .09) * this.shakeV; cam.position.x += Math.cos(now * .075) * this.shakeV * .5; this.shakeV *= Math.exp(-dt * 11); this.touch(); }
    cam.setViewOffset(W, H, ox, oy, W, H); cam.updateMatrixWorld();
    const L = this.dc.dir, cy = Math.cos(c.yaw * .85), sy = Math.sin(c.yaw * .85); this.key.position.set(L[0] * cy + L[2] * sy, L[1], L[2] * cy - L[0] * sy).setLength(13);
    const u = this.back.u, asp = W / H, hz = lerp(lerp(.66, .86, c.lay), .02 + (I.b - I.t) / H * .55, c.home); u.uFov.value.set(.85 * Math.max(asp, .46), .85); u.uPitch.value = Math.atan(hz * .85) + (this.orbit.el * -.25); u.uYaw.value = c.yaw * .4 - .25 * c.home; u.uVig.value = .22; if (mv > .0015) this.touch();
  }
  /** vrai pendant que le plateau pivote : un toucher viserait la mauvaise case */
  get turning() { return Math.abs(this.c.yaw - this.yawT) > .15 || (this.flip ? this.yawT < 1.5 : this.yawT > 1.7); }
  project(sq: number) { const v = new T.Vector3(X(sq), 0, Z(sq)).project(this.cam); return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H }; }

  /* ——— toucher ——— */
  private ray(px: number, py: number) { const v = new T.Vector2(px / this.W * 2 - 1, 1 - py / this.H * 2), r = new T.Raycaster(); r.setFromCamera(v, this.cam); return r.ray; }
  ground(px: number, py: number, y = 0) { const r = this.ray(px, py), t = (y - r.origin.y) / r.direction.y; return t > 0 ? r.origin.clone().addScaledVector(r.direction, t) : null; }
  squareAt(px: number, py: number) { const p = this.ground(px, py); if (!p) return -1; const f = Math.floor(p.x + 4), k = Math.floor(4 - p.z); return f < 0 || f > 7 || k < 0 || k > 7 ? -1 : k * 8 + f; }
  /** pièce sous le doigt (en tenant compte de sa hauteur), puis case */
  pick(px: number, py: number): { piece: number; square: number; near: boolean } {
    const square = this.squareAt(px, py); if (this.c.lay > .5) return { piece: this.at(square) ? square : -1, square, near: false };
    /* la tête d'une pièce de devant recouvre l'avant de la case suivante : on ne la choisit que si le doigt est sur cet avant */
    let near = true; if (square >= 0) { const q = this.ground(px, py)!, c = this.cam.position, l = Math.hypot(c.x, c.z) || 1; near = ((q.x - X(square)) * c.x + (q.z - Z(square)) * c.z) / l > .2; if (!near && this.at(square)) return { piece: square, square, near }; }
    const r = this.ray(px, py), a = new T.Vector3(), b = new T.Vector3(); let best = -1, bd = 1e9;
    for (const o of this.pcs) { if (o.sq < 0) continue; const h = HEIGHT[Math.abs(o.p)]; a.set(o.g.position.x, .12, o.g.position.z); b.set(o.g.position.x, h - .1, o.g.position.z); const on = new T.Vector3(), d = Math.sqrt(r.distanceSqToSegment(a, b, on)); if (d < .27) { const z = on.distanceTo(r.origin); if (z < bd) { bd = z; best = o.sq; } } } return { piece: best, square, near };
  }
  private drag: { o: Pc; x: number; z: number; lift: number; vx: number; vz: number } | null = null;
  dragStart(sq: number) { const o = this.at(sq); if (!o || o.busy) return false; this.drag = { o, x: o.g.position.x, z: o.g.position.z, lift: 0, vx: 0, vz: 0 }; o.busy = true; this.touch(); return true; }
  dragTo(px: number, py: number) { const d = this.drag; if (!d) return; const p = this.ground(px, py, .1); if (p) { d.x = Math.max(-4.6, Math.min(4.6, p.x)); d.z = Math.max(-4.6, Math.min(4.6, p.z)); } this.touch(); }
  /** relâche ; sur une case valable la pièce s'y pose, sinon elle revient */
  async dragEnd(to: number) { const d = this.drag; if (!d) return; this.drag = null; const o = d.o, x0 = o.g.position.x, z0 = o.g.position.z, l = d.lift, s = to >= 0 ? to : o.sq; await this.tween(this.level ? (to >= 0 ? 90 : 210) : 0, t => { o.g.position.x = lerp(x0, X(s), t); o.g.position.z = lerp(z0, Z(s), t); this.rest(o, l * (1 - t)); }, E.out); o.busy = false; }
  /** la pièce a déjà été posée à la main : on ne rejoue que la prise, la promotion et le roque */
  async dropMove(m: Move, after: Int8Array) {
    const g = ++this.gen, a = Math.abs(m.piece), c = Math.sign(m.piece) as Side; let kd: Promise<void> | null = null; const o = this.drag?.o || this.at(m.from); if (!o) return this.setPosition(after); const castle = m.flag === 'oo' || m.flag === 'ooo', dest = castle ? castleSquares(c, m.flag).king : m.to, v = m.capt ? this.at(m.flag === 'ep' ? m.to - 8 * c : m.to) : undefined; const dir = new T.Vector2(X(m.to) - X(m.from), Z(m.to) - Z(m.from)).normalize();
    if (v) { v.sq = -1; v.busy = true; this.onCue({ kind: 'prise', x: X(m.to) / 4, piece: a, side: c01(v.p) }); kd = this.kill(v, dir, a); } else this.onCue({ kind: castle ? 'roque' : 'pose', x: X(dest) / 4, piece: Math.abs(m.piece) }); let rk: Pc | undefined; if (castle) { rk = this.at(m.to); if (rk) rk.sq = castleSquares(c, m.flag).rook; } o.sq = dest;
    await Promise.all([this.dragEnd(dest), rk ? this.travel(rk, rk.sq, N, .9) : null]); if (this.level > 1) { this.fx.shock(X(dest), Z(dest), this.bd.last, v ? 1.9 : 1.25); this.fx.dust(X(dest), Z(dest), v ? 20 : 9); if (v) this.shakeV = Math.max(this.shakeV, .10); } if (kd) await kd; if (g === this.gen && m.promo) await this.promote(o, m.promo * c); if (g === this.gen) this.settle(after);
  }

  /* ——— boucle ——— */
  private run(now: number) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.run); if (this.hold) { for (const t of this.tw) t.t0 += now - this.last; this.last = now; return; } const dt = Math.min(.05, (now - this.last) / 1000), alive = this.tw.length > 0 || this.fx.active || !!this.drag, amb = this.ambient && this.level > 0 && !document.hidden && (!!this.part || this.shot !== 'jeu' || this.pulse || this.sel >= 0 || this.dc?.live || [this.look?.matter, this.look?.matterB].some(x => x === 'givre' || x === 'cosmos' || x === 'eau') ||  this.look?.board === 'lagon' || this.look?.decor === 'orbite');
    if (!this.look || document.hidden) return; if (!alive && !this.dirty && (!amb || now - this.last < 30)) return; this.frame(dt, now); if (alive) this.watch(dt);
  }
  /* si l'appareil peine, on baisse un peu la définition plutôt que la fluidité */
  private watch(dt: number) { this.slow = dt > .030 ? this.slow + 1 : Math.max(0, this.slow - .5); if (this.slow > 28 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .35); this.r.setPixelRatio(this.dpr); this.r.setSize(this.W, this.H, false); this.slow = 0; } }
  frame(dt: number, now: number) {
    this.last = now; if (this.dirty > 0) this.dirty--; clockU.value = (now / 1000) % 3600; this.back.u.uAmb.value = this.level ? 1 : 0;
    const t = performance.now(); for (const w of [...this.tw]) { const q = cl((t - w.t0) / w.d); w.f(q); if (q >= 1) { this.tw = this.tw.filter(x => x !== w); w.r(); } }
    /* la pièce choisie se soulève et flotte, les pièces menacées tremblent */
    const s0 = Math.sin(now * .005); for (const o of this.pcs) { if (o.busy) continue; const w = o.sq === this.sel ? .30 : 0, c = o.up || 0; if (w || c) { o.up = this.level ? lerp(c, w, 1 - Math.exp(-dt * 16)) : w; if (!w && o.up < .004) o.up = 0; this.rest(o, o.up + (w && this.level ? s0 * .035 : 0)); this.touch(); } else if (this.level && this.c.lay < .5 && this.caps.includes(o.sq)) { this.rest(o); o.in.rotation.z = Math.sin(now * .024 + o.sq) * .045; this.shook = true; } else if (this.shook) this.rest(o); } if (!this.caps.length) this.shook = false;
    let n = 0; if (this.c.lay < .5) for (const o of this.pcs) if (this.caps.includes(o.sq) && !o.busy) { for (const [i, m] of [this.th, this.tg].entries()) { O3.position.set(X(o.sq), HEIGHT[Math.abs(o.p)] * 1.1 + .24 + (this.level ? Math.abs(s0) * .10 : 0), Z(o.sq)); O3.rotation.set(0, now * .002 * +(this.level > 0), 0); O3.scale.setScalar(i ? 1 : 1.42); O3.updateMatrix(); m.setMatrixAt(n, O3.matrix); } n++; } this.tg.count = this.th.count = n; if (n) this.tg.instanceMatrix.needsUpdate = this.th.instanceMatrix.needsUpdate = true;
    { const lm = this.lamp.material as T.MeshBasicMaterial; this.lamp.visible = this.turn !== 0; if (this.turn) { const g = this.turn * 4.36; if (this.lampZ !== g) { this.lampZ = g; lm.opacity = this.level ? 0 : 1; } this.lamp.position.z = g; if (lm.opacity < 1) { lm.opacity = Math.min(1, lm.opacity + dt * 3); this.touch(); } } }
    if (this.drag) { const d = this.drag, o = d.o, k = 1 - Math.exp(-dt * 26), x = lerp(o.g.position.x, d.x, k), z = lerp(o.g.position.z, d.z, k); d.vx = lerp(d.vx, (x - o.g.position.x) / Math.max(dt, .008), .25); d.vz = lerp(d.vz, (z - o.g.position.z) / Math.max(dt, .008), .25); o.g.position.x = x; o.g.position.z = z; d.lift = lerp(d.lift, .42, k * .6); this.rest(o, d.lift); if (this.c.lay < .5 && this.level) { const s = o.yaw > 1.5 ? -1 : 1; o.in.rotation.z = Math.max(-.4, Math.min(.4, -d.vx * .035 * s)); o.in.rotation.x = Math.max(-.4, Math.min(.4, d.vz * .035 * s)); } }
    if (this.tw.length || this.drag || this.fx.active) this.r.shadowMap.needsUpdate = true; this.fx.step(dt); this.camera(dt, now); if (this.part) this.part.visible = this.ambient && this.level > 0;
    this.r.clear(); this.back.render(this.dc.live, this.W, this.H, this.dpr); this.r.clearDepth(); this.r.render(this.scene, this.cam);
  }
}
const O3 = new T.Object3D();
/** teint une matière en gardant ses veines, son grain ou sa lueur */
const dye = (s: Skin, c?: string): Skin => { if (!c) return s; const a = new T.Color(c), h = { h: 0, s: 0, l: 0 }; a.getHSL(h); const b = s.b ? new T.Color().setHSL(h.h, h.s, Math.max(.04, Math.min(.96, h.l + (h.l > .5 ? -.16 : .14)))) : a; return { ...s, a: c, b: '#' + b.getHexString(), ...(s.g && s.g !== '#000000' ? { g: c } : {}) }; };
const lum = (c: string) => { const x = new T.Color(c); return .2126 * x.r + .7152 * x.g + .0722 * x.b; };
/** plateau repeint : les lettres du bord et la couleur des coups possibles suivent pour rester lisibles */
function paint(d: BoardDef, t: Partial<Record<Tint, string>>): BoardDef { if (!t.l && !t.d && !t.f) return d; const green = [t.l, t.d].some(c => { if (!c) return false; const h = { h: 0, s: 0, l: 0 }; new T.Color(c).getHSL(h); return h.s > .2 && h.h > .25 && h.h < .5; }); return { ...d, l: dye(d.l, t.l), d: dye(d.d, t.d), f: dye(d.f, t.f), ink: t.f ? lum(t.f) > .3 ? '#1d1830' : '#fff4e2' : d.ink, go: green ? '#2f8dff' : d.go }; }
const c01 = (p: number) => p > 0 ? 0 : 1;
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function blob() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 12, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
/* repères du plateau : 1 choisie · 2 dernier coup · 3 échec · 4 conseil ; pastille ou anneau */
function marksMat(t: T.Texture, share?: Record<string, T.IUniform>) {
  const over = !!share; return new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !over, polygonOffset: true, polygonOffsetFactor: -2, defines: over ? { OVER: 1 } : {}, uniforms: share || { m: { value: t }, uT: clockU, uP: { value: 1 }, cSel: { value: new T.Color() }, cLast: { value: new T.Color() }, cDot: { value: new T.Color() } }, vertexShader: 'varying vec2 q;void main(){q=uv*8.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D m;uniform float uT,uP;uniform vec3 cSel,cLast,cDot;varying vec2 q;
void put(inout vec3 c,inout float a,vec3 n,float k){c=mix(c,n,k);a=max(a,k);}
void main(){vec4 k=floor(texture2D(m,(floor(q)+.5)/8.)*255.+.5);vec2 f=fract(q)-.5;float e=max(abs(f.x),abs(f.y)),mi=min(abs(f.x),abs(f.y)),r=length(f),w=fwidth(q.x)*1.1+.002;float in1=1.-smoothstep(.49-w,.49,e);vec3 c=vec3(0.),W=vec3(1.),RO=vec3(1.,.017,.04);float a=0.;
#ifndef OVER
if(k.a==1.){float o=smoothstep(.40-w,.40,e)*in1;c=vec3(1.,.62,.05);a=.30*in1;put(c,a,vec3(1.,.72,.12),o);}
#endif
float br=.5+.5*sin(uT*4.);
#ifndef OVER
if(k.r==2.){c=cLast;a=.60*in1;}if(k.r==4.){c=vec3(.25,.75,.45);a=.75*in1;}
if(k.r==1.){c=cDot;a=.78*in1;put(c,a,W,smoothstep(.435-w,.435,e)*in1);}
if(k.r==3.){float p=.75+.25*sin(uT*5.);c=RO;a=(.55+.45*smoothstep(.62,.0,r))*p*in1;put(c,a,W,smoothstep(.45-w,.45,e)*in1*p);}
if(k.g==1.){put(c,a,cDot,.74*in1*uP);}
if(k.g==2.){put(c,a,RO,.72*in1*uP);}
if(k.b==1.){put(c,a,k.g==2.?RO:cDot,.85*in1);put(c,a,W,smoothstep(.42-w,.42,e)*in1);}
#endif
float K=1.;
#ifdef OVER
K=.42;
#endif
if(k.g==1.){float R=(.215+.02*br)*uP;put(c,a,W,(1.-smoothstep(R+.045-w,R+.045+w,r))*K);put(c,a,cDot*.30,(1.-smoothstep(R-w,R+w,r))*K);}
if(k.g==2.){float g=(.02+.02*br);float o=smoothstep(.395-g-w,.395-g,e)*(1.-smoothstep(.485-g,.485-g+w,e))*smoothstep(.16-w,.16,mi)*uP;put(c,a,W,o*K);}
if(a<.01)discard;gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}` });
}
