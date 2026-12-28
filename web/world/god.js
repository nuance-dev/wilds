// The god of the place: the Chief at its true size. It stands in the sea behind every island, asleep up to the horns
// until somebody calls. It has no mouth. It answers in weather: the clouds close, and the sun falls on what it means.
import * as THREE from 'three';
import { U, V3, LIGHT, NOISE, SKY } from './gl.js';
import { raw } from './terra.js';
import { HEAVEN } from './sky.js';
import { rng } from './util.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (f) => new URL(f, import.meta.url).href;
const picture = async (f) => { const b = await (await fetch(at(f))).arrayBuffer(), im = await createImageBitmap(new Blob([b], { type: 'image/avif' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };

// Its own measure: the waterline is 0, the horns end at 13.
export const TALL = 13.2;
const NECK = [0, 5.7, .5], FACE = { w: 1.62, y: 6.55, z: 1.72 }, SLEEP = -12.15;
const SHAPE = [[-4, 5.5], [0, 5.2], [1.6, 5.0], [3.2, 4.62], [4.3, 3.95], [5.1, 2.95], [5.8, 1.9], [6.5, 1.42], [7.6, 1.32], [8.5, .95], [9.05, .1]];
const radius = (y) => { if (y <= SHAPE[0][0]) return SHAPE[0][1]; for (let i = 1; i < SHAPE.length; i++) if (y <= SHAPE[i][0]) { const [a, r] = SHAPE[i - 1], [b, q] = SHAPE[i], t = (y - a) / (b - a); return lerp(r, q, t * t * (3 - 2 * t) * .45 + t * .55); } return .05; };
const DEEP = .80; // how much flatter it is from front to back

// head: x how much of the head's turning this point follows. everything else is one slow breath
const POSE = /* glsl */`uniform vec4 uBody,uHead,uLive; uniform vec3 uNeck;
vec3 pose(vec3 p,float head){ float br=sin(uTime*.42)*.5+.5; float sh=smoothstep(-1.,4.5,p.y)*(1.-smoothstep(5.2,7.,p.y)); p.xz*=1.+.012*br*sh; p.y+=.05*br*smoothstep(1.,5.,p.y);
  vec3 q=p-uNeck; float a=uHead.x*head,b=uHead.y*head,c=uHead.z*head; q.xy=mat2(cos(c),sin(c),-sin(c),cos(c))*q.xy; q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz; return q+uNeck; }
vec3 turn(vec3 n,float head){ float a=uHead.x*head,b=uHead.y*head,c=uHead.z*head; n.xy=mat2(cos(c),sin(c),-sin(c),cos(c))*n.xy; n.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*n.yz; n.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xz; return n; }
vec3 put(vec3 p){ return uBody.xyz+p*uBody.w; }`;
// who stands in whose light: the head over the shoulder, the shoulders over the far side
const SHADE = /* glsl */`uniform vec4 uBody,uHead,uLive; uniform vec3 uNeck; uniform float uVeil;
float ball(vec3 p,vec3 c,vec3 r,float soft){ vec3 o=(p-c)/r,d=normalize(uSunDir)/r; float l=length(d); d/=l; float b=dot(o,d); float m=length(o-d*b); return b>.0?1.:mix(smoothstep(1.-soft,1.+soft,m),1.,smoothstep(-.35,.0,b)); }
vec3 air(vec3 c,vec3 p){ return fog(c*mix(vec3(.9),vec3(.42,.46,.52),uVeil),uCam+(p-uCam)*mix(1.75,.60,uVeil)); } // awake it stands in its own shadow, a dark shape in bright fog. asleep it is as far away as it is
float lit(vec3 p){ return ball(p,vec3(0.,7.,.45),vec3(1.75,2.6,1.6),.28); }`;

const LOCKV = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; in vec2 position; in vec4 a0,a1,a2,a3,aN,aC; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uCam; uniform vec4 uWind; uniform float uTime; uniform float uPix; ${NOISE}${POSE}
out vec3 vW,vN,vT,vL; out vec4 vP; flat out vec4 vC;
vec3 bz(vec3 a,vec3 b,vec3 c,vec3 d,float t){ float u=1.-t; return a*u*u*u+b*3.*u*u*t+c*3.*u*t*t+d*t*t*t; }
void main(){ float t=position.y,x=position.x,seed=a1.w,head=a3.w; vec3 p=bz(a0.xyz,a1.xyz,a2.xyz,a3.xyz,t),q=bz(a0.xyz,a1.xyz,a2.xyz,a3.xyz,t+.02); float len=length(a3.xyz-a0.xyz); vec3 n=normalize(aN.xyz*2.-1.);
  // a gust takes seconds to cross something this big
  float g=vn(vec3(p.xy*.34-vec2(uTime*.17,0.),uTime*.05))-.42; vec3 w=(vec3(uWind.x,.06,uWind.z)*g*.55+n*(.06*sin(uTime*.5+p.x*1.3+seed*9.)))*len*pow(t,1.6)*.42; p+=w; q+=w*1.05;
  float h=head*mix(1.,.45,t*step(head,.99)); p=pose(p,h); q=pose(q,h); n=turn(n,h); vec3 tn=normalize(q-p), sd=normalize(cross(tn,n)); float tw=(seed-.5)*1.1*t; sd=normalize(sd*cos(tw)+cross(tn,sd)*sin(tw)); vec3 fn=cross(sd,tn); if(dot(fn,n)<0.) fn=-fn;
  float wd=a0.w*(.72+.5*sin(3.14*min(1.,t*1.15+.12)))*mix(1.,.42,smoothstep(.55,1.,t)); p+=sd*x*wd-fn*x*x*wd*.38; vL=p; vW=put(p); vN=normalize(fn+sd*x*.62); vT=tn; vP=vec4(x,t,a2.w,len); vC=vec4(aC.rgb*aC.rgb,seed+floor(aC.a*3.+.5)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
// one lock is some two hundred hairs: the threads are cut from noise that runs along it
const LOCKF = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; in vec3 vW,vN,vT,vL; in vec4 vP; flat in vec4 vC; out vec4 o; uniform sampler2D tNoise; ${LIGHT}${NOISE}${SHADE}
void main(){ float x=vP.x,t=vP.y,sd=fract(vC.w),kind=floor(vC.w); vec3 V=uCam-vW; float dist=length(V); V/=dist; vec2 u=vec2(x*.26+sd*7.3,t*vP.w*.022+sd*3.1+x*x*.01); vec3 f1=texture(tNoise,u).rgb,f2=texture(tNoise,vec2(x*.8+sd*5.,t*vP.w*.05+sd*9.)).rgb; float hair=f1.g*.6+f2.r*.4;
  float edge=1.-abs(x); if(edge+(f2.g-.5)*1.5<.10+.55*smoothstep(.45,1.,t)) discard; if(1.-t+(f1.b-.5)*.5-.10*abs(x)<.06) discard;
  vec3 T=normalize(vT+cross(vN,vT)*(hair-.5)*.8),N=normalize(vN+cross(vN,vT)*(hair-.5)*1.5),L=uSunDir; vec3 body=normalize(vec3(vL.x,1.2,vL.z*1.5)); 
  float ao=vP.z*mix(.34,1.,smoothstep(.0,.40,t))*mix(.50,1.12,smoothstep(.30,.66,hair))*mix(.62,1.,smoothstep(-.4,2.2,vL.y));
  vec3 c=vC.rgb*(.55+.9*hair); float wet=max(smoothstep(1.5,.0,vL.y+(f1.r-.5)*1.6),uLive.z*.75); c*=mix(1.,.42,wet); // the sea keeps its foot dark
  float nb=dot(body,L),nl=dot(N,L); float d=clamp(mix(nl,nb,.42)*1.05+.16,0.,1.)*smoothstep(-.22,.22,nb); float sh=lit(vL); vec3 S=uSunCol*sh; float back=pow(max(dot(-V,L),0.),3.); vec3 H=normalize(L+V); float th=dot(T,H),sp=pow(sqrt(max(0.,1.-th*th)),mix(14.,60.,wet))*smoothstep(-.1,.4,nb);
  vec3 k=c*(S*d+irr(normalize(N+body))*ao*1.05)*mix(1.,ao,.55)+S*sp*mix(.05,.13,wet)*ao+S*c*sqrt(c+.01)*(back*1.4+.10)*smoothstep(-.6,.3,nb)*ao; o=vec4(air(k,vW),dist); }`;

// water that runs off it as it comes up: many thin threads that tear, and thin to spray
const RUNF = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; in vec3 vW,vN,vT,vL; in vec4 vP; flat in vec4 vC; out vec4 o; uniform sampler2D tNoise; ${LIGHT}${NOISE}${SHADE}
void main(){ float x=vP.x,t=vP.y,sd=fract(vC.w),len=vP.w; float s=t*len; float a=texture(tNoise,vec2(x*.11+sd*4.,s*.030-uTime*.21-sd)).g,b=texture(tNoise,vec2(x*.42+sd*9.,s*.055-uTime*.34)).r,c=texture(tNoise,vec2(x*.9+sd*3.,s*.16-uTime*.62)).b;
  float n=a*.5+b*.35+c*.15,q=mix(.60,.40,min(uLive.y,1.)); float k=smoothstep(q,q+.20,n)*(1.-x*x)*smoothstep(0.,.06,t)*pow(1.-t,.8)*min(1.,uLive.y*2.5); k*=mix(.75,.35,t); if(k<.004) discard;
  vec3 V=uCam-vW; float d=length(V); vec3 w=(irr(vec3(0,1,0))*1.5+uSunCol*(.22+.5*pow(max(dot(-V/d,uSunDir),0.),4.)))*vec3(.94,.99,1.); o=vec4(fog(w,uCam+(vW-uCam)*.6)*k,k); }`;

const FACEV = /* glsl */`precision highp float; precision highp sampler2D; in vec4 position; uniform mat4 viewMatrix,projectionMatrix; uniform float uTime; ${POSE} uniform vec3 uFace; out vec3 vW,vL; out vec2 vU; out float vE; flat out mat3 vM;
void main(){ vec3 p=vec3(position.xy*uFace.x,position.z*uFace.x)+vec3(0.,uFace.yz); vU=vec2(position.x*.5+.5,.5-position.y/3.); vE=position.w; vL=p; vW=put(pose(p,1.)); vM=mat3(turn(vec3(1,0,0),1.),turn(vec3(0,1,0),1.),turn(vec3(0,0,1),1.)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const FACEF = /* glsl */`precision highp float; precision highp sampler2D; in vec3 vW,vL; in vec2 vU; in float vE; flat in mat3 vM; out vec4 o; uniform sampler2D tNor,tInk,tNoise,tRock; ${LIGHT}${NOISE}${SHADE} uniform vec3 uFace;
void main(){ if(vE>.055) discard; vec3 V=uCam-vW; float dist=length(V); V/=dist; vec3 m=texture(tNor,vU).xyz,ink=texture(tInk,vU).rgb; vec2 nx=m.xy*2.-1.; vec3 n=vec3(nx,sqrt(max(.02,1.-dot(nx,nx)))); float ao=m.z; vec2 p=vec2(vU.x*2.-1.,1.5-vU.y*3.); vec3 n1=texture(tNoise,p*.21+.3).rgb,n2=texture(tNoise,p.yx*.83).rgb,rk=texture(tRock,p*.62).xyz; n=normalize(n+vec3(rk.xy*2.-1.,0.)*.30);
  if(vE>.0){ float k=smoothstep(.0,.05,vE); n=normalize(mix(n,vec3(sign(p.x)*.9*step(.15,abs(p.x)),p.y*.8,.12),k)); ao*=mix(1.,.6,k); }
  // eyelids: a stone shutter that slides up behind the brow
  float eye=(.5-ink.b)/2.2; float X=abs(p.x)-.42,Y=p.y-.18,c0=cos(-.20),s0=sin(-.20),ev=-X*s0+Y*c0,eu=X*c0+Y*s0; float lid=mix(-.125,.052,uLive.x)+.03*eu*eu*8.; float open=smoothstep(.006,-.006,eye)*smoothstep(.006,-.006,ev-lid);
  vec3 col=mix(vec3(.060,.092,.105),vec3(.115,.145,.148),smoothstep(.3,.75,rk.z*.6+n1.g*.5)); col*=.66+.75*rk.z; col=mix(col,vec3(.30,.31,.20),smoothstep(.60,.74,n1.b*.6+n2.r*.5)*.5); // lichen
  float shut=smoothstep(.012,-.012,eye); vec3 ln=normalize(vec3(eu*.9*sign(p.x),ev*2.6+.15,1.)); n=normalize(mix(n,ln+vec3(rk.xy*2.-1.,0.)*.2,shut)); ao=mix(ao,mix(.35,1.,smoothstep(.0,-.035,eye)),shut); float line=shut*smoothstep(.014,.006,abs(ev-lid-.018)); 
  col=mix(col,vec3(.70,.63,.50)*(.75+.4*n2.g),max(ink.r,line*.9)); col=mix(col,vec3(.60,.32,.055)*(.7+.5*rk.z),ink.g*smoothstep(.72,.40,n2.b*.6+n1.r*.5)*(1.-ink.r)*.95); col*=mix(1.,.5,uLive.z);
  vec3 N=normalize(vM*n),L=uSunDir; float nl=max(dot(N,L),0.); vec3 S=uSunCol*mix(.55,1.,smoothstep(.2,.6,ao)); vec3 H=normalize(L+V); vec3 am=irr(N)*ao*1.15; vec3 k=col*(S*nl+am)+S*nl*mix(.05,.5,uLive.z)*pow(max(dot(N,H),0.),mix(18.,70.,uLive.z))*ao;
  // daylight stands behind its eyes, and the ripples of its brow fill with sun when it answers
  float deep=smoothstep(.0,-.075,max(eye,ev-lid)); k=mix(k,mix(vec3(1.6,.42,.05),vec3(15.,6.6,1.3),deep)*(.9+.1*sin(uTime*.7)),open);
  float r=length(p-vec2(0.,.80)); float w=uLive.w*3.6-r*2.2; float run=smoothstep(0.,.5,w)*uLive.w; k+=ink.r*step(.06,-vE)*vec3(3.6,1.75,.42)*run*exp(-r*1.1); 
  o=vec4(air(k,vW),dist); }`;

// horns, plaits, cords and what hangs on them. kind: 0 horn, 1 plait, 2 cord, 3 cloth, 4 bronze, 5 green, 6 the dark under the coat
const LIMBV = /* glsl */`precision highp float; precision highp sampler2D; in vec4 position,aK,aQ; in vec3 normal; uniform mat4 viewMatrix,projectionMatrix; uniform float uTime; uniform vec4 uWind; ${POSE} out vec3 vW,vN,vL; out vec4 vK; out vec3 vC;
void main(){ vec3 p=position.xyz; float head=position.w,sw=aQ.w; p.xz+=vec2(uWind.x,uWind.z)*(sin(uTime*.6+p.x*2.+p.y)*.5+sin(uTime*1.1+p.x*5.)*.2+.35)*sw*.16; p=pose(p,head); vL=p; vW=put(p); vN=turn(normal,head); vK=aK; vC=aQ.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const LIMBF = /* glsl */`precision highp float; precision highp sampler2D; in vec3 vW,vN,vL; in vec4 vK; in vec3 vC; out vec4 o; uniform sampler2D tNoise,tRock; ${LIGHT}${NOISE}${SHADE}
void main(){ if(vW.y<-.1&&uVeil<.5) discard; vec3 V=uCam-vW; float dist=length(V); V/=dist; float kd=floor(vK.x+.5),a=vK.y,l=vK.z,sd=vK.w; vec3 N=normalize(vN); if(kd==3.&&!gl_FrontFacing) N=-N; vec3 rk=texture(tRock,vec2(a*1.6,l*.5+sd)).xyz,n1=texture(tNoise,vec2(a*.22+sd,l*.13)).rgb; vec3 c=vC; float ao=1.,gl=.05,up=normalize(vN).y; vec3 X=normalize(vec3(N.z,0.,-N.x)+1e-4);
  if(kd==0.){ float r=l*5.2+(n1.r-.5)*1.4,f=fract(r); float ridge=smoothstep(.0,.55,f)*smoothstep(1.,.80,f); ao=mix(.42,1.,ridge); N=normalize(N+vec3(0,1,0)*(.5-f)*.5+X*(rk.x*2.-1.)*.5); c=mix(c,vec3(.46,.38,.27),smoothstep(.45,.9,ridge)*.35); c*=.55+.8*rk.z; float ms=smoothstep(.35,.75,up+(n1.g-.5)*1.6); c=mix(c,vec3(.10,.145,.030)*(.6+.9*n1.b),ms*.85); gl=.09; }
  else if(kd==1.){ float q=abs(fract(a*2.+.25)-.5)*2.; float st=fract(l*.83+q*.55*(fract(a+.125)<.5?1.:-1.)+(fract(a+.125)<.5?0.:.5)); float cut=smoothstep(.0,.22,st)*smoothstep(1.,.78,st); ao=mix(.16,1.,cut); float hr=texture(tNoise,vec2(a*2.7+st*.5,l*.5-st*.3)).r; c*=(.35+1.2*hr); N=normalize(N+vec3(0,1,0)*(.5-st)*1.5); if(vK.w>2.) c*=1.; gl=.04; }
  else if(kd==2.){ ao=.7+.3*sin(l*60.+a*6.283); }
  else if(kd==3.){ if(l+(n1.r-.5)*.5>.93) discard; float w=step(.5,fract(l*3.5+sd*3.)); c=mix(c,vec3(.62,.55,.43),w*step(.4,sd)*.8)*(.7+.5*n1.g); ao=.9; }
  else if(kd==4.){ gl=.6; c*=.6+.6*n1.g; }
  else if(kd==5.){ float n=vn(vL*16.+sd*40.)*.6+vn(vL*37.)*.4; if(n<.34) discard; c*=.45+1.1*n; N=normalize(N+(vec3(vn(vL*21.),vn(vL*21.+9.),vn(vL*21.+17.))-.5)*1.6); ao=mix(.5,1.,smoothstep(-.6,.6,up)); }
  else { ao=.35; }
  c*=mix(1.,.5,uLive.z); float nl=dot(N,uSunDir),d=kd==5.||kd==3.?clamp(nl*.7+.3,0.,1.):max(nl,0.); float sh=kd==6.||kd==1.?lit(vL):1.; vec3 S=uSunCol*sh*mix(.6,1.,ao); vec3 H=normalize(uSunDir+V); vec3 k=c*(S*d+irr(N)*ao)+S*max(nl,0.)*gl*pow(max(dot(N,H),0.),24.); o=vec4(air(k,vW),dist); }`;

const BIRDV = /* glsl */`precision highp float; in vec3 position; in vec4 iB; uniform mat4 viewMatrix,projectionMatrix; uniform float uTime; uniform vec4 uBody,uLive; out vec3 vW; void main(){ float sp=.10+.05*iB.y,a=iB.x*6.283+uTime*sp,R=(2.9+2.6*iB.z)*uBody.w; vec3 c=uBody.xyz+vec3(0.,(6.2+5.4*iB.w+.5*sin(uTime*.31+iB.x*20.))*uBody.w,.4); vec3 p=c+vec3(cos(a)*R,0.,sin(a)*R*.7),f=normalize(vec3(-sin(a),0.,cos(a)*.7)),s=vec3(-f.z,0.,f.x); float fl=sin(uTime*(5.+2.*iB.y)+iB.x*30.)*smoothstep(-.2,.5,sin(uTime*.5+iB.z*30.)); float k=.105*uBody.w; vW=p+(s*position.x+f*position.z+vec3(0.,abs(position.x)*(.25+fl*.5)-.1*abs(position.x)*abs(position.x),0.))*k; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const BIRDF = /* glsl */`precision highp float; precision highp sampler2D; in vec3 vW; out vec4 o; ${LIGHT} vec3 air(vec3 c,vec3 p){ return fog(c,p); } void main(){ o=vec4(air(vec3(.62,.60,.56)*(irr(vec3(0,-.3,.6))+uSunCol*.18),vW),length(vW-uCam)); }`;

// sunlight you can see: it comes down through the hole in the clouds
const RAYV = /* glsl */`precision highp float; in vec2 position; in float iI; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uCam; uniform highp vec4 uPool[12]; uniform highp vec4 uGod; uniform vec4 uBody; uniform float uMany; out vec2 v; out vec3 vW; flat out vec2 vK;
void main(){ vec4 q=uPool[int(iI+.5)]; vec3 a=normalize(vec3(-.52,1.,-.10)),b=vec3(q.x,0.,q.y); float L=uBody.w*13.; vec3 p=b+a*position.y*L; vec3 s=normalize(cross(a,uCam-p)); p+=s*position.x*q.z*mix(1.02,.66,position.y); v=position; vW=p; vK=vec2(q.w*uGod.y*uMany,iI); gl_Position=vK.x>.002?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); }`;
const RAYF = /* glsl */`precision highp float; precision highp sampler2D; in vec2 v; in vec3 vW; flat in vec2 vK; out vec4 o; uniform sampler2D tNoise; ${LIGHT} void main(){ float x=v.x,e=1.-x*x; float s=texture(tNoise,vec2(x*.17+vK.y*.31+uTime*.0021,v.y*.012+vK.y*.17)).r*.6+texture(tNoise,vec2(x*.52-uTime*.0034,v.y*.02+vK.y*.4)).g*.4; float k=pow(max(e,0.),1.4)*smoothstep(.28,.72,s)*smoothstep(1.,.35,v.y)*smoothstep(0.,.05,v.y); float d=length(vW-uCam); o=vec4(vec3(1.,.80,.50)*k*vK.x*.50*smoothstep(4.,40.,d),0.); }`;

// Nobody ever sees all of it. A wall of fog stands before it, as bright as the sky behind, so what it covers is simply not there;
// banks drift through it and let go of one part at a time
const VEILV = /* glsl */`precision highp float; in vec2 position; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uBody; out vec2 v; out vec3 vW; flat out float vF; void main(){ v=position; vF=float(gl_InstanceID); vW=vec3(uBody.x+position.x*uBody.w*16.,position.y*uBody.w*16.-uBody.w*.5,uBody.z+uBody.w*5.6); if(gl_InstanceID==1) vW.yz=vec2(.5,uBody.z+uBody.w*(5.6+24.*position.y)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const VEILF = /* glsl */`precision highp float; precision highp sampler2D; in vec2 v; in vec3 vW; flat in float vF; out vec4 o; uniform float uFog,uVeil; uniform vec4 uWin,uBody,uHead; ${LIGHT}${NOISE}${SKY}${HEAVEN}
void main(){ vec3 d=normalize(vW-uCam); vec2 p=vec2(v.x*16.,v.y*16.-.5);
  if(vF>.5){ float k=1.-v.y; k*=mix(k,1.,.35)*smoothstep(1.,.30,abs(v.x))*(.80+.4*(fbm(vec3(vW.xz*.03+vec2(uTime*.05,0.),uTime*.03))-.5)*(1.-k))*uVeil; k=min(k*1.2,.97); o=vec4(heaven(normalize(vec3(d.x,.004,d.z)))*k,k); return; } // and it lies on the water before it
  if(vW.y<.42) discard;
  vec2 q=p*vec2(.19,.30)+vec2(uTime*.026,uTime*.006); q+=vec2(vn(vec3(p*.35,uTime*.05)),vn(vec3(p*.35+9.,uTime*.05)))*.55; float n=fbm(vec3(q,uTime*.021)); float fine=fbm(vec3(p*vec2(.7,1.2)+vec2(uTime*.07,0.),uTime*.05+4.));
  float low=smoothstep(4.6,-.3,p.y); float k=smoothstep(.30,.60,n+(fine-.5)*.22+low*.16); float w=exp(-dot((p-uWin.xy)/uWin.z,(p-uWin.xy)/uWin.z))*uWin.w; k*=1.-w; float a=mix(uFog-.30*w,1.,k); a=mix(a,1.,low*.72); float base=smoothstep(1.6,0.,p.y); a=mix(a,.97,base);
  vec2 h=((uCam+d*((uBody.z-uCam.z)/d.z)).xy-uBody.xy)/uBody.w-vec2(0.,10.42); float ring=(length(vec2(h.x/cos(uHead.x),h.y))-2.58)*1.7; a=min(a,1.-.20*exp(-ring*ring)*smoothstep(-2.4,-1.2,h.y)); // the horns are how you know it: a line of them always shows
  a*=smoothstep(1.,.30,abs(v.x))*smoothstep(1.,.84,v.y)*uVeil;
  vec3 c=heaven(normalize(vec3(d.x,max(d.y,.004),d.z)))*(1.+(n-.45)*.10); o=vec4(c*a,a); }`;

// asleep, the sea breaks round the two tips
const FOAMV = /* glsl */`precision highp float; in vec2 position; in vec2 iF; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uBody; out vec2 v; out vec3 vW; void main(){ v=position; vW=vec3(uBody.x+(iF.x+position.x*1.15)*uBody.w,.12,uBody.z+(iF.y+position.y*1.5)*uBody.w); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const FOAMF = /* glsl */`precision highp float; precision highp sampler2D; in vec2 v; in vec3 vW; out vec4 o; uniform sampler2D tNoise; uniform float uVeil; ${LIGHT} void main(){ float r=length(v); vec2 q=v*.31+vW.xz*.013; float n=texture(tNoise,q+vec2(uTime*.006,uTime*.004)).r*.6+texture(tNoise,q*2.7-uTime*.009).g*.4; float ring=exp(-pow((r-.34-.03*sin(uTime*.9))*7.,2.)),wash=smoothstep(1.,.2,r)*.45,line=.5+.5*sin(r*26.-uTime*1.3); float k=smoothstep(.42,.70,n+ring*.34+wash*.26*line-.06)*smoothstep(1.,.55,r)*(1.-uVeil)*.62; if(k<.004) discard; o=vec4(haze((uSunCol*.10+irr(vec3(0,1,0))*.75),vW)*k,k); }`;

const strip = (n) => { const p = [], ix = []; for (let j = 0; j <= n; j++) for (const x of [-1, 0, 1]) p.push(x, j / n); for (let j = 0; j < n; j++) for (const i of [0, 1]) { const a = j * 3 + i; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } return [new Float32Array(p), ix]; };
const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const BONE = lin('#e8dcc2'), ASH = lin('#a89d8b'), EARTH = lin('#4c3524'), MOSS = lin('#6d7a2c'), MADDER = lin('#7c2016');
const mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));

const horn = (sd) => (t) => { const a = lerp(-1.02, 1.30, t), R = lerp(2.72, 2.42, t); return [sd * (Math.cos(a) * R * 1.02 + .02), 10.42 + Math.sin(a) * R * 1.03, .55 - .85 * Math.sin(t * 2.6) * .55]; };

function coat(r, few) { // every lock: a root on the body, a fall along it, a colour of its own
  const O = [], push = (P, w, ao, head, n, c, kind = 0) => O.push([P, w, r(), ao, head, n, c.map((x) => Math.sqrt(clamp(x))), kind]);
  const skin = (th, y, off) => { const R = radius(y) + off; return [Math.sin(th) * R, y, Math.cos(th) * R * DEEP]; };
  const fall = (th, y, len, off, w, ao, c, kind) => { const P = []; let a = th; for (let i = 0; i < 4; i++) { const t = i / 3, yy = y - len * (t * .94 + .06 * t * t); a += (r() - .5) * .05; P.push(...skin(a, yy, off * (.25 + .75 * Math.sin(Math.min(1, t * 1.25) * 1.57)) + (i === 1 ? .10 : 0))); } push(P, w, ao, 0, [Math.sin(th), .35, Math.cos(th)], c, kind); };
  // rows that overlap, like the coats of the spirits: each one long, ragged, and dark underneath
  const ROWS = 9, per = few ? 230 : 430; for (let k = 0; k < ROWS; k++) for (let i = 0; i < per; i++) { const t = k / (ROWS - 1), y0 = lerp(-.7, 6.3, t), th = (r() - .5) * TAU * .80, wave = Math.sin(th * 5.3 + k * 2.1) * .16 + Math.sin(th * 11 + k) * .08, y = y0 + wave + (r() - .5) * .42, layer = r(), len = lerp(1.15, 2.1, r()) * (1 + .25 * Math.sin(th * 3.7 + k * 1.3)), high = clamp(y / 6), big = r() < .16;
    let c = mix3(ASH, BONE, clamp(.02 + high * .62 + (r() - .5) * .8)); c = mix3(c, EARTH, clamp(.60 - high * .62 + (r() - .5) * .75) * .85); const sh = Math.sin(th * 3.1 + y * 1.7) * .5 + Math.sin(th * 7.7 - y * 2.9) * .35 + (Math.abs(th) > .5 ? .22 : -.4); if (sh + (r() - .5) * .8 > .42 && y > 1.6) c = mix3(c, mix3(MOSS, [.045, .085, .02], r() * .7), .5 + r() * .5);
    const s = lerp(.55, 1.2, r()); fall(th, y, len * (big ? 1.25 : 1), .10 + layer * .52, big ? lerp(.17, .27, r()) : lerp(.07, .16, r()), lerp(.26, 1.08, layer), c.map((x) => x * s)); }
  // the mane: from the crown down both sides of the mask
  const M = few ? 500 : 1000; for (let i = 0; i < M; i++) { const a = lerp(-1, 1, r()), sd = Math.sign(a) || 1, up = Math.abs(a), th = sd * lerp(.10, 2.9, up), y0 = lerp(9.0, 6.6, up * up) - r() * 1.0, len = lerp(2.0, 3.7, r()), R = 1.42, x0 = Math.sin(th) * R * (y0 > 8.4 ? .72 : 1), z0 = .35 + Math.cos(th) * 1.0, layer = r(), out = .16 + layer * .62; const front = Math.abs(th) < 1.05; if (front && y0 < 8.0) continue; const side = front ? sd * 1.55 : x0 * 1.18;
    const P = front ? [x0, y0, z0 + .15, lerp(x0, side, .55), y0 + .30, z0 + .55, side + sd * out, y0 - len * .35, .75 + layer * .3, side + sd * (out + .1), y0 - len, .65 + layer * .5] : [x0, y0, z0, x0 * (1.1 + out * .4), y0 - len * .15, z0 * (1.1 + out * .3), side + sd * out, y0 - len * .6, z0 * 1.2, side + sd * (out + .25), y0 - len, z0 * 1.35];
    let c = mix3(mix3(BONE, ASH, r()), EARTH, r() * r() * .6); const s = lerp(.6, 1.15, r()); push(P, lerp(.06, .17, r()), lerp(.34, 1.05, layer), .985, [Math.sin(th), .4, Math.cos(th) + .3], c.map((x) => x * s)); }
  for (let i = 0; i < (few ? 90 : 220); i++) { const y = lerp(1, 5.2, r()), th = (r() - .5) * 3.4; fall(th, y, lerp(1.6, 3.8, r()), .74, lerp(.08, .26, r()), 1, [1, 1, 1], 2); }
  // the crown, combed back over the top
  for (let i = 0; i < 130; i++) { const x = (r() + r() - 1) * .85, h = 9.02 - x * x * .55 + r() * .16, s = lerp(.55, 1.05, r()), e = x * 1.5; push([x, h - .42, 1.05, x * 1.1, h + .12, .75, x * 1.25, h + .10, .0, e, h - 1.0, -.9], lerp(.07, .16, r()), lerp(.5, 1, r()), .985, [x * .5, .8, .6], mix3(mix3(BONE, ASH, r()), EARTH, r() * .5).map((c) => c * s)); }
  // and off the horns
  for (let i = 0; i < 150; i++) { const sd = i % 2 ? 1 : -1, t = .06 + .88 * r(), p = horn(sd)(t), l = lerp(1.2, 5.2, r() * r()), x = p[0] + (r() - .5) * .30, y = p[1] - .18; push([x, y, p[2] + .2, x + .02, y - l * .3, p[2] + .24, x + .05, y - l * .65, p[2] + .26, x + .09, y - l, p[2] + .28], lerp(.05, .20, r()), 1, .985, [0, .1, 1], [1, 1, 1], 2); }
  return O;
}

function limbs(r) {
  const P = [], N = [], K = [], Q = [], I = []; let n = 0; const v = (p, h, nn, k, q) => { P.push(...p, h); N.push(...nn); K.push(...k); Q.push(...q); return n++; };
  const tube = (path, rad, head, kind, col, seg, sides, sway = () => 0, sd = r()) => { const o = n; let s = 0, prev = null; for (let i = 0; i <= seg; i++) { const t = i / seg, p = new V3(...path(t)), q = new V3(...path(Math.min(1, t + .01))), b = new V3(...path(Math.max(0, t - .01))), d = q.sub(b).normalize(), z = new V3(0, 0, 1), x = new V3().crossVectors(z, d).normalize(), y = new V3().crossVectors(d, x); if (prev) s += prev.distanceTo(p); prev = p.clone(); const R = rad(t); for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, m = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); v([p.x + m.x * R, p.y + m.y * R, p.z + m.z * R], typeof head === 'function' ? head(t) : head, m.toArray(), [kind, j / sides, s, sd], [...col, sway(t)]); } } for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = o + i * (sides + 1) + j; I.push(a, a + sides + 1, a + 1, a + 1, a + sides + 1, a + sides + 2); } };
  const blob = (c, R, kind, col, head, sq = 1) => { const o = n, U0 = 9, V0 = 7, sd = r(); for (let j = 0; j <= V0; j++) for (let i = 0; i <= U0; i++) { const a = i / U0 * TAU, b = j / V0 * Math.PI, m = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], k = R * (1 + .28 * Math.sin(m[0] * 5 + sd * 9) * Math.sin(m[1] * 4 + m[2] * 5)); v([c[0] + m[0] * k, c[1] + m[1] * k * sq, c[2] + m[2] * k], head, m, [kind, i / U0, j / V0, sd], [...col, 0]); } for (let j = 0; j < V0; j++) for (let i = 0; i < U0; i++) { const a = o + j * (U0 + 1) + i; I.push(a, a + 1, a + U0 + 1, a + 1, a + U0 + 2, a + U0 + 1); } };
  // the dark under the coat
  { const o = n; for (let j = 0; j <= 26; j++) for (let i = 0; i <= 40; i++) { const y = lerp(-4, 8.8, j / 26), a = i / 40 * TAU, R = radius(y) * .97; v([Math.sin(a) * R, y, Math.cos(a) * R * DEEP], ease(5.4, 6.4, y), [Math.sin(a), .3, Math.cos(a)], [6, i / 40, y, 0], [.030, .023, .017, 0]); } for (let j = 0; j < 26; j++) for (let i = 0; i < 40; i++) { const a = o + j * 41 + i; I.push(a, a + 1, a + 41, a + 1, a + 42, a + 41); } }
  // horns that nearly close into a ring, like the sun's own outline
  const stub = (sd) => (t) => { const e = horn(sd)(0); return [lerp(sd * .55, e[0], t), lerp(8.35, e[1], t * t * .6 + t * .4), lerp(.45, e[2], t)]; };
  const whole = (sd) => (t) => (t < .10 ? stub(sd)(t / .10) : horn(sd)((t - .10) / .90));
  for (const sd of [-1, 1]) { tube(whole(sd), (t) => .47 * Math.pow(1 - t, .62) + .045, 1, 0, lin('#6b5742'), 84, 14);
    // small trees have taken root where the horns lie flattest
    for (let i = 0; i < 9; i++) { const t = .10 + .30 * r(), p = whole(sd)(t), R = .47 * Math.pow(1 - t, .62), h = .05 + .09 * r(), x = p[0] + (r() - .5) * .3 - sd * R * .55, y = p[1] + R * .72, z = p[2] + (r() - .3) * .3; tube((q) => [x + q * .03, y + q * h, z], () => .012, 1, 2, [.05, .035, .02], 2, 4); blob([x + .03, y + h + .05, z], .045 + .035 * r(), 5, r() < .1 ? [.20, .12, .03] : [.075 + .05 * r(), .125, .028], 1, .72); }
    // vines
    for (let i = 0; i < 7; i++) { const t = .16 + .42 * r(), p = whole(sd)(t), R = .47 * Math.pow(1 - t, .62), l = .5 + r() * 1.3; tube((q) => [p[0] - sd * .1 + Math.sin(q * 5 + i) * .03, p[1] - R * .8 - q * l, p[2] + .1], (q) => .035 * (1 - q * .7), 1, 5, [.07, .11, .025], 8, 5, (q) => q); } }
  // red plaits from under the mask, as the Chief has always worn them
  for (let i = -1; i <= 1; i++) { const l = 4.7 - Math.abs(i) * .9, x = i * .52, y0 = 4.75 + Math.abs(i) * .75; const path = (t) => { const y = y0 - t * l; return [x * (1 + t * .75) + Math.sin(t * 4 + i) * .06, y, Math.max(radius(y) * DEEP * Math.sqrt(Math.max(0, 1 - (x * (1 + t * .75) / radius(y)) ** 2)) + .74, y > 4.0 ? 1.62 : 0)]; }; tube(path, (t) => (t > .9 ? .13 + .10 * Math.sin((t - .9) * 31) : (.150 - .03 * t) * (1 + .20 * Math.abs(Math.sin(t * l * 2.6)))), (t) => Math.max(0, .75 - t * 1.6), 1, MADDER, 96, 10, (t) => t * .35); for (const q of [.895]) { const p = path(q); blob([p[0], p[1], p[2]], .185, 4, [.40, .24, .07], 0, .5); } }
  // groves on its shoulders
  for (let i = 0; i < 120; i++) { const sd = i % 2 ? 1 : -1, g = (i >> 1) % 4, th = sd * ([.95, 1.25, 1.5, .72][g] + (r() - .5) * .22), y = [4.55, 4.0, 4.75, 3.7][g] + (r() - .5) * .5, R = radius(y) + .34, x = Math.sin(th) * R, z = Math.cos(th) * R * DEEP, h = .07 + .13 * r(); tube((q) => [x + sd * q * .02, y + q * h, z], () => .009, 0, 2, [.05, .035, .02], 2, 4); const col = r() < .07 ? [.20, .12, .03] : [.05 + .05 * r(), .095 + .03 * r(), .022]; for (let k = 0; k < 3; k++) blob([x + (r() - .5) * .09, y + h + (r() - .4) * .06, z + (r() - .5) * .08], .038 + .035 * r(), 5, col, 0, .7); }
  return { P, N, K, Q, I };
}

const VOID = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export class God {
  constructor(scene, { box, world, wide, noise, rock, phone, warm, rest }) { this.warm = warm; this.rest = rest || (() => {}); this.made = [];
    this.scene = scene; this.s = clamp(wide / 195, .45, 4) * 6.4; this.x = (box.x0 + box.x1) / 2; this.z = box.z0 - this.s * 2.5; this.near = box.z1; this.deep = .94; this.visiting = false; this.up = 0; this.want = 0; this.wv = 0; this.eyes = 0; this.wet = 0; this.pour = 0; this.sun = 0; this.told = 0; this.gather = 0; this.time = 0; this.head = [0, 0, 0]; this.hv = [0, 0, 0]; this.aim = [0, 0, 0]; this.pools = []; this.phone = phone;
    this.u = { uBody: { value: new THREE.Vector4(this.x, SLEEP * this.s, this.z, this.s) }, uHead: { value: new THREE.Vector4() }, uLive: { value: new THREE.Vector4() }, uNeck: { value: new V3(...NECK) }, uFace: { value: new V3(FACE.w, FACE.y, FACE.z) }, tNoise: { value: noise }, tRock: { value: rock }, uFog: { value: .78 }, uVeil: { value: 0 }, uMany: { value: 1 }, uWin: { value: new THREE.Vector4(0, 10, 3, 1) }, uPix: U.uPix };
    this.ready = this.load();
  }
  mesh(g, vs, fs, u = {}, x = {}, ord = 0) { const m = raw(vs, fs, { ...this.u, ...u }, x), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData = { lit: m, noShadow: 1, ...(ord && { ord }) }; this.made.push(o); return o; }
  async load() {
    const [n, c, bin] = await Promise.all([picture('god-n.avif'), picture('god-c.avif'), fetch(at('god.bin')).then((r) => r.arrayBuffer())]), r = rng(20260), parts = (this.parts = []);
    { const D = new Uint16Array(bin), P = new Float32Array(97 * 145 * 4), I = []; for (let j = 0; j < 145; j++) for (let i = 0; i < 97; i++) { const k = j * 97 + i, h = D[k * 2] / 65535 * 2 - .5, e = D[k * 2 + 1] / 65535 * 2.5 - 1; P.set([i / 48 - 1, 1.5 - j / 48, h - Math.max(0, e + .01) * 5, e], k * 4); if (i < 96 && j < 144) I.push(k, k + 97, k + 1, k + 1, k + 97, k + 98); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 4)); g.setIndex(I); parts.push(this.mesh(g, FACEV, FACEF, { tNor: { value: n }, tInk: { value: c } }, { side: THREE.DoubleSide })); }
    await this.rest(); const locks = coat(r, this.phone); await this.rest(); for (const run of [0, 1]) { const L = locks.filter((q) => (q[7] > 1) === !!run), A = new Float32Array(L.length * 16), B = new Uint8Array(L.length * 8); L.forEach(([p, w, sd, ao, head, nn, col, kind], i) => { A.set([p[0], p[1], p[2], w, p[3], p[4], p[5], sd * .999, p[6], p[7], p[8], ao, p[9], p[10], p[11], head], i * 16); const l = Math.hypot(...nn); B.set([...nn.map((x) => Math.round((x / l * .5 + .5) * 255)), 0, ...col.map((x) => Math.round(x * 255)), Math.round(kind / 3 * 255)], i * 8); });
      const g = new THREE.InstancedBufferGeometry(), [sp, ix] = strip(8); g.setAttribute('position', new THREE.BufferAttribute(sp, 2)); g.setIndex(ix); const ia = new THREE.InstancedInterleavedBuffer(A, 16), ib = new THREE.InstancedInterleavedBuffer(B, 8); [0, 1, 2, 3].forEach((k) => g.setAttribute('a' + k, new THREE.InterleavedBufferAttribute(ia, 4, k * 4))); g.setAttribute('aN', new THREE.InterleavedBufferAttribute(ib, 4, 0, true)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(ib, 4, 4, true)); g.instanceCount = L.length; if (run) this.run = this.mesh(g, LOCKV, RUNF, {}, { ...VOID, blendDst: THREE.OneMinusSrcAlphaFactor }, 6.3); else parts.push(this.mesh(g, LOCKV, LOCKF, {}, { side: THREE.DoubleSide })); }
    await this.rest(); { const { P, N, K, Q, I } = limbs(r), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 4)); g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(Q), 4)); g.setIndex(I); parts.push(this.mesh(g, LIMBV, LIMBF, {}, { side: THREE.DoubleSide })); }
    const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .32, 1, 0, .02, .45, 0, -.12, 0, 0, .32, -1, 0, .02, -.45, 0, -.12, 0, 0, .4, .12, 0, -.35, -.12, 0, -.35]), 3)); g.setIndex([0, 1, 2, 0, 2, 5, 3, 4, 5, 6, 7, 8]); const n0 = 34; g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(n0 * 4).map(() => r()), 4)); g.instanceCount = n0; parts.push(this.mesh(g, BIRDV, BIRDF, {}, { side: THREE.DoubleSide })); }
    { const g = quad(); let t = .5; while (horn(1)(t)[1] < -SLEEP) t += .002; const [x, , z] = horn(1)(t); g.setAttribute('iF', new THREE.InstancedBufferAttribute(new Float32Array([x, z, -x, z]), 2)); g.instanceCount = 2; this.foam = this.mesh(g, FOAMV, FOAMF, {}, { ...VOID, blendDst: THREE.OneMinusSrcAlphaFactor }, 6.2); }
    { const g = quad(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2)); g.setAttribute('iI', new THREE.InstancedBufferAttribute(new Float32Array(12).map((_, i) => i), 1)); g.instanceCount = 12; const vg = quad(); vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2)); vg.instanceCount = 2; parts.push(this.mesh(vg, VEILV, VEILF, {}, { ...VOID, blendDst: THREE.OneMinusSrcAlphaFactor }, 6.4)); this.rays = this.mesh(g, RAYV, RAYF, {}, { ...VOID, blendDst: THREE.OneFactor }, 9); this.rays.visible = false; }
    this.parts.forEach((o) => (o.visible = false)); this.rays.visible = this.run.visible = this.foam.visible = false; await this.warm?.(this.made, [n, c]).catch(() => {}); this.scene.add(...this.made); this.asleep = !this.want && !this.hush; this.rays.visible = false; this.show(); this.loaded = true;
  }
  show() { const on = this.u.uVeil.value > .003; this.parts.forEach((o, i) => (o.visible = on || (i === 2 && !this.asleep))); this.run.visible = this.pour > .01; this.foam.visible = !this.asleep && this.u.uVeil.value < .99; }

  /** somebody calls: it comes up out of the sea. false: it goes back to sleep */
  rise(on = true) { if (on) this.asleep = false; this.want = on ? 1 : 0; if (!on) this.light(null); }
  /** the sun falls on these places, [{ x, z, r }], and nowhere else. null: the clouds go as they came */
  light(L) { const old = this.pools; this.pools = (L || []).slice(0, 12).map((p) => { const o = old.find((q) => q.x === p.x && q.z === p.z); return { ...p, k: o?.k || 0 }; }); this.close = L ? 1 : 0; this.t = 0; if (L?.length) { const x = L.reduce((s, p) => s + p.x, 0) / L.length, z = L.reduce((s, p) => s + p.z, 0) / L.length; this.look(x, z); this.told = 1; } }
  /** it turns its face to a place */
  look(x, z) { if (x == null) this.aim = [0, 0, 0]; else { const d = Math.max(20, z - this.z); this.aim = [clamp(Math.atan2(x - this.x, d) * .55, -.42, .42), clamp(.10 + .10 * (1 - d / 200), .05, .20), clamp((x - this.x) / 900, -.05, .05)]; } }
  /** heard: one slow nod */
  nod() { this.nodAt = this.time; }
  /** how far the eye gives way to it */
  get pull() { return ease(0, 1, this.up); }
  get awake() { return this.want > 0; }
  /** did a line of sight meet it? */
  hit(o, d) { const c = new V3(), y = this.u.uBody.value.y, s = this.s; for (const [cy, r] of [[2, 5], [6.5, 2.2], [10.4, 3]]) { c.set(this.x, y + cy * s, this.z).sub(o); const t = c.dot(d); if (t > 0 && Math.sqrt(Math.max(0, c.lengthSq() - t * t)) < r * s && o.y + d.y * t > 0) return true; } return false; }
  /** what the camera must hold: from the foot of the nearest island to the tips of the horns */
  get top() { return TALL * this.s; }

  step(dt, still) {
    if (this.asleep ?? !this.want) return; this.time += dt; const go = (v, g, w) => v + (g - v) * (1 - Math.exp(-dt * w));
    // it is heavy: slow to start, slow to stop, and quicker down than up
    this.gather = this.want ? this.gather + dt : 0; this.whole = this.want && this.loaded ? (this.whole || 0) + dt : 0; const to = this.want && this.whole > 1.1 ? 1 : 0, w = to ? .74 : .80, a = (to - this.up) * w * w - 2 * w * this.wv; this.wv += a * dt; this.up = clamp(this.up + this.wv * dt, 0, 1.02); if (!this.want && this.up < .001) this.up = this.wv = 0;
    this.eyes = go(this.eyes, this.want && this.up > .80 ? 1 : 0, this.want ? 1.5 : 3); this.pour = clamp(this.wv * 4.2) * (this.want ? 1 : .4) + (this.want && this.up > .5 ? Math.max(0, .55 - (this.dry = (this.dry || 0) + dt) * .10) : 0); if (!this.want) this.dry = 0; this.wet = this.want ? go(this.wet, .10, .16) : go(this.wet, 1, 2);
    const nod = this.nodAt != null ? Math.sin(clamp((this.time - this.nodAt) / 2.0) * Math.PI) ** 2 * .10 : 0, idle = [Math.sin(this.time * .13) * .025, Math.sin(this.time * .17 + 1) * .012, 0], rest = [0, .16, 0]; for (let i = 0; i < 3; i++) { const g = this.want ? this.aim[i] + idle[i] + (i === 1 ? nod : 0) : rest[i], k = i === 1 && nod > .001 ? 2.6 : 1.25; this.hv[i] += ((g - this.head[i]) * k * k - 2 * k * this.hv[i]) * dt; this.head[i] += this.hv[i] * dt; }
    this.t = (this.t || 0) + dt; this.deep = go(this.deep, this.visiting ? .62 : .94, 1.2); if (this.pools.length) this.u.uMany.value = go(this.u.uMany.value, 1 / Math.sqrt(Math.max(1, this.pools.length / 2)), 3); this.sun = go(this.sun, this.close ? 1 : 0, this.close ? 1.5 : .9); if (!this.close && this.sun < .004) this.sun = 0; this.told = go(this.told, this.close && this.pools.length ? 1 : 0, .8);
    this.pools.forEach((p, i) => (p.k = go(p.k, this.t > .55 + i * .16 ? 1 : 0, 2.2))); const V = U.uPool.value; for (let i = 0; i < 12; i++) { const p = this.pools[i]; if (p) V[i].set(p.x, p.z, p.r, p.k); else V[i].w = go(V[i].w, 0, 1.6); if (V[i].w < .003) V[i].w = 0; } if (this.rays) this.rays.visible = this.sun > 0;
    { // the sky knows first: a shade comes over the water from where it sleeps, and only then does the sea give way
      this.hush = go(this.hush ?? 0, this.want ? 1 : 0, this.want ? 1.5 : .7); if (!this.want && this.hush < .003) this.hush = 0; const G = U.uGod.value; G.w = this.z + this.s * 4; G.x = Math.max(ease(.0, 1, this.hush) * .55, ease(.02, .7, this.up)); G.y = Math.max(ease(0, 1, this.hush) * lerp(.62, .06, ease(.55, 1, this.up)), ease(0, 1, this.sun) * this.deep); G.z = this.want ? lerp(this.z + 20, this.near + 40, ease(.1, 2.6, this.gather)) + 400 * ease(2.2, 3.4, this.gather) : this.near + 440; }
    const S = this.u; this.mist = go(this.mist ?? 0, this.whole ? 1 : 0, this.want ? 1.5 : .7); if (!this.want && this.mist < .003) this.mist = 0; S.uVeil.value = Math.max(ease(0, 1, this.mist), ease(0, .12, this.up)); S.uBody.value.y = lerp(SLEEP, 0, this.up) * this.s; this.lost = go(this.lost ?? 0, this.want && this.up > .93 ? 1 : 0, .35); S.uFog.value = lerp(.64, this.fog ?? .95, this.lost); const horns = 10.2 + S.uBody.value.y / this.s, T = this.time, m = ease(.72, .98, this.up);
    // the fog lets go of the horns first, then of the eyes, and after that of one part at a time
    S.uWin.value.set(lerp(0, 1.5 * Math.sin(T * .13), m), lerp(horns, 7.5 + 2.3 * Math.sin(T * .19 + 2), m), lerp(3.4, 2.5, m), .92); S.uHead.value.set(this.head[0], this.head[1], this.head[2], 0); S.uLive.value.set(ease(0, 1, this.eyes), this.pour, this.wet, ease(0, 1, this.told)); if (this.loaded) this.show();
  }
}
