// The big live picture of each project. One small shader per kind; Dune Runner can be played.
import * as THREE from 'three';

const HEAD = /* glsl */`
precision highp float; varying vec2 q; uniform float t; uniform float asp; uniform vec4 P; uniform vec2 M;
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);} float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec3 hx(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float box(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
`;
// A tiny ray marcher shared by the solid scenes: they define map(p) and shade(p, n, rd).
const MARCH = /* glsl */`
vec3 nor(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float shd(vec3 p,vec3 l){float r=1.,d=.04;for(int i=0;i<18;i++){float h=map(p+l*d);r=min(r,10.*h/d);d+=clamp(h,.03,.25);if(h<.001||d>4.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float d=float(i)*.07;o+=(d-map(p+n*d))*s;s*=.6;}return clamp(1.-2.2*o,0.,1.);}
vec4 march(vec3 ro,vec3 rd,float far){float d=.02;for(int i=0;i<76;i++){float h=map(ro+rd*d);if(h<.0015*d||d>far)break;d+=h*.9;}return vec4(ro+rd*d,d);}
`;
const S = {
  molecule: /* glsl */`
    vec4 B(int i){float f=float(i),a=f*1.35+t*.18;return vec4(cos(a)*(.55+.25*sin(f*2.1)),(f-6.)*.17+.05*sin(t+f),sin(a)*(.55+.25*sin(f*2.1)),.25+.1*sin(f*3.7));}
    float map(vec3 p){float d=1e3;for(int i=0;i<13;i++){vec4 b=B(i);d=smin(d,length(p-b.xyz)-b.w,.22);}return d+.012*sin(p.x*22.+t)*sin(p.y*22.)*sin(p.z*22.);}` + MARCH + /* glsl */`
    vec3 scene(vec2 u){vec3 ro=vec3(0,0,3.6),rd=normalize(vec3(u,-2.6));vec3 bg=mix(hx(12.,58.,52.),hx(34.,128.,110.),smoothstep(1.4,0.,length(u-vec2(-.5,.6))));vec4 h=march(ro,rd,6.);if(h.w>6.)return bg;vec3 p=h.xyz,n=nor(p),l=normalize(vec3(-.6,.9,.7));
      float w=smoothstep(-.2,.6,sin(p.y*7.+p.x*4.+2.));vec3 a=mix(hx(244.,228.,196.),hx(226.,92.,58.),w);float f=pow(1.+dot(rd,n),3.);return a*(max(dot(n,l),0.)*shd(p,l)*1.1+.35*ao(p,n))+f*.5*hx(180.,230.,215.)+pow(max(dot(reflect(rd,n),l),0.),40.)*.5;}`,
  game: /* glsl */`
    float hh(float x){return .34*sin(x*.9)+.2*sin(x*2.03+1.)+.05*sin(x*4.7+.4);}
    vec3 scene(vec2 u){float X=P.x;vec3 c=mix(hx(250.,196.,132.),hx(222.,108.,82.),smoothstep(-.3,1.,u.y));c=mix(hx(255.,226.,176.),c,smoothstep(0.,1.1,length(u-vec2(.75,.12))));
      c=mix(c,hx(255.,240.,205.),smoothstep(.31,.3,length(u-vec2(.75,.28))));
      float a=fbm(vec2(u.x*.7+X*.03,1.))*1.1-.55;c=mix(c,hx(206.,112.,92.),smoothstep(.006,0.,u.y-a-.02)*.85);float b=.25*sin(u.x*1.3+X*.13)+.12*sin(u.x*3.1+X*.3)-.32;c=mix(c,mix(hx(176.,74.,66.),hx(214.,118.,84.),smoothstep(-.7,.1,u.y)),smoothstep(.006,0.,u.y-b));
      float x=u.x*1.35+X+.75,g=hh(x)-.42+P.w;float s=(hh(x+.02)-hh(x))/.02;float sd=smoothstep(.006,0.,u.y-g);vec3 dn=mix(hx(96.,34.,44.),hx(186.,82.,58.),smoothstep(.55,-.7,s));dn=mix(dn,hx(238.,156.,92.),smoothstep(.03,0.,abs(u.y-g))*.8);float rp=sin((u.y-g)*90.+x*9.+ns(vec2(x*6.,u.y*9.))*3.);dn*=1.+.05*rp;c=mix(c,dn,sd);
      vec2 p=u-vec2(-.555,P.y-.42+P.w);p*=rot(-P.z);
      float bd=length(p-vec2(0.,.055)*1.)-.02;bd=min(bd,length(max(abs(p-vec2(-.005,.025))-vec2(.007,.028),0.))-.012);bd=min(bd,length(max(abs(p-vec2(0.,-.012))-vec2(.075,.001),0.))-.007);
      float sc=1e3;for(int i=0;i<9;i++){float f=float(i)/8.;vec2 s2=vec2(-.02-f*.2,.045+.02*sin(f*6.-t*9.)*f+f*.02);sc=min(sc,length(p-s2)-.012*(1.-f*.6));}c=mix(c,hx(255.,244.,220.),smoothstep(.004,0.,sc));c=mix(c,hx(40.,20.,30.),smoothstep(.004,0.,bd));
      return c;}`,
  film: /* glsl */`
    float sea(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){float n=ns(p*1.+t*.35);s+=a*(1.-abs(2.*n-1.));p=rot(.8)*p*1.9+t*.12;a*=.46;}return s;}
    vec3 sky(vec3 r){float y=max(r.y,0.);vec3 c=mix(hx(236.,176.,132.),hx(74.,98.,126.),smoothstep(0.,.22,y));c=mix(c,hx(30.,48.,74.),smoothstep(.15,.7,y));float cl=fbm(vec2(r.x/(y+.12)*1.2+t*.02,1./(y+.12)*.7));c=mix(c,hx(212.,142.,120.),smoothstep(.5,.85,cl)*.55);float s=max(dot(r,normalize(vec3(-.25,.045,-1.))),0.);return c+hx(255.,196.,128.)*(pow(s,900.)*3.+pow(s,24.)*.35);}
    vec3 scene(vec2 u){if(abs(u.y)>.8)return vec3(0);vec3 ro=vec3(0,.75,t*-.25),rd=normalize(vec3(u.x,u.y-.12,-1.9));vec3 c;if(rd.y>-.004)c=sky(rd);else{float d=-ro.y/rd.y;vec3 p=ro+rd*d;for(int i=0;i<3;i++){float h=sea(p.xz)*.16;d=(h-ro.y)/rd.y;p=ro+rd*d;}float e=.02+d*.004;float a=sea(p.xz);vec3 n=normalize(vec3(a-sea(p.xz+vec2(e,0)),e*5.5,a-sea(p.xz+vec2(0,e))));float f=pow(1.-max(dot(n,-rd),0.),4.);vec3 r=reflect(rd,n);r.y=abs(r.y);c=mix(hx(8.,34.,46.),sky(r),clamp(f+.05,0.,1.));c+=hx(40.,92.,96.)*smoothstep(.62,.95,a)*.5;c=mix(c,sky(vec3(rd.x,.01,rd.z)),1.-exp(-d*.035));}
      return c+(h2(q*900.+fract(t))-.5)*.02;}`,
  map: /* glsl */`
    vec3 scene(vec2 u){vec2 p=u*1.25+vec2(t*.012,3.);float g=fbm(p*1.1);float ry=.26*sin(p.x*2.1)+.1*sin(p.x*5.3)+3.;float rv=abs(p.y-ry);float h=g*.9+smoothstep(0.,.9,rv)*.55;float lvl=.42+.1*sin(t*.35);float e=.006;float hx2=fbm((p+vec2(e,0))*1.1)*.9-g*.9;float sh=clamp(.9-hx2*34.,.55,1.25);
      vec3 c=mix(hx(206.,216.,176.),hx(236.,226.,196.),smoothstep(.5,1.,h));c=mix(c,hx(250.,247.,238.),smoothstep(.95,1.3,h));c*=sh;float k=abs(fract(h*16.)-.5);c*=.88+.12*smoothstep(.0,.1,k);
      vec2 st=p*rot(.3);float rd=min(abs(fract(st.x*1.1)-.5),abs(fract(st.y*1.4)-.5));c=mix(c,vec3(1),smoothstep(.016,.01,rd));vec2 bl=floor(st*vec2(11.,14.));if(h2(bl)>.62&&rd>.05&&h<.86){vec2 f=fract(st*vec2(11.,14.));float b=step(.16,f.x)*step(.16,f.y)*step(f.x,.84)*step(f.y,.84);c=mix(c,hx(120.,112.,108.),b*.75);}
      float w=smoothstep(lvl+.004,lvl-.004,h);c=mix(c,mix(hx(120.,182.,214.),hx(24.,96.,150.),smoothstep(lvl,lvl-.24,h))*(1.+.08*sin(h*220.-t*2.)),w*.92);c=mix(c,hx(232.,69.,44.),smoothstep(.007,.003,abs(h-lvl)));return c;}`,
  shop: /* glsl */`
    float map(vec3 p){float y=p.y;p.xz*=rot(t*.35);float r=length(p.xz);float sh=max(abs(length(vec2(r,0.))-(.72-.42*smoothstep(-.1,.85,y))-.0)-.012,abs(y-.4)-.42);sh=max(sh,-1.);float st=max(r-.022,abs(y+.45)-.55);float bs=length(vec2(max(r-.32,0.),max(abs(y+.96)-.02,0.)))-.02;float bl=length(p-vec3(0,.3,0))-.13;return min(min(min(sh*.7,st),bs),bl);}` + MARCH + /* glsl */`
    vec3 scene(vec2 u){vec3 ro=vec3(0,.25,4.6),rd=normalize(vec3(u-vec2(0,.02),-3.4));vec4 h=march(ro,rd,11.);vec3 bg=hx(238.,200.,186.);bool fl=h.w>11.||map(h.xyz)>.02;if(fl){if(rd.y>-.01)return bg;float tp=(-1.-ro.y)/rd.y;h=vec4(ro+rd*tp,tp);}vec3 p=h.xyz,n=fl?vec3(0,1,0):nor(p),l=normalize(vec3(-.7,1.1,.8));float r=length(p.xz);vec3 a=bg;if(p.y>-.99){a=hx(205.,62.,42.);if(r<.06)a=hx(210.,212.,210.);if(length(p-vec3(0,.3,0))<.15)return hx(255.,240.,205.)*1.4;if(p.y<-.85)a=hx(48.,48.,52.);}
      float L=.5+.5*shd(p,l)*max(dot(n,l),0.);vec3 c=a*(max(dot(n,l),0.)*shd(p,l)*.75+.42*ao(p,n));if(p.y<=-.985){c=mix(a*(.62+.38*shd(p,l))*mix(.6,1.,ao(p,n)),bg,smoothstep(2.,7.,h.w-2.));c+=hx(255.,220.,160.)*.35*exp(-r*r*2.);}else if(p.y<.85&&r<.8)c+=hx(255.,170.,90.)*.18;return c+pow(max(dot(reflect(rd,n),l),0.),50.)*.2*step(-.98,p.y);}`,
  sky: /* glsl */`
    vec3 scene(vec2 u){vec3 c=hx(5.,7.,16.);vec2 p=u*rot(.5);p.y*=2.1;p*=rot(-t*.05);float r=length(p),a=atan(p.y,p.x);float arm=.5+.5*cos(2.*a+7.*log(r+.05));float n=fbm(p*3.+4.);float d=exp(-r*2.3);c+=hx(150.,170.,255.)*arm*d*n*2.6;c+=hx(255.,190.,130.)*exp(-r*7.)*1.6;c+=hx(230.,90.,110.)*pow(arm,4.)*d*smoothstep(.5,.8,fbm(p*6.))*1.2;c*=1.-.6*smoothstep(.45,.75,fbm(p*4.-3.))*d*2.*step(.1,r);
      for(int k=0;k<3;k++){vec2 g=u*(14.+float(k)*11.);vec2 i=floor(g),f=fract(g)-.5;float s=h2(i+float(k)*7.);vec2 o=(vec2(h2(i+3.),h2(i+9.))-.5)*.7;float st=step(.78,s)*smoothstep(.09*(s-.7)*3.,0.,length(f-o));c+=mix(hx(255.,220.,180.),hx(190.,210.,255.),h2(i+1.))*st*(.6+.4*sin(t*2.+s*60.));}
      vec2 m=vec2(-.9+mod(t*.05,1.8),.55-mod(t*.05,1.8)*.2);float b=max(abs(u.x-m.x),abs(u.y-m.y));c=mix(c,hx(255.,170.,70.),smoothstep(.006,.002,abs(b-.07))*step(.03,min(abs(u.x-m.x),abs(u.y-m.y))));c+=smoothstep(.012,0.,length(u-m));return c;}`,
  house: /* glsl */`
    float tree(vec3 p,float s){float d=1e3;for(int i=0;i<3;i++){float y=p.y-(.35+float(i)*.32)*s;float r=(.42-.1*float(i))*s;d=min(d,max(dot(vec2(length(p.xz),y),normalize(vec2(1.,.62)))-r*.62,-y-.14*s));}return min(d,max(length(p.xz)-.04*s,abs(p.y-.2)-.2));}
    float hs(vec3 p){float b=box(p-vec3(0,.32,0),vec3(.8,.32,.5));vec3 r=p-vec3(0,.62,0);float f=max(dot(vec2(abs(r.z),r.y),normalize(vec2(.55,1.)))-.3,-r.y);f=max(f,abs(r.x)-.92);return min(b,f);}
    float map(vec3 p){float g=p.y+.05*sin(p.x*1.3)*sin(p.z*1.1);float d=min(g,hs(p));for(int i=0;i<9;i++){float a=float(i)*.72+.4;float r=1.75+.5*h1(float(i));d=min(d,tree(p-vec3(cos(a)*r*1.25,0,sin(a)*r),.95+.75*h1(float(i)+4.)));}return d;}` + MARCH + /* glsl */`
    vec3 scene(vec2 u){float a=.75+.25*sin(t*.12);vec3 ro=vec3(sin(a)*6.4,2.7,cos(a)*6.4),f=normalize(vec3(0,.55,0)-ro),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f);vec3 rd=normalize(f*3.1+r*u.x+v*u.y);vec3 bg=mix(hx(246.,206.,160.),hx(124.,158.,178.),smoothstep(-.15,.35,rd.y+.1));vec4 h=march(ro,rd,16.);if(h.w>16.)return bg;vec3 p=h.xyz,n=nor(p),l=normalize(vec3(.9,.55,.35));float H=hs(p);vec3 c;
      if(H<.02){c=p.y>.64?hx(52.,48.,48.):hx(122.,78.,50.)*(.8+.2*step(.12,fract(p.y*9.)));if(p.y<.6&&p.y>.1){float w=0.;if(n.z>.9)w=step(abs(abs(p.x)-.38),.24)*step(.03,abs(abs(p.x)-.38));if(n.x>.9)w=step(abs(p.z),.3)*step(.02,abs(p.z));if(w>.5)return hx(255.,206.,120.)*1.15;}}
      else c=p.y>.1?hx(46.,84.,64.):hx(136.,146.,92.);c=c*(max(dot(n,l),0.)*shd(p,l)*1.35*hx(255.,226.,190.)+ao(p,n)*.42*hx(180.,205.,230.));if(H>.02&&p.y<.12)c+=hx(255.,180.,90.)*.22*exp(-pow(max(p.z-.5,0.),2.)*3.)*step(.5,p.z)*step(abs(p.x),.9);return mix(c,bg,smoothstep(6.,15.,h.w)*.8);}`,
  fields: /* glsl */`
    vec3 scene(vec2 u){vec3 ro=vec3(t*.25,1.7,0),rd=normalize(vec3(u.x,u.y-.75,-1.7));vec3 sk=mix(hx(248.,226.,176.),hx(120.,170.,200.),smoothstep(0.,.5,rd.y));if(rd.y>-.02)return mix(sk,vec3(1),smoothstep(.5,.8,fbm(rd.xz/(rd.y+.15)*.8+t*.02))*.6);
      float d=-ro.y/rd.y;vec3 p=ro+rd*d;vec2 g=p.xz*rot(.35)*.55;vec2 i=floor(g),f=fract(g);float k=h2(i);vec3 c=k<.35?hx(226.,184.,74.):k<.6?hx(132.,154.,74.):k<.8?hx(206.,150.,58.):hx(92.,128.,70.);float w=sin((k<.5?f.x:f.y)*70.);c*=1.+.13*w*exp(-d*.25);c*=.86+.3*fbm(p.xz*7.);float gust=fbm(p.xz*.9+vec2(-t*.35,0));c*=.8+.45*gust;float ed=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c=mix(hx(108.,96.,60.),c,smoothstep(.0,.035,ed));c*=mix(.55,1.,smoothstep(.42,.55,fbm(p.xz*.35+vec2(t*.07,2.))));return mix(c,sk,1.-exp(-d*.045));}`,
  music: /* glsl */`
    vec3 scene(vec2 u){vec3 c=hx(120.,24.,42.);float r=length(u);for(int i=0;i<13;i++){float f=float(i);float R=.12+f*.085;float a=atan(u.y,u.x);float w=.028*sin(a*(3.+mod(f,4.))+t*(1.+.2*f)+f)*sin(t*1.7+f*.6);float d=abs(r-R-w)-.022;vec3 k=mod(f,3.)<.5?hx(246.,222.,196.):mod(f,3.)<1.5?hx(226.,96.,64.):hx(52.,14.,26.);float sh=smoothstep(.05,0.,abs(r-R-w-.012)-.022);c=mix(c,c*.6,sh*.6);c=mix(c,k*(.9+.25*sin(a+2.)),smoothstep(.005,0.,d));}return c;}`,
  blocks: /* glsl */`
    vec3 scene(vec2 u){vec3 c=hx(236.,234.,226.);float lane=floor((u.y+1.)*4.5);float y=fract((u.y+1.)*4.5)-.5;float sp=.12+.2*h1(lane+3.);float x=u.x+t*sp+lane*3.;float w=.0;float i=floor(x*2.2);float f=fract(x*2.2);float L=.35+.55*h2(vec2(i,lane));float done=smoothstep(.0,.05,.35-u.x+.4*sin(lane*2.));vec3 k=h2(vec2(i,lane+9.))>.86?hx(217.,120.,58.):h2(vec2(i,lane+5.))>.5?hx(52.,55.,61.):hx(126.,140.,146.);k=mix(hx(198.,198.,190.),k,done);vec2 d=abs(vec2((f-L*.5)/2.2,y/4.5))-vec2(L*.5/2.2-.03,.062);float b=length(max(d,0.))-.018;c=mix(c,hx(206.,203.,192.),smoothstep(.03,0.,b-.004)*.5);c=mix(c,k,smoothstep(.004,0.,b));float s=.35+.4*sin(lane*2.);c=mix(c,hx(217.,84.,48.),smoothstep(.006,.003,abs(u.x-s))*step(abs(y),.46));return c;}`,
  fruit: /* glsl */`
    vec3 C(int i){return i==0?vec3(-.42,.16,.1):i==1?vec3(.3,.2,.28):i==2?vec3(.02,.15,-.42):i==3?vec3(-.08,.62,.02):vec3(.52,.16,-.24);}
    float map(vec3 p){p.xz*=rot(t*.12);float d=1e3;for(int i=0;i<5;i++){vec3 k=p-C(i);float a=float(i)*2.1;k.xz*=rot(a);k.xy*=rot(.5*sin(a*3.));d=min(d,length(k*vec3(.8,1.,1.))-.33-.05*smoothstep(.28,.44,abs(k.x)));}float r=length(p.xz);float b=abs(length(vec3(p.x,p.y-1.05,p.z))-1.32)-.02;b=max(b,p.y-.16);return min(d*.85,b);}` + MARCH + /* glsl */`
    vec3 scene(vec2 u){vec3 ro=vec3(0,2.1,4.2),f=normalize(vec3(0,.18,0)-ro),r=vec3(1,0,0),v=cross(r,f);vec3 rd=normalize(f*3.+r*u.x+v*u.y);vec4 h=march(ro,rd,12.);bool fl=map(h.xyz)>.02||h.w>12.;if(fl)h=vec4(ro+rd*((-.28-ro.y)/rd.y),1.);vec3 p=h.xyz,n=fl?vec3(0,1,0):nor(p),l=normalize(vec3(-.8,.9,.35));vec3 q2=p;q2.xz*=rot(t*.12);vec3 a=hx(36.,92.,104.);float g=.0;float m=1e3;for(int i=0;i<5;i++)m=min(m,length(q2-C(i)));if(p.y<-.27)a=hx(36.,92.,104.);else if(abs(length(p-vec3(0,1.05,0))-1.32)>.035||p.y>.17){a=hx(247.,196.,38.)*(.92+.16*ns(p.xy*60.));g=.35;}else{a=hx(244.,240.,230.);g=.2;}
      float s=shd(p,l);vec3 c=a*(max(dot(n,l),0.)*s*1.2*hx(255.,240.,214.)+.38*ao(p,n)*hx(200.,220.,240.));return c+g*pow(max(dot(reflect(rd,n),l),0.),26.)*s;}`,
  pages: /* glsl */`
    vec3 scene(vec2 u){vec3 c=mix(hx(92.,74.,60.),hx(128.,104.,84.),q.y);for(int i=0;i<7;i++){float f=float(i);float k=fract(t*.09+f/7.);float z=k;vec2 p=u-vec2((f-3.)*.16+.3*sin(f*2.),mix(1.9,-.05+.03*f,smoothstep(0.,.45,z)));p*=rot((h1(f)-.5)*.3+(1.-smoothstep(0.,.5,z))*.4);float o=1.-smoothstep(.94,1.,z);vec2 d=abs(p)-vec2(.52,.7);float b=max(d.x,d.y);c=mix(c,c*.45,smoothstep(.09,0.,max(abs(p.x-.03)-.52,abs(p.y+.04)-.7))*.6*o);if(b<0.){vec3 w=hx(250.,248.,240.);float y=(p.y+.62)*17.;float ln=floor(y);float L=.42*(h1(ln+f*9.)*.35+.65);if(ln>0.&&ln<19.&&abs(fract(y)-.5)<.2&&p.x>-.42&&p.x<-.42+2.*L)w=hx(150.,146.,140.);if(ln>19.&&ln<21.&&p.x>-.42&&p.x<.1)w=hx(40.,40.,42.);if((ln==9.||ln==8.)&&p.x>-.44&&p.x<-.44+.9*smoothstep(.4,.8,z))w*=hx(255.,226.,90.);c=mix(c,w,o);}}return c;}`,
};

// The dunes in Dune Runner: the same curve the shader draws.
const hh = (x) => 0.34 * Math.sin(x * 0.9) + 0.2 * Math.sin(x * 2.03 + 1) + 0.05 * Math.sin(x * 4.7 + 0.4);

export class Previews {
  constructor(renderer, projects, small) {
    this.r = renderer; this.list = projects; this.cols = 4; this.rows = 4;
    this.cw = small ? 384 : 512; this.ch = small ? 216 : 288;
    const opt = { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 };
    this.atlas = new THREE.WebGLRenderTarget(this.cw * 4, this.ch * 4, opt);
    this.big = new THREE.WebGLRenderTarget(small ? 960 : 1280, small ? 540 : 720, { ...opt, samples: 4 });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.scene = new THREE.Scene(); this.scene.add(this.quad); this.quad.frustumCulled = false;
    this.mats = {}; this.next = 0; this.bigId = -1;
    this.run = { x: 0, y: hh(0), vy: 0, v: 1.5, hold: false, auto: true, air: false, a: 0, cam: 0 };
  }
  mat(kind) {
    return (this.mats[kind] ||= new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, asp: { value: 16 / 9 }, P: { value: new THREE.Vector4() }, M: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 q; void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: HEAD + S[kind] + '\nvoid main(){vec2 u=(q*2.-1.)*vec2(asp,1.);gl_FragColor=vec4(clamp(scene(u),0.,1.),1.);}',
    }));
  }
  play(on) { this.run.auto = false; this.run.hold = on; }          // touch: hold to dive, let go to fly
  step(dt) {
    const g = this.run; dt = Math.min(dt, 0.033);
    const s = (hh(g.x + 0.02) - hh(g.x)) / 0.02;
    if (g.auto) g.hold = s < -0.12 && !g.air ? true : g.air && g.vy < 0;
    const G = g.hold ? 5.2 : 1.9;
    if (!g.air) {
      g.v += (-s * G * 0.55 - (g.v - 1.5) * 0.28) * dt; g.v = Math.max(0.85, Math.min(3.4, g.v));
      const nx = g.x + (g.v / Math.hypot(1, s)) * dt, ny = hh(nx), vy = (ny - g.y) / Math.max(dt, 1e-3);
      const s2 = (hh(nx + 0.02) - ny) / 0.02;
      if (g.vy - (s2 * g.v) > 0.35 && !g.hold && g.vy > 0.2) { g.air = true; g.y += g.vy * dt; } else { g.y = ny; g.vy = vy; }
      g.x = nx; g.a += (Math.atan(s2 * 0.75) - g.a) * Math.min(1, dt * 14);
    } else {
      g.vy -= G * 0.62 * dt; g.y += g.vy * dt; g.x += g.v * dt; g.a += (Math.atan2(g.vy, g.v * 1.3) - g.a) * Math.min(1, dt * 6);
      if (g.y <= hh(g.x)) { g.y = hh(g.x); g.air = false; g.v = Math.min(3.4, g.v + (g.vy < 0 && s < 0 ? 0.35 : -0.1)); }
    }
    const c = -Math.max(0, g.y - 0.45); g.cam += (c - g.cam) * Math.min(1, dt * 4);
  }
  draw(id, t, target, x, y, w, h) {
    const p = this.list[id], m = this.mat(p.kind), r = this.r; m.uniforms.t.value = t + id * 11;
    m.uniforms.P.value.set(this.run.x, this.run.y + 0.02, this.run.a, this.run.cam); this.quad.material = m;
    const auto = r.autoClear; r.autoClear = false; target.viewport.set(x, y, w, h); target.scissor.set(x, y, w, h); target.scissorTest = true;
    r.setRenderTarget(target); r.render(this.scene, this.cam); r.setRenderTarget(null); r.autoClear = auto;
  }
  cell(id, t) { const c = id % 4, w = this.cw, h = this.ch, y = 3 - Math.floor(id / 4); this.draw(id, t, this.atlas, c * w, y * h, w, h); }
  update(dt, t, frame) {
    this.step(dt);
    if (this.bigId >= 0) this.draw(this.bigId, t, this.big, 0, 0, this.big.width, this.big.height);
    if (frame % 2 === 0) { this.cell(this.next, t); this.next = (this.next + 1) % this.list.length; }
  }
}
