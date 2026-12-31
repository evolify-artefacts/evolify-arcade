/* CHECKMATE — les matières. Aucune image : tout est calculé dans la carte graphique, en 3D dans la masse de la pièce. */
import * as T from 'three';

export type Kind = 'bois' | 'marbre' | 'metal' | 'cristal' | 'cosmos' | 'pierre' | 'laque' | 'neon' | 'vinyle' | 'mat' | 'glace' | 'lave' | 'jade' | 'cuir' | 'velours' | 'faience' | 'bronze' | 'carbone' | 'eau' | 'nacre' | 'glacee';
export interface Skin {
  k: Kind;
  /** couleur principale, couleur des veines ou du grain, lueur */
  a: string; b?: string; g?: string;
  rough?: number; metal?: number; scale?: number; glow?: number; coat?: number;
}
const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec3(7.1,3.7,5.3);a*=.5;}return s/.9375;}
float crack(vec3 p){vec3 q=p+.55*vec3(ns(p*1.7),ns(p*1.7+9.),ns(p*1.7+21.));return 1.-smoothstep(0.,.13,abs(fbm(q*1.6)-.5));}
/* cellules : x = distance au bord, y = hasard de la cellule */
vec2 cel(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);float h=h31(i+g);vec3 o=g+vec3(h,fract(h*57.3),fract(h*131.7))*.8+.1-f;float d=dot(o,o);if(d<a){b=a;a=d;k=h;}else if(d<b)b=d;}return vec2(sqrt(b)-sqrt(a),k);}
`;
/* p : position dans la matière · c couleur · r rugosité · m métal · e lueur · h relief */
const BODY: Record<Kind, string> = {
  bois: `vec3 q=p*vec3(1.,.16,1.)+.05*vec3(ns(p*3.),0.,ns(p*3.+5.));float d=length(q.xz+vec2(.9,.35))*9.+fbm(p*vec3(1.6,.35,1.6))*4.;float ring=pow(.5+.5*sin(d*2.4),1.4);float gr=ns(p*vec3(46.,2.2,46.));float g2=ns(p*vec3(120.,4.,120.));c=mix(A,B,clamp(ring*.40+gr*.34+g2*.18-.08,0.,1.));r+=.12*gr;`,
  marbre: `float w=fbm(p*1.5);float f1=fbm(p*1.1+w*1.6+3.);float f2=fbm(p*2.7+w*2.+11.);float v=smoothstep(.030,.0,abs(f1-.5))*smoothstep(.35,.65,w);float v2=smoothstep(.022,.0,abs(f2-.52))*.45*smoothstep(.40,.62,f1);c=mix(A*(.90+.14*w),B,clamp(v*.8+v2+.12*smoothstep(.12,.0,abs(f1-.5)),0.,1.));`,
  metal: `float s=ns(p*vec3(3.,130.,3.));float f=fbm(p*3.);c=mix(A,B,.18*f+.10*s);r=clamp(r+.12*(s-.5),.06,1.);`,
  cristal: `float w=fbm(p*2.2);c=A*(.85+.3*w);`,
  cosmos: `float n=fbm(p*2.4+uT*.02);float n2=fbm(p*5.+vec3(4.));c=mix(A,B,smoothstep(.35,.75,n));vec3 q=p*26.;float st=h31(floor(q));vec3 f=fract(q)-.5;float tw=.6+.4*sin(uT*2.+st*90.);e+=step(.955,st)*smoothstep(.32,.0,length(f))*tw*GL*uG;e+=GL*pow(n2,3.)*uG*.25;`,
  pierre: `float n=fbm(p*7.);float s=ns(p*48.);c=mix(A,B,clamp(n*1.3-.25+.35*(s-.5),0.,1.));h=n*.055+s*.008;r+=.1*s;`,
  laque: `float n=ns(p*70.);c=A*(.97+.05*fbm(p*3.));c+=B*step(.965,n)*.5;`,
  neon: `c=A;float l=smoothstep(.93,1.,sin(p.y*70.)*.5+.5);c=mix(c,c*1.8,l*.5);`,
  vinyle: `c=A;`,
  mat: `c=A*(.985+.03*ns(p*90.));`,
  glace: `float w=fbm(p*3.);float k=crack(p*2.4);c=mix(A,B,w*.6);c+=k*.35;h=w*.03;r+=.15*k;`,
  lave: `float n=fbm(p*5.);float k=crack(p*1.7);c=mix(A,B,n);float pu=.75+.25*sin(uT*1.6+n*9.);e+=GL*pow(k,1.7)*uG*pu;h=n*.06-k*.05;`,
  cuir: `vec2 g=cel(p*11.);float n=fbm(p*3.);float cr=smoothstep(.0,.34,g.x);c=mix(B,A,clamp(n*.9+.18,0.,1.))*(.74+.26*cr)*(.95+.08*g.y);r+=.22*(1.-cr)+.10*n;h=cr*.007+n*.008;`,
  velours: `float n=ns(p*120.),w=fbm(p*vec3(4.,2.,4.));c=mix(B,A,.35+.65*w)*(.82+.30*n);h=n*.006;`,
  faience: `vec2 g=vec2(atan(p.x,p.z)*.9549,p.y*3.1+.1);g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);float d=length(f),pe=abs(d-.24-.08*cos(atan(f.y,f.x)*8.));float w=.040+.02*fbm(p*9.);float l=smoothstep(w,w-.03,pe)+smoothstep(.10,.07,d)+smoothstep(.035,.015,abs(f.y-.5));c=mix(A,B*(.8+.5*fbm(p*6.)),clamp(l,0.,1.)*uG);`,
  bronze: `float n=fbm(p*4.2),s=ns(p*40.);float k=smoothstep(.44,.66,n+.12*(s-.5));c=mix(A,B,k);m=mix(m,.15,k);r=mix(r,.82,k);h=k*.012+s*.004;`,
  carbone: `vec3 q=p*15.;vec2 g=vec2(q.x+q.z*.7,q.y+q.z*.7);vec2 i=floor(g),f=fract(g);float o=mod(i.x+i.y,2.);float t=o>.5?f.x:f.y;float s=sin(t*3.1416);float u=ns(vec3((o>.5?g.y:g.x)*9.,i.x,i.y));c=mix(B,A,s*(.65+.35*u)*(o>.5?1.:.55));r=mix(.5,.24,s);h=s*.010;`,
  eau: `float w=ns(p*4.+vec3(0.,-uT*.5,uT*.15)),v=ns(p*8.5+vec3(uT*.3,-uT*.9,0.));float k=1.-smoothstep(0.,.10,abs(w*.6+v*.4-.5));c=mix(A,B,w)+k*.26*uG;float b=h31(floor(p*17.));vec3 f=fract(p*17.)-.5;c+=step(.93,b)*smoothstep(.34,.26,length(f))*.40*uG*uG;h=(w*.6+v*.4)*.07*uG;`,
  nacre: `float w=fbm(p*2.6);float t=w*9.+p.y*3.;vec3 ir=.5+.5*cos(t+vec3(0.,2.1,4.2));c=mix(A,mix(A,B,.5)*(.55+.75*ir),.62);h=sin(t*2.)*.003;`,
  glacee: `float n=fbm(p*4.);c=mix(A,A*.86,n)*(.96+.06*ns(p*60.));vec3 q=p*11.;q.y+=n*.5;vec3 i=floor(q),f=fract(q)-.5;float o=h31(i),a=o*50.;f.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*f.xy;float sp=step(.80,o)*(1.-smoothstep(.13,.17,length(vec3(max(abs(f.x)-.24,0.),f.y,f.z))));vec3 pc=fract(o*71.)<.33?B:fract(o*71.)<.66?vec3(.05,.55,.62):vec3(1.,.55,.05);c=mix(c,pc,sp);h=n*.020+sp*.02;`,
  jade: `float w=fbm(p*2.2);float v=fbm(p*6.+w*2.);c=mix(A,B,smoothstep(.3,.75,w*.6+v*.4));`,
};
const GLASS: Partial<Record<Kind, number>> = { cristal: 1, glace: .55, jade: .32, cosmos: .18, eau: .80 };
const RIM: Partial<Record<Kind, number>> = { neon: 1.5, vinyle: .10, jade: .25, laque: .0, cosmos: .5, velours: .55, nacre: .15, eau: .35 };
const BUMP: Partial<Record<Kind, 1>> = { pierre: 1, glace: 1, lave: 1, cuir: 1, velours: 1, bronze: 1, carbone: 1, eau: 1, glacee: 1 };

export type Mat = T.MeshStandardMaterial & { u: Record<string, T.IUniform> };
export const clockU = { value: 0 };
const col = (s: string) => new T.Color(s);
export function matter(s: Skin, o: { inst?: boolean; flat?: boolean; lay?: boolean } = {}): Mat {
  const base = { roughness: s.rough ?? .5, metalness: s.metal ?? 0, flatShading: !!o.flat };
  const m = (s.coat ? new T.MeshPhysicalMaterial({ ...base, clearcoat: s.coat, clearcoatRoughness: .12 }) : new T.MeshStandardMaterial(base)) as Mat;
  const u = m.u = { uA: { value: col(s.a) }, uB: { value: col(s.b || s.a) }, uGl: { value: col(s.g || '#000') }, uG: { value: s.glow ?? 1 }, uS: { value: s.scale ?? 1 }, uSeed: { value: new T.Vector3() }, uT: clockU, uDis: { value: 0 }, uEdge: { value: col(s.g && s.g !== '#000' ? s.g : '#fff') }, uTop: { value: -9 }, uLow: { value: -9 } };
  const gl = GLASS[s.k] || 0, rim = RIM[s.k] || 0;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying float vY;uniform float uS;uniform vec3 uSeed;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvY=position.y+position.x*.55;vO=position*uS+uSeed;\n${o.inst ? '#ifdef USE_INSTANCING\nvO+=instanceMatrix[3].xyz*vec3(1.37,2.1,1.73);\n#endif' : ''}`);
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', `#include <common>\nvarying vec3 vO;varying float vY;uniform vec3 uA,uB,uGl,uEdge;uniform float uG,uT,uDis,uTop,uLow;\n${NOISE}\nvec3 mE;float mR,mM,mH;`)
      .replace('#include <color_fragment>', `
{vec3 p=${o.lay ? 'vO.yxz' : 'vO'},c=uA,A=uA,B=uB,GL=uGl,e=vec3(0.);float r=${(s.rough ?? .5).toFixed(3)},m=${(s.metal ?? 0).toFixed(3)},h=0.;${BODY[s.k]}
 diffuseColor.rgb=c;mE=e;mR=clamp(r,.04,1.);mH=h;mM=m;
 if(uDis>0.){float n=fbm(vO*5.5)*.75+.25*ns(vO*22.);float t=uDis*1.12-.06;if(n<t)discard;mE+=uEdge*smoothstep(.09,.0,n-t)*2.6;}
 if(uTop>-8.){if(vY>uTop)discard;mE+=uEdge*smoothstep(.05,.0,uTop-vY)*2.;}if(uLow>-8.){if(vY<uLow)discard;mE+=uEdge*smoothstep(.05,.0,vY-uLow)*2.;}}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mM;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=mE;
{vec3 V=normalize(vViewPosition);float fr=1.-max(dot(normal,V),0.);
${rim ? `totalEmissiveRadiance+=${s.k === 'neon' || s.k === 'cosmos' ? 'uGl' : 'mix(uA,vec3(1.),.4)'}*pow(fr,${s.k === 'neon' ? '2.2' : '3.'})*${rim.toFixed(2)}${s.k === 'neon' ? '*uG' : ''};` : ''}
${gl ? `
#ifdef USE_ENVMAP
 vec3 rf=refract(-V,normal,.66);rf=inverseTransformDirection(rf,viewMatrix);rf.y=-rf.y*.6+.25;
 vec3 g1=textureCubeUV(envMap,rf,.12).rgb;vec3 g2=textureCubeUV(envMap,-rf.zyx,.3).rgb;
 float cau=pow(max(0.,ns(vO*4.+normal*1.5)),2.);
 vec3 gg=(pow(g1,vec3(1.5))*.95+g2*.18+cau*.30)*diffuseColor.rgb*(.35+.9*pow(max(dot(normal,V),0.),1.5));
 totalEmissiveRadiance+=gg*${gl.toFixed(2)}*(1.-.35*fr);diffuseColor.rgb*=${(1 - gl * .72).toFixed(3)};
#endif` : ''}
}`);
    if (BUMP[s.k]) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float D=dot(sx,R1);vec3 g=sign(D)*(dFdx(mH)*R1+dFdy(mH)*R2);normal=normalize(abs(D)*normal-g);}`);
    /* le relief a besoin de la hauteur avant la normale : la matière est déjà évaluée dans color_fragment */
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => s.k + (s.coat ? 'c' : '') + (o.inst ? 'i' : '') + (o.lay ? 'l' : '') + (s.rough ?? .5).toFixed(3) + 'm' + (s.metal ?? 0).toFixed(3);
  return m;
}
