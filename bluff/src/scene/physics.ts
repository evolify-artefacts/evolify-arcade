/* BLUFF — des dés qui se cognent pour de vrai : corps rigides, chocs, frottement, rebond. Dans un gobelet ou libres sur la table.
   Rien ici ne décide d'un résultat : les valeurs sont tirées par les règles, et les faces sont posées sous le gobelet une fois les dés arrêtés. */
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
export interface Body { p: Vector3; q: Quaternion; v: Vector3; w: Vector3; still: number }
export interface Hit { k: 'mur' | 'de' | 'sol'; f: number; x: number }
const C = .4, ROUND = .1, H = 1 / 240, INV = 6 /* inertie d'un cube de côté 1 : 1/6 */, CORN = Array.from({ length: 8 }, (_, i) => new Vector3(i & 1 ? C : -C, i & 2 ? C : -C, i & 4 ? C : -C));
const a = new Vector3(), n = new Vector3(), r = new Vector3(), rv = new Vector3(), t = new Vector3(), im = new Vector3(), l = new Vector3(), m4 = new Matrix4(), dq = new Quaternion();
export class Tumble {
  b: Body[] = []; hits: Hit[] = []; private rest = 0; private M: Matrix3[] = [];
  /** cup : rayon à l'ouverture (y = 0), rayon au fond, hauteur ; null : seulement un sol en y = 0 */
  constructor(count: number, public cup: { r0: number; r1: number; h: number } | null, public bounce = .42, public grip = .32) { for (let i = 0; i < count; i++) this.b.push({ p: new Vector3(), q: new Quaternion(), v: new Vector3(), w: new Vector3(), still: 0 }), this.M.push(new Matrix3()); }
  /** jette les dés au hasard dans le gobelet */
  fill() { const h = this.cup?.h || 4; this.b.forEach((d, i) => { const an = i * 2.4, R = .55 + (i % 2) * .3; d.p.set(Math.cos(an) * R, h * .3 + (i / this.b.length) * h * .5, Math.sin(an) * R); d.q.set(Math.random() - .5, Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); d.v.set(0, 0, 0); d.w.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3); }); }
  /** g : pesanteur ressentie, dans le repère du gobelet */
  step(dt: number, g: Vector3) { this.hits.length = 0; this.rest = Math.min(this.rest + dt, .05); while (this.rest >= H) { this.rest -= H; this.sub(g); } }
  private push(A: Body, B: Body | null, depth: number, k: Hit['k']) {
    /* contact au point a, normale n (vers A) */ r.copy(a).sub(A.p); rv.copy(A.w).cross(r).add(A.v); let rbx = 0, rby = 0, rbz = 0; if (B) { l.copy(a).sub(B.p); rbx = l.x; rby = l.y; rbz = l.z; rv.sub(t.copy(B.w).cross(l)).sub(B.v); }
    const vn = rv.dot(n), rn = t.copy(r).cross(n).lengthSq() * INV; let K = 1 + rn; if (B) { l.set(rbx, rby, rbz).cross(n); K += 1 + l.lengthSq() * INV; }
    if (vn < 0) {
      const j = -(1 + (vn < -1.2 ? this.bounce : 0)) * vn / K; im.copy(n).multiplyScalar(j); rv.addScaledVector(n, -vn); const vt = rv.length(); if (vt > 1e-4) { const jt = Math.min(vt / K, this.grip * j); im.addScaledVector(rv, -jt / vt); }
      A.v.add(im); A.w.add(t.copy(r).cross(im).multiplyScalar(INV)); if (B) { B.v.sub(im); B.w.sub(t.set(rbx, rby, rbz).cross(im).multiplyScalar(INV)); } if (j > .9 && this.hits.length < 12) this.hits.push({ k, f: j, x: a.x });
    }
    const c = Math.max(0, depth - .004) * .45; if (B) { A.p.addScaledVector(n, c / 2); B.p.addScaledVector(n, -c / 2); } else A.p.addScaledVector(n, c);
  }
  private sub(g: Vector3) {
    const cup = this.cup; this.b.forEach((d, i) => { d.v.addScaledVector(g, H); d.v.multiplyScalar(.9994); d.w.multiplyScalar(.9985); const s = d.w.length(); if (s > 34) d.w.multiplyScalar(34 / s); d.p.addScaledVector(d.v, H); dq.set(d.w.x * H / 2, d.w.y * H / 2, d.w.z * H / 2, 0).multiply(d.q); d.q.set(d.q.x + dq.x, d.q.y + dq.y, d.q.z + dq.z, d.q.w + dq.w).normalize(); this.M[i].setFromMatrix4(m4.makeRotationFromQuaternion(d.q)); });
    for (let i = 0; i < this.b.length; i++) {
      const A = this.b[i], M = this.M[i]; for (const c of CORN) {
        l.copy(c).applyMatrix3(M).add(A.p); const x = l.x, y = l.y, z = l.z; if (y < ROUND) { n.set(0, 1, 0); a.set(x, y - ROUND, z); this.push(A, null, ROUND - y, 'sol'); }
        if (cup) { if (y > cup.h - ROUND) { n.set(0, -1, 0); a.set(x, y + ROUND, z); this.push(A, null, y - cup.h + ROUND, 'mur'); } const R = cup.r0 + (cup.r1 - cup.r0) * Math.max(0, Math.min(1, y / cup.h)) - ROUND, d = Math.hypot(x, z); if (d > R) { n.set(-x / d, 0, -z / d); a.set(x - n.x * ROUND, y, z - n.z * ROUND); this.push(A, null, d - R, 'mur'); } }
      }
      for (let j = i + 1; j < this.b.length; j++) { const B = this.b[j]; if (A.p.distanceToSquared(B.p) > 2.7) continue; this.poke(A, M, B, this.M[j]); this.poke(B, this.M[j], A, M); /* deux arêtes croisées : une sphère au cœur suffit à les séparer */ n.copy(A.p).sub(B.p); const d = n.length() || 1, R = 1.04; if (d < R) { n.multiplyScalar(1 / d); a.copy(A.p).add(B.p).multiplyScalar(.5); this.push(A, B, R - d, 'de'); } }
      A.still = A.v.lengthSq() < .06 && A.w.lengthSq() < .1 ? A.still + H : 0;
    }
  }
  /** les coins de A dans la boîte B */
  private poke(A: Body, MA: Matrix3, B: Body, MB: Matrix3) { const e = MB.elements; for (const c of CORN) { l.copy(c).applyMatrix3(MA).add(A.p); const px = l.x, py = l.y, pz = l.z; l.sub(B.p); const x = l.x * e[0] + l.y * e[1] + l.z * e[2], y = l.x * e[3] + l.y * e[4] + l.z * e[5], z = l.x * e[6] + l.y * e[7] + l.z * e[8], S = .5 + ROUND, dx = S - Math.abs(x), dy = S - Math.abs(y), dz = S - Math.abs(z); if (dx <= 0 || dy <= 0 || dz <= 0) continue; let d = dx; if (dx <= dy && dx <= dz) n.set(Math.sign(x) || 1, 0, 0); else if (dy <= dz) { n.set(0, Math.sign(y) || 1, 0); d = dy; } else { n.set(0, 0, Math.sign(z) || 1); d = dz; } n.applyMatrix3(MB); a.set(px, py, pz).addScaledVector(n, -ROUND); this.push(A, B, d, 'de'); } }
  get asleep() { return this.b.every(d => d.still > .08); }
}
