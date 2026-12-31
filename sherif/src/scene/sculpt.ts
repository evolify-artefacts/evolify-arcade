/* SHÉRIF — modeler en peu d'appels de dessin : des formes simples, colorées puis fondues en un seul maillage. Le pelage est fait par la matière. */
import * as T from 'three'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export type Tint = string | ((x: number, y: number, z: number) => T.Color);
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
const memo = new Map<string, T.BufferGeometry>(), keep = (k: string, f: () => T.BufferGeometry) => { let g = memo.get(k); if (!g) memo.set(k, g = f()); return g; };
export const ball = (n = 24) => keep('b' + n, () => new T.SphereGeometry(1, n, Math.round(n * .7)));
export const cone = (n = 24) => keep('c' + n, () => { /* pointe arrondie */ const p: T.Vector2[] = [new T.Vector2(.001, -.5), new T.Vector2(.94, -.5), new T.Vector2(1, -.44)]; for (let i = 1; i <= 8; i++) { const t = i / 8; p.push(new T.Vector2((1 - t) * .9 + .1 * Math.cos(t * Math.PI / 2), -.44 + t * .94)); } p[p.length - 1].x = .001; return new T.LatheGeometry(p, n); });
export const cyl = (n = 32) => keep('y' + n, () => new T.CylinderGeometry(1, 1, 1, n));
export const ring = (r = .2, n = 36) => keep('r' + r + n, () => new T.TorusGeometry(1, r, 10, n));
export const box = () => keep('box', () => new T.BoxGeometry(1, 1, 1));
/** un tube qui suit des points, avec un rayon à chaque bout */
export function tube(p: number[][], r0: number, r1 = r0, n = 16): T.BufferGeometry { const c = new T.CatmullRomCurve3(p.map(a => new T.Vector3(...a))), g = new T.TubeGeometry(c, n, 1, 10), A = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= 10; j++) { const k = i * 11 + j; A.setXYZ(k, o.x + (A.getX(k) - o.x) * r, o.y + (A.getY(k) - o.y) * r, o.z + (A.getZ(k) - o.z) * r); } } g.computeVertexNormals(); return g; }
export class Sculpt {
  private l: T.BufferGeometry[] = [];
  /** ajoute une forme : place, taille, rotation, couleur, et si elle a du poil (0 à 1) */
  add(g: T.BufferGeometry, c: Tint, p: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1, r: [number, number, number] = [0, 0, 0], fur = 0, flip = false): this {
    const h = g.index ? g.clone() : g.clone(); for (const k of Object.keys(h.attributes)) if (k !== 'position' && k !== 'normal') h.deleteAttribute(k); if (!h.index) h.setIndex([...Array(h.attributes.position.count).keys()]); const n = h.attributes.position.count, A = h.attributes.position, col = new Float32Array(n * 3), f = new Float32Array(n).fill(fur);
    if (typeof c === 'string') { C.set(c); for (let i = 0; i < n; i++) col.set([C.r, C.g, C.b], i * 3); } else for (let i = 0; i < n; i++) { const k = c(A.getX(i), A.getY(i), A.getZ(i)); col.set([k.r, k.g, k.b], i * 3); }
    h.setAttribute('color', new T.BufferAttribute(col, 3)); h.setAttribute('fur', new T.BufferAttribute(f, 1)); h.applyMatrix4(M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), typeof s === 'number' ? S.setScalar(s) : S.set(...s))); if (flip) { h.scale(-1, 1, 1); const I = h.index!; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } } this.l.push(h); return this;
  }
  /** la même forme et son reflet */
  pair(g: T.BufferGeometry, c: Tint, p: [number, number, number], s: number | [number, number, number] = 1, r: [number, number, number] = [0, 0, 0], fur = 0) { this.add(g, c, p, s, r, fur); return this.add(g, c, p, s, r, fur, true); }
  get empty() { return !this.l.length; }
  build(): T.BufferGeometry { const g = mergeGeometries(this.l)!; this.l.forEach(x => x.dispose()); this.l = []; return g; }
  mesh(m: T.Material = hide()): T.Mesh { const o = new T.Mesh(this.build(), m); o.castShadow = o.receiveShadow = true; return o; }
}
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec4 nd(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*(3.-2.*w),d=6.*w*(1.-w);float a=h3(i),b=h3(i+vec3(1,0,0)),c=h3(i+vec3(0,1,0)),e=h3(i+vec3(1,1,0)),f=h3(i+vec3(0,0,1)),g=h3(i+vec3(1,0,1)),h=h3(i+vec3(0,1,1)),k=h3(i+vec3(1,1,1));
float k1=b-a,k2=c-a,k3=f-a,k4=a-b-c+e,k5=a-c-f+h,k6=a-b-f+g,k7=-a+b+c-e+f-g-h+k;
return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
`;
let skin: T.MeshStandardMaterial | null = null;
/** peluche là où il y a du poil, vinyle lisse ailleurs */
export function hide(): T.MeshStandardMaterial {
  if (skin) return skin; const m = skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fur;varying float vF;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fur;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;varying vec3 vO;\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 fa=vec4(0.),fb=vec4(0.);if(vF>.01){vec3 q=vO+vec3(0.,.12*sin(vO.x*5.+vO.z*4.),0.);fa=nd(q*vec3(8.,3.2,8.));fb=nd(q*vec3(27.,9.,27.));diffuseColor.rgb*=1.+vF*((fa.x-.5)*.34+(fb.x-.5)*.26);}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.96,vF);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vF>.01){vec3 g=fa.yzw*vec3(8.,3.2,8.)*.045+fb.yzw*vec3(27.,9.,27.)*.011;normal=normalize(normal-vF*(normalMatrixF*g));}')
      .replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),2.4);outgoingLight+=diffuseColor.rgb*rm*vF*.5;\n#include <opaque_fragment>')
      .replace('void main() {', 'uniform mat3 normalMatrix;\n#define normalMatrixF normalMatrix\nvoid main() {');
  }; return m;
}
export const col = (h: string) => new T.Color(h);
/** passage net mais sans marches entre deux couleurs */
export const edge = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
