// The Long Tide: thirty seconds of film, rendered live, in a small grading room.
import { stage, fonts, shader, stillShader, stillReady, sound, ease, clamp, mix, type } from './kit.js';

const LENGTH = 30;
// at: first second. c, a: camera and aim, from and to. The rest is light and weather.
const SHOTS = [
  {
    at: 0,
    name: 'First light',
    lens: 1.9,
    c: [
      [9, 0.75, -17],
      [7.6, 1.15, -14.5],
    ],
    a: [
      [-1.5, 2.1, 6],
      [-1, 2.3, 6],
    ],
    sun: [-0.42, 0.075, 1],
    hot: [2.3, 1.15, 0.52],
    low: [0.95, 0.44, 0.26],
    high: [0.07, 0.14, 0.25],
    sea: 0.42,
    fog: 0.009,
    ex: 0.5,
  },
  {
    at: 5.5,
    name: 'Under the boards',
    lens: 1.5,
    c: [
      [4.6, 1.15, 18],
      [4.2, 1.35, 25],
    ],
    a: [
      [-4.5, 1.9, 22.5],
      [-5.4, 1.9, 28],
    ],
    sun: [-1, 0.13, 0.32],
    hot: [2.6, 1.25, 0.5],
    low: [1.0, 0.46, 0.2],
    high: [0.1, 0.18, 0.27],
    sea: 0.34,
    fog: 0.007,
    ex: 0.55,
  },
  {
    at: 10,
    name: 'Below',
    lens: 1.25,
    c: [
      [4.8, -7.5, -5],
      [2.9, -6.2, -1],
    ],
    a: [
      [-0.4, 0.5, 9],
      [-0.2, 1.5, 11],
    ],
    sun: [-0.25, 1, 0.4],
    hot: [0.75, 1.15, 0.85],
    low: [0.02, 0.2, 0.21],
    high: [0.1, 0.5, 0.46],
    sea: 0.5,
    fog: 0.055,
    below: 1,
    ex: 0.62,
  },
  {
    at: 15,
    name: 'The storm',
    lens: 1.75,
    c: [
      [13, 2.6, -13],
      [11.6, 3.3, -11],
    ],
    a: [
      [0, 2.7, 4],
      [0, 2.4, 5],
    ],
    sun: [0.5, 0.5, 0.6],
    hot: [0.16, 0.2, 0.22],
    low: [0.27, 0.33, 0.33],
    high: [0.035, 0.055, 0.07],
    sea: 1.6,
    fog: 0.017,
    ex: 0.62,
    rain: 1,
    lamps: 0.7,
  },
  {
    at: 20.5,
    name: 'The lamps',
    lens: 1.45,
    c: [
      [0.75, 5.0, 3],
      [0.55, 5.0, 6],
    ],
    a: [
      [-0.5, 4.75, 20],
      [-0.35, 4.8, 24],
    ],
    sun: [-0.5, 0.35, 0.8],
    hot: [0.05, 0.09, 0.14],
    low: [0.05, 0.1, 0.16],
    high: [0.012, 0.03, 0.062],
    sea: 0.4,
    fog: 0.016,
    ex: 1.15,
    lamps: 1.5,
    walk: 1,
  },
  {
    at: 25.5,
    name: 'Low water',
    lens: 1.65,
    c: [
      [-11, 1.45, 36],
      [-10.2, 1.5, 32.5],
    ],
    a: [
      [-2.4, 2.35, 13],
      [-2.2, 2.35, 11],
    ],
    sun: [0.55, 0.2, -1],
    hot: [1.5, 1.12, 0.8],
    low: [0.95, 0.72, 0.58],
    high: [0.2, 0.36, 0.5],
    sea: 0.06,
    fog: 0.006,
    sand: 1,
    ex: 0.62,
  },
];
const last = (i) => SHOTS[i + 1]?.at ?? LENGTH;

const FRAG = /* glsl */ `
uniform vec3 C,A,sun,hot,low,high;uniform float ex,lens,sea,fog,below,rain,lamps,walk,sand,fade,flash,wipe,grade;
float wave(vec2 p,int n){if(sand>.5)return .012*ns(p*1.3)+.006*ns(p*vec2(5.,2.)+t*.2)-.02;
  float h=0.,a=1.,f=.21,s=0.;vec2 d=vec2(.28,.96);p+=1.6*vec2(ns(p*.13+t*.05),ns(p*.13+7.));
  for(int i=0;i<n;i++){float x=dot(p,d)*f*6.2831*.5+t*(.75+.33*float(i))+2.6*ns(p*f*.8+float(i)*9.);float w=1.-abs(sin(x));h+=a*(w*w*.75+.25*w);s+=a;
    a*=.5;f*=1.83;d=mat2(.77,-.64,.64,.77)*d;}
  return sea*(h/s*1.7-.72);}
float bx(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float mat;
float pier(vec3 p){float far=max(-p.z,p.z-110.);if(far>4.)return far;
  float z4=mod(p.z,4.)-2.;vec3 q=vec3(abs(p.x)-1.55,p.y,z4);
  float lean=q.x-.05*(3.2-p.y);float post=max(length(vec2(lean,q.z))-.15-.025*ns(p.yz*3.),p.y-3.45);
  vec2 br=vec2(abs(p.x*1.05+(p.y-1.7)*1.),z4);float brace=max(length(vec2(abs(p.x*.72)-abs((p.y-1.75)*.72),z4-.16))-.055,max(abs(p.y-1.75)-1.5,abs(p.x)-1.6));
  float beam=bx(vec3(p.x,p.y-3.2,z4),vec3(1.95,.13,.11));
  float bz=mod(p.z,.3)-.15;float id=floor(p.z/.3);float deck=bx(vec3(p.x-.07*(h1(id)-.5),p.y-3.41,bz),vec3(2.05,.045,.128))-.008;
  float rz=mod(p.z,2.)-1.;float rail=min(bx(vec3(abs(p.x)-1.95,p.y-3.95,rz),vec3(.045,.52,.045)),length(vec2(abs(p.x)-1.95,p.y-4.47-.02*sin(p.z*1.57)))-.05);
  rail=min(rail,length(vec2(abs(p.x)-1.95,p.y-4.0))-.025);
  float d=min(min(post,brace),min(beam,min(deck,rail)));
  float z8=mod(p.z+4.,8.)-4.;vec3 l=vec3(p.x-1.9,p.y,z8);
  float lamp=max(length(l.xz)-.04,abs(p.y-4.9)-1.5);lamp=min(lamp,max(abs(length(l-vec3(-.3,6.1,0.))-.3)-.02,-(p.y-6.1)));
  float bulb=length(l-vec3(-.55,6.02,0.))-.085;mat=0.;if(lamp<d){d=lamp;mat=1.;}if(bulb<d){d=bulb;mat=2.;}
  if(walk>.5){vec3 m=p-vec3(-.42,3.45,12.6+t*.62);m.y-=.025*abs(sin(t*3.6));float y=clamp(m.y/1.42,0.,1.);
    float coat=(length(vec2(m.x*1.05,m.z))-mix(.33,.13,pow(y,.8))-.012*sin(atan(m.z,m.x)*7.))*.75;coat=max(coat,max(.2-m.y,m.y-1.44));
    float legs=length(vec2(abs(m.x)-.09,m.z-.16*sin(t*3.6)*sign(m.x)*(1.-m.y/.6)))-.06;legs=max(legs,m.y-.5);
    float hd=length((m-vec3(0,1.58,0))*vec3(1.,.86,1.))-.125;float hat=min(max(length(m.xz)-.24,abs(m.y-1.66)-.014),max(length(m.xz)-.125,abs(m.y-1.74)-.09));
    float f=min(min(coat,legs),min(hd,hat));if(f<d){d=f;mat=3.;}
    float ln=length(m-vec3(.42,.72,.05))-.075;if(ln<d){d=ln;mat=2.;}}
  return d;}
vec3 lampAt(float z){return vec3(1.35,6.0,z);}
vec3 sky(vec3 r,bool disc){float y=max(r.y,0.);vec3 c=mix(low,high,1.-exp(-y*4.2));vec3 S=normalize(sun);float s=max(dot(r,S),0.);
  vec2 p=r.xz/(y+.14);float cl=fbm(p*vec2(.35,.9)+vec2(t*.02,3.)),c2=fbm(p*vec2(.9,1.7)-vec2(t*.03,1.));
  if(rain>.5){c=mix(c,c*.42,smoothstep(.35,.7,cl)*.9);c+=flash*vec3(.75,.85,1.)*smoothstep(.75,.3,cl)*(.3+.7*exp(-3.*length(r.xy-vec2(.1,.25))));}
  else{float m=smoothstep(.46,.78,cl*.7+c2*.3)*smoothstep(0.,.05,y);c=mix(c,mix(low*1.05,hot*.42,pow(s,3.)),m*.75);c=mix(c,high*.8,smoothstep(.6,.9,
    c2)*m*.4);}
  c+=hot*(pow(s,7.)*.22+pow(s,60.)*.4);if(disc)c+=hot*2.6*smoothstep(.99955,.9998,s);
  if(walk>.5){vec2 g=r.xy/r.z*70.;vec2 i=floor(g);float st=h2(i);c+=step(.93,st)*smoothstep(.12,0.,length(fract(g)-.5-.3*(vec2(h2(i+3.),
    h2(i+5.))-.5)))*vec3(.6,.7,.9)*(st-.9)*7.*smoothstep(.02,.2,y);}
  return c;}
vec3 glow(vec3 ro,vec3 rd,float far){if(lamps<.01)return vec3(0);vec3 g=vec3(0);float z0=floor(ro.z/8.)*8.;for(int i=-1;i<8;i++){
  vec3 l=lampAt(z0+float(i)*8.);if(l.z<-1.||l.z>110.)continue;float b=dot(l-ro,rd);if(b<0.||b>far+.6)continue;float d=length(ro+rd*b-l);g+=vec3(1.,
  .56,.2)*(.0035/(d*d+.004)+.035/(d*d*2.+.35)*(.4+fog*14.))*exp(-b*fog*1.2);}
  if(walk>.5){vec3 l=vec3(0.,4.2,12.65+t*.62);float b=dot(l-ro,rd),d=length(ro+rd*b-l);if(b<far+.4)g+=vec3(1.,.62,.28)*(.0025/(d*d+.004)+.012/(d*d*2.+.2));}
  return g*lamps;}
vec3 lit(vec3 p,vec3 n){vec3 c=vec3(0);if(lamps<.01)return c;float z0=floor(p.z/8.+.5)*8.;for(int i=-1;i<2;i++){vec3 l=lampAt(z0+float(i)*8.);
  if(l.z<-1.)continue;vec3 d=l-p;float q=dot(d,d);c+=vec3(1.,.55,.2)*max(dot(n,d)/sqrt(q)*.8+.2,0.)/(q*.32+.6);}
  if(walk>.5){vec3 d=vec3(0.,4.2,12.65+t*.62)-p;float q=dot(d,d);c+=vec3(1.,.6,.26)*max(dot(n,d)/sqrt(q)*.7+.3,0.)/(q*2.+.5);}return c*lamps*1.5;}
float hit(vec3 ro,vec3 rd,float far,int n){vec3 inv=1./rd;vec3 a=(vec3(-2.6,-9.,-1.)-ro)*inv,b=(vec3(2.6,6.7,110.)-ro)*inv;vec3 lo=min(a,b),hi=max(a,
  b);float s=max(max(lo.x,lo.y),max(lo.z,0.)),e=min(min(hi.x,hi.y),min(hi.z,far));if(s>e)return -1.;
  float d=s;for(int i=0;i<n;i++){float h=pier(ro+rd*d);if(h<.0012*d+.002)return d;d+=h*.86;if(d>e)return -1.;}return -1.;}
vec3 wood(vec3 p,vec3 rd,float d){vec2 e=vec2(.004+d*.0006,0);float m=(pier(p),mat);vec3 n=normalize(vec3(pier(p+e.xyy)-pier(p-e.xyy),
  pier(p+e.yxy)-pier(p-e.yxy),pier(p+e.yyx)-pier(p-e.yyx)));
  if(m>1.5&&m<2.5)return vec3(3.,1.9,.95)*lamps+hot*.3*(1.-min(lamps,1.));
  float g=fbm(vec2(p.y*1.3+p.z*.4,(p.x+p.z)*9.));vec3 a=mix(vec3(.10,.078,.062),vec3(.27,.225,.185),g);if(p.y>3.3&&p.y<3.6)a=mix(vec3(.13,.115,.1),
    vec3(.34,.3,.26),h1(floor(p.z/.3))*.6+g*.4);
  if(m>.5&&m<1.5)a=vec3(.05,.06,.06);if(m>2.5)a=vec3(.035,.045,.055);
  float wet=smoothstep(1.2,.2,p.y+.4*g);a=mix(a,vec3(.035,.05,.035),wet*.85);a=mix(a,vec3(.2,.19,.16),wet*step(.62,ns(p.yz*14.+p.x*9.))*.45);
  vec3 S=normalize(sun);float df=max(dot(n,S),0.);if(df>0.){float sh=hit(p+n*.03,S,14.,20);if(sh>0.)df*=.08;}
  float oc=clamp(pier(p+n*.35)/.35,0.,1.)*.7+.3;vec3 amb=mix(low*.55,high*1.1,.5+.5*n.y)*oc;vec3 r=reflect(rd,n);
  vec3 c=a*(hot*df*1.25+amb+lit(p,n));c+=(.04+.3*wet+.12*rain)*pow(1.-max(dot(n,-rd),0.),4.)*sky(r,false);return c;}
vec3 through(vec3 ro,vec3 rd){vec3 S=normalize(sun);float up=(0.-ro.y)/max(rd.y,.001);float far=rd.y>.02?min(up,60.):60.;float d=hit(ro,rd,far,80);
  vec3 deep=mix(low,high,pow(clamp(rd.y*.5+.55,0.,1.),2.2));vec3 c=deep;
  if(rd.y>.02&&d<0.){vec3 p=ro+rd*up;float e=.12;float h=wave(p.xz*1.4,4);vec2 g=vec2(wave(p.xz*1.4+vec2(e,0),4)-h,wave(p.xz*1.4+vec2(0,e),4)-h)/e;
    float w=length(rd.xz+g*.55);float win=smoothstep(.95,.35,w);vec3 s=mix(deep*.6,vec3(.62,1.1,.92),win*win);s+=hot*2.*pow(max(0.,
    1.-length(rd.xz/rd.y-S.xz/S.y+g*1.1)*.75),4.);c=mix(deep,s,exp(-up*fog*.55));}
  if(d>0.){vec3 p=ro+rd*d;pier(p);vec2 e=vec2(.02,0);vec3 n=normalize(vec3(pier(p+e.xyy)-pier(p-e.xyy),pier(p+e.yxy)-pier(p-e.yxy),
    pier(p+e.yyx)-pier(p-e.yyx)));float ca=pow(1.-abs(2.*ns(p.xz*2.2+t*.5)-1.),6.)+pow(1.-abs(2.*ns(p.xz*2.6-t*.4+4.)-1.),6.);
    vec3 a=mix(vec3(.05,.085,.06),vec3(.19,.17,.1),ns(p.yz*6.));vec3 w=a*(high*.9*(.6+.4*n.y)+hot*(.25+.75*max(dot(n,S),0.))*(.35+ca)*exp(p.y*.13));
      c=mix(deep,w,exp(-d*fog*1.1));}
  float sh=0.;float j=h2(gl_FragCoord.xy+fract(t)*61.);for(int i=0;i<16;i++){vec3 p=ro+rd*(float(i)+j)*1.1;if(d>0.&&(float(i)+j)*1.1>d)break;
    if(p.y>0.)break;vec2 q=(p-S*p.y/S.y).xz;float b=smoothstep(.5,.85,ns(q*.55+t*.12)*.6+ns(q*1.7-t*.2)*.4);if(p.z>0.&&abs(q.x)<2.&&q.y>0.)b*=.1;
    sh+=b*exp(p.y*.11)*exp(-(float(i)*1.1)*fog*.8);}
  c+=hot*sh*.05*(.5+pow(max(dot(rd,S),0.),3.)*2.4);
  for(int k=0;k<3;k++){vec2 g=rd.xy/abs(rd.z)*(8.+float(k)*7.)+vec2(.1*t,.05*t)*(1.+float(k));vec2 i=floor(g);vec2 o=vec2(h2(i),h2(i+7.))-.5;
    c+=.12*high*step(.8,h2(i+2.))*smoothstep(.07,.0,length(fract(g)-.5-o*.7));}
  return c;}
vec3 render(vec2 u){vec3 f=normalize(A-C),r=normalize(cross(vec3(0,1,0),f)),v=cross(f,r);vec2 sk=(rain*.012+.0016)*(vec2(ns(vec2(t*1.7,1.)),
  ns(vec2(t*1.9,5.)))-.5);u+=sk;vec3 rd=normalize(f*lens+r*u.x+v*u.y),ro=C;
  if(below>.5)return through(ro,rd);
  float top=sea+.05,d=-1.;vec3 c;
  if(rd.y<0.){d=max(0.,(ro.y-top)/-rd.y);float st=0.;for(int i=0;i<22;i++){vec3 p=ro+rd*d;float h=p.y-wave(p.xz,4);if(h<.002*d)break;
    d+=h/(-rd.y+.42)*.9;if(d>260.){break;}}}
  float w=hit(ro,rd,d>0.?d:200.,96);float far=d>0.?min(d,260.):200.;
  if(w>0.){c=wood(ro+rd*w,rd,w);far=w;}
  else if(d>0.&&d<260.){vec3 p=ro+rd*d;float e=.015+d*.006;int oc=d<30.?7:5;float h=wave(p.xz,oc);vec3 n=normalize(vec3(h-wave(p.xz+vec2(e,0),oc),e,
    h-wave(p.xz+vec2(0,e),oc)));
    float ripple=exp(-d*.05);n.xz+=(vec2(ns(p.xz*5.+t),ns(p.xz*5.-t+9.))-.5)*.14*ripple*(1.-sand);n=normalize(n);
    float fr=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);vec3 q=reflect(rd,n);q.y=abs(q.y)+.004;float m=hit(p+vec3(0,.02,0),q,90.,46);
      vec3 rf=m>0.?wood(p+q*m,q,m+d):sky(q,sand<.5);rf+=glow(p,q,m>0.?m:90.)*.9;
    if(sand>.5){float g=ns(p.xz*vec2(.22,.55)+3.)*.65+ns(p.xz*vec2(.7,1.9))*.35;float film=smoothstep(.62,.36,g);vec3 a=mix(vec3(.45,.37,.29),vec3(.3,
      .25,.2),film);a*=.9+.2*ns(p.xz*24.)*ripple+.12*sin(p.x*5.+3.*ns(p.xz*.8)+p.z*1.4)*ripple*(1.-film);float S0=hit(p+vec3(0,.02,0),normalize(sun),
      30.,34);c=a*(hot*max(dot(n,normalize(sun)),0.)*(S0>0.?.1:1.)*1.2+high*.8);c=mix(c,rf,clamp(fr*1.6+.18,0.,.93)*mix(.12,1.,film));
      float ed=p.z<-6.?1.:0.;c=mix(c,mix(high,low,.5)*.9+.25*step(.7,ns(vec2(p.x*.5,p.z*2.-t))),ed*.8);}
    else{float thin=smoothstep(-.1,1.1,(h/sea+.4)*.7);vec3 body=mix(high*.18+vec3(.0,.012,.014),mix(vec3(.02,.15,.14),vec3(.16,.24,.2),
      rain*.5)*(low+hot*.25),thin*.65);c=mix(body,rf,clamp(fr,0.,1.));c+=lit(p,n)*.03;
      vec3 S=normalize(sun);c+=hot*(min(pow(max(dot(q,S),0.),90.),.5)*1.6+pow(max(dot(q,S),0.),14.)*.12)*(1.-rain);
      float foam=smoothstep(.42,.85,h/sea)*smoothstep(.5,.78,fbm(p.xz*2.3+t*.15))*smoothstep(.6,1.4,sea);float ring=smoothstep(.75,.1,pier(vec3(p.x,
        .5,p.z)))*step(-.5,p.z)*.6*fbm(p.xz*4.-t*.3);c=mix(c,(low*1.5+hot*.25+flash*.6)*.95,clamp(foam*.85+ring*.8,0.,1.));}
  }else{c=sky(rd,true);far=200.;}
  float fg=1.-exp(-far*fog);c=mix(c,mix(low,hot*.5,pow(max(dot(rd,normalize(sun)),0.),5.)*.6),clamp(fg,0.,1.)*(w>0.||d>0.?1.:0.));
  c+=glow(ro,rd,far);
  if(rain>.5){c+=flash*.12;for(int k=0;k<3;k++){float z=1.+float(k);vec2 g=u*vec2(26.,2.6)*z;g.x+=g.y*1.1/2.6*1.9;g.y+=t*(17.-3.*z);vec2 i=floor(g);
    float on=step(.76,h2(i+float(k)*17.));vec2 q=fract(g)-vec2(.5);c+=on*smoothstep(.09,.0,abs(q.x))*smoothstep(.5,.1,abs(q.y))*(low+flash)*.34/z;}}
  return c;}
void main(){vec2 u=(uv*2.-1.);u.x*=R.x/R.y;u/=2.39/1.;vec3 c=render(u*1.35);
  vec3 flat_=clamp(.17+.23*log2(1.+c*ex*4.4)*.62,0.,1.);flat_=mix(vec3(dot(flat_,vec3(.3,.6,.1))),flat_,.55);
  vec3 x=c*ex;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));float l=dot(x,vec3(.25,.65,.1));x=mix(vec3(l),x,1.1);
    x+=mix(vec3(-.018,.006,.026),vec3(.026,.006,-.03),smoothstep(.15,.75,l))*(1.-l);x=mix(x,x*x*(3.-2.*x),.35);
  c=mix(flat_,x,step(uv.x,wipe));
  float v=dot(uv-.5,uv-.5);c*=1.-v*.62;c+=(h2(gl_FragCoord.xy+fract(t*7.)*91.)-.5)*.032;o=vec4(c*fade,1.);}`;

function look(t) {
  t = ((t % LENGTH) + LENGTH) % LENGTH;
  let i = SHOTS.length - 1;
  while (SHOTS[i].at > t) i--;
  const s = SHOTS[i],
    k = (t - s.at) / (last(i) - s.at),
    lerp = ([a, b]) => a.map((x, j) => mix(x, b[j], k));
  const f = t - s.at,
    flash = s.rain ? Math.exp(-6 * Math.abs(f - 1.9)) + 0.8 * (f > 2.05) * Math.exp(-5 * (f - 2.05)) + (f > 4.3) * Math.exp(-4 * (f - 4.3)) : 0;
  return {
    i,
    t: t + 40,
    C: lerp(s.c),
    A: lerp(s.a),
    sun: s.sun,
    hot: s.hot,
    low: s.low,
    high: s.high,
    lens: s.lens,
    ex: s.ex,
    sea: s.sea,
    fog: s.fog,
    flash,
    below: s.below || 0,
    rain: s.rain || 0,
    lamps: s.lamps || 0,
    walk: s.walk || 0,
    sand: s.sand || 0,
    wipe: 1,
    fade: clamp(t / 1.4) * clamp((LENGTH - t) / 1.1),
  };
}
const send = ({ i, ...u }) => u; // everything but the shot number goes to the shader
// the walker's clock starts with the shot, so that the lantern is always in frame
const clock = (u) => (u.walk ? { ...u, t: u.t - 60.5 } : u);

const title = (ctx, w, h, a) => {
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fdf6ea';
  ctx.textAlign = 'center';
  type(ctx, h * 0.17, 400, 'Antonio');
  ctx.fillText('The Long Tide', w * 0.73, h * 0.4);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
};

export const ready = () => fonts('Antonio');
export const warm = () => stillReady('film', FRAG);

// The still lingers on each shot in turn.
export function still(ctx, w, h, t) {
  const at = (t * 0.6 + 1.5) % LENGTH,
    band = Math.max(0, (h - w / 2.1) / 2);
  ctx.fillStyle = '#060707';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(0, band);
  stillShader(ctx, w, h - band * 2, t, 'film', FRAG, () => ({ ...send(clock(look(at))), fade: 1 }), { most: 560, every: 0.14 });
  if (at > 26.6 && at < 29.8) title(ctx, w, h - band * 2, ease((at - 26.6) / 1) * ease((29.8 - at) / 0.8));
  ctx.restore();
}

const CSS = `.app{background:#0b0c0c;color:#e9e6df;font:400 15px/1.3 "W Antonio",sans-serif;display:grid;grid-template-rows:1fr auto}
.screen{position:relative;display:grid;place-items:center;min-height:0;overflow:hidden;cursor:pointer}
.frame{position:relative;width:min(100cqw,calc((100cqh - 218px)*2.1));aspect-ratio:2.1}.frame canvas{position:absolute;inset:0;
  width:100%;height:100%}
.title{position:absolute;inset:0 0 0 46%;display:grid;place-items:center;padding-bottom:13%;font-size:clamp(34px,6.4cqw,104px);
  color:#fdf6ea;opacity:0;pointer-events:none}
.wipe{position:absolute;top:0;bottom:0;width:44px;margin-left:-22px;cursor:ew-resize;touch-action:none;display:none}
.wipe:before{content:"";position:absolute;left:21px;top:0;bottom:0;width:2px;background:#fdf6ea}
.wipe:after{content:"Graded        Camera";white-space:pre;position:absolute;left:22px;bottom:14px;transform:translateX(-50%);
  font-size:15px;color:#fdf6ea}
.two .wipe{display:block}.desk{padding:0 clamp(16px,3cqw,44px) max(18px,env(safe-area-inset-bottom));background:#141615}
.bar{display:flex;align-items:center;gap:26px;height:68px}.bar button{height:44px;min-width:44px;color:#a9a69d;font-size:17px;
  transition:color .15s}.bar button:hover,.bar button.on{color:#fdf6ea}
.play svg{width:26px;height:26px;display:block;fill:#fdf6ea}.time{font-size:21px;font-variant-numeric:tabular-nums;min-width:74px}
  .now{margin-left:auto;color:#a9a69d;font-size:17px}
.line{position:relative;height:112px;touch-action:none;cursor:ew-resize}.shot{position:absolute;top:0;height:82px;overflow:hidden;
  border-radius:3px;background:#222}
.shot canvas{height:82px;width:100%;object-fit:cover;opacity:.55;transition:opacity .25s}.shot.on canvas{opacity:1}
.name{position:absolute;top:87px;font-size:14px;color:#8d8b84;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.name.on{
  color:#fdf6ea}
.head{position:absolute;top:-7px;height:96px;width:2px;background:#f2b33d;pointer-events:none}.head:before{content:"";
  position:absolute;left:-5px;top:0;width:12px;height:9px;background:#f2b33d;clip-path:polygon(0 0,100% 0,50% 100%)}
@container app (max-width:640px){.title{inset:0;align-items:start;padding:5% 0 0;font-size:12cqw}.bar{gap:16px}.now{display:none}.bar .right{
  margin-left:auto}.line{height:92px}
  .shot,.shot canvas{height:62px}.name{top:67px;font-size:13px}.head{height:76px}.frame{width:100cqw;aspect-ratio:1.12}}
@container app (max-height:420px){.desk{position:absolute;left:0;right:0;bottom:0;background:none}.line{display:none}
  .frame{width:100cqw;height:100cqh;aspect-ratio:auto}.app{grid-template-rows:1fr}}`;
const PLAY = '<svg viewBox="0 0 24 24"><path d="M6 3.5v17l14-8.5z"/></svg>',
  PAUSE = '<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>';

export function open(el) {
  fonts('Antonio');
  const st = stage(
    el,
    CSS,
    `<div class="screen"><div class="frame"><canvas></canvas><div class="title">The Long Tide</div><div class="wipe" role="slider" aria-label="Compare the grade"></div></div></div>
    <div class="desk"><div class="bar"><button class="play" aria-label="Play or pause">${PAUSE}</button><div class="time"></div><button class="mark">Before and after</button><button class="snd right">Sound</button><div class="now"></div></div>
    <div class="line" role="slider" aria-label="Time" tabindex="0"><div class="head"></div></div></div>`,
  );
  const { $ } = st,
    cv = $('canvas'),
    gl = shader(cv, FRAG),
    desk = sound(st);
  let time = 0,
    playing = true,
    wipe = 0.5,
    two = false,
    dpr = 1,
    W = 1,
    H = 1,
    scale = 0.8,
    slow = 0;
  st.undo(() => gl?.dispose());
  if (gl) st.sleep(gl.ready);
  const fit = () => {
    const k = Math.min(1, 1500 / W) * dpr * scale;
    cv.width = Math.max(2, Math.round(W * k));
    cv.height = Math.max(2, Math.round(H * k));
  };
  st.size($('.frame'), (w, h, d) => ((W = w), (H = h), (dpr = d), fit()));

  // the strip of shots, each with a frame from its middle
  const strip = SHOTS.map((s, i) => {
    const box = document.createElement('div'),
      nm = document.createElement('div'),
      c = document.createElement('canvas'),
      x = (v) => (v / LENGTH) * 100;
    box.className = 'shot';
    nm.className = 'name';
    nm.textContent = s.name;
    box.style.left = nm.style.left = x(s.at) + '%';
    box.style.width = nm.style.width = `calc(${x(last(i) - s.at)}% - 3px)`;
    c.width = 420;
    c.height = 164;
    box.append(c);
    $('.line').prepend(box, nm);
    return { box, nm, c };
  });
  let thumb = 0;
  const thumbs = () => {
    if (thumb >= SHOTS.length || !gl) return;
    const s = SHOTS[thumb],
      w = cv.width,
      h = cv.height;
    cv.width = 420;
    cv.height = 164;
    gl.draw({ ...send(clock(look(mix(s.at, last(thumb), 0.45)))), fade: 1 });
    strip[thumb++].c.getContext('2d').drawImage(cv, 0, 0);
    cv.width = w;
    cv.height = h;
  };

  const play = (on) => {
    playing = on;
    $('.play').innerHTML = on ? PAUSE : PLAY;
    if (desk.ac) desk.out.gain.setTargetAtTime(on && desk.playing ? 0.8 : 0, desk.ac.currentTime, 0.08);
  };
  const seek = (v) => (time = clamp(v, 0, LENGTH - 0.01));
  st.on($('.play'), 'click', () => play(!playing));
  st.on($('.screen'), 'click', (e) => !e.target.closest('.wipe') && play(!playing));
  st.on($('.mark'), 'click', (e) => $('.app').classList.toggle('two', e.currentTarget.classList.toggle('on', (two = !two))));
  let sea, low, chord;
  st.on($('.snd'), 'click', (e) => {
    const on = !desk.playing;
    if (!desk.on(on)) return;
    e.currentTarget.classList.toggle('on', on);
    if (sea) return;
    const ac = desk.ac,
      src = ac.createBufferSource(),
      f = (low = ac.createBiquadFilter());
    src.buffer = desk.noise(6);
    src.loop = true;
    f.type = 'lowpass';
    sea = ac.createGain();
    sea.gain.value = 0;
    src.connect(f).connect(sea).connect(desk.out);
    src.start();
    chord = ac.createGain();
    chord.gain.value = 0.05;
    chord.connect(desk.out);
    for (const [hz, a] of [
      [73.4, 1],
      [110, 0.7],
      [174.6, 0.35],
      [220.5, 0.25],
    ])
      for (const off of [-2, 3]) {
        const os = ac.createOscillator(),
          g = ac.createGain(),
          lp = ac.createBiquadFilter();
        os.type = 'sawtooth';
        os.frequency.value = hz;
        os.detune.value = off * 2;
        lp.frequency.value = 420;
        g.gain.value = a * 0.5;
        os.connect(lp).connect(g).connect(chord);
        os.start();
      }
  });
  const scrub = (e) => {
    const r = $('.line').getBoundingClientRect();
    seek(((e.clientX - r.left) / r.width) * LENGTH);
  };
  st.drag($('.line'), { start: scrub, move: scrub });
  st.drag($('.wipe'), {
    move: (e) => {
      const r = $('.frame').getBoundingClientRect();
      wipe = clamp((e.clientX - r.left) / r.width, 0.03, 0.97);
    },
  });
  st.on(st.app, 'keydown', (e) => {
    const k = e.key;
    if (k === ' ' && !e.target.closest('button')) play(!playing);
    else if (k === 'ArrowRight') seek(time + (e.shiftKey ? 5 : 1));
    else if (k === 'ArrowLeft') seek(time - (e.shiftKey ? 5 : 1));
    else if (k === 'ArrowDown') seek(SHOTS.find((s) => s.at > time)?.at ?? 0);
    else if (k === 'ArrowUp') seek([...SHOTS].reverse().find((s) => s.at < time - 0.6)?.at ?? 0);
    else return;
    e.preventDefault();
  });

  let shown = -1;
  st.loop((dt) => {
    if (thumb < SHOTS.length) return thumbs();
    if (playing) time = (time + dt) % LENGTH;
    // keep it smooth: a slow machine gets fewer pixels
    slow = mix(slow, dt, 0.05);
    if (slow > 0.026 && scale > 0.42) ((scale *= 0.85), (slow = 0.016), fit());
    const u = look(time);
    gl?.draw({ ...send(clock(u)), wipe: two ? wipe : 1 });
    $('.wipe').style.left = wipe * 100 + '%';
    $('.title').style.opacity = ease((time - 26.6) / 1.2) * ease((29.7 - time) / 0.7);
    $('.head').style.left = (time / LENGTH) * 100 + '%';
    $('.time').textContent = `0:${String(Math.floor(time)).padStart(2, '0')}.${Math.floor((time % 1) * 10)}`;
    if (u.i !== shown) {
      shown = u.i;
      $('.now').textContent = SHOTS[u.i].name;
      strip.forEach((s, i) => (s.box.classList.toggle('on', i === u.i), s.nm.classList.toggle('on', i === u.i)));
      if (sea) {
        const s = SHOTS[u.i],
          at = desk.ac.currentTime;
        sea.gain.setTargetAtTime(s.below ? 0.35 : 0.1 + s.sea * 0.25, at, 0.15);
        low.frequency.setTargetAtTime(s.below ? 160 : s.rain ? 2600 : 700, at, 0.1);
        chord.gain.setTargetAtTime(s.rain ? 0.09 : 0.05, at, 0.4);
      }
    }
  });
  return st;
}
