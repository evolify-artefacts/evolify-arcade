import { LIGHT, NOISE } from './glsl.ts';
/* le ciel est une fonction : le plateau de verre peut donc le regarder à travers lui */
export const SKYF = `
uniform vec3 uN0,uN1,uD0,uD1,uC,uH2; uniform vec4 uLimb; /* x : position du limbe, y : rayon, z : sens, w : axe */ uniform vec4 uBox; uniform vec2 uPx; uniform float uT,uMode,uPulse;
float cr(vec2 p,vec2 c,float r){ float d=length(p-c)/r; return smoothstep(1.,.8,d)*-.5+smoothstep(.16,0.,abs(d-1.))*.8; }
/* p en points CSS depuis le coin haut-gauche ; rend la couleur sRGB */
vec3 sky(vec2 p,float blur){
 vec2 c=vec2(uBox.x,uBox.y); vec2 q=uLimb.w<.5?vec2(p.x-c.x,p.y-uLimb.x):vec2(p.y-c.y,p.x-uLimb.x); q.y*=uLimb.z; float R=uLimb.y; vec2 k=vec2(q.x,q.y+R); float sd=k.y>0.?length(k)-R:abs(k.x)-R; float an=atan(k.x,max(k.y,1.));
 float S=min(uPx.x,uPx.y)/390.; float far=clamp(abs(sd)/(460.*S),0.,1.); float t=uT; bool pa=uMode>7.5;
 vec3 n=mix(uN1,uN0,sqrt(far)),d=mix(uD1,uD0,sqrt(far)); vec2 P=p/S;
 /* la nuit : reliefs lunaires à peine éclairés, puis le motif du ciel */
 if(!pa&&blur<.5){ vec2 u=k/S; float rl=fb(u*.011+3.)-.5; float g=0.; for(int i=0;i<7;i++){ vec2 h=h2(vec2(float(i),1.7)); vec2 cc=vec2((h.x-.5)*430.,R/S-30.-h.y*430.); g+=cr(u,cc,16.+46.*h1(h+float(i))); } n+=uN1*(rl*.8+g*.34)*(uMode<2.5?1.:.45); }
 if(uMode>2.5&&uMode<3.5){ float w=fb(vec2(P.x*.006+t*.02,P.y*.002)); float b=exp(-pow((P.y-90.-w*190.)/70.,2.)); float r2=.6+.4*sin(P.x*.09+w*22.+t*.3); n+=vec3(.05,.55,.38)*b*r2*.55+vec3(.25,.1,.5)*b*b*.3; }
 if(uMode>3.5&&uMode<4.5){ float w=fb(P*.005+fb(P*.008+t*.008)*1.2); n+=vec3(.42,.12,.45)*smoothstep(.42,.8,w)*.55+vec3(.08,.25,.5)*smoothstep(.5,.85,fb(P*.006+5.))*.5; }
 if((uMode>2.5&&uMode<4.5||uMode>6.5&&uMode<7.5)&&blur<.5){ vec2 g=floor(P/19.),f=fract(P/19.)-.5; float h=h1(g); float tw=.55+.45*sin(t*1.4+h*40.); n+=step(.80,h)*smoothstep(.10*h1(g+1.),0.,length(f-(h2(g)-.5)*.6))*tw*.9; }
 if(uMode>5.5&&uMode<6.5){ float a=0.; vec2 w=P*.018; for(int i=0;i<3;i++){ w+=vec2(sin(w.y*1.7+t*.35),cos(w.x*1.5-t*.3))*.55; a+=abs(sin(w.x+w.y)); } float ca=pow(1.-a/3.,3.); n+=uN1*ca*1.3; d+=vec3(.10,.10,.08)*ca*1.6; }
 if(uMode>6.5&&uMode<7.5){ float yy=sd/S; float ln=smoothstep(.5,.38,abs(fract(yy*.034-t*.10)-.5))*step(0.,yy); d=mix(uD0,d,.5+.5*ln); d=mix(d,uD0*vec3(1.,.72,.74),(1.-ln)*.35); }
 if(uMode>4.5&&uMode<5.5&&blur<.5){ for(int i=0;i<14;i++){ float f=float(i); vec2 h=h2(vec2(f,4.1)); vec2 c2=vec2(mod(h.x*430.+t*(7.+9.*h.y)+18.*sin(t*.5+f),uPx.x/S+40.)-20.,mod(h.y*900.+t*(12.+10.*h.x),uPx.y/S+40.)-20.); vec2 v=rot(t*.6+f*1.7)*(P-c2); float pt=length(v*vec2(1.,1.9))-5.-3.*h.x; float a=smoothstep(.8,-.8,pt); vec3 pc=mix(uH2,vec3(1.,.93,.95),h.y); n=mix(n,pc,a*.5); d=mix(d,mix(pc,uC,.25),a*.75); } }
 if(uMode>1.5&&uMode<2.5){ d*=1.-.05*fb(P*.02); }
 float e=S; float aa=max(.75,blur*3.);
 if(pa){ /* papier découpé : trois couches et une ombre franche */ float w1=sd-26.*S-7.*S*sin(an*21.),w2=sd-54.*S-9.*S*sin(an*17.+2.); vec3 r=d; r=mix(r,mix(uD0,uC,.38),smoothstep(aa,-aa,w2)); r*=1.-.13*smoothstep(9.*S,0.,w2)*step(0.,w2); r=mix(r,uC,smoothstep(aa,-aa,w1)); r*=1.-.16*smoothstep(8.*S,0.,w1)*step(0.,w1); r*=1.-.22*smoothstep(9.*S,0.,sd)*step(0.,sd); return mix(r,uN0,smoothstep(aa,-aa,sd)); }
 /* la couronne : un liseré vif, une lueur, des jets qui respirent */
 float jet=ns(vec2(an*17.,t*.12))*.6+ns(vec2(an*43.+5.,t*.2))*.4; float len=(16.+62.*jet*jet)*(1.+uPulse*1.6); float o=max(sd,0.)/e; float hot=exp(-o/(2.6+uPulse*5.)),gl=exp(-o/len);
 d=mix(d,uH2,clamp(gl*.80,0.,1.)); d=mix(d,uC,clamp(exp(-o/(len*.32))*.85,0.,1.)); d=mix(d,vec3(1.,.985,.95),hot*.95);
 float prom=smoothstep(.72,.95,ns(vec2(an*26.+2.,t*.06)))*smoothstep(9.+uPulse*22.,0.,o); d=mix(d,uC,prom*.9);
 float ins=max(-sd,0.)/e; n=mix(n,uC,.34*exp(-ins/9.)*(1.+uPulse)); n+=uH2*.05*exp(-ins/60.);
 return mix(n,d,smoothstep(-aa,aa,sd)); }
`;
export const SKYFS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec4 uSlab; uniform vec3 uSh2; uniform float uYaw; ${NOISE}${SKYF}
void main(){ vec2 p=vec2(v.x*.5+.5,.5-v.y*.5)*uPx; vec3 c=sky(p,0.); if(uSh2.z>0.){ vec2 z=p-uSlab.xy-uSh2.xy; z.y/=uSlab.w; float ca=cos(uYaw),sa=sin(uYaw); z=vec2(z.x*ca-z.y*sa,z.x*sa+z.y*ca); vec2 q=abs(z)-uSlab.z+18.; float s=length(max(q,0.))+min(max(q.x,q.y),0.)-18.; c*=1.-uSh2.z*smoothstep(46.,-26.,s); c*=1.-uSh2.z*.6*smoothstep(10.,-4.,s); } c+=(h1(p*1.7)-.5)/255.; o=vec4(c,1.); }`;
export const boardFs = (g: string, cut: number, glass: number, eau = 0) => `#version 300 es
precision highp float; in vec3 wp,wn; out vec4 o; uniform sampler2D uTa,uTb,uRef,uNum; uniform sampler2D uD; uniform float uN,uE,uRef1,uLm,uBal,uCoord,uHint; uniform vec2 uRes; uniform vec2 uUp,uLit; uniform vec3 uAc,uLine,uRing,uWave,uSide,uGn,uGj; uniform float uDpr;
#define CUT ${cut}
#define GLASS ${glass}
#define EAU ${eau}
${NOISE}${LIGHT}${SKYF}
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
 vec2 w=wp.xy; vec3 N=normalize(wn); vec2 uv=w/(2.*uE)+.5; vec4 a=texture(uTa,uv),b=texture(uTb,uv); vec3 al=lin(a.rgb); float r=b.z,m=b.w,ao=1.; vec2 bn=(b.xy-.502)*2.; float up=smoothstep(.9,.99,N.z); vec3 em=al*a.a; float H=uN*.5; vec2 g=w+H; vec2 c=floor(g),f=fract(g)-.5; bool in_=max(abs(w.x),abs(w.y))<H&&N.z>.9; float px=fwidth(w.x)+.0005; vec4 D=vec4(0.),D2=vec4(0.); vec2 nn=bn; float gla=0.;
 if(in_){ ivec2 ci=ivec2(int(c.x),int(uN)-1-int(c.y)); D=texelFetch(uD,ci,0); D2=texelFetch(uD,ci+ivec2(16,0),0); float l=length(f);
  vec2 e=.5-abs(f); float ed=min(e.x,e.y); vec2 en=e.x<e.y?vec2(-sign(f.x),0.):vec2(0.,-sign(f.y));
#if CUT==0
  float k=smoothstep(.022+px,.022-px*.2,ed); al=mix(al,lin(uLine),k*.9); nn+=en*smoothstep(.05,.02,ed)*.28*(uRef1>.3?0.:1.); if(uLm>1.5) em+=lin(uLine)*k;
#elif CUT==1
  float k=smoothstep(.014+px,.014-px*.2,ed); al=mix(al,mix(al*.35,lin(uLine),${glass ? '.85' : '.6'}),k*.75); float w1=smoothstep(.055,0.,abs(l-.468)); nn+=normalize(f+1e-4)*w1*.95*1.; ao*=1.-.20*smoothstep(.485,.42,l)${glass ? '*.4' : ''}; r=mix(r,r*.8,smoothstep(.45,.42,l)); gla=smoothstep(.46,.42,l);
#else
  float d=box(f,vec2(.468),.06); float k=smoothstep(-px,px*.6,d); al=mix(al,lin(uLine)*(uLm>.5?1.:1.),k); m=mix(m,uLm,k); r=mix(r,.28,k); vec2 dn=normalize(max(abs(f)-.40,0.)*sign(f)+1e-5); nn=mix(nn+dn*smoothstep(-.05,-.005,d)*.75,vec2(0.),k); ao*=1.-.35*smoothstep(-.01,.012,d)*(1.-k*.4);
#endif
  if(D.a>.5&&D.a<.9){ /* cratère : une cuvette sombre, bord relevé */ float d2=l/.42; float in2=smoothstep(1.02,.92,d2); al=mix(al,al*.16,in2); vec2 dr=normalize(f+1e-4); nn=mix(nn,dr*(smoothstep(.25,1.,d2)*1.6),in2); nn-=dr*smoothstep(.20,0.,abs(d2-1.06))*.8; r=mix(r,.7,in2); ao*=mix(1.,.45+.5*d2*d2,in2); m*=1.-in2; em*=1.-in2; }
  /* contact du jeton */ ao*=1.-.55*D2.g*smoothstep(.56,.36,l); 
 } else if(N.z>.9){ float d=max(abs(w.x),abs(w.y))-H; ao*=.55+.45*smoothstep(0.,.05,d); }
 /* points de repère du plateau officiel, puis coordonnées */
 if(uCoord>.5&&in_&&uN>7.5){ vec2 q=abs(abs(w)-(H-2.)); float d=length(q); float k=smoothstep(.115+px,.115-px*.3,d); al=mix(al,lin(uLine),k); }
#if EAU
 if(N.z>.9&&max(abs(w.x),abs(w.y))<H){ float t=uT*.7; vec2 q=w*1.5; nn+=.10*vec2(cos(q.x*1.7+q.y*.6+t)+.6*cos(q.x*3.1-q.y*2.3-t*1.4),cos(q.y*1.9-q.x*.8+t*1.1)+.6*cos(q.y*3.3+q.x*1.9+t*1.3)); float c1=abs(sin(q.x*1.3+sin(q.y*1.1+t*.6)+t*.3)+sin(q.y*1.5+sin(q.x*1.4-t*.5))); al+=vec3(.10,.22,.22)*pow(max(0.,1.-c1),3.); }
#endif
 vec3 Nw=normalize(N+vec3(nn*up,0.)); vec3 col;
#if GLASS
 vec2 sp=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr; vec2 off=Nw.xy*vec2(46.,-46.)*(1.-N.z*.0); vec3 bg=lin(sky(sp+off,1.)); vec3 V=normalize(uEye-wp); float fr=pow(1.-max(0.,dot(Nw,V)),4.); vec3 tint=in_?mix(vec3(.70,.78,.88),vec3(.80,.86,.93),gla):vec3(.82,.88,.95); col=bg*tint*.74+vec3(.13,.15,.19)*.62; col*=mix(1.,ao,.9); float sh=shade(wp,1.); col*=.70+.30*sh; vec3 R=reflect(-V,Nw); col+=env(R,.04)*(.05+.5*fr); vec3 Hh=normalize(V+uL); col+=uKey*pow(max(0.,dot(Nw,Hh)),220.)*1.6*sh; if(in_){ vec2 e2=.5-abs(f); float ed2=min(e2.x,e2.y); col+=vec3(.34)*smoothstep(.016+px,.016-px*.2,ed2); } if(N.z<.9) col=col*.75+env(R,.1)*.35;
#else
 col=lit(al,m,r,Nw,wp,ao,.04); col+=em*1.2;
#endif
 if(uRef1>0.&&N.z>.9){ vec4 rf=texture(uRef,gl_FragCoord.xy/uRes+Nw.xy*.02,1.+r*5.); vec3 V2=normalize(uEye-wp); float k=uRef1*(.55+.45*pow(1.-max(0.,dot(Nw,V2)),3.)); col=mix(col,lin(rf.rgb/max(rf.a,.01)),rf.a*k); }
 if(in_){ float l=length(f); /* coup possible : un anneau, comme une éclipse annulaire */
  float pu=.5+.5*sin(uT*3.4-length(w)*.55); float R0=.250+.014*pu+.045*D.b,W=.034+.012*D.b; if(D2.r>.0){ R0=.30; W=.024+.010*D.b; } vec3 sc=uSide; float lu=dot(sc,vec3(.3,.6,.1)); vec3 rc=lu>.55?(dot(uRing,vec3(.33))<.5?uRing:vec3(1.)):mix(sc,vec3(1.),.86),tx=lu>.55?vec3(.10,.08,.10):vec3(1.); float fd=box(f,vec2(.455),.07); float an=0.,fi=0.;
  /* le fond aux couleurs du camp, cerclé de clair, avec une ombre fine : lisible sur tous les plateaux */
  if(uHint<.5||D2.r>0.&&uHint<1.5){ an=smoothstep(W+px,W-px*.3,abs(l-R0)); fi=smoothstep(R0,R0-px,l)*.86; } else if(uHint<1.5){ fi=smoothstep(.15+.04*D.b+px,.15+.04*D.b-px*.3,l); an=smoothstep(.020+px,.020-px*.3,abs(l-.16-.04*D.b)); } else if(uHint<2.5){ fi=smoothstep(px,-px*.3,fd)*(.58+.12*pu+.22*D.b); an=smoothstep(.018+px,.018-px*.3,abs(fd+.02)); } else { fi=smoothstep(.40+px,.40-px*.3,l)*(.46+.10*pu); an=smoothstep(.022+px,.022-px*.3,abs(l-.40)); }
  float sd0=uHint>1.5&&uHint<2.5?1.:smoothstep(.10,0.,abs(l-(uHint<.5||D2.r>0.?R0:uHint<1.5?.16:.40)))*.55; col*=1.-(uHint>1.5&&uHint<2.5?0.:sd0)*D.r; col=mix(col,lin(sc),fi*D.r); col=mix(col,lin(rc),an*D.r*.96); col+=lin(rc)*exp(-abs(l-R0)*14.)*.25*D.b*D.r;
  if(D2.r>0.&&l<.30){ float v=floor(D2.r*255.+.5)-1.; vec2 q=(f*vec2(1.,-1.))/.44+.5; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ float t=texture(uNum,(vec2(mod(v,8.),floor(v/8.))+q)/8.).r; col=mix(col,lin(fi>.6?tx:vec3(1.)),t*D.r); } }
  if(uCoord>1.5){ float gl=0.; vec2 q; if(c.x<.5){ q=(f-vec2(-.36,.35))/.34*vec2(1.,-1.)+.5; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ float v=uN-1.-c.y; gl=texture(uNum,(vec2(mod(v,8.),floor(v/8.))+q)/8.).r; } } if(c.y<.5){ q=(f-vec2(.37,-.34))/.34*vec2(1.,-1.)+.5; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ float v=52.+c.x; gl=max(gl,texture(uNum,(vec2(mod(v,8.),floor(v/8.))+q)/8.).r); } } col=mix(col,lin(uRing),gl*.85); }
  /* onde */ float ed=box(f,vec2(.47),.06); col+=lin(uWave)*D.g*(.55*smoothstep(0.,-.3,ed)+1.3*smoothstep(.06,0.,abs(ed+.02)))*.9;
  if(D2.b>0.) col=mix(col,lin(uRing),D2.b*smoothstep(.03+px,.03-px*.3,abs(ed+.035)));
 } else if(N.z>.9){ /* le filet du cadre : sa part de nuit et de jour suit le score */ float d=max(abs(w.x),abs(w.y))-H; float M=.17; float bx=box(w,vec2(H+M),.16); float t=smoothstep(.030+px,.030-px*.3,abs(bx)); float y=dot(w,uUp)/(2.*(H+M))+.5; float nig=smoothstep(-.012,.012,y-(1.-uBal)); vec3 q=mix(lin(uGj),lin(uGn),nig); col=mix(col,q*1.05,t); col+=lin(uGj)*exp(-abs(bx)*16.)*.16*(1.-nig); float li=length(uLit); if(li>.01){ float q0=smoothstep(.80,1.02,dot(w,uLit/li)/(H+.2)); float br=.72+.28*sin(uT*3.4); col+=lin(uAc)*li*q0*(1.5*smoothstep(.13,.0,abs(d-.27))*br+.35); } }
 o=vec4(tone(col),1.); }`;
