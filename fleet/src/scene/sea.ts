/* FLEET — la mer : un seul grand plan, dessiné par la carte graphique. Il porte les deux grilles, les marques, les ondes, l'écume des coques et le radar. */
import * as T from 'three';
export const RIP = 12, HULLS = 30;
/** bruit doux, réseau de reflets, grain et points, sur un carreau de 256 */
function noiseTex() {
  const Z = 256, o = new Uint8Array(Z * Z * 4), H = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, S = (t: number) => t * t * (3 - 2 * t);
  const N = (x: number, y: number, p: number, s: number) => { const X = Math.floor(x), Y = Math.floor(y), u = S(x - X), v = S(y - Y), w = (a: number, b: number) => H(a % p, b % p, s), a = w(X, Y), b = w(X + 1, Y), c = w(X, Y + 1), d = w(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }, F = (u: number, v: number, f: number, s: number) => { let r = 0, a = .5; for (let i = 0; i < 4; i++) { r += a * N(u * f, v * f, f, s + i); a /= 2; f *= 2; } return r / .9375; };
  const C = 7; for (let j = 0, k = 0; j < Z; j++) for (let i = 0; i < Z; i++, k += 4) { const u = i / Z, v = j / Z, wx = (F(u, v, 5, 3) - .5) * .9, wy = (F(u, v, 5, 8) - .5) * .9, x = u * C + wx, y = v * C + wy, X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = ((X + p) % C + C) % C, cy = ((Y + q) % C + C) % C, d = Math.hypot(X + p + H(cx, cy, 21) - x, Y + q + H(cx, cy, 22) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } o[k] = F(u, v, 4, 1) * 255; o[k + 1] = Math.min(1, (b - a) * 1.6) * 255; o[k + 2] = F(u, v, 24, 5) * 255; o[k + 3] = H(i, j, 40) * 255; }
  const t = new T.DataTexture(o, Z, Z); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const VS = `varying vec3 P;varying float D;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;vec4 e=viewMatrix*w;D=-e.z;gl_Position=projectionMatrix*e;}`;
const FS = `
precision highp float;varying vec3 P;varying float D;
uniform float t,n,show,sweep,far,near;uniform int mode;uniform vec2 o0,o1,flow,lit;uniform sampler2D d0,d1,nz;uniform vec3 cA,cB,cF,cG,cH,cK,cM,fog;uniform vec4 rip[${RIP}],hull[${HULLS}];uniform float hw[${HULLS}];uniform vec4 aim;
float cap(vec2 p,vec4 s){vec2 a=p-s.xy,b=s.zw-s.xy;return length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-4),0.,1.));}
float aa(float d,float w){return smoothstep(w,-w,d);}
/* une grille : quadrillage, marques, visée */
vec3 board(vec3 c,vec2 p,vec2 o,sampler2D d,float foe,float li,float wv){
  vec2 u=(p-o)/n+.5,e=abs(u-.5)*n;float px=max(fwidth(p.x),fwidth(p.y))*1.1,ed=max(e.x,e.y)-n*.5;if(ed>.5)return c;
  float fr=aa(abs(ed-.06)-.045,px);if(ed>0.)return mix(c,cG,fr*.95*show);
  vec2 g=u*n,f=fract(g)-.5,k=floor(g);vec4 s=texture2D(d,(k+.5)/n);float st=floor(s.r*255./16.+.5),r=length(f);
  c=mix(c,cA*(1.-.18*foe),(.26+.2*foe)*show*(st<.5||st>6.5?1.:.6));
  float gl=max(aa(.5-abs(f.x)-.016,px),aa(.5-abs(f.y)-.016,px));c=mix(c,cG,gl*(mode==4?.75:.6)*show);
  if(aim.x==foe&&aim.w>0.){float ax=step(abs(k.x-aim.y),.5),ay=step(abs(k.y-aim.z),.5);c=mix(c,cG,max(ax,ay)*.17*aim.w);}
  if(s.g>.3){float h=step(.5,fract((g.x+g.y)*2.5-t*.35));c=mix(c,vec3(.04,.05,.09),(.34+.16*h)*show);}
  if(s.b>.05){float q=.5+.5*sin(t*2.2-r*5.);c=mix(c,cK,(.12+.1*q)*show);}
  if(st>.5&&st<1.5){float ri=aa(abs(r-.25+wv*.02)-.045,px)+aa(r-.075,px);c=mix(c,cM,min(1.,ri)*.95);}
  else if(st>1.5&&st<2.5){float a=atan(f.y,f.x),z=.33+.09*cos(a*8.+.6)+.03*sin(a*5.+t*5.);c=mix(c,cH,aa(r-z,px));c=mix(c,cK,aa(r-.15-.02*sin(t*7.+k.x*3.),px));}
  else if(st>2.5&&st<3.5){float h=smoothstep(.0,.12,abs(fract((f.x+f.y)*3.)-.5)-.2);c=mix(c,mix(cH*.32,cH*.72,h),.9);float q=min(abs(f.x-f.y),abs(f.x+f.y));c=mix(c,cK,aa(max(q-.055,r-.34),px));}
  else if(st>4.5&&st<5.5)c=mix(c,cM,.42+.1*sin(t*5.));
  else if(st>5.5&&st<6.5){float h=step(.5,fract((g.x-g.y)*3.));c=mix(c,cH,.55+.25*h);}
  else if(st>6.5)c=mix(c,cK,.3+.16*sin(t*5.));
  if(sweep>=0.&&foe>.5){vec2 q=p-o;float a=mod(sweep-atan(q.y,q.x),6.2832);c+=cM*.22*exp(-a*1.7)*show*li;}
  return c;}
void main(){
  vec2 p=P.xz,q=p-flow*t;float px=fwidth(p.x)*1.2+fwidth(p.y)*.3,rp=0.,wv=0.;vec2 bend=vec2(0.);
  for(int i=0;i<${RIP};i++){vec4 r=rip[i];if(r.w<=0.)continue;float a=t-r.z;if(a<0.||a>3.2)continue;vec2 v=p-r.xy;float l=length(v),R=a*2.5+.12,w=exp(-a*1.35)*r.w;float k=exp(-pow((l-R)*(4.-a),2.))+.6*exp(-pow((l-R*.62)*(5.-a),2.));rp+=k*w;bend+=v/max(l,.1)*k*w*.5;}
  q+=bend;vec3 c;
  if(mode==0||mode==6||mode==7||mode==9){
    /* houle : deux hauteurs qui se croisent, leur pente fait la lumière, le ciel et les éclats du soleil */
    vec2 E=vec2(.16,0.);float t1=t*.011,t2=t*.017;
    #define HT(v) (texture2D(nz,(v)*.047+vec2(t1,t1*.6)).r*1.5+texture2D(nz,(v)*.105-vec2(t2*.8,-t2)).r*.75)
    float h=HT(q),hx=HT(q+E.xy)-h,hy=HT(q+E.yx)-h;vec3 N=normalize(vec3(-hx*3.4,1.,-hy*3.4)-vec3(bend.x,0.,bend.y)*.7),V=normalize(cameraPosition-P);
    float a=texture2D(nz,q*.021+vec2(t*.004,0.)).r,crest=smoothstep(1.22,1.62,h),fr=pow(1.-max(dot(N,V),0.),3.),df=dot(N,normalize(vec3(-.5,.75,-.32)));
    if(mode==7){float y=h*7.+a*2.;float k=fract(y),w=fwidth(y)*1.2;c=mix(cA,cB,smoothstep(.8,1.5,h)*.75);c=mix(c,cB,.35*smoothstep(.5,.5+w,k)*smoothstep(1.,1.-w,k));c=mix(c,cF,(smoothstep(.0,w,k)-smoothstep(.09,.09+w,k))*smoothstep(1.1,1.4,h)*.5);
      vec2 g=p*vec2(1.,2.)*1.1;g.x+=step(1.,mod(g.y,2.))*.5;vec2 f=fract(g)-vec2(.5,0.);float r=length(f*vec2(1.,.55));float sc=smoothstep(.06,.0,abs(fract(r*5.)-.5)-.32)*step(r,.5);c=mix(c,cF,sc*.075);c*=.94+.12*texture2D(nz,vec2(p.x*.02,p.y*.7)).b;}
    else if(mode==9){vec2 T=(p+N.xz*.42)/1.6,f=abs(fract(T)-.5);float j=aa(.5-max(f.x,f.y)-.022,px*.7),id=texture2D(nz,(floor(T)+.5)/256.).a;c=mix(cB,cA,.35+.3*a+.16*step(.8,id));c=mix(c,vec3(1.),j*.5);float m1=texture2D(nz,q*.07+vec2(t*.012,t*.008)+h*.03).g,m2=texture2D(nz,q*.06+vec2(-t*.01,t*.011)+.37).g;c+=vec3(.9,1.,1.)*pow(1.-min(m1,m2),9.)*.42;}
    else{c=mix(cA*.8,cA,smoothstep(.3,.75,a));c=mix(c,cB,clamp((h-.85)*.95+(df-.72)*1.1,0.,.8));float m1=texture2D(nz,q*.11+vec2(t*.014,t*.009)+h*.05).g,m2=texture2D(nz,q*.093+vec2(-t*.012,t*.011)+.37).g;c=mix(c,mix(cB,cF,.25),pow(1.-min(m1,m2),7.)*.42*smoothstep(.35,.7,a));}
    c=mix(c,fog,fr*(mode==7?.12:.3));vec3 Hv=normalize(V+normalize(vec3(-.42,.62,-.5)));float g=texture2D(nz,q*.33+vec2(t*.05,-t*.03)).b*texture2D(nz,q*.27-vec2(t*.04,t*.05)).b,sp=pow(max(dot(N,Hv),0.),70.);c+=(mode==7?cF*.25:vec3(1.,.97,.88))*(sp*.5+smoothstep(.36,.54,g)*smoothstep(.9,1.,dot(N,Hv))*(.8-.45*show));
    if(mode!=7&&mode!=9){float lace=texture2D(nz,q*.3+N.xz*.4).g,wf=crest*smoothstep(.45,.62,texture2D(nz,q*.16).b);c=mix(c,cF,wf*(1.-smoothstep(.08,.34,lace))*(.7-.5*show));}
    if(mode==6){vec2 e0=abs(p-o0),e1=abs(p-o1);float D0=max(e0.x,e0.y)+(1.-lit.x)*9.,D1=max(e1.x,e1.y)+(1.-lit.y)*9.,lim=n*.5+.9,out_=show<.5?1.:smoothstep(lim-.4,lim+1.6,min(D0,D1));vec2 z=(p-flow*t*.35)*.058+vec2(t*.0006,0.);vec4 v=texture2D(nz,z);float ed=v.g+(texture2D(nz,z*4.).b-.5)*.16,th=mix(1.6,.2,out_)+.1*sin(t*.5+a*9.);float fl=smoothstep(th,th+.035,ed),sh=smoothstep(th-.13,th,ed);c=mix(c,mix(cB,cF,.4),sh*.55);float tx=texture2D(nz,z*7.).r;c=mix(c,cF*(.84+.2*tx)*mix(vec3(.8,.93,1.),vec3(1.),smoothstep(th+.03,th+.2,ed)),fl);
      float b2=texture2D(nz,q*.21+.3).g+(texture2D(nz,q*.6).b-.5)*.3;c=mix(c,cF*.96,smoothstep(.72,.76,b2)*step(.62,texture2D(nz,q*.05).b+.12)*(1.-out_)*.0);}
    if(mode==9){float z=texture2D(nz,p*.045+vec2(t*.002,0.)).r+(texture2D(nz,p*.4).g-.4)*.12;vec2 e0=abs(p-o0),e1=abs(p-o1);float lim=n*.5+.7,o=show<.5?.4:smoothstep(lim,lim+1.4,min(max(e0.x,e0.y)+(1.-lit.x)*9.,max(e1.x,e1.y)+(1.-lit.y)*9.));float fz=smoothstep(.0,.05,z-mix(1.3,.52,o)),bu=texture2D(nz,p*.75).g;c=mix(c,vec3(.93,.97,1.)*(.86+.18*smoothstep(.02,.35,bu)),fz);}
  }
  else if(mode==8){vec2 z=q*.07;float w=texture2D(nz,z*.5+vec2(t*.004,t*.002)).r,ed=texture2D(nz,z+w*.16+vec2(t*.0016,0.)).g,e2=texture2D(nz,z*2.7+w*.3-vec2(0.,t*.002)).g,tx=texture2D(nz,q*.31).r;float hot=1.-smoothstep(.0,.2+.2*w,ed),h2=(1.-smoothstep(.0,.13,e2))*smoothstep(.42,.62,w);float pu=.82+.18*sin(t*1.3+w*20.);c=cA*(.55+1.1*tx+.35*smoothstep(.2,.8,ed));c=mix(c,cB*.55,smoothstep(.3,.0,ed)*.5);c=mix(c,cB,clamp(hot+h2*.75,0.,1.)*pu);c=mix(c,cF,pow(clamp(hot,0.,1.),3.)*pu*.9);c+=cB*rp*.9;}
  else if(mode==5){float a=texture2D(nz,q*.031+vec2(t*.006,0.)).r,b=texture2D(nz,q*.021-vec2(0.,t*.005)).r;float w=smoothstep(.36,.64,(a+b)*.5);c=mix(cA*.8,mix(cA,cB,.6),w);
    /* fond de sable ridé, taches de roche, rayons qui dansent */
    float ri=p.y*3.4+sin(p.x*.9+a*5.)*1.1+a*6.;c*=.88+.16*sin(ri)+.1*texture2D(nz,p*.35).b;float rk=smoothstep(.56,.66,texture2D(nz,p*.036+.4).r+.1*texture2D(nz,p*.4).r);c=mix(c,cA*.5*(.7+.6*texture2D(nz,p*.22).b),rk*.7);
    float m1=texture2D(nz,q*.075+vec2(t*.013,t*.008)+a*.05).g,m2=texture2D(nz,q*.066+vec2(-t*.011,t*.01)+.37).g;c+=mix(cB,cF,.4)*pow(1.-min(m1,m2),6.)*.5*(.4+.6*w);}
  else if(mode==1){vec2 z=p-flow*t*.25;float a=texture2D(nz,z*.017).r,b=texture2D(nz,z*.026+.4+a*.12).r,d=texture2D(nz,z*.06+b*.1).r;c=mix(cA,cB,smoothstep(.42,.75,b)*.85);c=mix(c,cF*.75,smoothstep(.55,.8,a*.55+d*.5)*.6);c+=cF*.1*smoothstep(.5,.8,d);
    for(int i=0;i<3;i++){float f=1.6+float(i)*1.1;vec2 g=z*f+float(i)*7.3,k=floor(g),h=texture2D(nz,(k+.5)/256.).aa;h.y=texture2D(nz,(k.yx+40.5)/256.).a;vec2 e=fract(g)-.2-h*.6;float s=step(.9,h.x)*exp(-dot(e,e)*(420.-float(i)*70.));c+=s*(1.4+.6*sin(t*2.+h.y*30.))*mix(vec3(1.),cF,h.y*.6);}c+=cB*rp*1.6;}
  else if(mode==2){float a=texture2D(nz,q*vec2(.03,.012)+vec2(0.,t*.01)).r,b=texture2D(nz,q*vec2(.12,.03)-vec2(0.,t*.02)).b;c=mix(cA,cB,smoothstep(.35,.7,a));c+=cF*smoothstep(.52,.72,b)*smoothstep(.4,.8,a)*.55;c+=cG*smoothstep(.55,.75,texture2D(nz,q*vec2(.1,.025)+.5).b)*smoothstep(.55,.3,a)*.35;vec2 g=abs(fract(q*.5)-.5);float l=aa(.5-max(g.x,g.y)-.012,px*.5);c+=mix(cF,cG,step(.5,a))*l*.22;c+=cG*rp*.7;}
  else if(mode==3){float a=texture2D(nz,q*.02+vec2(t*.004,0.)).r,b=texture2D(nz,q*.045+vec2(t*.006,.3)+a*.07).r,d=texture2D(nz,q*.11+b*.1).r;float h=a*.5+b*.35+d*.15,h2=texture2D(nz,(q+vec2(.5,.7))*.045+vec2(t*.006,.3)+a*.07).r;c=mix(cA,cB,smoothstep(.36,.6,h));c=mix(c,cF,smoothstep(.52,.68,h)*.9);c*=1.+clamp((b-h2)*1.6,-.22,.2);c=mix(c,cF,min(1.,rp));}
  else{c=mix(cA,cB,texture2D(nz,p*.3).b);float y=p.y*4.+.5,l=aa(abs(fract(p.y+.5)-.5)-.012,px),m=aa(abs(fract(y)-.5)-.022,px*4.),v=aa(abs(fract(p.x+.5)-.5)-.011,px);c=mix(c,cG,m*.17);c=mix(c,vec3(.32,.26,.55),max(l,v)*.34*(1.-show*.4));float mg=aa(abs(p.x+10.6)-.035,px);c=mix(c,vec3(.85,.12,.2),mg*.75);c=mix(c,cF,clamp(rp*.6,0.,.5)*step(.3,fract(length(bend)*18.)));}
  /* écume autour des coques, ou halo */
  float fo=0.;for(int i=0;i<${HULLS};i++){if(hw[i]<=0.)continue;float d=cap(p,hull[i])-hw[i];float z=texture2D(nz,p*.35+vec2(t*.05,-t*.03)).b;if(d>.7)continue;float la=texture2D(nz,p*.55+vec2(t*.04,t*.03)).g;c*=1.-.3*smoothstep(.34,.0,d);float dn=smoothstep(-.16,-.03,d);fo=max(fo,dn*aa(d-.015-.05*z,px+.02)*.8+dn*smoothstep(.34,.02,d)*(1.-smoothstep(.1,.36,la+d*.7))*.95+.55*aa(abs(d-.3-.06*sin(t*1.4+p.x))-.012-.02*z,px)*step(.5,z));}
  if(mode==0||mode==6||mode==7||mode==9)c=mix(c,cF,min(1.,fo)*.9);else if(mode==8)c=mix(c,mix(cB,cF,.5),min(1.,fo)*.9);else if(mode==1||mode==2)c+=(mode==2?cG:cB)*fo*.35;
  if(mode==0||mode==5||mode==6||mode==7||mode==9)c=mix(c,cF,clamp(rp*.8,0.,.75)*(.35+.65*smoothstep(.42,.08,texture2D(nz,p*.42+bend*.2).g)));
  if(show>0.){wv=sin(t*2.+p.x+p.y);if(lit.x>0.)c=mix(c,board(c,p,o0,d0,0.,lit.x,wv),lit.x);if(lit.y>0.)c=mix(c,board(c,p,o1,d1,1.,lit.y,wv),lit.y);}
  c=mix(c,fog,smoothstep(near,far,D));gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
export type Cells = { a: Uint8Array; tex: T.DataTexture };
export class Sea {
  m: T.Mesh; u: Record<string, { value: any }>; cells: [Cells, Cells]; private ri = 0;
  constructor() {
    const mk = (): Cells => { const a = new Uint8Array(4 * 100), tex = new T.DataTexture(a, 10, 10); tex.needsUpdate = true; return { a, tex }; }; this.cells = [mk(), mk()]; const V = (n: number) => Array.from({ length: n }, () => new T.Vector4(0, 0, -9, 0)), C = () => ({ value: new T.Color() });
    this.u = { t: { value: 0 }, n: { value: 10 }, show: { value: 1 }, sweep: { value: -1 }, near: { value: 40 }, far: { value: 90 }, mode: { value: 0 }, o0: { value: new T.Vector2() }, o1: { value: new T.Vector2() }, flow: { value: new T.Vector2() }, lit: { value: new T.Vector2(1, 1) }, d0: { value: this.cells[0].tex }, d1: { value: this.cells[1].tex }, nz: { value: noiseTex() }, cA: C(), cB: C(), cF: C(), cG: C(), cH: C(), cK: C(), cM: C(), fog: C(), rip: { value: V(RIP) }, hull: { value: V(HULLS) }, hw: { value: new Array(HULLS).fill(0) }, aim: { value: new T.Vector4() } };
    this.m = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u })); this.m.rotation.x = -Math.PI / 2; this.m.frustumCulled = false;
  }
  grid(n: number) { this.u.n.value = n; for (const k of [0, 1] as const) { this.cells[k].tex.dispose(); const a = new Uint8Array(4 * n * n), tex = new T.DataTexture(a, n, n); tex.needsUpdate = true; this.cells[k] = { a, tex }; this.u['d' + k].value = tex; } }
  /** état (0 à 7), tempête, sonar */
  set(w: 0 | 1, st: ArrayLike<number>, storm: Set<number> | null, scan: Set<number> | null) { const { a, tex } = this.cells[w]; for (let i = 0; i < a.length / 4; i++) { a[i * 4] = (st[i] || 0) * 16; a[i * 4 + 1] = storm?.has(i) ? 255 : 0; a[i * 4 + 2] = scan?.has(i) ? 255 : 0; } tex.needsUpdate = true; }
  ripple(x: number, z: number, k = 1, at = 0) { this.u.rip.value[this.ri].set(x, z, this.u.t.value + at, k); this.ri = (this.ri + 1) % RIP; }
}
