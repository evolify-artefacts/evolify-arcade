/* MIDNIGHT — les programmes du décor. Deux cibles à la fois : la couleur, et la lumière seule (pour les rayons et le halo). */
const H = `#version 300 es
precision highp float;
`, N = `float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.3;a*=.5;}return s;}
`;
export const PLEIN = H + 'in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0,1);}';
/** ciel : anneaux de papier autour de l'astre, étoiles, nuages en trois feuilles. Unités : demi-hauteur d'écran */
export const CIEL = H + `in vec2 v;layout(location=0) out vec4 O;layout(location=1) out vec4 L;uniform vec2 orb;uniform float asp,t,R,stars,clouds,flash,tod;uniform int body,lune;uniform vec3 sky,r1,r2,cloud,co;uniform vec2 cam;` + N + `
float ring(float d,float r){return smoothstep(r+.004,r-.004,d);}
void main(){vec2 p=vec2(v.x*asp,v.y)+cam;vec2 q=p-orb;float d=length(q),w=.012*sin(atan(q.y,q.x)*7.+t*.1);vec3 c=sky;float lum=0.;
 c=mix(c,mix(sky,r1,.6),ring(d,R*5.2+w*3.));c=mix(c,r1,ring(d,R*3.5+w*2.));c=mix(c,mix(r1,r2,.5),ring(d,R*2.35+w));c=mix(c,r2,ring(d,R*1.55+w*.6));
 if(stars>0.){vec2 g=p*13.;vec2 i=floor(g);float k=h21(i);vec2 o=vec2(h21(i+3.1),h21(i+7.7))*.7+.15;float s=step(1.-stars*.34,k)*smoothstep(.09+.07*fract(k*37.),.0,length(fract(g)-o));s*=.55+.45*sin(t*(1.+k*3.)+k*40.);s*=smoothstep(R*1.6,R*2.6,d)*(1.-tod);c+=s*co*.85;lum+=s*.25;}
 vec3 oc=co;float e=ring(d,R);
 if(body==0||body==4||body==2){vec2 m=q/R;float cr=0.;cr=max(cr,ring(length(m-vec2(-.32,.3)),.24));cr=max(cr,ring(length(m-vec2(.38,-.05)),.17));cr=max(cr,ring(length(m-vec2(-.12,-.42)),.3));cr=max(cr,ring(length(m-vec2(.3,.52)),.11));cr=max(cr,ring(length(m-vec2(-.62,-.12)),.09));cr=max(cr,ring(length(m-vec2(.55,-.5)),.12));oc=mix(co,mix(co,r2,.34),cr*(1.-tod*.95));if(body==4){float s=ring(abs(length((m-vec2(0.,.12))*vec2(1.,1.15))-.55),.035)*step(m.y,-.12);oc=mix(oc,mix(co,sky,.55),s*(1.-tod));}}
 if(body==1){float b=step(.0,sin(q.y/R*9.+sin(q.x/R*2.)*.7));oc=mix(co,co*.78,b);oc=mix(oc,co*vec3(.62,.42,.5),smoothstep(.0,.02,length(q-vec2(.34,.26)*R)-R*1.06));vec2 z=mat2(.94,.34,-.34,.94)*q;float el=length(z*vec2(1.,4.6))/R;float an=ring(el,2.25)*(1.-ring(el,1.42));an*=1.-ring(abs(el-1.86),.06);float av=step(z.y,0.);vec3 ac=mix(co,vec3(1.,.93,.8),.55);if(av<.5)c=mix(c,ac,an);c=mix(c,oc,e);lum+=e*.8;if(av>.5)c=mix(c,ac,an);lum+=an*.35;e=0.;}
 if(body==3){oc=mix(co,co*.86,step(.5,fract(q.y/R*11.-t*.2))*(1.-tod));float gl=step(.93,h21(vec2(floor(q.y/R*9.),floor(t*3.))));e=ring(length(q+vec2(gl*.05*(1.-tod),0.)),R);}
 float lr=.0;if(lune==2){float rim=ring(d,R)-ring(d,R*.93);oc=mix(sky*.45,co,rim);lr=1.;}
 if(lune==1)oc*=vec3(1.,.38,.26);
 c=mix(c,oc,e);lum+=e*(lr>.5?.12:lune==3?1.25:.92);
 if(lune==5){vec2 q2=q-vec2(-2.2,.55)*R;float d2=length(q2),e2=ring(d2,R*.62);c=mix(c,r2,ring(d2,R*.95));c=mix(c,co,e2);lum+=e2*.8;}
 float cl=clouds+(lune==4?1.6:0.)+(lune==6?1.2:0.);
 if(cl>0.)for(int i=0;i<3;i++){float f=float(i);vec2 z=vec2(p.x*.55+t*(.010+.006*f)+f*7.3,p.y*2.3+f*3.1);float n=fb(z)+.09*sin(p.x*1.3+f*2.);float band=smoothstep(.62,.12,abs(p.y-(.62-.3*f)));float a=n*band-(.635-.12*min(cl,2.)*.55)+(f<1.?-.05*smoothstep(R*1.8,R*.6,d):0.);float s=smoothstep(0.,.006,a),sh=smoothstep(-.035,.0,a);vec3 k=mix(cloud,r2,(1.-f*.35)*.35);c=mix(c,c*.86,sh*.6*(1.-tod*.6));c=mix(c,k,s);lum*=1.-s*.93;}
 c=mix(c,vec3(.93,.95,1.),flash*.75);O=vec4(c,1.);L=vec4((lune==1?vec3(1.,.42,.3):co)*lum+flash*.35,1.);}`;
/** une feuille de papier ; r : rectangle au repos ; d : profondeur ; cam : décalage de l'œil */
export const FEUILLE_V = H + `in vec2 a;out vec2 v,s;uniform vec4 r;uniform vec3 cam;uniform float d,asp,tan_;uniform vec2 pv;void main(){v=a*.5+.5;vec2 p=vec2(mix(r.x,r.z,v.x),mix(r.y,r.w,v.y));p.x+=tan_*(p.y-pv.y);float z=d-cam.z;p=(p*d-cam.xy)/max(z,.01);s=p;v.y=1.-v.y;gl_Position=vec4(p.x/asp,p.y,0,1);}`;
export const FEUILLE = H + `in vec2 v,s;layout(location=0) out vec4 O;layout(location=1) out vec4 L;uniform sampler2D tx,av;uniform vec4 uv;uniform vec2 px,orb;uniform float fog,al,lit,sway,isCell,tod,t,sel;uniform vec3 sil,hi,fogc,lamp,orbc;
void main(){vec2 u=mix(uv.xy,uv.zw,v);vec4 c=texture(tx,u);if(c.a<.004)discard;c.rgb/=c.a;float a=c.a;vec2 dir=normalize(orb-s)*vec2(1.,-1.);float rim=a*(1.-texture(tx,u+dir*px*1.6).a);
 vec3 k=mix(sil,hi,c.r);k=mix(k,fogc,fog);k=mix(k,mix(orbc,fogc,.25),rim*(.55-.25*fog)*(1.-.4*tod));float g=c.g;vec3 lc=lamp;
 if(isCell>.5){vec2 q=u+vec2(sway,0.)*(uv.z-uv.x);vec4 m=texture(av,q);if(m.a>.01)m.rgb/=m.a;g*=mix(1.,m.g,m.a);}
 float on=g*lit;k=mix(k,mix(sil*.7,fogc,fog*.7),g*(1.-lit)*.8);k=mix(k,mix(lc*(.52+.48*g),fogc,fog*.35),smoothstep(.0,.42,g)*lit);k+=sel*step(.02,g)*.12;
 a*=al;O=vec4(k*a,a);L=vec4(lc*on*(1.-fog*.5)*a,a);}`;
/** nappe de brume entre deux plans */
export const BRUME = H + `in vec2 v,s;layout(location=0) out vec4 O;layout(location=1) out vec4 L;uniform vec3 fogc;uniform float t,al,sd;` + N + `void main(){float n=fb(vec2(s.x*1.1+t*.03*(1.+sd*.3)+sd*9.,s.y*2.6-sd*3.+t*.008));float e=smoothstep(0.,.45,v.y)*smoothstep(1.,.5,v.y);float a=smoothstep(.34,.72,n)*e*al;O=vec4(fogc*a,a);L=vec4(0.,0.,0.,a*.6);}`;
/** petites choses volantes. k : 0 luciole, 1 lanterne, 2 fumée, 3 braise, 4 chauve-souris, 5 pluie, 6 souffle, 7 éclat */
export const POINT_V = H + `in vec4 p;in vec4 q;out vec4 c;flat out float k;out float ph;uniform float asp,H,cap;void main(){gl_Position=vec4(p.x/asp,p.y,0,1);gl_PointSize=min(p.z*H*.5,cap);k=p.w;c=vec4(q.rgb,q.a);ph=fract(q.a);c.a=floor(q.a)/100.;}`;
export const POINT = H + `in vec4 c;flat in float k;in float ph;layout(location=0) out vec4 O;layout(location=1) out vec4 L;uniform vec3 sil;
void main(){vec2 u=gl_PointCoord*2.-1.;float d=length(u);vec3 col=c.rgb;float a=0.,l=0.;
 if(k<.5){a=smoothstep(.34,.2,d);l=smoothstep(1.,0.,d)*.7;}
 else if(k<1.5){vec2 z=u*vec2(1.25,1.);float b=smoothstep(.03,-.03,length(vec2(z.x,max(abs(z.y)-.18,0.)))-.42);float r=step(.5,fract((u.y+.6)*3.1));float cap=step(abs(z.x),.24)*step(abs(abs(u.y)-.62),.07);a=max(b,cap);col=mix(c.rgb*(.8+.2*r),sil,cap);l=b*.95;}
 else if(k<2.5){a=smoothstep(1.,.75,d+.18*sin(atan(u.y,u.x)*5.+ph*6.28))*.55;}
 else if(k<3.5){a=smoothstep(.8,.3,d);l=a;}
 else if(k<4.5){float f=sin(ph*6.283);float x=abs(u.x);float y=u.y+x*f*.7-.05;float w=smoothstep(.02,-.02,abs(y)-(.28*(1.-x)*(.6+.4*abs(sin(x*11.)))));float bd=smoothstep(.04,-.04,length(u*vec2(2.,1.3)-vec2(0.,-.05))-.3);a=max(w*step(x,.98),bd);col=sil;}
 else if(k<5.5){a=smoothstep(.05,.0,abs(u.x+u.y*.12))*smoothstep(1.,.2,abs(u.y))*.5;}
 else if(k<6.5){a=smoothstep(1.,.0,d)*.55;}
 else{a=smoothstep(.1,0.,min(abs(u.x),abs(u.y))-.06*(1.-d))*smoothstep(1.,.3,d);l=a;}
 a*=c.a;if(a+l*c.a<.01)discard;O=vec4(col*a,a);L=vec4(c.rgb*l*c.a,k<.5?0.:a);}`;
/** flou lumineux : rayons depuis l'astre et halo court */
export const RAYON = H + `in vec2 v;out vec4 O;uniform sampler2D l;uniform vec2 o,px;uniform float ph;void main(){vec2 u=v*.5+.5,d=(o-u)/20.;vec3 s=vec3(0.);float w=1.,z=0.;u+=d*ph*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<18;i++){s+=texture(l,clamp(u,0.,1.)).rgb*w;z+=w;w*=.93;u+=d;}O=vec4(s/z,1.);}`;
export const HALO = H + `in vec2 v;out vec4 O;uniform sampler2D l;uniform vec2 px;void main(){vec2 u=v*.5+.5;vec3 s=texture(l,u).rgb*.2;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a))*px;s+=texture(l,u+d*1.8).rgb*.06+texture(l,u+d*4.).rgb*.04;}O=vec4(s,1.);}`;
export const FINAL = H + `in vec2 v;out vec4 O;uniform sampler2D c,ry,ha;uniform float t,ray,halo,dim,grain,sang,eau;uniform vec3 teinte,fondo;uniform vec2 res,spot;uniform int mat;` + N + `
/* relief de la matière, en points d'écran : cuir grenu, veines du bois, plis du velours */
float relief(vec2 p){if(mat==1){vec2 q=p/5.2+ns(p*.06)*1.4,i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+7.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return .8+.3*smoothstep(.0,.3,b-a)-.1*a+.1*ns(p*.02);}if(mat==2){float n=ns(vec2(p.x*.006,p.y*.03))*7.+ns(vec2(p.x*.02,p.y*.2))*.9;float s=sin(n*6.28);return .84+.2*smoothstep(-.9,.6,s)+.12*(ns(vec2(p.x*.05,p.y*1.3))-.5)-.24*smoothstep(1.2,0.,mod(p.y,92.));}if(mat==3){float f=sin(p.x*.055+1.6*ns(p*vec2(.012,.004))*3.);return .88+.2*f*f*f+.16*(ns(p*.9)-.5);}return 1.;}
void main(){vec2 u=v*.5+.5;vec3 fd=vec3(0.);float on=0.;if(eau>0.&&u.y<eau){float z=(eau-u.y)/max(eau,.01);float w=sin(u.y*res.y*(.34-.2*z)+t*2.1+sin(u.x*9.+t)*1.3)+.6*sin(u.y*res.y*.13-t*1.5+u.x*14.);float gl=smoothstep(1.05,1.5,w+ns(vec2(u.x*22.,u.y*150.-t*1.2))*.7);on=1.;fd=vec3(z,gl,0.);u=vec2(u.x+w*(.004+.018*z),eau+(eau-u.y)*(.82+.05*w*z));}vec3 k=texture(c,u).rgb;vec3 r=texture(ry,u).rgb,h=texture(ha,u).rgb;k+=r*ray+h*halo;if(on>.5){float z=fd.x;k=mix(k*vec3(.62,.8,.86),fondo,.18+.74*smoothstep(0.,.5,z));k+=fd.y*(1.-smoothstep(.0,.62,z))*(k*.9+.05);k=mix(k,k*1.9+.06,smoothstep(.02,0.,z));}k*=mix(relief(gl_FragCoord.xy/vec2(textureSize(c,0))*res),1.,.62*smoothstep(.3,.8,dot(k,vec3(.33))));float g=h21(floor(gl_FragCoord.xy*.75)+floor(t*12.)*7.);float fb1=ns(gl_FragCoord.xy*vec2(.9,.06))*.5+ns(gl_FragCoord.xy*vec2(.07,.8))*.5;k*=1.+(g-.5)*.07*grain+(fb1-.5)*.07*grain;
 u=v*.5+.5;float d=length((u-spot)*vec2(res.x/res.y,1.));k=mix(k,k*mix(.16,1.,smoothstep(.42,.12,d)),dim);float L=dot(k,vec3(.3,.55,.15));k=mix(k,mix(teinte*.18,teinte*1.35,smoothstep(0.,.85,L)),sang);O=vec4(k,1.);}`;
