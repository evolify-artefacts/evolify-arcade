/* FLEET — les matières : tôle rivetée, bordé de bois, toile, écailles… calculées une fois dans une pile de textures, puis posées en relief sur tout ce qui est modelé. */
import * as T from 'three';
/** rang de chaque matière dans la pile */
export const LAY = { lisse: 0, tole: 1, pont: 2, toile: 3, ecaille: 4, peau: 5, martele: 6, papier: 7, bois: 8, carbone: 9, rouille: 10, cuir: 11, pierre: 12, laque: 13, givre: 14, brosse: 15 } as const;
export type Mat = keyof typeof LAY;
/** métal, rugosité, force du relief */
const PHY: Record<Mat, [number, number, number]> = { lisse: [0, .5, .6], tole: [.25, .5, 1], pont: [0, .72, 1], toile: [0, .92, .9], ecaille: [.1, .34, 1.1], peau: [0, .38, .8], martele: [.85, .3, .9], papier: [0, .95, .7], bois: [0, .62, 1], carbone: [.35, .28, .7], rouille: [.15, .88, 1.2], cuir: [0, .6, 1], pierre: [.05, .5, 1.2], laque: [.05, .12, .25], givre: [.05, .3, 1], brosse: [.95, .22, .5] };
const Z = 256;
function stack() {
  const N = Object.keys(LAY).length, o = new Uint8Array(Z * Z * 4 * N), rnd = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  /* un bruit de base qui se répète, relu ensuite à plusieurs échelles */
  const B = new Float32Array(Z * Z), sm = (t: number) => t * t * (3 - 2 * t); for (let f = 4, a = .5, s = 1; f <= 64; f *= 2, a /= 2, s++) for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const x = i / Z * f, y = j / Z * f, X = x | 0, Y = y | 0, u = sm(x - X), v = sm(y - Y), p = (q: number, w: number) => rnd(q % f, w % f, s), c = p(X, Y), d = p(X + 1, Y), e = p(X, Y + 1), g = p(X + 1, Y + 1); B[j * Z + i] += a * (c + (d - c) * u + (e - c) * v + (c - d - e + g) * u * v); }
  const n = (x: number, y: number) => B[((y | 0) % Z + Z) % Z * Z + ((x | 0) % Z + Z) % Z], cl = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x, H = new Float32Array(Z * Z);
  /** pour chaque pixel : hauteur, clarté (0,5 = inchangée), rugosité en plus */
  type F = (i: number, j: number) => [number, number, number]; const edge = (d: number, w: number) => cl(d / w), groove = (v: number, p: number, w: number) => { const f = v / p - Math.floor(v / p); return edge(Math.min(f, 1 - f) * p, w); };
  const planks = (P: number, L: number, wear: number): F => (i, j) => { const r = j / P | 0, x = (i + r * 97) % Z, q = x / L | 0, s = rnd(r, q, 7), g = n(i * .5 + r * 40, j * 5 + r * 31), e = Math.min(groove(j, P, 2.4), groove(x, L, 2)), nail = Math.hypot(x % L - 7, j % P - P / 2) < 2 || Math.hypot(x % L - L + 7, j % P - P / 2) < 2; return [e * .8 + g * .25 + s * .1 - (nail ? .25 : 0), .5 + (s - .5) * .2 + (g - .5) * .34 - (1 - e) * .24 - (nail ? .2 : 0) + (n(i, j) - .5) * wear, (g - .5) * .3]; };
  const cells = (C: number, seed: number) => (i: number, j: number) => { const x = i / Z * C, y = j / Z * C, X = x | 0, Y = y | 0; let a = 9, b = 9, id = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = (X + p + C) % C, cy = (Y + q + C) % C, d = Math.hypot(X + p + rnd(cx, cy, seed) - x, Y + q + rnd(cx, cy, seed + 1) - y); if (d < a) { b = a; a = d; id = rnd(cx, cy, seed + 2); } else if (d < b) b = d; } return [a, b - a, id]; }, cu = cells(26, 21), pi = cells(7, 51), gi = cells(9, 71);
  const D: Record<Mat, F> = {
    lisse: (i, j) => [n(i, j) * .3, .5 + (n(i, j) - .47) * .16, (n(i * 2, j * 2) - .5) * .25],
    tole: (i, j) => { const W = 128, r = j / 64 | 0, x = (i + (r % 2) * 64) % Z, e = Math.min(groove(j, 64, 2.2), groove(x, W, 2.2)), rx = i % 16 - 8, ry = Math.min(j % 64, 64 - j % 64) - 6, vx = Math.min(x % W, W - x % W) - 6, vy = j % 16 - 8, riv = cl(1.6 - Math.min(Math.hypot(rx, ry), Math.hypot(vx, vy)) * .5), drip = cl((n(i * 3, j * .3) - .5) * 3) * cl(1 - (j % 64) / 46), s = rnd(r, x / W | 0, 3); return [e * .7 + riv * .7 + n(i, j) * .2, .5 + (s - .5) * .1 - (1 - e) * .24 + riv * .09 - drip * .14 + (n(i, j) - .5) * .16, drip * .3 + (n(i * 2, j * 2) - .5) * .3]; },
    pont: planks(20, 128, .1), bois: planks(32, 256, .16),
    toile: (i, j) => { const w = Math.sin(i * Math.PI / 2) * .12 + Math.sin(j * Math.PI / 2) * .12, seam = groove(i, 64, 2), fold = n(i * .7, j * .25); return [w + fold * 1.6 + seam * .3, .5 + (fold - .5) * .3 - (1 - seam) * .12 + w * .12, 0]; },
    ecaille: (i, j) => { const S = 32, r = Math.floor(j / 16), x = ((i + (r % 2) * 16) % S) - 16, y = j % 16, best = (dx: number, dy: number) => Math.hypot(dx, dy), a = best(x, y + 2), b = best(Math.abs(x) - 16, y + 18), d = a < 17 ? a / 17 : b / 17; return [(1 - d) * .7 + (d > .86 ? -.4 : 0) + n(i, j) * .1, .5 + (.55 - d) * .2 - (d > .88 ? .16 : 0) + (n(i, j) - .5) * .12, 0]; },
    peau: (i, j) => [n(i * 3, j * 3) * .35 + n(i, j) * .5, .5 + (n(i, j) - .47) * .26 + (n(i * 3, j * 3) - .5) * .1, (n(i, j) - .5) * .3],
    martele: (i, j) => { const [a, , s] = cu(i, j); return [a * a * 1.6, .5 + (s - .5) * .14 + (n(i, j) - .5) * .24, (n(i, j) - .5) * .4]; },
    papier: (i, j) => { const f = n(i * 4, j * .8) * .5 + n(i * .8, j * 4) * .5, k = Math.min(groove(i, 128, 2.5), groove(j, 128, 2.5)); return [f * .5 + k * .35, .5 + (f - .47) * .14 - (1 - k) * .05, 0]; },
    carbone: (i, j) => { const a = ((i >> 3) + (j >> 3)) % 4 < 2, t = a ? (i % 8) / 8 : (j % 8) / 8; return [Math.sin(t * 3.14) * .4, .5 + (a ? .1 : -.1) + (Math.sin(t * 3.14) - .6) * .08, a ? .12 : -.12]; },
    rouille: (i, j) => { const a = n(i, j), p = cl((a - .44) * 7), g = n(i * 3, j * 3); return [(1 - p) * .5 + g * p * .8, .5 - p * .24 + (g - .5) * .3, p * .35]; },
    cuir: (i, j) => { const [a, e, s] = cu(i, j); return [cl(e * 3) * .7 + n(i, j) * .3, .5 - (1 - cl(e * 3)) * .16 + (s - .5) * .06 + (n(i, j) - .5) * .22 - a * .04, (n(i, j) - .5) * .4]; },
    pierre: (i, j) => { const [, e, s] = pi(i, j); return [cl(e * 5) * .7 + s * .5 + n(i * 2, j * 2) * .3, .5 - (1 - cl(e * 6)) * .26 + (s - .5) * .22 + (n(i * 2, j * 2) - .5) * .2, (s - .5) * .5]; },
    laque: (i, j) => [n(i, j) * .1, .5 + (n(i, j) - .47) * .06, 0],
    givre: (i, j) => { const [a, e, s] = gi(i, j); return [cl(e * 4) * .4 + n(i * 3, j * 3) * .5, .5 + (n(i, j) - .45) * .3 + (1 - cl(e * 9)) * .14 + (s - .5) * .06 - a * .03, (n(i * 2, j * 2) - .5) * .6]; },
    brosse: (i, j) => [n(i * .3, j * 7) * .5, .5 + (n(i * .3, j * 7) - .5) * .2, (n(i * .3, j * 7) - .5) * .5],
  };
  (Object.keys(LAY) as Mat[]).forEach(m => { const L = LAY[m] * Z * Z * 4, f = D[m], g = PHY[m][2] * 260; for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const [h, c, r] = f(i, j), k = L + (j * Z + i) * 4; H[j * Z + i] = h; o[k] = cl(c) * 255; o[k + 1] = cl(.5 + r) * 255; } for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const k = L + (j * Z + i) * 4, a = H[j * Z + (i + 1) % Z] - H[j * Z + (i + Z - 1) % Z], b = H[(j + 1) % Z * Z + i] - H[(j + Z - 1) % Z * Z + i]; o[k + 2] = Math.max(0, Math.min(255, 128 - a * g * .4)); o[k + 3] = Math.max(0, Math.min(255, 128 - b * g * .4)); } });
  const t = new T.DataArrayTexture(o, Z, Z, N); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let tex: T.DataArrayTexture | null = null;
const V2 = (Object.keys(LAY) as Mat[]).map(m => `vec2(${PHY[m][0].toFixed(2)},${PHY[m][1].toFixed(2)})`).join(',');
/** ajoute les matières à un matériau standard. force : une matière choisie par le joueur ; sea : teinte de l'eau qui recouvre une épave */
export function matter(m: T.MeshStandardMaterial, o: { force?: Mat; sea?: string; w?: number; scale?: number } = {}) {
  tex ||= stack(); const u = { dT: { value: tex }, dF: { value: o.force ? LAY[o.force] : -1 }, dS: { value: new T.Color(o.sea || '#000') }, dW: { value: o.w || 0 }, dK: { value: o.scale || 1 } }; m.userData.u = u; m.customProgramCacheKey = () => 'matiere';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay;attribute vec2 duv;varying vec2 vD;flat varying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=duv;vL=lay;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray dT;uniform float dF,dW,dK;uniform vec3 dS;varying vec2 vD;flat varying float vL;const vec2 PH[${Object.keys(LAY).length}]=vec2[](${V2});vec4 dX;vec2 dP;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat dL=dF>=0.&&abs(vL-3.)>.5?dF:vL;int dI=int(dL+.5);dX=texture(dT,vec3(vD*dK,dL));dP=PH[dI];diffuseColor.rgb*=dX.r*2.;if(dF>=0.){if(dI==10)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.09,.025)*(dX.r*2.6),smoothstep(.47,.36,dX.r)*.85);if(dI==8||dI==11)diffuseColor.rgb*=vec3(1.,.8,.6);}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*dP.y*2.+(dX.g-.5)*.9,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(dP.x+metalness,0.,1.);')
      .replace('#include <normal_fragment_maps>', '{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 c=dFdx(vD),d=dFdy(vD);vec3 e=cross(b,normal),f=cross(normal,a),t=e*c.x+f*d.x,g=e*c.y+f*d.y;float q=max(dot(t,t),dot(g,g));if(q>1e-12){float r=inversesqrt(q);vec2 n=(dX.ba-.502)*1.7;normal=normalize(t*r*n.x+g*r*n.y+normal);}}')
      .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,dS,dW);\n#include <opaque_fragment>'); }; return m;
}
