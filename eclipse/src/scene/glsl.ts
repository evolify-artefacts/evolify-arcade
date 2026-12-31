/* ECLIPSE — morceaux de shader communs */
export const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.7)); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+vec2(7.1,3.3); a*=.5; } return s; }
/* x : distance au bord de cellule, y : numéro, zw : vers le centre */
vec4 vor(vec2 p){ vec2 g=floor(p),f=fract(p),c=vec2(0.); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q=vec2(float(x),float(y)),r=q+h2(g+q)-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h1(g+q+2.7); c=r; } else if(d<b) b=d; } return vec4(sqrt(b)-sqrt(a),id,c); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
vec3 bow(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
`;
/* éclairage commun aux jetons et au plateau : une lumière franche, un studio calculé autour */
export const LIGHT = `
uniform vec3 uL,uKey,uSky,uGnd,uHor,uEye; uniform highp sampler2DShadow uSh; uniform mat4 uLM; uniform float uShOn;
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
vec3 env(vec3 d,float r){ float s=.35+r*1.1; vec3 c=mix(uGnd,uSky,smoothstep(-s,s,d.z-.05)); float w=.14+r*.75; c+=uHor*exp(-d.z*d.z/(w*w))*(.55/(.4+w));
 vec3 b=normalize(vec3(uL.xy*1.25,.85)); float k=.02+r*.55; c+=uKey*.95*smoothstep(.9-k*1.4,.9+k*.35,dot(d,b))*(1.-r*.55); vec3 b2=normalize(vec3(-uL.xy*1.1,.55)); c+=uSky*1.1*smoothstep(.93-k,.93+k*.4,dot(d,b2))*(1.-r*.6); return c; }
float shade(vec3 p,float nl){ if(uShOn<.5) return 1.; vec4 q=uLM*vec4(p,1.); vec3 s=q.xyz*.5+.5; s.z-=.0016+.003*(1.-nl); float t=1./2048.,o=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) o+=texture(uSh,vec3(s.xy+vec2(float(x),float(y))*t*1.7,s.z)); return o/9.; }
vec3 lit(vec3 al,float m,float r,vec3 N,vec3 P,float ao,float f0){ vec3 V=normalize(uEye-P),H=normalize(V+uL); float nl=max(0.,dot(N,uL)),nv=max(.03,dot(N,V)),nh=max(0.,dot(N,H)),vh=max(0.,dot(V,H)); float sh=shade(P,nl); vec3 F0=mix(vec3(f0),al,m),F=F0+(max(vec3(1.-r),F0)-F0)*pow(1.-nv,5.);
 vec3 amb=mix(uGnd,uSky,N.z*.5+.5)+uHor*.18; vec3 c=al*(1.-m)*(amb*ao*.50+uKey*nl*sh*.66); vec3 R=reflect(-V,N); c+=env(R,r)*F*ao*mix(1.,.45+.55*sh,.6);
 float a=max(.045,r*r); float d=a*a/(3.1416*pow(nh*nh*(a*a-1.)+1.,2.)); vec3 Fs=F0+(1.-F0)*pow(1.-vh,5.); c+=uKey*Fs*min(d*.25/(max(.1,nl)+nv),14.)*nl*sh; return c; }
vec3 tone(vec3 c){ vec3 x=max(c,0.); vec3 y=mix(x,.72+.28*(1.-exp(-(x-.72)/.28)),step(.72,x)); return pow(y,vec3(1./2.2)); }
`;
export const QUAD = `#version 300 es
layout(location=0) in vec2 q; out vec2 v; void main(){ v=q; gl_Position=vec4(q,.99999,1.); }`;
export const DV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 iP; layout(location=3) in vec4 iR; layout(location=4) in vec4 iM;
uniform mat4 uVP; uniform float uMir; out vec3 lp,wp,ln; out vec4 mi; flat out mat3 R; flat out float seed;
mat3 rz(float a){ float c=cos(a),s=sin(a); return mat3(c,s,0.,-s,c,0.,0.,0.,1.); }
void main(){ float c=cos(iR.y),s=sin(iR.y); mat3 A=rz(iR.x),X=mat3(1.,0.,0.,0.,c,s,0.,-s,c); R=A*X*transpose(A)*rz(iR.z); lp=aP; ln=aN; vec3 p=R*aP*iP.w+iP.xyz; wp=p; mi=iM; seed=iR.w; if(uMir>.5) p.z=-p.z; gl_Position=uVP*vec4(p,1.); }`;
export const SHF = `#version 300 es
precision mediump float; in vec4 mi; void main(){ if(mi.x<.6) discard; }`;
export const DF = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec3 lp,wp,ln; in vec4 mi; flat in mat3 R; flat in float seed; out vec4 o;
uniform sampler2DArray uA,uB; uniform vec4 uFx[2]; uniform vec3 uRim[2]; uniform vec3 uMark,uSeam; uniform float uT,uH,uMir,uEdge;
${NOISE}${LIGHT}
void main(){ if(uMir>.5&&wp.z<0.) discard; bool A=lp.z>=0.; float L=A?0.:1.; vec4 fx=A?uFx[0]:uFx[1]; vec2 uv=A?lp.xy:vec2(lp.x,-lp.y); float rr=length(uv); vec2 q=uv*.485+.5;
 vec3 Ng=normalize(ln); vec3 V=normalize(uEye-wp)*R; /* vers l'oeil, dans le repère du jeton */
 vec2 par=vec2(0.); if(fx.x>0.){ vec3 vv=A?V:vec3(V.x,-V.y,-V.z); par=-vv.xy/max(.35,abs(vv.z))*.10*fx.x*(1.-rr*.5); }
 vec4 a=texture(uA,vec3(q+par*.5,L)),b=texture(uB,vec3(q,L)); vec2 bn=(b.xy-.502)*2.; float up=abs(Ng.z); vec3 tn=A?vec3(bn,1.):vec3(bn.x,-bn.y,-1.); vec3 N=normalize(mix(Ng,normalize(vec3(Ng.xy*1.,0.)+tn*vec3(1.,1.,up)),smoothstep(.15,.6,up)));
 vec3 al=lin(a.rgb); float r=b.z,m=b.w; float wall=1.-smoothstep(.12,.5,up); vec3 rim=lin(A?uRim[0]:uRim[1]); float band=smoothstep(uH*.34,uH*.22,abs(lp.z))*wall*uEdge; al=mix(al,rim,wall*.85); r=mix(r,.3,wall*.6); m=mix(m,fx.w,wall);
 al=mix(al,lin(uSeam),band); m=mix(m,1.,band); r=mix(r,.22,band);
 vec3 Nw=normalize(R*N); if(uMir>.5) Nw=normalize(R*N); vec3 Vw=normalize(uEye-wp);
 if(fx.y>0.){ float t=dot(Nw,Vw)*1.3+a.a*.9+dot(uv,vec2(.35,.2)); al=mix(al,al*.5+bow(t)*.62,fx.y*(1.-wall)); }
 vec3 c=lit(al,m,r,Nw,wp,1.,.045);
 if(fx.x>0.){ float k=pow(max(0.,dot(normalize(vec3(bn*2.5,.6)),normalize(vec3(V.xy*vec2(1.,A?1.:-1.),abs(V.z)*.6))+0.)),18.); c+=al*(.55+1.6*k)*fx.x*(1.-wall)*.6; }
 float pulse=fx.z>0.?.72+.4*ns(uv*3.+vec2(uT*.35,seed*9.-uT*.2)):1.; c+=lin(a.rgb)*(fx.y>0.?0.:a.a)*pulse*1.5*(1.-wall);
 c+=lin(uSeam)*mi.y*(.05+2.2*smoothstep(uH,.0,abs(lp.z))*wall+.8*smoothstep(.72,1.,rr)); 
 if(mi.w>0.&&mi.w<1.){ float w=mi.w*1.5-.2; float g=smoothstep(.22,0.,abs(rr-w))*(1.-mi.w); c+=(al*1.6+.25)*g*1.5; }
 if(mi.z>.01){ float s=length(uv); float aa=fwidth(s)*1.2; float g=(1.-smoothstep(.115,.115+aa,s)); c=mix(c,lin(uMark),g*mi.z*step(.5,up)); float g2=smoothstep(.17+aa,.17,s)-smoothstep(.125+aa,.125,s); c=mix(c,vec3(1.),clamp(g2,0.,1.)*mi.z*.9*step(.5,up)); }
 o=vec4(tone(c),1.)*mi.x; }`;
export const BV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; out vec3 wp,wn; void main(){ wp=aP; wn=aN; gl_Position=uVP*vec4(aP,1.); }`;
export const PV = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC; layout(location=3) in vec4 iS; uniform mat4 uVP; uniform vec2 uAs; out vec2 v; out vec4 c; flat out vec2 s;
void main(){ vec4 p=uVP*vec4(iP.xyz,1.); float a=iS.y,k=cos(a),z=sin(a); vec2 e=q*vec2(1.,iS.z); e=vec2(e.x*k-e.y*z,e.x*z+e.y*k)*iP.w; p.xy+=e*uAs; v=q; c=iC; s=vec2(iS.x,iS.w); gl_Position=p; }`;
export const PF = `#version 300 es
precision highp float; in vec2 v; in vec4 c; flat in vec2 s; out vec4 o; void main(){ float r=length(v),a=0.; int k=int(s.x+.5);
 if(k==0) a=pow(max(0.,1.-r),2.2); else if(k==1){ a=smoothstep(.1,0.,abs(r-.86))*.9; a+=pow(max(0.,1.-r),3.)*.0; }
 else if(k==2){ /* bague de diamant : un anneau fin et un éclat */ float g=smoothstep(.07,0.,abs(r-.5)); vec2 q=v-vec2(.35,.35); float d=length(q); g+=.9*pow(max(0.,1.-d*2.2),3.)*2.; g+=max(0.,1.-abs(q.x)*22.)*max(0.,1.-abs(q.y)*1.9)*.8+max(0.,1.-abs(q.y)*22.)*max(0.,1.-abs(q.x)*1.9)*.8; a=g*smoothstep(1.,.8,r); }
 else if(k==3) a=max(0.,1.-abs(v.y))*smoothstep(-1.,1.,v.x)*step(r,1.4); else if(k==4) a=smoothstep(1.,.86,r); else if(k==6){ float y=abs(v.y),e=smoothstep(1.,.86,abs(v.x)); float co=smoothstep(.30,.12,y)*e; a=(pow(max(0.,1.-y),2.)*.75+co*.6)*e; a=clamp(a,0.,1.)*c.a; o=vec4(mix(c.rgb,vec3(1.),co*.85)*a,a*(1.-s.y)); return; } else { vec2 q=abs(v); a=step(q.x,.9)*step(q.y,.62); }
 a=clamp(a,0.,1.6)*c.a; o=vec4(c.rgb*a,a*(1.-s.y)); }`;
