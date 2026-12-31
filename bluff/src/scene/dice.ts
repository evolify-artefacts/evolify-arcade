/* BLUFF — les dés : une seule forme aux arêtes douces, douze matières. Les points sont creusés dans le relief ; le 1 est le joker, il cligne de l'œil. */
import * as T from 'three'; import { canvas, cells, duo, fbm, fill, normals, tex } from './paint.ts';
/** valeur portée par chaque côté du cube, dans l'ordre +x −x +y −y +z −z ; deux côtés opposés font sept */
const SIDE = [3, 4, 1, 6, 2, 5], CELL = 256;
let G: T.BufferGeometry | null = null;
export function dieGeo() {
  if (G) return G; const S = [-1, -.985, -.94, -.87, -.78, 0, .78, .87, .94, .985, 1], s = S.length - 1, R = .15, g = new T.BoxGeometry(1, 1, 1, s, s, s), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new T.Vector3(), c = new T.Vector3(), per = (s + 1) ** 2, sn = (x: number) => S[Math.round((x + .5) * s)] / 2;
  for (let i = 0; i < P.count; i++) { v.set(sn(P.getX(i)), sn(P.getY(i)), sn(P.getZ(i))); const f = Math.floor(i / per), val = SIDE[f] - 1, u = [-v.z, v.z, v.x, v.x, v.x, -v.x][f] + .5, w = [v.y, v.y, -v.z, v.z, v.y, v.y][f] + .5; U.setXY(i, (val % 3 + u) / 3, 1 - ((val / 3 | 0) + 1 - w) / 2);
    c.set(Math.max(-.5 + R, Math.min(.5 - R, v.x)), Math.max(-.5 + R, Math.min(.5 - R, v.y)), Math.max(-.5 + R, Math.min(.5 - R, v.z))); v.sub(c).normalize(); N.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(R).add(c); P.setXYZ(i, v.x, v.y, v.z); }
  return G = g;
}
const BASE = ([[0, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [2, 0, 0]] as const).map(([x, , z]) => new T.Quaternion().setFromEuler(new T.Euler(x * Math.PI / 2, 0, z * Math.PI / 2))), Y = new T.Vector3(0, 1, 0);
/** orientation d'un dé posé qui montre v, tourné de yaw sur la table */
export const facing = (v: number, yaw = 0, o = new T.Quaternion()) => o.setFromAxisAngle(Y, yaw).multiply(BASE[v - 1]);
const q0 = new T.Quaternion(), v0 = new T.Vector3(), AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new T.Vector3(...a));
/** face du dessus d'un dé orienté */
export const topOf = (q: T.Quaternion) => { q0.copy(q); let b = -2, k = 0; AX.forEach((a, i) => { const y = v0.copy(a).applyQuaternion(q0).y; if (y > b) { b = y; k = i; } }); return SIDE[k]; };
export const PIPS: Record<number, [number, number][]> = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
interface Skin { a: string; b: string; f: (u: number, v: number) => number; pip: string; rough: number; metal: number; /** grain du relief */ bump?: (u: number, v: number) => number; coat?: number; fx?: number; tint?: string; glow?: string; /** points en relief brillant */ gem?: number; bits: string[] }
const vein = (n: number, w: number) => (u: number, v: number) => { const x = fbm(u, v, 5, 5, 4, n); return Math.max(0, 1 - Math.abs(x - .5) * w); };
export const SKINS: Record<string, Skin> = {
  ivoire: { a: '#fff4dc', b: '#ecd2a0', f: (u, v) => fbm(u, v, 3, 24, 3, 2) ** 2 * .8, pip: '#5a0f26', rough: .32, metal: 0, coat: .5, bits: ['#fff4dc', '#ecd2a0', '#5a0f26'] },
  noyer: { a: '#8f5a30', b: '#4b2913', f: (u, v) => { const w = fbm(u, v, 3, 3, 3, 5) * 5; return .5 + .5 * Math.sin((v * 34 + w) * 3.1) * .7 + (fbm(u, v, 8, 90, 2, 8) - .5) * .8; }, pip: '#ffe3ad', rough: .5, metal: 0, coat: .35, bump: (u, v) => fbm(u, v, 8, 90, 2, 8) * .5, bits: ['#8f5a30', '#5c3319', '#ffe3ad'] },
  cristal: { a: '#cfeaf5', b: '#a9d3e8', f: () => .5, pip: '#ffffff', rough: .04, metal: 0, coat: 1, fx: 4, tint: '#6fc0ea', glow: '#000000', gem: 1, bits: ['#e8fbff', '#9fdcf5', '#ffffff'] },
  or: { a: '#ffcf55', b: '#e8a321', f: (u, v) => fbm(u, v, 6, 6, 3, 3), pip: '#3b1605', rough: .2, metal: 1, bump: (u, v) => fbm(u, v, 9, 9, 2, 4) * .5, bits: ['#ffcf55', '#fff0b0', '#c97e10'] },
  argent: { a: '#eef2f6', b: '#c3ccd6', f: (u, v) => fbm(u, v, 4, 120, 2, 6), pip: '#1c2a44', rough: .24, metal: 1, bump: (u, v) => fbm(u, v, 3, 140, 1, 2) * .35, bits: ['#eef2f6', '#ffffff', '#8d9aaa'] },
  granit: { a: '#8c8f96', b: '#3f434c', f: (u, v) => { const c = cells(u, v, 46, 4); return c[2] > .72 ? 1 : c[2] < .2 ? -.8 : fbm(u, v, 20, 20, 2, 1) * .7; }, pip: '#f8f5ee', rough: .62, metal: 0, bump: (u, v) => cells(u, v, 46, 4)[2] * .7, bits: ['#8c8f96', '#3f434c', '#d9dbe0'] },
  lave: { a: '#2b1512', b: '#120807', f: (u, v) => fbm(u, v, 14, 14, 3, 2), pip: '#fff0b8', rough: .85, metal: 0, bump: (u, v) => cells(u, v, 14, 6)[0] * 1.6, fx: 1, glow: '#ffd870', bits: ['#ff5a10', '#ffb020', '#2b1512'] },
  cosmos: { a: '#1a1446', b: '#0b0a24', f: (u, v) => fbm(u, v, 3, 3, 3, 2), pip: '#f6f0ff', rough: .08, metal: 0, coat: 1, fx: 2, glow: '#cdbfff', bits: ['#8f7dff', '#ff7ad9', '#ffffff'] },
  neon: { a: '#15101f', b: '#0b0812', f: () => .4, pip: '#38f5d6', rough: .28, metal: .3, coat: .6, fx: 3, glow: '#38f5d6', bits: ['#38f5d6', '#ff3ea5', '#15101f'] },
  jade: { a: '#4cb28a', b: '#1d7a5c', f: (u, v) => { const x = fbm(u, v, 4, 6, 4, 9); return x + vein(3, 16)(u, v) * -.5; }, pip: '#f6e9b8', rough: .16, metal: 0, coat: .8, fx: 5, bits: ['#4cb28a', '#8fe0bd', '#1d7a5c'] },
  gomme: { a: '#ff8fb4', b: '#ff7aa6', f: (u, v) => fbm(u, v, 40, 40, 1, 3), pip: '#ffffff', rough: .92, metal: 0, bump: (u, v) => fbm(u, v, 60, 60, 1, 3) * .3, bits: ['#ff8fb4', '#ffc2d6', '#ffffff'] },
  corail: { a: '#ff6a48', b: '#f0452a', f: (u, v) => fbm(u, v, 5, 5, 3, 2), pip: '#fff6ea', rough: .22, metal: 0, coat: 1, bits: ['#ff6a48', '#ffb09c', '#fff6ea'] },
};
/** la face d'un dé à plat, pour l'interface et les textures */
export function drawPips(x: CanvasRenderingContext2D, v: number, s: number, pip: string, base: string) {
  x.fillStyle = pip; const dot = (a: number, b: number, r: number) => { x.beginPath(); x.arc(a * s, b * s, r * s, 0, 7); x.fill(); }; if (v > 1) { for (const [a, b] of PIPS[v]) dot(.5 + a * .23, .5 + b * .23, .092); return; }
  dot(.5, .5, .3); x.fillStyle = x.strokeStyle = base; x.lineCap = 'round'; x.lineWidth = .052 * s; dot(.4, .43, .052); x.beginPath(); x.arc(.61 * s, .465 * s, .055 * s, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); x.beginPath(); x.arc(.5 * s, .5 * s, .155 * s, .35, Math.PI - .35); x.stroke();
}
export const clock = { value: 0 }; const done = new Map<string, T.MeshPhysicalMaterial>();
export function skin(id: string): T.MeshPhysicalMaterial {
  const h = done.get(id); if (h) return h; const S = SKINS[id] || SKINS.ivoire, W = CELL * 3, V = CELL * 2, [c, x] = canvas(W, V); fill(x, duo(S.a, S.b, S.f));
  const [m, y] = canvas(W, V); y.fillStyle = '#000'; y.fillRect(0, 0, W, V); for (let v = 1; v < 7; v++) { const ox = (v - 1) % 3 * CELL, oy = ((v - 1) / 3 | 0) * CELL; for (const [k, p, b] of [[x, S.pip, S.a], [y, '#fff', '#000']] as const) { k.save(); k.translate(ox, oy); drawPips(k, v, CELL, p, b); k.restore(); } }
  /* relief : grain, plus un creux arrondi là où il y a un point */ const M = y.getImageData(0, 0, W, V).data, H = new Float32Array(W * V); for (let i = 0; i < H.length; i++) H[i] = -M[i * 4] / 255; const B = blur(blur(H, W, V, 5), W, V, 5); for (let j = 0, k = 0; j < V; j++) for (let i = 0; i < W; i++, k++) B[k] = B[k] * (S.gem ? -2.4 : 3.2) + (S.bump ? S.bump(i / W, j / V) * (1 - M[k * 4] / 255) : 0);
  const mat = new T.MeshPhysicalMaterial({ map: tex(c), normalMap: normals(B, W, V, 1.7, false), roughness: S.rough, metalness: S.metal ? .55 : 0, clearcoat: S.coat || 0, clearcoatRoughness: .12, envMapIntensity: S.metal ? 1.5 : 1 });
  if (S.glow) { mat.emissiveMap = tex(m); mat.emissive = new T.Color(S.glow); mat.emissiveIntensity = S.fx === 2 ? .35 : 1.1; }
  if (S.fx) { const tint = new T.Color(S.tint || '#fff'); mat.onBeforeCompile = s => { s.uniforms.uT = clock; s.uniforms.uC = { value: tint }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vE;uniform float uT;uniform vec3 uC;' + NOISE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FX[S.fx!]); }; mat.customProgramCacheKey = () => 'fx' + S.fx; }
  done.set(id, mat); return mat;
}
function blur(H: Float32Array, w: number, h: number, r: number) { const A = new Float32Array(H.length), B = new Float32Array(H.length), k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += (x + r < w ? H[y * w + x + r] : 0) - (x - r - 1 >= 0 ? H[y * w + x - r - 1] : 0); if (x >= 0) A[y * w + x] = s * k; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { s += (y + r < h ? A[(y + r) * w + x] : 0) - (y - r - 1 >= 0 ? A[(y - r - 1) * w + x] : 0); if (y >= 0) B[y * w + x] = s * k; } } return B; }
const NOISE = 'float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
const FX: Record<number, string> = {
  /* lave : des fissures qui respirent */ 1: 'vec3 q=vL*4.2;float a=nn(q+nn(q*1.7+uT*.12)*1.4),b=abs(a-.5);float k=smoothstep(.055,.0,b)*(1.-texture2D(emissiveMap,vEmissiveMapUv).r);float p=.7+.3*sin(uT*1.3+a*9.);totalEmissiveRadiance+=mix(vec3(.9,.1,.01),vec3(1.,.34,.04),k*k)*k*k*1.3*p;',
  /* cosmos : le ciel est à l'intérieur */ 2: 'vec3 d=normalize(-vE),r=refract(d,normalize(vL*vL*vL*8.),.72);vec3 c=vec3(0.);for(float i=1.;i<4.;i++){vec3 q=vL+r*i*.32;vec3 g=q*(9.+i*4.);vec3 f=fract(g)-.5;float s=hh(floor(g)+i*7.);c+=step(.93,s)*smoothstep(.2,.0,length(f))*(1.2+sin(uT*2.+s*90.)*.6)*mix(vec3(.7,.85,1.),vec3(1.,.8,.9),fract(s*31.));}float n=nn(vL*2.3+r*1.2),m=nn(vL*3.1-r*.9+4.);c+=vec3(.42,.12,.75)*smoothstep(.45,.95,n)*.9+vec3(.95,.2,.55)*smoothstep(.58,1.,m)*.75;totalEmissiveRadiance+=c*(1.-step(.5,texture2D(emissiveMap,vEmissiveMapUv).r));',
  /* néon : les arêtes sont des tubes */ 3: 'vec3 b=abs(vL);float e=max(min(max(b.x,b.y),b.z),min(b.x,b.y));float k=smoothstep(.375,.42,e)*smoothstep(.475,.44,e);totalEmissiveRadiance+=vec3(1.,.13,.52)*k*1.7;',
  /* cristal : la lumière ressort par les arêtes du fond */ 4: 'vec3 d=normalize(-vE),nl=normalize(vL*vL*vL*8.),r=refract(d,nl,.66);vec3 iv=1./(abs(r)+1e-4)*sign(r+1e-5),t1=(vec3(.5)*sign(r)-vL)*iv;float t=min(t1.x,min(t1.y,t1.z));vec3 h=vL+r*t,b=abs(h);float e=max(min(max(b.x,b.y),b.z),min(b.x,b.y));float k=smoothstep(.3,.5,e);float f=pow(1.-abs(dot(d,nl)),2.);float mk=texture2D(emissiveMap,vEmissiveMapUv).r;diffuseColor.rgb*=mix(.3,1.,mk);totalEmissiveRadiance+=(1.-mk)*(uC*(.16+.55*k*k+.35*smoothstep(-.2,.5,r.x+h.z)*.5)+vec3(.9,1.,1.)*(smoothstep(.44,.5,e)*.3+f*.25));',
  /* jade : la lumière entre un peu */ 5: 'vec3 d=normalize(vE);float f=pow(1.-abs(dot(d,normalize(vL*vL*vL*8.))),1.6);totalEmissiveRadiance+=vec3(.12,.5,.34)*(.1+f*.45)*(.6+.5*nn(vL*3.+2.));',
};
