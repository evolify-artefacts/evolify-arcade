/* CHECKMATE — les décors : des paysages calculés. Le même dessin sert de fond et de lumière reflétée sur les pièces. */
import * as T from 'three';
import { clockU } from './matter.ts';
const LIB = /* glsl */`
precision highp float;
uniform float uT,uAmb;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 H(int h){return pow(vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.,vec3(2.2));}
float az(vec3 d){return atan(d.x,-d.z);}
/* chaîne de reliefs : hauteur en fonction de l'azimut */
float ridge(float a,float s,float o){return fb(vec2(a*s+o,o*1.7));}
vec2 wv(vec2 p,float t){return vec2(fb(p+vec2(t*.5,t*.2)),fb(p*1.3+vec2(9.-t*.3,t*.45)));}
/* reflets de soleil au fond de l'eau */
float cau(vec2 p,float t){vec2 q=p;float s=0.;for(int i=0;i<3;i++){float k=float(i);q=mat2(.8,.6,-.6,.8)*q*1.25+vec2(t*.22,-t*.17)*(1.+k*.3);vec2 w=q+.55*sin(q.yx*2.1+t*.5+k);s+=pow(1.-abs(sin(w.x*1.7)*cos(w.y*1.5)),5.);}return s/3.;}
`;
/* d : direction ; d.y > 0 ciel, < 0 sol. Renvoie une couleur linéaire. */
const SC: Record<string, string> = {
  horizon: `float a=az(d);vec3 c;
 if(d.y>0.){float t=pow(d.y,.55);c=mix(H(0xffdca0),H(0xf79a58),smoothstep(0.,.42,t));c=mix(c,H(0xe9552f),smoothstep(.38,.95,t));
  vec2 s=vec2(a+.55,d.y-.17);float r=length(s*vec2(1.,1.08));c=mix(c,H(0xfff3d6),smoothstep(.118,.114,r));c+=vec3(.30,.13,.03)*exp(-r*3.6);
  float cl=smoothstep(.56,.72,fb(vec2(a*2.2+uT*.004,d.y*16.)))*smoothstep(.02,.10,d.y)*smoothstep(.55,.2,d.y);c=mix(c,H(0xffc58c),cl*.55);
  float m=.035+.07*ridge(a,3.2,2.)*smoothstep(.0,.5,abs(a+.55));c=mix(H(0xc8573f),c,smoothstep(m-.003,m+.003,d.y));
 }else{vec2 p=d.xz/-d.y*2.3;float fd=exp(-length(p)*.028);vec2 q=p*.62;vec2 w=fwidth(q)*1.2+.001;vec2 g=abs(fract(q*.5)-.5)*2.;vec2 b=clamp((g-.5)/w+.5,0.,1.);float k=abs(b.x-b.y);k=mix(.5,k,clamp(1.6-max(w.x,w.y)*2.,0.,1.));
  vec3 L=H(0xf6c58d),D=H(0xd9744a);float near=smoothstep(1.2,9.,length(p));L=mix(H(0xeba069),L,near);D=mix(H(0xe08c58),D,near);c=mix(D,L,k);c=mix(H(0xffcf93),c,fd);}`,
  cabinet: `float a=az(d);vec3 c;
 if(d.y>-.02){float y=d.y;float row=floor(y*7.);float u=a*13.+row*3.7;float bk=floor(u);float hh=h21(vec2(bk,row));float f=fract(u);float top=fract(y*7.);
  vec3 bc=mix(H(0x5a1f16),H(0x23372f),step(.4,hh));bc=mix(bc,H(0x8a5a24),step(.72,hh));bc=mix(bc,H(0x1d2438),step(.88,hh));bc*=.55+.5*sin(f*3.14);
  float in1=step(top,.70+.18*hh)*step(.06,f)*step(f,.94);c=mix(H(0x120806),bc,in1);c=mix(c,H(0xc79a4a),in1*step(.30,top)*step(top,.33)*.5);c=mix(H(0x3a1c0e),c,step(.06,top));
  float lamp=exp(-length(vec2(a+.75,(y-.30)*1.3))*3.2);c*=.22+2.1*lamp;c+=H(0xffb765)*pow(lamp,3.)*1.1;float w=exp(-length(vec2(a-1.05,(y-.28)*1.2))*3.8);c+=H(0x9db8d6)*w*.16;
 }else{vec2 p=d.xz/-d.y;float g=fb(vec2(p.x*1.1,p.y*14.));float pl=smoothstep(.0,.03,abs(fract(p.y*.9)-.5));c=mix(H(0x2e150b),H(0x5b2f17),g)*mix(.45,1.,pl);c*=.35+1.0*exp(-length(p-vec2(-1.5,-1.))*.33);}`,
  galerie: `float a=az(d);vec3 c;
 if(d.y>0.){float w=a*2.6;float f=abs(fract(w)-.5);c=mix(H(0xe9e6e1),H(0xffffff),smoothstep(0.,.8,d.y));float arch=step(f,.27)*step(d.y,.42+.10*sqrt(max(0.,1.-pow(f/.27,2.))));vec3 inr=mix(H(0xcfd8de),H(0xf4f8fb),smoothstep(.0,.45,d.y));c=mix(c*.95,inr,arch);float e=smoothstep(.0,.05,abs(f-.27));c*=mix(1.-.10*step(d.y,.42),1.,e);
 }else{vec2 p=d.xz/-d.y;float v=pow(1.-abs(2.*fb(p*.45)-1.),10.);c=mix(H(0xe9e7e3),H(0xb8bcc0),v*.35);vec2 g=abs(fract(p*.42)-.5);c*=1.-.07*smoothstep(.49,.5,max(g.x,g.y));c=mix(H(0xf1efec),c,exp(-length(p)*.07));}`,
  orbite: `vec3 c=H(0x07071c);float a=az(d);vec2 q=vec2(a,d.y);float n=fb(q*2.3+4.);float n3=fb(q*5.+n*2.);c+=H(0x5a2f9a)*pow(n,2.4)*1.25+H(0x1f6fb0)*pow(n3,3.)*.9;c+=H(0xff8f6b)*pow(max(0.,n*n3),2.)*2.2;
 for(int i=0;i<2;i++){vec2 s=q*(38.+float(i)*46.);vec2 id=floor(s);float h=h21(id+float(i)*7.);float tw=.65+.35*sin(uT*1.5+h*60.)*uAmb;c+=step(.93,h)*smoothstep(.22,.0,length(fract(s)-.5))*tw*(1.+3.*step(.988,h));}
 vec2 e=vec2(a+.35,d.y+.86);float r=length(e);float R=.95;if(r<R){vec3 N=vec3(e/R,sqrt(1.-r*r/(R*R)));float l=max(0.,dot(N,normalize(vec3(.75,.55,.45))));float ld=fb(N.xy*4.+vec2(uT*.004,0.));vec3 sf=mix(H(0x17528f),H(0x3f8f7d),smoothstep(.50,.58,ld));sf=mix(sf,vec3(.95),smoothstep(.52,.75,fb(N.xy*6.+vec2(uT*.008,3.))));c=sf*(l*1.25+.012)+H(0x6fc3ff)*pow(1.-N.z,3.)*l*1.3;}else c+=H(0x4fa8ff)*exp(-(r-R)*22.)*.8*smoothstep(-.7,.7,e.x);`,
  donjon: `float a=az(d);vec3 c;float fl=1.+uAmb*.13*(n2(vec2(uT*7.,1.))-.5)+uAmb*.08*sin(uT*3.1);
 if(d.y>0.){vec2 u=vec2(a*7.,d.y*11.);u.x+=.5*mod(floor(u.y),2.);vec2 f=fract(u);float jt=smoothstep(.0,.07,min(min(f.x,1.-f.x)*1.4,min(f.y,1.-f.y)));c=mix(H(0x17120f),H(0x6b5d4d)*(.55+.6*h21(floor(u))),jt)*(.75+.5*fb(u*2.));
  float w=abs(a-.05);float ar=step(w,.21)*step(d.y,.34+.17*sqrt(max(0.,1.-pow(w/.21,2.))));vec3 nt=mix(H(0x35507a),H(0x0f1a36),d.y*2.);nt+=H(0xf4efdc)*smoothstep(.042,.036,length(vec2(a-.12,d.y-.38)));{vec2 st=vec2(a,d.y)*46.;nt+=step(.93,h21(floor(st)))*smoothstep(.20,.05,length(fract(st)-.5))*.8;}c=mix(c,nt*1.0,ar);
  float L=0.;for(int i=0;i<2;i++){vec2 t=vec2(a+(i==0?.52:-.62),d.y-.27);float r=length(t);L+=exp(-r*3.8);float fm=smoothstep(.055,.0,length(vec2(t.x*1.9+.012*sin(uT*9.+t.y*40.)*uAmb,t.y*.8-.02)));c=mix(c,H(0xffd98a)*2.0,fm);}
  c=mix(c*(.14+2.0*L*fl)*mix(H(0xffb27a),vec3(1.),.35),c,ar*.85);c+=H(0xff7a2a)*L*L*.22*fl;
 }else{vec2 p=d.xz/-d.y;vec2 u=p*.8;u.x+=.5*mod(floor(u.y),2.);vec2 f=fract(u);float j=smoothstep(0.,.05,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c=mix(H(0x120e0c),H(0x5a4e42)*(.6+.5*h21(floor(u))),j)*(.7+.5*fb(p*2.));c*=.25+.9*exp(-length(p-vec2(-1.6,-2.2))*.32)*fl+.6*exp(-length(p-vec2(1.9,-2.2))*.4)*fl;c*=H(0xffd2a6)*1.2;}`,
  kyoto: `float a=az(d);vec3 c;float y=max(d.y,0.);c=mix(H(0xffb79a),H(0xb0517a),smoothstep(0.,.35,y));c=mix(c,H(0x35224f),smoothstep(.25,.85,y));
 float m=length(vec2(a-.28,d.y-.30));c=mix(c,H(0xffe9d8),smoothstep(.150,.146,m));c+=H(0xff9d8a)*exp(-m*4.5)*.45;
 for(int i=0;i<4;i++){float k=float(i);float rd=ridge(a,1.7+k*.7,k*3.1+1.);float h=.24-.058*k+.20*(rd-.45);if(i==0)h=max(h,.31-.62*abs(a+.42)-.02*step(abs(a+.42),.05));vec3 mc=mix(H(0xd98a92),H(0x3c2149),k/3.2);mc=mix(H(0xffc6b4),mc,clamp(.30+k*.24+(h-d.y)*-1.2,0.,1.));if(d.y<h&&d.y>-.2)c=mc;}
 if(d.y<0.){vec2 p=d.xz/-d.y;float w=fb(vec2(p.x*.5,p.y*5.+uT*.12*uAmb));c=mix(H(0x3b2450),H(0xa9566f),.25+.35*w);c+=H(0xffd9c4)*exp(-abs(p.x-.29*-p.y)*1.4)*smoothstep(.55,.75,w)*.55;c=mix(H(0xd98a86),c,exp(-length(p)*.10));}`,
  clairiere: `float a=az(d);vec3 c=mix(H(0xe4f3ab),H(0x4f9a76),smoothstep(-.02,.42,d.y));c=mix(c,H(0x14474a),smoothstep(.35,.95,d.y));
 c+=H(0xfff6c0)*exp(-length(vec2(a-.1,d.y-.40))*3.2)*.8;
 if(d.y>-.02)for(int i=0;i<3;i++){float k=float(i),s=6.4-k*1.7;vec3 tc=mix(H(0x77ad84),H(0x0b2a26),k/2.);float u=a*s+k*3.37;float id=floor(u);float r=h21(vec2(id,k+2.));float x=fract(u)-.5-.24*(r-.5)-(r-.5)*.25*d.y;float w=.055+.06*r+.03*k+.10*exp(-d.y*16.);float t=smoothstep(w+.012,w,abs(x))*step(.30,r);c=mix(c,tc*(.82+.3*n2(vec2(x*60.,d.y*8.))+.35*smoothstep(-.4,1.,x/w*step(0.,x))),t);
  float lf=fb(vec2(a*(5.-k)+k*5.,d.y*6.+k*2.))*.55+d.y*1.25-.13*(2.-k)*.6;c=mix(c,tc*(1.05+.4*n2(vec2(a*60.,d.y*60.))),smoothstep(.80,.84,lf));float bs=.045+.05*fb(vec2(a*(14.-k*3.),k));c=mix(c,tc*.95,smoothstep(bs,bs-.008,d.y));}
 float ry=0.;for(int i=0;i<4;i++){float k=float(i);ry+=smoothstep(.07,.0,abs(a-.35+k*.22+(d.y-.5)*(.55-.1*k)))*(.6+.4*sin(uT*.3*uAmb+k*2.));}c+=H(0xf6f5b0)*ry*.16*smoothstep(-.05,.3,d.y);
 if(d.y<0.){vec2 p=d.xz/-d.y;float g=fb(p*1.6);c=mix(H(0x1c5a40),H(0x86b85c),g*g*1.3);c=mix(c,H(0x0f3a30),.35*fb(p*5.));c*=.45+.9*exp(-length(p-vec2(.2,-1.2))*.34);float fw=step(.965,h21(floor(p*7.)))*smoothstep(.25,.1,length(fract(p*7.)-.5));c+=mix(H(0xffb3e0),H(0xffe27a),h21(floor(p*7.)+3.))*fw*.7;c=mix(H(0x8fc487),c,exp(-length(p)*.12));}`,
  neocite: `float a=az(d);vec3 c=mix(H(0xff4f9a),H(0x3a1b6e),smoothstep(-.05,.30,d.y));c=mix(c,H(0x0c0a20),smoothstep(.15,.75,d.y));float yy=d.y;vec2 p=vec2(0.);float rf=0.;
 if(d.y<0.){p=d.xz/-d.y;rf=1.;yy=-d.y*.9+.02*(n2(vec2(a*50.,d.y*40.+uT*2.*uAmb))-.5);c=mix(H(0xff4f9a),H(0x170f2e),smoothstep(0.,.25,yy));}
 for(int i=0;i<3;i++){float k=float(i),s=6.5-k*1.7;float u=a*s+k*2.3;float id=floor(u);float r=h21(vec2(id,k));float h=(.10+.33*r*r+.05*k)*(1.1-.12*k);vec3 bc=mix(H(0x5b2a82),H(0x0b0a1c),k/2.);if(yy<h){c=bc;vec2 w=vec2(fract(u)*(7.+floor(r*4.)),yy*(46.-k*9.));float on=step(.60,h21(floor(w)+id*3.+k));float wn=on*step(.22,fract(w.x))*step(.35,fract(w.y));vec3 wc=mix(H(0x19e3ff),H(0xffc46b),step(.45,h21(vec2(id,k+5.))));wc=mix(wc,H(0xff2f8e),step(.8,h21(vec2(id,k+9.))));c+=wc*wn*(.35+.25*k);float ed=smoothstep(.03,.0,abs(fract(u)-.04))*step(.55,r);c+=wc*ed*1.0;}}
 if(rf>.5){float n=fb(p*1.8);c=mix(c*.55,H(0x0d0b1c),smoothstep(.0,.55,-d.y)*.9);c+=H(0x19e3ff)*exp(-abs(p.x+1.6)*1.1)*.10*n+H(0xff2f8e)*exp(-abs(p.x-1.7)*1.1)*.13*n;}`,
  nuages: `float a=az(d);vec3 c=mix(H(0xfff0dc),H(0x8fd0f5),smoothstep(-.15,.45,d.y));c=mix(c,H(0x4f9fe8),smoothstep(.35,1.,d.y));
 float rb=length(vec2(a+.1,(d.y+.25)*1.05));for(int i=0;i<5;i++){float k=float(i);vec3 rc=i==0?H(0xff8f9e):i==1?H(0xffc27a):i==2?H(0xfff2a0):i==3?H(0xa6e6b8):H(0xa8b8ff);c=mix(c,rc,.62*smoothstep(.024,.014,abs(rb-.80+k*.036))*step(-.1,d.y));}
 for(int i=0;i<4;i++){float k=float(i);float u=a*(2.1+k*.35)+k*1.9+uT*.006*(1.+k)*uAmb;float h=.21-.105*k;float b=0.;for(int j=-1;j<=1;j++){float id=floor(u)+float(j);float r=h21(vec2(id,k));vec2 q=vec2(u-id-.5,(d.y-h)*(2.1+k*.35));b=max(b,1.-length(q-vec2(0.,-.10))/(.40+.24*r));b=max(b,1.-length(q-vec2(.42,-.16))/(.30+.16*r));}
  float mm=smoothstep(.0,.02,b)+step(d.y,h-.12);vec3 cc=mix(H(0xffffff),mix(H(0xd9ecff),H(0xffd9e2),k/3.),smoothstep(.55,.02,b)*.0+clamp((h-d.y)*4.,0.,1.));c=mix(c,cc,clamp(mm,0.,1.));}`,
  aurore: `float a=az(d);vec3 c=mix(H(0x1d5a78),H(0x071529),smoothstep(0.,.6,d.y));
 vec2 s=vec2(a,d.y)*52.;float h=h21(floor(s));c+=step(.95,h)*smoothstep(.2,0.,length(fract(s)-.5))*.8;
 for(int i=0;i<3;i++){float k=float(i);float w=.27+.09*k+.075*sin(a*3.+k*2.1+uT*.10*uAmb)+.05*sin(a*7.3-uT*.07*uAmb+k);float v=d.y-w;float cu=exp(-max(v,0.)*7.)*smoothstep(-.03,.01,v);float st=.45+.55*n2(vec2(a*26.+k*9.+uT*.25*uAmb,k));vec3 ac=mix(H(0x3dffab),H(0x7a5cff),clamp(v*3.4+.1*k,0.,1.));c+=ac*cu*st*(.62-.12*k);}
 for(int i=0;i<3;i++){float k=float(i);float m=.17-.055*k+.17*(ridge(a,2.6+k,k*4.+2.)-.45);if(d.y<m){vec3 sc=mix(H(0x2b6a8a),H(0x9fd3e6),smoothstep(m-.13,m,d.y)*(.45+.55*smoothstep(.35,.65,fb(vec2(a*26.+d.y*18.,k)))));c=mix(sc*.7,H(0x1c4a66),.60-.27*k);}}
 if(d.y<0.){vec2 p=d.xz/-d.y;float v=fb(p*.8);float k=smoothstep(.03,.0,abs(fb(p*1.1+3.)-.5));c=mix(H(0x1d5b78),H(0x9fd6e8),v*.75);c+=k*.10;c+=H(0x3dffab)*.12*exp(-abs(p.x)*.5);c*=.40+.8*exp(-length(p)*.20);c=mix(H(0x3f86a0),c,exp(-length(p)*.08));}`,
  lagon: `float a=az(d),t=uT*uAmb;vec3 c;
 if(d.y>0.){c=mix(H(0xd8f6f2),H(0x3aa7e0),smoothstep(0.,.55,d.y));float cl=smoothstep(.50,.72,fb(vec2(a*2.6+t*.006,d.y*9.)));c=mix(c,vec3(1.),cl*.85*smoothstep(.02,.12,d.y));
  float m=.10*smoothstep(.55,.0,abs(a-.42))*(.6+.8*fb(vec2(a*9.,2.)))+.05*smoothstep(.34,.0,abs(a+.62));c=mix(c,mix(H(0x3f8f63),H(0x1d6a57),smoothstep(m,.0,d.y)),smoothstep(m+.002,m-.002,d.y)*step(.004,m));
 }else{vec2 p=d.xz/-d.y*2.1;float L=length(p)*.48;vec2 w=wv(p*1.1,t*.45);float sh=smoothstep(.42,.70,fb(p*.42+3.));vec3 deep=mix(H(0x0fa3b5),H(0x0a7fae),smoothstep(1.,7.,L));c=mix(deep,H(0x7fe6d4),sh*.85*exp(-L*.10));float k=cau(p*1.15+w*.5,t);c+=vec3(.55,.62,.50)*pow(k,1.6)*1.5*exp(-L*.13);
  vec2 g=w-.47;c+=vec3(1.)*smoothstep(.045,.0,abs(g.x+g.y*.7))*smoothstep(.45,.62,fb(p*3.+t*.2))*.35;c=mix(c,H(0x8fe0e8),1.-exp(-L*.05));}`,
  abysses: `float a=az(d),t=uT*uAmb;vec3 c=mix(H(0x0c5a78),H(0x37b9cf),smoothstep(-.1,.75,d.y));
 float ry=0.;for(int i=0;i<4;i++){float k=float(i);float x=a+(d.y-.9)*(.35-.17*k)+.03*sin(t*.3+k*2.);ry+=smoothstep(.10,.0,abs(x+.55-k*.36))*(.55+.45*sin(t*.5+k*1.9));}c+=H(0xbff6ff)*ry*.22*smoothstep(-.15,.6,d.y);
 if(d.y>-.1)for(int i=0;i<2;i++){float k=float(i);float m=.05+.30*(ridge(a,2.6+k*1.6,k*5.+3.)-.36);c=mix(c,mix(H(0x0f6a83),H(0x07374a),k),smoothstep(m+.004,m-.004,d.y));}
 if(d.y>0.)for(int i=0;i<9;i++){float k=float(i);float x=mod(k*.37+t*.018*(1.+.2*mod(k,3.))+1.6,3.2)-1.6;vec2 q=vec2((a-x)*1.6,d.y-.17-.05*mod(k,4.)-.008*sin(t*2.+k));q.y*=2.1;float f=smoothstep(.034,.028,length(q))+smoothstep(.004,.0,max(abs(q.x+.046)-.016,abs(q.y)-(.030-(q.x+.062)*.5)));c=mix(c,H(0x0a4257),clamp(f,0.,1.)*.75);}
 if(d.y<0.){vec2 p=d.xz/-d.y*2.1;float L=length(p)*.48;float r=.5+.5*sin((p.y+fb(p*1.2)*1.6)*7.);c=mix(H(0x1f8ea6),H(0xa8d0b4),.42+.16*r)*.62;float k=cau(p*.95,t*1.2);c*=.62+1.9*pow(k,1.3);float n=smoothstep(.60,.66,fb(p*1.3+7.));c=mix(c,mix(H(0xd8566a),H(0xe89a5a),n2(p*3.))*(.35+.8*k),n*.55*smoothstep(1.4,2.4,L));c*=vec3(.42,1.02,1.22);c=mix(H(0x157a96),c,exp(-L*.17));}`,
  bassin: `float a=az(d),t=uT*uAmb;vec3 c;
 if(d.y>0.){c=mix(H(0xffe3bd),H(0x7fb59b),smoothstep(0.,.5,d.y));for(int i=0;i<3;i++){float k=float(i);float m=.20-.055*k+.24*(ridge(a,3.+k*2.,k*3.)-.42);c=mix(c,mix(H(0x8fbf95),H(0x1f5a48),k/2.)*(.85+.3*n2(vec2(a*50.,d.y*50.))),smoothstep(m+.006,m-.006,d.y));}
 }else{vec2 p=d.xz/-d.y*2.1;float L=length(p)*.48;vec2 w=wv(p*.9,t*.35)-.47;c=mix(H(0x12564f),H(0x2f8a76),fb(p*.8+w));c+=vec3(.35,.45,.32)*pow(cau(p*1.1+w,t*.7),2.)*.7;
  for(int i=0;i<7;i++){float k=float(i),s=t*(.10+.02*k)+k*2.4,R=.75+.42*k;vec2 o=vec2(cos(s)*R,sin(s*1.0)*R*.8-.6),v=normalize(vec2(-sin(s)*R,cos(s)*R*.8));vec2 q=p-o;q=vec2(dot(q,v),dot(q,vec2(-v.y,v.x)));q.y+=.045*sin(q.x*7.-t*5.+k)*smoothstep(.3,-.4,q.x);float b=length(q*vec2(1.,3.2+1.2*smoothstep(.1,-.35,q.x)));float f=smoothstep(.36,.33,b);float tl=smoothstep(.02,.0,abs(q.y)-(-.30-q.x)*.55)*step(q.x,-.30)*step(-.50,q.x);float sp=smoothstep(.46,.54,n2(q*7.+k*9.));vec3 kc=mix(H(0xfff3e4),mod(k,3.)<1.?H(0xf0592a):H(0xe23a2e),mod(k,4.)==2.?1.:sp);c=mix(c*(1.-.35*smoothstep(.5,.2,length(q+vec2(.05,.12)))),kc,max(f,tl)*.92);}
  for(int i=0;i<2;i++){vec2 g=p*(.75+.2*float(i))+float(i)*4.3;vec2 id=floor(g);float h=h21(id+float(i)*5.);vec2 q=fract(g)-.5-.18*(vec2(h,fract(h*31.))-.5);float r=length(q),an=atan(q.y,q.x)+h*6.3;float pd=step(.62,h)*smoothstep(.30,.29,r)*smoothstep(.10,.16,abs(mod(an,6.283)-3.14));c=mix(c,mix(H(0x3f9a58),H(0x7cc56a),smoothstep(.30,.0,r)+.12*sin(an*14.)),pd);float pe=step(.86,h)*smoothstep(.0,.02,.13*(.65+.35*abs(cos(an*4.)))-r);c=mix(c,mix(H(0xffe07a),H(0xff9fc0),smoothstep(.02,.05,r)),pe);}
  c=mix(H(0xa9cfa6),c,exp(-L*.06));}`,
  tempete: `float a=az(d),t=uT*uAmb;float fl=pow(max(0.,sin(t*.9)*sin(t*2.3+1.)*sin(t*.37)),12.)*1.6;vec3 c;
 if(d.y>0.){float n=fb(vec2(a*2.2+t*.03,d.y*5.+n2(vec2(a*3.,t*.05))));c=mix(H(0x7d95a3),H(0x1d2b38),smoothstep(.0,.5,d.y+.35*(n-.5)));c+=H(0xcfe4ff)*fl*(.25+.8*n);
  float x=a-.35-.05*sin(d.y*19.)-.03*sin(d.y*47.);c+=vec3(1.)*smoothstep(.010,.0,abs(x))*step(.03,d.y)*min(1.,fl*2.);
 }else{vec2 p=d.xz/-d.y*2.1;float L=length(p)*.48;float w=0.,am=.5;vec2 q=p*.75;for(int i=0;i<4;i++){float s=1.-abs(sin(q.x*.8+q.y*1.5+t*(.7+.25*float(i))+2.*n2(q*1.2+t*.1)));w+=am*s;q=mat2(1.4,1.1,-1.1,1.4)*q;am*=.5;}c=mix(H(0x0d2a3a),H(0x3f7d8c),w*w);c=mix(c,H(0xe6f3f5),smoothstep(.70,.86,w)*smoothstep(.40,.62,fb(p*5.+t*.4)));c+=H(0xcfe4ff)*fl*.15;c=mix(c,H(0x6f8794),1.-exp(-L*.055));}`,
  volcan: `float a=az(d),t=uT*uAmb;vec3 c;
 if(d.y>-.01){float n=fb(vec2(a*2.+t*.01,d.y*5.-t*.02));c=mix(H(0xd8502a),H(0x2a1422),smoothstep(.0,.55,d.y+.3*(n-.5)));float x=abs(a-.12);float m=.36-x*.62+.05*(fb(vec2(a*9.,1.))-.5);m=min(m,.30);c+=H(0xff8a3a)*exp(-length(vec2(x,(d.y-.34)*.8))*5.)*1.1;float pl=smoothstep(.16+.2*(d.y-.3),.0,x+.10*(n-.5))*smoothstep(.27,.40,d.y);c=mix(c,mix(H(0x5a3036),H(0x1a0f16),n),pl*.75);
  if(d.y<m){c=mix(H(0x3a1a20),H(0x170d12),smoothstep(m,m-.25,d.y));float f=abs(a-.12-.10*(d.y-.3)+.05*sin(d.y*30.)-.10*(.3-d.y));c+=H(0xff5a14)*smoothstep(.020,.0,f)*2.2+H(0xff5a14)*smoothstep(.013,.0,abs(a+.02+.55*(d.y-.28)+.02*sin(d.y*50.)))*1.6;}
 }else{vec2 p=d.xz/-d.y*2.1;float L=length(p)*.48;vec2 q=p*1.15;vec2 w=wv(q*.7,t*.10);float n=fb(q+w*1.4);float k=1.-smoothstep(.0,.055,abs(n-.52));float k2=1.-smoothstep(.0,.22,abs(n-.52));c=mix(H(0x120b0d),H(0x3a2526),fb(p*4.));float pu=.8+.2*sin(t*1.3+n*20.);c+=H(0xff4a10)*k2*.35*pu+H(0xffb03a)*k*1.5*pu;c=mix(c,H(0xa8412a),1.-exp(-L*.05));}`,
  dunes: `float a=az(d);vec3 c;
 if(d.y>0.){c=mix(H(0x6a5fa8),H(0x0d1338),smoothstep(0.,.55,d.y));vec2 s=vec2(a,d.y)*48.;float h=h21(floor(s));c+=step(.92,h)*smoothstep(.22,0.,length(fract(s)-.5))*(.6+.4*sin(uT*1.4*uAmb+h*70.));float mw=fb(vec2(a*2.+d.y*3.,d.y*4.-a*2.));c+=H(0x8f7fe0)*pow(mw,3.)*.9;float m=length(vec2(a+.42,d.y-.34));c=mix(c,H(0xfff3d8),smoothstep(.085,.082,m)*smoothstep(.075,.079,length(vec2(a+.385,d.y-.355))));c+=H(0xbfc8ff)*exp(-m*7.)*.25;}
 for(int i=0;i<3;i++){float k=float(i);float u=a*(2.1+k*.7)+k*2.;float r=.5+.5*sin(u+.6*sin(u*.7));float m=.135-.075*k+.075*pow(r,1.6);if(d.y<m){float li=smoothstep(-.25,.35,cos(u+.6*sin(u*.7)));c=mix(H(0x3b3a72),H(0xc79a86),li*.75+.12*(1.-k));c=mix(c,H(0x6a5fa8),.45-.2*k);}}
 if(d.y<-.02){vec2 p=d.xz/-d.y*2.1;float L=length(p)*.48;float u=p.y*.55+.5*sin(p.x*.5)+1.2*n2(p*.35);float li=smoothstep(-.3,.5,cos(u*3.1));float rp=sin((p.y+.35*fb(p*1.5)*3.)*22.)*exp(-L*.16);c=mix(H(0x3d3a70),H(0xc99b80),li*.8)*(1.+.10*rp);c=mix(H(0x6a5f98),c,exp(-L*.05));}`,
  salon: `float a=az(d),t=uT*uAmb;vec3 c;float fl=1.+.16*uAmb*(n2(vec2(uT*6.,2.))-.5);
 if(d.y>-.02){vec2 u=vec2(a*9.,d.y*9.);vec2 q=vec2(u.x+u.y,u.x-u.y);vec2 f=fract(q)-.5;float b=1.-max(abs(f.x),abs(f.y))*2.;c=mix(H(0x35150e),H(0x9a4a2a),pow(b,.55))*(.8+.3*fb(u*6.));vec2 g=fract(q+.5)-.5;c=mix(c,H(0xe8b765),smoothstep(.075,.055,length(g)));
  float x=abs(a+.04);float fr=step(x,.150)*step(d.y,.150);c=mix(c,H(0x4a2a1c)*(.7+.5*fb(vec2(a*4.,d.y*40.))),fr);float hole=step(x,.110)*step(d.y,.115);float fy=d.y*9.;float fm=fb(vec2(a*24.,d.y*18.-t*1.6));float fi=smoothstep(.25,.95,fm*1.5-fy*.85-x*4.5+.16);c=mix(c,H(0x140805)+H(0xff5a14)*fi*1.3+H(0xffc65a)*pow(fi,3.)*1.0,hole);c*=.30+1.25*exp(-length(vec2(x*.8,d.y-.12))*1.6)*fl+.6*exp(-length(vec2(a-.8,d.y-.4))*2.6);
 }else{vec2 p=d.xz/-d.y;vec2 q=p*3.0;vec2 f=abs(fract(q)-.5);float bd=smoothstep(.47,.45,max(f.x,f.y));float md=smoothstep(.02,.0,abs(f.x+f.y-.32))+smoothstep(.02,.0,abs(length(f)-.10));c=mix(H(0x2a0d10),H(0x7a2024),bd)*(.75+.4*n2(p*60.));c=mix(c,H(0xd8a55a),clamp(md,0.,1.)*.6+.35*smoothstep(.02,.0,abs(max(f.x,f.y)-.42)));c*=.30+1.0*exp(-length(p-vec2(-1.2,-1.4))*.36)*fl;}`,
  studio: `float t=smoothstep(-.7,.75,d.y);vec3 c=mix(H(0x2b2c2f),H(0x5c5e63),smoothstep(-.9,.1,d.y));c=mix(c,H(0x2a2b2e),smoothstep(.05,.8,d.y));c+=.16*exp(-length(vec2(az(d)+.2,d.y-.12))*2.2);t*=1.;`,
};
/* boîtes à lumière, visibles seulement dans les reflets */
const SOFT = `float sb=smoothstep(.12,.0,max(abs(d.x+.55)-.22,abs(d.z-.1)-.45))*step(.35,d.y)*3.4;sb+=smoothstep(.10,.0,max(abs(d.x-.70)-.09,abs(d.z+.1)-.5))*step(.2,d.y)*2.2;sb+=smoothstep(.2,.0,abs(d.y-.35))*smoothstep(.25,.0,abs(d.x-.1))*step(.4,d.z)*1.1;`;

const quadG = new T.PlaneGeometry(2, 2);
export class Backdrop {
  mesh: T.Mesh; scene = new T.Scene(); cam = new T.Camera(); private env: T.Mesh; private envS = new T.Scene(); private cache = new Map<string, T.WebGLRenderTarget>(); private pm: T.PMREMGenerator;
  u = { uT: clockU, uAmb: { value: 1 }, uPitch: { value: 0 }, uYaw: { value: 0 }, uFov: { value: new T.Vector2(.5, .5) }, uVig: { value: .3 } };
  private mats = new Map<string, T.ShaderMaterial>();
  constructor(private r: T.WebGLRenderer) {
    this.mesh = new T.Mesh(quadG); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.pm = new T.PMREMGenerator(r);
    this.env = new T.Mesh(new T.SphereGeometry(10, 48, 32)); this.envS.add(this.env);
  }
  private mat(id: string) {
    let m = this.mats.get(id); if (m) return m;
    m = new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `${LIB}varying vec2 q;uniform float uPitch,uYaw,uVig;uniform vec2 uFov;
void main(){vec3 d=normalize(vec3(q.x*uFov.x,q.y*uFov.y,-1.));{float s=sin(uPitch),k=cos(uPitch);d.yz=mat2(k,-s,s,k)*d.yz;s=sin(uYaw);k=cos(uYaw);d.xz=mat2(k,s,-s,k)*d.xz;}d=normalize(d);
${SC[id] || SC.studio}
c*=1.-uVig*dot(q,q)*.5;gl_FragColor=vec4(c+(h21(q*917.)-.5)/255.,1.);
#include <colorspace_fragment>
}` });
    this.mats.set(id, m); return m;
  }
  set(id: string) { this.mesh.material = this.mat(id); }
  environment(id: string): T.Texture {
    let t = this.cache.get(id); if (t) return t.texture;
    const m = new T.ShaderMaterial({ uniforms: { uT: { value: 3 }, uAmb: { value: 0 } }, side: T.BackSide, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${LIB}varying vec3 w;void main(){vec3 d=normalize(w);${SC[id] || SC.studio}${SOFT}gl_FragColor=vec4(max(c,.05)*.95+sb,1.);}` });
    this.env.material = m; t = this.pm.fromScene(this.envS, .02, .1, 100); this.cache.set(id, t); m.dispose(); return t.texture;
  }
  /* les décors qui bougent sont calculés à la définition normale puis agrandis : quatre fois moins de travail sur un écran de téléphone */
  private rt: T.WebGLRenderTarget | null = null; private blit: { s: T.Scene; m: T.ShaderMaterial } | null = null;
  render(live = false, w = 0, h = 0, dpr = 1) {
    if (!live || dpr <= 1.2 || !w) { this.r.render(this.scene, this.cam); return; }
    if (!this.rt) { this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false }); const m = new T.ShaderMaterial({ uniforms: { t: { value: this.rt.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(t,q).rgb,1.);\n#include <colorspace_fragment>\n}' }), s = new T.Scene(), o = new T.Mesh(quadG, m); o.frustumCulled = false; s.add(o); this.blit = { s, m }; }
    this.rt.setSize(w, h); this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); this.r.render(this.blit!.s, this.cam);
  }
}

/* particules d'ambiance : tout le mouvement est calculé par la carte graphique */
const PART: Record<string, { n: number; c: string[]; size: number; add: boolean; move: string; shape: string }> = {
  poussiere: { n: 60, c: ['#ffdca8'], size: 5, add: true, move: 'p.y=mod(p.y+uT*.08*(.4+s.x),7.)-.5;p.x+=sin(uT*.3+s.y*20.)*.4;a=.35*(.5+.5*sin(uT*.8+s.x*40.));', shape: 'smoothstep(.5,.0,r)' },
  petales: { n: 60, c: ['#ffc4d0', '#ff9db4', '#ffe3e6'], size: 17, add: false, move: 'p.y=7.-mod(p.y+uT*(.45+.4*s.x),8.);p.x+=sin(uT*.7+s.y*20.)*.9+mod(uT*.25,1.)*0.;ro=uT*(1.+s.y*2.)+s.x*9.;a=.95;', shape: 'smoothstep(.02,.0,length(vec2(q.x*(1.7+.9*sin(ro*1.3)),q.y))-.36+.10*step(0.,q.y)*q.y)' },
  pluie: { n: 160, c: ['#bfe6ff', '#ff9ed0'], size: 34, add: true, move: 'p.y=8.-mod(p.y*3.+uT*(9.+5.*s.x),9.);a=.30;', shape: 'smoothstep(.035,.0,abs(q.x))*smoothstep(.5,.1,abs(q.y))' },
  lucioles: { n: 46, c: ['#fff29a', '#c8ff9a'], size: 17, add: true, move: 'p+=vec3(sin(uT*.5+s.x*30.),sin(uT*.7+s.y*30.)*.5,cos(uT*.4+s.x*50.))*.8;a=pow(.5+.5*sin(uT*1.3+s.y*60.),3.);', shape: 'pow(smoothstep(.5,.0,r),2.5)' },
  neige: { n: 110, c: ['#ffffff'], size: 8, add: false, move: 'p.y=7.-mod(p.y+uT*(.35+.35*s.x),8.);p.x+=sin(uT*.5+s.y*20.)*.6;a=.85;', shape: 'smoothstep(.5,.2,r)' },
  braises: { n: 42, c: ['#ffb14a', '#ff6a1f'], size: 7, add: true, move: 'p.y=mod(p.y+uT*(.5+.6*s.x),6.);p.x+=sin(uT*.9+s.y*20.)*.5;a=(1.-p.y/6.)*(.6+.4*sin(uT*8.+s.x*50.));', shape: 'smoothstep(.5,.0,r)' },
  bulles: { n: 70, c: ['#dffbff', '#9fe9f7'], size: 15, add: true, move: 'p.y=mod(p.y+uT*(.5+.7*s.x),8.)-.5;p.x+=sin(uT*1.1+s.y*30.)*.25;a=.75;', shape: 'smoothstep(.5,.44,r)*(.18+.9*smoothstep(.28,.46,r))+.9*smoothstep(.10,.02,length(q-vec2(-.17,-.17)))' },
  embruns: { n: 40, c: ['#ffffff', '#e8fffb'], size: 7, add: false, move: 'p.y=.2+mod(p.y+uT*.12*(.5+s.x),4.);p.x+=sin(uT*.4+s.y*20.)*.7;a=.55*(.5+.5*sin(uT*1.2+s.x*40.));', shape: 'smoothstep(.5,.1,r)' },
  cendres: { n: 80, c: ['#ffb14a', '#ff6a1f', '#6a5552', '#8a7a76'], size: 7, add: false, move: 'p.y=7.-mod(p.y+uT*(.30+.35*s.x),8.);p.x+=sin(uT*.6+s.y*20.)*.8;a=.8;', shape: 'smoothstep(.5,.15,r)' },
  etoiles: { n: 50, c: ['#ffffff', '#bfe2ff', '#ffe6b0'], size: 7, add: true, move: 'p+=vec3(sin(uT*.1+s.x*9.),0.,cos(uT*.1+s.y*9.))*.5;a=.5+.5*sin(uT*1.1+s.y*50.);', shape: 'smoothstep(.5,.0,r)' },
};
export function particles(kind: string): T.Points {
  const o = PART[kind], g = new T.BufferGeometry(), p: number[] = [], s: number[] = [], c: number[] = []; let k = 11; const R = () => (k = (k * 16807) % 2147483647) / 2147483647, q = new T.Color();
  for (let i = 0; i < o.n; i++) { const a = R() * 6.283, d = 3.5 + R() * 5.5; p.push(Math.cos(a) * d, R() * 7, Math.sin(a) * d * .9); s.push(R(), R()); q.set(o.c[i % o.c.length]); c.push(q.r, q.g, q.b); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 2)); g.setAttribute('c', new T.Float32BufferAttribute(c, 3));
  const m = new T.ShaderMaterial({ uniforms: { uT: clockU, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `attribute vec2 s;attribute vec3 c;uniform float uT,uPx;varying vec3 vC;varying float vA,vR;void main(){vec3 p=position;float a=1.,ro=0.;${o.move}vA=a;vC=c;vR=ro;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=${o.size.toFixed(1)}*uPx*(.6+.8*s.x)*16./-v.z;}`,
    fragmentShader: `varying vec3 vC;varying float vA,vR;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float k=sin(vR),z=cos(vR);q=mat2(z,k,-k,z)*q;float ro=vR;float a=vA*(${o.shape});if(a<.01)discard;gl_FragColor=vec4(vC,a);\n#include <colorspace_fragment>\n}` });
  const pt = new T.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 5; return pt;
}
