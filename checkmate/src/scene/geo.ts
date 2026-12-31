/* CHECKMATE — petit atelier de modelage : tournage, assemblage et sculpture par champ de distance. */
import * as T from 'three';
export type V2 = [number, number];
export const MAIN = 0, ACC = 1, DARK = 2, WHITE = 3;

export const quad = (a: V2, b: V2, c: V2, n = 8): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
export const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10, ry = r): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [Math.max(0, cx + Math.cos(a) * r), cy + Math.sin(a) * ry]; });

interface Slot { p: number[]; n: number[]; i: number[] }
export class Geo {
  s: Slot[] = [0, 1, 2, 3].map(() => ({ p: [], n: [], i: [] }));
  m = new T.Matrix4();
  private put(k: number, p: number[], n: number[], i: number[], m?: T.Matrix4) {
    const s = this.s[k], o = s.p.length / 3, v = new T.Vector3(), nm = m && new T.Matrix3().getNormalMatrix(m), inv = !!m && m.determinant() < 0;
    for (let j = 0; j < p.length; j += 3) { v.set(p[j], p[j + 1], p[j + 2]); if (m) v.applyMatrix4(m); s.p.push(v.x, v.y, v.z); v.set(n[j], n[j + 1], n[j + 2]); if (nm) v.applyMatrix3(nm).normalize(); s.n.push(v.x, v.y, v.z); }
    for (let j = 0; j < i.length; j += 3) inv ? s.i.push(o + i[j], o + i[j + 2], o + i[j + 1]) : s.i.push(o + i[j], o + i[j + 1], o + i[j + 2]);
  }
  /** tournage : profil (rayon, hauteur) de bas en haut, arêtes vives gardées au-delà de 38° */
  lathe(k: number, pts: V2[], o: { seg?: number; flat?: boolean; m?: T.Matrix4; phase?: number } = {}) {
    const seg = o.seg || 40, ph = o.phase ?? (o.flat ? Math.PI / seg : 0), P = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1e-5), p: number[] = [], n: number[] = [], id: number[] = [];
    const nor = P.slice(1).map((q, i) => { const dx = q[0] - P[i][0], dy = q[1] - P[i][1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; });
    for (let i = 0; i < nor.length; i++) {
      const sm = (a: number[], b?: number[]) => b && !o.flat && a[0] * b[0] + a[1] * b[1] > .788 ? [a[0] + b[0], a[1] + b[1]] : a, N0 = sm(nor[i], nor[i - 1]), N1 = sm(nor[i], nor[i + 1]), b = p.length / 3;
      for (let j = 0; j <= seg; j++) for (const [q, N] of [[P[i], N0], [P[i + 1], N1]] as [V2, number[]][]) {
        const a = ph + j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(N[0], N[1]); p.push(q[0] * c, q[1], q[0] * s); n.push(N[0] / l * c, N[1] / l, N[0] / l * s);
      }
      for (let j = 0; j < seg; j++) { const a = b + j * 2; if (P[i][0] > 1e-5) id.push(a, a + 1, a + 2); if (P[i + 1][0] > 1e-5) id.push(a + 2, a + 1, a + 3); }
    }
    if (o.flat) return this.facet(k, p, id, o.m); this.put(k, p, n, id, o.m); return this;
  }
  private facet(k: number, p: number[], id: number[], m?: T.Matrix4) {
    const q: number[] = [], n: number[] = [], i: number[] = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let j = 0; j < id.length; j += 3) { a.fromArray(p, id[j] * 3); b.fromArray(p, id[j + 1] * 3); c.fromArray(p, id[j + 2] * 3); q.push(...a.toArray(), ...b.toArray(), ...c.toArray()); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let z = 0; z < 3; z++) n.push(b.x, b.y, b.z); i.push(j, j + 1, j + 2); }
    this.put(k, q, n, i, m); return this;
  }
  add(k: number, g: T.BufferGeometry, m?: T.Matrix4) { const ix = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i); this.put(k, Array.from(g.attributes.position.array), Array.from(g.attributes.normal.array), ix, m); g.dispose(); return this; }
  ball(k: number, x: number, y: number, z: number, r: number, sy = 1, sz = 1, d = 20) { return this.add(k, new T.SphereGeometry(r, d, Math.max(6, d * .7 | 0)), mat(x, y, z, 0, 0, 0, 1, sy, sz)); }
  box(k: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) { return this.add(k, bevelBox(w, h, d, Math.min(w, h, d) * .16), mat(x, y, z, rx, ry, rz)); }
  ring(k: number, y: number, r: number, t: number, o: { m?: T.Matrix4; seg?: number; ts?: number } = {}) { return this.add(k, new T.TorusGeometry(r, t, o.ts || 8, o.seg || 40), o.m || mat(0, y, 0, Math.PI / 2)); }
  cone(k: number, r0: number, r1: number, h: number, seg: number, m: T.Matrix4) { return this.add(k, new T.CylinderGeometry(r1, r0, h, seg), m); }
  /** créneaux : n blocs en arc de cercle */
  crenels(k: number, n: number, r0: number, r1: number, y0: number, y1: number, fill = .58, flat = false) {
    for (let i = 0; i < n; i++) { const a0 = (i - fill / 2) / n * Math.PI * 2, a1 = (i + fill / 2) / n * Math.PI * 2, st = flat ? 1 : 6, sh = new T.Shape(); for (let j = 0; j <= st; j++) { const a = a0 + (a1 - a0) * j / st; j ? sh.lineTo(Math.cos(a) * r1, Math.sin(a) * r1) : sh.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); } for (let j = st; j >= 0; j--) { const a = a0 + (a1 - a0) * j / st; sh.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); } this.add(k, new T.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 4 }), mat(0, y1, 0, Math.PI / 2)); }
    return this;
  }
  plate(k: number, pts: V2[], depth: number, m?: T.Matrix4, bevel = .012) { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); const g = new T.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.translate(0, 0, -depth / 2 + bevel); return this.add(k, g, m); }
  /** taille à facettes : silhouette plane dont le bord est rabattu en biseau vers un dos étroit */
  gem(k: number, pts: V2[], half: number, inset: number, m?: T.Matrix4) {
    const n = pts.length, inn: V2[] = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], n1 = [-(p[1] - a[1]), p[0] - a[0]], n2 = [-(b[1] - p[1]), b[0] - p[0]], l1 = Math.hypot(n1[0], n1[1]), l2 = Math.hypot(n2[0], n2[1]), u = [n1[0] / l1 + n2[0] / l2, n1[1] / l1 + n2[1] / l2], l = Math.hypot(u[0], u[1]) || 1; return [p[0] + u[0] / l * inset, p[1] + u[1] / l * inset]; });
    const p: number[] = [], id: number[] = [], e = half * .45; for (const [q, z] of [[inn, half], [pts, e], [pts, -e], [inn, -half]] as [V2[], number][]) for (const [x, y] of q) p.push(x, y, z);
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n; id.push(a + i, a + n + i, a + j, a + j, a + n + i, a + n + j); }
    for (const t of T.ShapeUtils.triangulateShape(inn.map(q => new T.Vector2(q[0], q[1])), [])) id.push(t[0], t[1], t[2], 3 * n + t[0], 3 * n + t[2], 3 * n + t[1]);
    return this.facet(k, p, id, m);
  }
  /** sculpture : surface f = 0 dans une boîte (négatif à l'intérieur) */
  sculpt(k: number, f: (x: number, y: number, z: number) => number, lo: number[], hi: number[], cell: number, o: { flat?: boolean; m?: T.Matrix4 } = {}) {
    const D = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [X, Y, Z] = D, v = new Float32Array(X * Y * Z), at = (x: number, y: number, z: number) => x + X * (y + Y * z);
    for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) v[at(x, y, z)] = f(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell);
    const id = new Int32Array(X * Y * Z).fill(-1), p: number[] = [], n: number[] = [], tri: number[] = [], e = cell * .5;
    for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
      let c = 0, sx = 0, sy = 0, sz = 0; const V = (i: number) => v[at(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))];
      for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const a0 = V(i), a1 = V(i | b); if (a0 < 0 !== a1 < 0) { const t = a0 / (a0 - a1); c++; sx += (i & 1) + (b === 1 ? t : 0); sy += (i >> 1 & 1) + (b === 2 ? t : 0); sz += (i >> 2) + (b === 4 ? t : 0); } }
      if (!c) continue; id[at(x, y, z)] = p.length / 3; const px = lo[0] + (x + sx / c) * cell, py = lo[1] + (y + sy / c) * cell, pz = lo[2] + (z + sz / c) * cell; p.push(px, py, pz);
      const gx = f(px + e, py, pz) - f(px - e, py, pz), gy = f(px, py + e, pz) - f(px, py - e, pz), gz = f(px, py, pz + e) - f(px, py, pz - e), l = Math.hypot(gx, gy, gz) || 1; n.push(gx / l, gy / l, gz / l);
    }
    const st = [1, X, X * Y];
    for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const o0 = at(x, y, z), a = v[o0] < 0; for (let d = 0; d < 3; d++) { if (a === v[o0 + st[d]] < 0) continue; const u = st[(d + 1) % 3], w = st[(d + 2) % 3], A = id[o0], B = id[o0 - u], C = id[o0 - u - w], E = id[o0 - w]; if (A < 0 || B < 0 || C < 0 || E < 0) continue; a ? tri.push(A, B, C, A, C, E) : tri.push(A, C, B, A, E, C); } }
    if (o.flat) return this.facet(k, p, tri, o.m); this.put(k, p, n, tri, o.m); return this;
  }
  build(): (T.BufferGeometry | null)[] { return this.s.map(s => { if (!s.i.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3)); g.setIndex(s.i); g.computeBoundingSphere(); return g; }); }
}
export function mat(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)); }
export function bevelBox(w: number, h: number, d: number, r: number, seg = 2) { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: seg }); g.translate(0, 0, -(d - 2 * r) / 2); return g; }

/* ——— outils de sculpture ——— */
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export function polyDist(P: V2[]) { return (x: number, y: number) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = x - P[i][0], wy = y - P[i][1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const a = y >= P[i][1], b = y < P[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * Math.sqrt(d); }; }
/** courbe fermée douce passant par des points ; un point marqué 1 reste anguleux */
export function spline(P: [number, number, number?][], n = 6): V2[] { const o: V2[] = [], L = P.length, g = (i: number) => P[(i + L) % L]; for (let i = 0; i < L; i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), t = .5, m1 = p1[2] ? [0, 0] : [(p2[0] - p0[0]) * t, (p2[1] - p0[1]) * t], m2 = p2[2] ? [0, 0] : [(p3[0] - p1[0]) * t, (p3[1] - p1[1]) * t]; for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2; o.push([a * p1[0] + b * m1[0] + c * p2[0] + d * m2[0], a * p1[1] + b * m1[1] + c * p2[1] + d * m2[1]]); } } return o; }
