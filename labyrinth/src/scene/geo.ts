/* LABYRINTH — l'atelier : on assemble des formes simples en une seule géométrie colorée. Un seul matériau pour tout le jeu, donc un seul dessin par objet. */
import * as T from 'three'; import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export interface Opt { /** position */ p?: [number, number, number]; /** rotation */ r?: [number, number, number]; s?: number | [number, number, number]; /** couleur du haut, dégradée depuis la première */ c2?: string; /** lumière propre */ g?: number; /** balancement au vent */ w?: number; /** irrégularité de teinte, facette par facette */ j?: number; /** facettes nettes */ f?: boolean; /** déforme les sommets */ d?: number }
const M = new T.Matrix4(), E = new T.Euler(), Qn = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), cA = new T.Color(), cB = new T.Color(), cc = new T.Color();
/** hasard reproductible : le décor est le même à chaque ouverture */
export const seeded = (s: number) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export class Kit {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private aux: number[] = []; private rnd: () => number; /** couleurs qui prennent la matière choisie */ skin: string[] = [];
  constructor(seed = 1) { this.rnd = seeded(seed); }
  add(g0: T.BufferGeometry, color: string, o: Opt = {}): this {
    let g = g0.index ? g0.toNonIndexed() : g0.clone(); const a = g.attributes.position as T.BufferAttribute;
    if (o.d) for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = (q: number) => (h3(Math.round(x * 50) + q, Math.round(y * 50), Math.round(z * 50)) - .5) * o.d!; a.setXYZ(i, x + k(1), y + k(7), z + k(13)); }
    g.computeBoundingBox(); const y0 = g.boundingBox!.min.y, dy = Math.max(1e-6, g.boundingBox!.max.y - y0); if (o.f || o.d) g.computeVertexNormals();
    const ys: number[] = []; for (let i = 0; i < a.count; i++) ys.push((a.getY(i) - y0) / dy); const s = o.s ?? 1; M.compose(P.set(...(o.p || [0, 0, 0])), Qn.setFromEuler(E.set(...(o.r || [0, 0, 0]))), typeof s === 'number' ? S.set(s, s, s) : S.set(...s)); g.applyMatrix4(M);
    const n = g.attributes.normal as T.BufferAttribute; const sk = this.skin.includes(color) ? 1 : 0; cA.set(color); cB.set(o.c2 || color); for (let i = 0; i < a.count; i += 3) { const j = o.j ? 1 + (this.rnd() - .5) * o.j : 1; for (let k = i; k < i + 3; k++) { cc.copy(cA).lerp(cB, ys[k]); this.pos.push(a.getX(k), a.getY(k), a.getZ(k)); this.nor.push(n.getX(k), n.getY(k), n.getZ(k)); this.col.push(cc.r * j, cc.g * j, cc.b * j); this.aux.push(o.g || 0, (o.w || 0) * ys[k], sk); } } g.dispose(); return this;
  }
  box(w: number, h: number, d: number, c: string, o: Opt & { b?: number } = {}) { const b = o.b ?? Math.min(w, h, d) * .16; return this.add(b ? rbox(w, h, d, b) : new T.BoxGeometry(w, h, d), c, o); }
  cyl(r0: number, r1: number, h: number, c: string, o: Opt & { n?: number } = {}) { return this.add(new T.CylinderGeometry(r1, r0, h, o.n || 14), c, o); }
  cone(r: number, h: number, c: string, o: Opt & { n?: number } = {}) { return this.add(new T.ConeGeometry(r, h, o.n || 12), c, o); }
  sph(r: number, c: string, o: Opt & { n?: number } = {}) { const n = o.n || 14; return this.add(new T.SphereGeometry(r, n, Math.ceil(n * .7)), c, o); }
  ico(r: number, c: string, o: Opt & { n?: number } = {}) { return this.add(new T.IcosahedronGeometry(r, o.n ?? 1), c, { f: true, ...o }); }
  tor(r: number, t: number, c: string, o: Opt & { n?: number; a?: number } = {}) { return this.add(new T.TorusGeometry(r, t, 7, o.n || 18, o.a || Math.PI * 2), c, o); }
  cap(r: number, h: number, c: string, o: Opt = {}) { return this.add(new T.CapsuleGeometry(r, h, 5, 12), c, o); }
  /** profil tourné : [rayon, hauteur]… */
  lat(pts: [number, number][], c: string, o: Opt & { n?: number } = {}) { return this.add(new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(pts.length * 4).map(v => (v.x = Math.max(0, v.x), v)), o.n || 22), c, o); }
  /** plaque découpée dans un tracé, couchée face à l'avant */
  cut(pts: [number, number][], d: number, c: string, o: Opt = {}) { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); return this.add(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, { f: true, ...o }); }
  get empty() { return !this.pos.length; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3)); g.setAttribute('aux', new T.Float32BufferAttribute(this.aux, 3)); g.computeBoundingSphere(); return g; }
}
const RB = new Map<string, T.BufferGeometry>(); const rbox = (w: number, h: number, d: number, b: number) => { const k = [w, h, d, b].map(x => x.toFixed(3)).join(); let g = RB.get(k); if (!g) { g = new RoundedBoxGeometry(w, h, d, 2, Math.min(b, w / 2.01, h / 2.01, d / 2.01)); RB.set(k, g); } return g; };

/** horloge du vent et des lumières, commune à tous les matériaux */
export const U = { t: { value: 0 }, rim: { value: new T.Color('#fff') }, rimK: { value: .25 } };
/** matières au choix, calculées par la carte graphique : rien à télécharger. `p` : pour un coureur, `b` : pour les barrières, `t` : pour les dalles (deux teintes) */
export const TEX: { id: string; n: string; p?: 1; b?: 1; t?: [string, string] }[] = [
  { id: 'uni', n: 'Uni', p: 1, b: 1 }, { id: 'rayures', n: 'Rayures', p: 1, b: 1 }, { id: 'pois', n: 'Pois', p: 1, b: 1 }, { id: 'damier', n: 'Damier', p: 1, b: 1 }, { id: 'bois', n: 'Bois', p: 1, b: 1, t: ['#ecc690', '#d2a067'] }, { id: 'marbre', n: 'Marbre', p: 1, b: 1, t: ['#f1eee8', '#b9bec6'] }, { id: 'cuir', n: 'Cuir', p: 1, b: 1, t: ['#a8623a', '#8a4a28'] },
  { id: 'tricot', n: 'Tricot', p: 1, b: 1, t: ['#f0e2cc', '#dcc5a3'] }, { id: 'ecailles', n: 'Écailles', p: 1 }, { id: 'metal', n: 'Métal', p: 1, b: 1, t: ['#d3dae4', '#a3adbb'] }, { id: 'or', n: 'Or', p: 1 }, { id: 'gelee', n: 'Gelée', p: 1, b: 1 }, { id: 'galaxie', n: 'Galaxie', p: 1 }, { id: 'terrazzo', n: 'Terrazzo', p: 1, b: 1, t: ['#f6f1e7', '#e6ddcd'] }, { id: 'brique', n: 'Brique', b: 1 }, { id: 'ardoise', n: 'Ardoise', t: ['#7a8794', '#66727f'] }];
const TXH = `
varying vec3 vP,vL,vNo;varying float vSk;float hB=0.,hK=0.;vec3 eT=vec3(0.);float mR=-1.;
float a3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float z3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(a3(i),a3(i+vec3(1,0,0)),f.x),mix(a3(i+vec3(0,1,0)),a3(i+vec3(1,1,0)),f.x),f.y),mix(mix(a3(i+vec3(0,0,1)),a3(i+vec3(1,0,1)),f.x),mix(a3(i+vec3(0,1,1)),a3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float b3(vec3 p){return z3(p)*.55+z3(p*2.1+5.)*.3+z3(p*4.3+9.)*.15;}
vec3 tx(vec3 c){vec3 p=vP;float lu=dot(c,vec3(.3,.59,.11));vec3 alt=lu>.55?c*.42:mix(c,vec3(1.),.78);vec3 an=abs(vNo);
#if RND==1
 vec2 u=vec2(atan(p.x,p.z)*1.2732,p.y*5.);vec3 gr=vec3(p.x*13.,p.y*3.,p.z*13.);
#else
 vec2 u=(an.y>.6?p.xz:an.x>an.z?p.zy:p.xy)*5.;vec3 gr=vec3(p.x*2.6,p.y*13.,p.z*13.);
#endif
#if TEX==1
#if RND==1
 float s=abs(fract(p.y*4.6)-.5);
#else
 float s=abs(fract((p.x+p.y+p.z)*2.4)-.5);
#endif
 c=mix(c,alt,smoothstep(.24,.27,s));
#elif TEX==2
 vec2 q=u;q.x+=.5*mod(floor(q.y),2.);c=mix(alt,c,smoothstep(.27,.31,length(fract(q)-.5)));
#elif TEX==3
 vec2 q=floor(u);c=mix(c,alt,mod(q.x+q.y,2.));
#elif TEX==4
 float n=b3(gr*.55),l=fract(n*5.),k=smoothstep(0.,.35,l)*smoothstep(1.,.6,l);c=mix(vec3(.60,.33,.14),c,PNT)*(.74+.36*k)*(.93+.14*z3(gr*3.));hB=k*.005+z3(gr*3.)*.003;hK=1.;mR=.55;
#elif TEX==5
 float f=b3(p*3.2),v=abs(sin(p.x*4.+p.y*3.2+p.z*2.5+f*9.)),w=abs(sin(p.x*7.-p.y*6.+p.z*5.+f*14.));c=mix(c,vec3(1.),.10+.16*f);c=mix(c,lu>.55?c*.45:vec3(1.),.85*smoothstep(.16,.0,v)+.4*smoothstep(.10,.0,w));mR=.16;
#elif TEX==6
 float n=z3(p*46.),m=z3(p*23.+4.);hB=(n*.6+m)*.008;hK=1.;c*=.62+.26*n*m+.18*b3(p*4.);mR=.42;
#if RND==1
 float st=step(abs(p.y-.30),.011)*step(fract(u.x*2.2),.62);
#elif RND==2
 vec2 e=abs(vL.xz);float st=step(abs(max(e.x,e.y)-.345),.009)*step(fract((e.x>e.y?vL.z:vL.x)*11.),.62);
#else
 float st=step(abs(abs(p.y-.27)-.15),.012)*step(fract(p.x*9.),.62);
#endif
 c=mix(c,vec3(.97,.88,.70),st);
#elif TEX==7
 vec2 q=u*vec2(2.,2.6);float x=abs(fract(q.x)-.5),y=fract(q.y+x*1.5),row=floor((q.y+x*1.5)/3.);float h=sin(y*3.1416)*(1.-2.2*abs(x-.25));hB=h*.03;hK=1.;c=mix(c,alt,step(4.,mod(row,5.))*.85)*(.66+.42*h);mR=1.;
#elif TEX==8
 vec2 q=u*vec2(1.,1.35);float d=9.;vec3 cc=c;for(int j=0;j<2;j++){float r=floor(q.y)+float(j);vec2 g=vec2(fract(q.x+.5*mod(r,2.))-.5,q.y-r);float e=length(g*vec2(1.,.8)-vec2(0.,.0));if(e<.62&&g.y<.5){d=e;break;}}float k=clamp(d/.62,0.,1.);c=mix(c*1.12,c*.42,smoothstep(.5,1.,k));hB=-(k*k)*.03;hK=1.;mR=.35;
#elif TEX==9||TEX==10
 mR=.28;
#elif TEX==11
 float f=z3(p*9.);eT=c*(.30+.22*f)+vec3(.35)*smoothstep(.80,.86,z3(p*17.));c*=.62;mR=.06;
#elif TEX==12
 float f=b3(p*4.5),g=b3(p*4.+7.);vec3 k=vec3(.030,.024,.10);k=mix(k,c,smoothstep(.46,.70,f)*.9);k=mix(k,vec3(.55,.75,1.),smoothstep(.56,.78,g)*.55);vec3 s=p*26.,i=floor(s);float r=a3(i);eT=k*.45+vec3(1.)*step(.955,r)*smoothstep(.34,.05,length(fract(s)-.5));c=k;mR=.3;
#elif TEX==13
 vec2 s=u*1.9,i=floor(s),f=fract(s);float d=9.,id=0.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float r=a3(vec3(i+g,1.)),r2=a3(vec3(i+g,7.));float e=length(g+vec2(r,r2)-f)*(1.+.8*r);if(e<d){d2=d;d=e;id=a3(vec3(i+g,3.));}else d2=min(d2,e);}float m=smoothstep(.36,.31,d)*smoothstep(.02,.07,d2-d);vec3 ch=id<.3?alt:id<.55?c*.45:id<.8?vec3(.93,.60,.40):vec3(.36,.55,.55);c=mix(c,ch,m);mR=.3;
#elif TEX==14
 vec2 q=u*vec2(.86,1.62);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float j=smoothstep(.0,.05,min(f.x,1.-f.x))*smoothstep(.0,.10,min(f.y,1.-f.y));c=mix(vec3(.93,.88,.80),c*(.78+.40*a3(vec3(floor(q),2.))),j);hB=j*.018;hK=1.;
#elif TEX==15
 float n=b3(p*5.);c*=.84+.3*n;c*=1.-.25*smoothstep(.03,.0,abs(fract(n*4.)-.5));hB=n*.02;hK=1.;mR=.7;
#endif
 return c;}`;
const N = (id?: string) => Math.max(0, TEX.findIndex(t => t.id === id));
/** `tex` : matière ; `sur` : ce qu'elle habille, 1 coureur (motif enroulé), 2 dalles, 0 barrière */
export function matter(o: { ghost?: boolean; rough?: number; tex?: string; sur?: 0 | 1 | 2 } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .82, metalness: 0, transparent: !!o.ghost, opacity: o.ghost ? .74 : 1 }), tint = { value: new T.Color('#fff') }, mix = { value: 0 }, n = N(o.tex);
  m.defines = { ...m.defines, TEX: n, RND: o.sur || 0, PNT: o.sur === 2 ? '1.' : '.58' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uT: U.t, uRim: U.rim, uRimK: U.rimK, uTint: tint, uMix: mix });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux;uniform float uT;varying float vGl;\n#if TEX>0\nvarying vec3 vP,vL,vNo;varying float vSk;\n#endif').replace('#include <begin_vertex>', `#include <begin_vertex>
#if TEX>0
vP=vL=position;vNo=normal;vSk=aux.z;
#ifdef USE_INSTANCING
vP+=instanceMatrix[3].xyz;
#endif
#endif
vGl=aux.x;if(aux.y>0.){float q=uT*1.6+position.x*2.3+position.z*1.7;transformed.x+=sin(q)*aux.y*.05;transformed.z+=cos(q*.8)*aux.y*.04;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl;uniform vec3 uRim,uTint;uniform float uRimK,uMix;\n#if TEX>0' + TXH + '\n#endif')
      .replace('#include <color_fragment>', '#include <color_fragment>\n#if TEX>0\nif(vSk>.5)diffuseColor.rgb=tx(diffuseColor.rgb);\n#endif\ndiffuseColor.rgb=mix(diffuseColor.rgb,uTint,uMix);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#if TEX>0\nif(mR>=0.)roughnessFactor=mR;\n#endif')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#if TEX>0
if(hK>0.){vec3 sx=-dFdx(vViewPosition),sy=-dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(hB)*r1+dFdy(hB)*r2);normal=normalize(abs(dt)*normal-g*clamp(1.6-fwidth(vP.x+vP.y)*14.,.25,1.));}
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if TEX==9||TEX==10
if(vSk>.5){vec3 r=reflect(-normalize(vViewPosition),normal);float h=r.y*.75+r.z*.25;float k=smoothstep(-.35,.1,h)*.45+smoothstep(.18,.24,h)*.35+smoothstep(.72,.9,h)*.6;
#if TEX==10
vec3 b=mix(vec3(1.,.62,.13),diffuseColor.rgb,.12);
#else
vec3 b=mix(diffuseColor.rgb,vec3(1.),.22);
#endif
totalEmissiveRadiance+=b*b*(.02+k*.95)+vec3(.45)*smoothstep(.86,.97,h);diffuseColor.rgb=b*.24;}
#elif TEX>0
totalEmissiveRadiance+=eT;
#endif
totalEmissiveRadiance+=diffuseColor.rgb*vGl;{float q=1.-saturate(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=uRim*diffuseColor.rgb*q*q*q*uRimK;}`); };
  m.userData = { tint, mix }; return m;
}
