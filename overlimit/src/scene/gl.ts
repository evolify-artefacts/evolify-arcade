/* OVERLIMIT — le rendu WebGL 2, écrit à la main : mur d'enceintes éclairé, ombres, cartes souples et particules */
const CV = `#version 300 es
layout(location=0) in vec2 q; uniform vec4 uView; uniform vec4 uPos; uniform vec4 uTurn; uniform vec2 uSize; out vec2 uv; out vec3 nrm; out vec2 wp; const float D=1100.;
void main(){ vec2 s=uSize; vec3 p=vec3(q*s,0.); vec3 n=vec3(0.,0.,1.); vec2 d=vec2(cos(uTurn.w),sin(uTurn.w)); float k=uTurn.z/s.y; if(abs(k)>1e-5){ float t=dot(p.xy,d); float a=t*k; p.xy+=d*(sin(a)/k-t); p.z=(1.-cos(a))/k*-1.; n=vec3(d*sin(a),cos(a)); }
 float c=cos(uTurn.y),z=sin(uTurn.y); p=vec3(p.x*c+p.z*z,p.y,-p.x*z+p.z*c); n=vec3(n.x*c+n.z*z,n.y,-n.x*z+n.z*c); c=cos(uTurn.x); z=sin(uTurn.x); p.xy=vec2(p.x*c-p.y*z,p.x*z+p.y*c); n.xy=vec2(n.x*c-n.y*z,n.x*z+n.y*c); p+=uPos.xyz; float w=(D-p.z)/D; vec2 v=(p.xy-uView.zw)/uView.xy*2.; uv=q+.5; nrm=n; wp=p.xy; gl_Position=vec4(v.x,-v.y,-p.z/900.*w,w); }`;
const CF = `#version 300 es
precision highp float; in vec2 uv; in vec3 nrm; in vec2 wp; out vec4 o; uniform sampler2D uTex,uMat; uniform vec4 uFace,uBack; uniform vec4 uLook; uniform vec4 uGlow; uniform vec4 uTone; uniform vec2 uSize; uniform vec4 uSpot; uniform float uT,uIce;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 rainbow(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
void main(){ bool f=gl_FrontFacing; vec2 u=f?uv:vec2(1.-uv.x,uv.y); vec4 r=f?uFace:uBack; vec2 t=r.xy+u*r.zw; vec2 gx=dFdx(uv)*r.zw*(f?1.:-1.),gy=dFdy(uv)*r.zw; vec3 c=textureGrad(uTex,t,gx,gy).rgb; vec3 m=textureGrad(uMat,t,gx,gy).rgb;
 vec2 p=(uv-.5)*uSize; float R=uSize.x*.1; vec2 e=abs(p)-uSize*.5+R; float sd=length(max(e,0.))+min(max(e.x,e.y),0.)-R; float aa=max(fwidth(sd),.01); float al=1.-smoothstep(-aa,0.,sd); if(al<.02) discard;
 vec3 n=normalize(f?nrm:-nrm); vec2 q=2./vec2(320.,448.)*r.zw; float ex=texture(uMat,t+vec2(q.x,0.)).g-texture(uMat,t-vec2(q.x,0.)).g, ey=texture(uMat,t+vec2(0.,q.y)).g-texture(uMat,t-vec2(0.,q.y)).g; vec3 nn=normalize(n+vec3(-ex,-ey,0.)*.55);
 vec3 L=normalize(vec3(-.45,-.62,.9)); float gloss=f?uLook.x:uLook.z, foil=f?uLook.y:uLook.w; float sh=1.+.95*(dot(nn,L)-L.z); vec3 hv=normalize(L+vec3(0.,0.,1.)); vec2 tl=uTone.zw; float sweep=dot(nn.xy,vec2(2.2,1.7))+(uv.x*.55+uv.y*.8)+tl.x*.9+tl.y*.7;
 if(m.r>.02){ if(foil>1.5){ vec3 b=rainbow(sweep*1.3+m.g*.4); c=mix(c,c*.55+b*.62,m.r*.62); c+=pow(max(0.,sin(sweep*7.+m.g*4.)),12.)*.38*m.r; } else if(foil>.5){ float g=.5+.5*sin(sweep*5.2); c=mix(c,c*(.62+.85*g)+pow(g,14.)*vec3(.5,.42,.25),m.r); } }
 c*=sh; c+=gloss*(pow(max(0.,dot(nn,hv)),70.)*.16-.16*pow(hv.z,70.)); float band=smoothstep(.12,0.,abs(fract((sweep-.35)*.5)-.5))*length(nrm.xy); c+=gloss*band*.35;
 c+=.12*(1.-smoothstep(0.,1.6,-sd))*(p.y<0.?1.:-1.); float dim=uSpot.w*(1.-smoothstep(uSpot.z*.75,uSpot.z*1.5,length(wp-uSpot.xy))*.0); float lit=1.-uSpot.w*.52*smoothstep(uSpot.z*.7,uSpot.z*1.35,length(wp-uSpot.xy)); c*=lit*uTone.x; c+=c*m.b*(.35+.12*sin(uT*2.3))+vec3(uTone.y);
 if(uIce>.01){ vec2 g=uv*vec2(5.,7.)+vec2(h2(floor(uv.yx*3.)),0.)*.2; vec2 q0=floor(g),fr=fract(g); float md=9.,m2=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o2=vec2(float(x),float(y)); vec2 r0=o2+vec2(h2(q0+o2),h2(q0+o2+9.))-fr; float dd=dot(r0,r0); if(dd<md){ m2=md; md=dd; } else if(dd<m2) m2=dd; } float cr=smoothstep(.09,0.,sqrt(m2)-sqrt(md)); float edge=clamp(uIce*1.5-length((uv-.5)*vec2(.2,.2)),0.,1.); vec3 icy=mix(vec3(dot(c,vec3(.3,.5,.2)))*.55+vec3(.38,.52,.62),vec3(1.),cr*.75); c=mix(c,icy,edge*.8); } float ring=smoothstep(uGlow.a*uSize.x*.055+aa,uGlow.a*uSize.x*.055,-sd)*step(.01,uGlow.a); c=mix(c,uGlow.rgb,ring); o=vec4(c*al,al); }`;
const SF = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec2 uSize; uniform vec4 uCol; uniform vec2 uB; 
void main(){ vec2 full=uSize; vec2 p=(uv-.5)*full; vec2 hs=full*.5-uB.x*1.; float R=min(hs.x,hs.y)*.2; vec2 e=abs(p)-hs+R; float sd=length(max(e,0.))+min(max(e.x,e.y),0.)-R; float a; if(uB.y>0.){ a=(1.-smoothstep(0.,1.2,sd))*(.28+.72*smoothstep(-uB.y-1.2,-uB.y,sd)); } else a=1.-smoothstep(-uB.x,uB.x,sd); a*=uCol.a; o=vec4(uCol.rgb*a,a); }`;
const TV = `#version 300 es
layout(location=0) in vec2 q; out vec2 s; void main(){ s=q+.5; gl_Position=vec4(q.x*2.,-q.y*2.,0.,1.); }`;
const TF = `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform vec4 uView; uniform float uT,uMode,uPm,uFlash,uLive; uniform vec3 uG0,uG1,uP0,uP1,uC0,uC1,uRim; uniform vec4 uSp[5]; uniform vec4 uSt[5]; uniform vec3 uSc[5]; uniform vec4 uBox,uShock,uLim; uniform sampler2D uSym;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15; }
/* fissures : distance au bord de la cellule la plus proche */
vec2 vor(vec2 p){ vec2 g=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q=vec2(float(x),float(y)); vec2 r=q+vec2(h(g+q),h(g+q+5.3))-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h(g+q+2.7); } else if(d<b) b=d; } return vec2(sqrt(b)-sqrt(a),id); }
/* le champ : des ondes qui partent des cinq enceintes et se fondent entre elles */
vec2 field(vec2 p){ float f=0.,e=0.; for(int i=0;i<5;i++){ float d=length(p-uSp[i].xy)/uSp[i].z; float w=exp(-d*.62); f+=w; e+=w*uSp[i].w; } return vec2(-log(f)/.62,e/f); }
vec3 ground(vec2 p){
 vec2 F=field(p); float d=F.x,e=F.y; float loud=clamp(e,0.,1.); vec3 c=uG0;
 if(uMode<.5){ float u=d*2.6-uT*.9*uLive-e*1.1; float w=.5+.5*sin(u*3.14159); float aa=fwidth(u)*3.14159*.6; float t=.42+loud*.3; float b=smoothstep(t+aa,t-aa,w); c=mix(uG0,uG1,b); }
 else if(uMode<1.5){ vec2 q=p/vec2(210.,30.); float n=fb(vec2(q.x*.7,q.y+fb(q*vec2(.5,.12))*3.)); float g=.5+.5*sin((q.y+n*4.+e*.35)*5.); c=mix(uG0,uG1,g*.7+.3*ns(p*vec2(.03,1.3))); }
 else if(uMode<2.5){ float S=max(14.,uView.x/26.); vec2 g=floor(p/S),f=fract(p/S); float x=g.x*S/uView.x*5.; int k=int(clamp(x,0.,4.)); float lv=0.; for(int i=0;i<5;i++) if(i==k) lv=uSp[i].w; float hgt=(uBox.y-p.y)/S; float bar=(.8+.35*sin(g.x*2.3+uT*3.*uLive))*(2.+lv*13.); float on=step(0.,hgt)*step(floor(hgt),bar); float under=step(uBox.w,p.y)*step(.72,h(g+floor(uT*2.*uLive))); float cell=step(.12,f.x)*step(.12,f.y); c=mix(uG0,uG1,cell*(on*.95+under*.35+.13)); }
 else if(uMode<3.5){ float R=uView.x/5.; vec2 q=p-vec2(0.,uBox.y); float row=floor(-q.y/(R*.5)); float best=0.; for(int k=0;k<3;k++){ float rw=row-float(k)+1.; vec2 cc=vec2((floor((p.x+(mod(rw,2.)*.5)*R)/R)+.5-mod(rw,2.)*.5)*R,uBox.y-rw*R*.5); float l=length(p-cc)/(R*.5); if(p.y<=cc.y&&l<1.){ float b=l*6.-e*.8-uT*.25*uLive; float a=fwidth(b); float z=abs(fract(b)-.5)*2.; best=smoothstep(.62-a,.62+a,z)*.9+smoothstep(.95,1.,l)*.6; break; } } c=mix(uG0,uG1,clamp(best,0.,1.)); }
 else if(uMode<4.5){ vec2 q=p/72.; q+=vec2(fb(q+uT*.05*uLive),fb(q+9.-uT*.04*uLive))*1.2; vec2 v=vor(q); float cr=smoothstep(.26+loud*.12,.0,v.x); float hot=.65+.35*sin(uT*.8*uLive+v.y*20.); c=uG0*(.72+.5*v.y)+uG1*pow(cr,1.6)*hot*(1.+loud*.5); }
 else if(uMode<5.5){ vec2 v=vor(p/96.+vec2(0.,e*.05)); vec2 v2=vor(p/34.); float cr=smoothstep(.07,.0,v.x); c=mix(uG0,uG1,v.y*.55+v2.y*.18); c=mix(c,vec3(1.),cr*.6+.16*smoothstep(.05,0.,v2.x)); }
 else if(uMode<6.5){ float S=15.; vec2 g=mod(p,S)-S*.5; float k=.17+.3*loud+.13*(.5+.5*sin(d*3.-uT*2.4*uLive-e*3.)); float l=length(g)/S; float a=fwidth(l); c=mix(uG0,uG1,smoothstep(k+a,k-a,l)); }
 else { float u=d*.55+fb(p/260.)*1.7-uT*.07*uLive+e*.16; vec3 r=.5+.5*cos(6.2832*(u+vec3(0.,.33,.67))); float st=.5+.5*sin(d*24.-e*4.); c=mix(uG0,uG0*.35+r*.75,.75)+uG1*.12*st; }
 return c; }
vec3 panel(vec2 p){
 vec2 q=p-uBox.xy; vec3 c=uP0;
 if(uPm<.5){ c*=.92+.2*h(floor(p*1.5)); }
 else if(uPm<1.5){ vec2 w=vec2(p.x/300.,p.y/16.); float n=fb(vec2(w.x*2.,w.y+fb(w*vec2(1.,.2))*2.5)); c=mix(uP0,uP1,smoothstep(.2,.8,n)*.8+.2*ns(p*vec2(.05,1.7))); float k=fract(p.x/(uView.x/5.)); c*=1.-.45*smoothstep(.012,.0,min(k,1.-k)); }
 else if(uPm<2.5){ vec2 g=floor(p/6.); c=mix(uP0,uP1,step(.5,fract((g.x+g.y)*.5))*.5); }
 else if(uPm<3.5){ c=uP0*(1.+.4*exp(-q.y/60.)); float k=fract(p.x/(uView.x/5.)); float l=min(k,1.-k)*uView.x/5.; c=mix(c,uP1,smoothstep(1.4,.6,abs(l-3.))); }
 else if(uPm<4.5){ vec2 v=vor(p/38.); float cr=smoothstep(.1,0.,v.x); c=uP0*(.7+.6*v.y)+uP1*cr*(.25+.7*uFlash+.25*sin(uT*1.4*uLive+v.y*9.)); }
 else if(uPm<5.5){ vec2 v=vor(p/70.); c=mix(uP0,uP1,v.y); c=mix(c,vec3(1.),.45*smoothstep(.05,0.,v.x)); }
 else if(uPm<6.5){ float S=9.; vec2 g=mod(p,S)-S*.5; c=mix(uP0,uP1,smoothstep(2.3,1.5,length(g))); }
 else { c=mix(uP0,uP1,.5*ns(vec2(p.x*.012,p.y*1.6))+.35*ns(vec2(p.x*.05,p.y*.9)))+.12*pow(.5+.5*sin(p.x/uView.x*9.),6.); }
 float ed=min(q.y,uBox.w-p.y); c*=1.-.35*smoothstep(10.,0.,ed); c+=.22*smoothstep(1.6,.4,abs(q.y-1.)); return c; }
void main(){
 vec2 p=s*uView.xy; if(uShock.w>.001){ vec2 q=p-uShock.xy; float l=length(q); p-=q/max(l,1.)*uShock.w*30.*exp(-pow((l-uShock.z)/46.,2.)); }
 bool ix=p.x>uBox.x&&p.x<uBox.z,in_=ix&&p.y>uBox.y&&p.y<uBox.w; vec3 c; if(in_) c=panel(p); else { c=ground(p); vec2 o2=max(vec2(max(uBox.x-p.x,p.x-uBox.z),p.y-uBox.w),0.); if(p.y>uBox.y) c*=1.-.28*smoothstep(16.,0.,length(o2)); }
 vec3 L=normalize(vec3(-.5,-.75,.9)),H=normalize(L+vec3(0.,0.,1.));
 for(int i=0;i<5;i++){
  vec4 S=uSp[i],T=uSt[i]; vec2 q=p-S.xy; float r=S.z; if(abs(q.x)>r*1.4||abs(q.y)>r*1.4) continue; float l=length(q)/r; vec2 n2=q/max(length(q),.001);
  c*=1.-.5*smoothstep(1.22,.98,length(q-vec2(2.,5.))/r)*step(1.,l); if(T.y>.01) c+=uLim.rgb*T.y*.55*exp(-max(0.,l-1.)*7.)*step(1.,l);
  float aa=fwidth(l); float cov=smoothstep(1.+aa,1.-aa,l); if(cov<=0.) continue; float e=S.w; float g=l/(1.+e*.035);
  float cr=.31*(1.+e*.12); float sl; vec3 b; float sp; float ao=1.;
  if(g>.9){ float t=(g-.95)/.05; sl=-t*.9; b=mix(uRim,uLim.rgb,T.y*.9); sp=.5; float a=atan(q.y,q.x); float sc=length(vec2((fract(a/6.2832*8.+.5)-.5)*6.2832/8.*g,g-.95)); if(sc<.022){ b*=.35; } ao=smoothstep(.9,.925,g)*.4+.6; }
  else if(g>.72){ float t=(g-.81)/.09; sl=-t*(1.15-e*.5); b=uC1; sp=.22; ao=.55+.45*smoothstep(.9,.86,g)*smoothstep(.72,.76,g); }
  else if(g>cr){ float t=(g-cr)/(.72-cr); sl=.62-e*.5+.13*sin(g*88.); b=mix(uC0,uSc[i],T.x); sp=.1; ao=.55+.45*t; ao=mix(ao,1.,T.x*.45); b=mix(b,mix(uSc[i],vec3(1.,.93,.7),.55),T.y*(.35+.4*max(0.,e))*(1.-t)); }
  else { float t=g/cr; sl=-t*.85; b=mix(uC1*1.5,vec3(1.,.985,.93),T.x); sp=.35; ao=.6+.4*smoothstep(1.,.86,t); vec2 u=q/(r*cr)*.72*.5+.5; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float a=texture(uSym,vec2((u.x+float(i))/5.,u.y)).a; b=mix(b,mix(uC0*1.9,vec3(.08,.07,.055),T.x),a); } }
  if(T.z>.01){ float a=atan(q.y,q.x); float j=ns(vec2(a*3.2+float(i)*9.,1.))*.6+ns(vec2(a*11.,4.))*.4; float R=(.2+.62*j)*T.z; float z=smoothstep(R+.02,R-.02,g); float edge=smoothstep(.07,0.,abs(g-R))*step(g,.74); b=mix(b*(1.-.6*T.z),vec3(.02),z); b=mix(b,vec3(.75,.7,.62),edge*.7); sl=mix(sl,edge*2.,.5*T.z); ao=mix(ao,.8,T.z); sp*=1.-z; }
  vec3 N=normalize(vec3(-n2*sl,1.)); float df=.32+.85*max(0.,dot(N,L)); vec3 k=b*df*ao+sp*pow(max(0.,dot(N,H)),26.)*vec3(1.); k+=b*T.y*.3*(.5+.5*e); c=mix(c,k,cov); }
 if(uLim.w>.0&&ix){ float y=abs(p.y-uLim.w); float gl=0.; for(int i=0;i<5;i++) gl+=uSt[i].y*exp(-abs(p.x-uSp[i].x)/(uSp[i].z*.8)); vec3 rc=uLim.rgb; c=mix(c,rc*(.75+.5*gl),smoothstep(2.2,1.2,y)); c+=rc*gl*.5*exp(-y/7.)*step(uBox.y,p.y)*step(p.y,uBox.w); }
 c=mix(c,vec3(1.,.96,.86),uFlash*.9); o=vec4(c,1.); }`;
const PV = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec2 c; uniform vec4 uView; out vec2 u; out vec4 k; flat out float sh; void main(){ u=c; k=vec4(b.rgb*b.a,b.a); sh=a.w; vec2 v=(a.xy-uView.zw)/uView.xy*2.; gl_Position=vec4(v.x,-v.y,0.,1.); }`;
const PF = `#version 300 es
precision highp float; in vec2 u; in vec4 k; flat in float sh; out vec4 o; void main(){ float d=sh<.5?length(u):sh<1.5?max(abs(u.x),abs(u.y)):sh<2.5?abs(u.x)+abs(u.y):abs(length(u)-.9)*11.; float a=1.-smoothstep(1.-fwidth(d)*1.5,1.,d); o=k*a; }`;
type U = Record<string, WebGLUniformLocation | null>; interface Prog { p: WebGLProgram; u: U }
export interface CardDraw { x: number; y: number; z: number; r: number; f: number; b: number; ba: number; w: number; h: number; face: number[]; back: number[]; glow: number[]; br: number; fl: number; a: number; ice: number }
/** sp : cinq enceintes (x, y, rayon, débattement) ; st : allumée, dans le rouge, percée ; lim : rouge et hauteur de la limite */
export interface Wall { g0: number[]; g1: number[]; p0: number[]; p1: number[]; c0: number[]; c1: number[]; rim: number[]; sp: Float32Array; st: Float32Array; sc: Float32Array; box: number[]; shock: number[]; lim: number[]; flash: number; t: number; live: number; mode: number; pm: number }
export class GL {
  g: WebGL2RenderingContext; private card!: Prog; private shad!: Prog; private tab!: Prog; private par!: Prog; private grid!: WebGLVertexArrayObject; private quad!: WebGLVertexArrayObject; private pv!: WebGLVertexArrayObject; private pb!: WebGLBuffer; private gn = 0; view = [1, 1, .5, .5]; atlas!: WebGLTexture; mat!: WebGLTexture; ground!: WebGLTexture; lost = false;
  constructor(public cv: HTMLCanvasElement) { const g = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' }); if (!g) throw new Error('gl'); this.g = g; this.init(); }
  init() {
    const g = this.g; this.card = this.prog(CV, CF); this.shad = this.prog(CV, SF); this.tab = this.prog(TV, TF); this.par = this.prog(PV, PF); const nx = 14, ny = 20, V: number[] = [], I: number[] = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) V.push(x / nx - .5, y / ny - .5); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } this.gn = I.length; this.grid = this.mesh(V, I); this.quad = this.mesh([-.5, -.5, .5, -.5, -.5, .5, .5, .5], [0, 2, 1, 1, 2, 3]);
    this.pv = g.createVertexArray()!; g.bindVertexArray(this.pv); this.pb = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, this.pb); [[4, 0], [4, 16], [2, 32]].forEach(([n, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 40, o); }); this.atlas = this.tex(); this.mat = this.tex(); this.ground = this.tex(); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthFunc(g.LEQUAL);
  }
  private prog(v: string, f: string): Prog { const g = this.g, p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const o = g.createShader(t)!; g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(o) || 'shader'); g.attachShader(p, o); } g.linkProgram(p); const u: U = {}; for (const m of (v + f).matchAll(/uniform \w+ ([^;]+);/g)) for (const n of m[1].split(',')) u[n.trim()] = g.getUniformLocation(p, n.trim().replace(/\[\d+\]/, '[0]')); return { p, u }; }
  private mesh(v: number[], i: number[]) { const g = this.g, a = g.createVertexArray()!; g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), g.STATIC_DRAW); g.bindVertexArray(null); return a; }
  private tex() { const g = this.g, t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([90, 30, 80, 255])); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const w = g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); g.generateMipmap(g.TEXTURE_2D); return t; }
  load(t: WebGLTexture, c: HTMLCanvasElement) { const g = this.g; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); const e = g.getExtension('EXT_texture_filter_anisotropic'); if (e) g.texParameterf(g.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
  size(w: number, h: number, dpr: number) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.view = [w, h, w / 2, h / 2]; this.g.viewport(0, 0, this.cv.width, this.cv.height); }
  /** le mur : tout ce qui le colore tient dans W */
  begin(W: Wall) { const g = this.g, P = this.tab, u = P.u; g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.disable(g.DEPTH_TEST); g.useProgram(P.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.ground); g.uniform1i(u.uSym, 0); g.uniform4fv(u.uView, this.view); g.uniform3fv(u.uG0, W.g0); g.uniform3fv(u.uG1, W.g1); g.uniform3fv(u.uP0, W.p0); g.uniform3fv(u.uP1, W.p1); g.uniform3fv(u.uC0, W.c0); g.uniform3fv(u.uC1, W.c1); g.uniform3fv(u.uRim, W.rim); g.uniform4fv(u['uSp[5]'], W.sp); g.uniform4fv(u['uSt[5]'], W.st); g.uniform3fv(u['uSc[5]'], W.sc); g.uniform4fv(u.uBox, W.box); g.uniform4fv(u.uShock, W.shock); g.uniform4fv(u.uLim, W.lim); g.uniform1f(u.uFlash, W.flash); g.uniform1f(u.uT, W.t); g.uniform1f(u.uLive, W.live); g.uniform1f(u.uMode, W.mode); g.uniform1f(u.uPm, W.pm); g.bindVertexArray(this.quad); g.drawElements(g.TRIANGLES, 6, g.UNSIGNED_SHORT, 0); }
  /** ombre (b > 0) ou emplacement vide (line > 0) */
  flat(x: number, y: number, w: number, h: number, r: number, col: number[], b: number, line = 0) { const g = this.g, P = this.shad; g.useProgram(P.p); g.disable(g.DEPTH_TEST); g.uniform4fv(P.u.uView, this.view); g.uniform4f(P.u.uPos, x, y, 0, 0); g.uniform4f(P.u.uTurn, r, 0, 0, 0); g.uniform2f(P.u.uSize, w + b * 2, h + b * 2); g.uniform4fv(P.u.uCol, col); g.uniform2f(P.u.uB, b, line); g.bindVertexArray(this.quad); g.drawElements(g.TRIANGLES, 6, g.UNSIGNED_SHORT, 0); }
  cards(t: number, look: number[], tilt: number[], spot: number[]) { const g = this.g, P = this.card; return (c: CardDraw) => { g.useProgram(P.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.atlas); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.mat); g.uniform1i(P.u.uTex, 0); g.uniform1i(P.u.uMat, 1); g.uniform4fv(P.u.uView, this.view); g.uniform4fv(P.u.uLook, look); g.uniform4fv(P.u.uSpot, spot); g.uniform1f(P.u.uT, t); if (Math.abs(c.b) > .002) { g.enable(g.DEPTH_TEST); g.clear(g.DEPTH_BUFFER_BIT); } else g.disable(g.DEPTH_TEST); g.frontFace(g.CCW); g.uniform4f(P.u.uPos, c.x, c.y, c.z, 0); g.uniform4f(P.u.uTurn, c.r, c.f, c.b, c.ba); g.uniform2f(P.u.uSize, c.w, c.h); g.uniform4fv(P.u.uFace, c.face); g.uniform4fv(P.u.uBack, c.back); g.uniform4fv(P.u.uGlow, c.glow); g.uniform4f(P.u.uTone, c.br, c.fl, tilt[0], tilt[1]); g.uniform1f(P.u.uIce, c.ice); g.bindVertexArray(this.grid); g.drawElements(g.TRIANGLES, this.gn, g.UNSIGNED_SHORT, 0); }; }
  parts(d: Float32Array, n: number) { if (!n) return; const g = this.g, P = this.par; g.disable(g.DEPTH_TEST); g.useProgram(P.p); g.uniform4fv(P.u.uView, this.view); g.bindVertexArray(this.pv); g.bindBuffer(g.ARRAY_BUFFER, this.pb); g.bufferData(g.ARRAY_BUFFER, d.subarray(0, n * 60), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, n * 6); }
}
