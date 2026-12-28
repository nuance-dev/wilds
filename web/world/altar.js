// The heart of every island: a stone giant that holds the project's work in its hands, and among the people of every tribe a young one with what that tribe made last.
// It is one carving for the whole world, cut from each island's own rock. Work laid in the hearth wakes it.
// An island of three or fewer has no giant yet: one of the young ones holds its work, alone, until the project has grown.
import { coarse } from './coarse.js';
import * as THREE from 'three';
import { soon, LIGHT, NOISE, SKY, V3, U } from './gl.js';
import { raw, PALS, SHADE } from './terra.js';
import { GROUNDS } from './layout.js';
import { FEW, REACH, stoneOf, roomOf } from './size.js';
export { FEW, REACH, stoneOf, roomOf };

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seedOf = (id) => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 9973) / 9973; };
const TILT = 0.14, LEAN = Math.atan(TILT);           // how far the stones lean back
const FACE = { y: 2.365, z: 0.215, w: 4, h: 2.272 };  // the big stone, in the carving's own units
const TILE = { y: 0.706, z: 0.002, w: 1.3, h: 0.739 };
const FIRES = [[2.8, 0.98, 1.18], [-2.8, 0.98, 1.18]];
const PATH = { great: { foot: [0, .35, 3.1], lip: [0, 1.55, 1.05], hearth: [0, 1.12, .62], w: .95, top: 6.2, fire: 1 }, young: { foot: [0, .12, 1.5], lip: [0, .46, .62], hearth: [0, .3, .3], w: .42, top: 1.83, fire: .45 } };
export const WAKE = 3.4;                              // seconds from the hearth to the last ember
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);

const INST = 'in vec4 iT,iS,iW,iA,iB,iC;';
const STONEV = /* glsl */`precision highp float; precision highp int; in vec4 position; in vec2 uv; ${INST} uniform vec2 uS; uniform mat4 viewMatrix,projectionMatrix;
out vec3 vW,vL; out vec2 vU; flat out float vM; flat out vec4 vT,vS,vWk; flat out vec3 vA,vB,vC;
void main(){ vec3 p=position.xyz/32767.*(abs(position.w)>24000.?uS.x:uS.y); vM=position.w<0.?-1.:1.; vL=p; vU=uv; vT=iT; vS=iS; vWk=iW; vA=iA.rgb; vB=iB.rgb; vC=iC.rgb;
  float c=cos(iT.w),s=sin(iT.w); p*=iS.x; p.xz=mat2(c,-s,s,c)*p.xz; vW=p+iT.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const STONEF = (np, far) => /* glsl */`precision highp float; precision highp int; precision highp sampler2D; in vec3 vW,vL; in vec2 vU; flat in float vM; flat in vec4 vT,vS,vWk; flat in vec3 vA,vB,vC; out vec4 o;
uniform sampler2D tNor,tInk,tMat,tRock,tNoise; uniform vec3 uPal[${np}]; uniform float uYoung; ${LIGHT}${SHADE}
// from the three sides, without those that hardly count
vec4 grain(vec3 p,vec3 n,float s){ vec3 w=abs(n); w*=w*w; w/=w.x+w.y+w.z; w*=step(.05,w); w/=w.x+w.y+w.z; vec4 g=vec4(0);
  if(w.x>0.){ vec3 a=texture(tRock,p.zy*s).xyz; g+=vec4(0,a.y*2.-1.,a.x*2.-1.,a.z)*w.x; } if(w.y>0.){ vec3 a=texture(tRock,p.xz*s).xyz; g+=vec4(a.x*2.-1.,0,a.y*2.-1.,a.z)*w.y; } if(w.z>0.){ vec3 a=texture(tRock,p.xy*s).xyz; g+=vec4(a.x*2.-1.,a.y*2.-1.,0,a.z)*w.z; } return g; }
#define P5(i) uPal[int(vS.y+.5)*5+i]
void main(){ vec3 V=uCam-vW; float dist=length(V); V/=dist; vec3 Ng=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(Ng,V)<0.) Ng=-Ng; float near=smoothstep(30.,8.,dist);
  vec3 n=texture(tNor,vU).xyz*2.-1.; n.x*=vM; vec4 ink=texture(tInk,vU),mt=texture(tMat,vU); vec3 p=vL+vS.z*vec3(3.1,0.,5.7); ${far ? 'vec4 g1=vec4(0,0,0,.5),g2=g1; vec3 n1=texture(tNoise,(p.xz+p.y*vec2(.41,.67))*.11).rgb,n2=n1.brg;' : 'vec4 g1=grain(p,n,.55),g2=vec4(0,0,0,.5); float fine=smoothstep(70.,50.,dist); if(fine>0.) g2=mix(g2,grain(p,n,2.1),fine); vec3 n1=texture(tNoise,(p.xz+p.y*vec2(.41,.67))*.11).rgb,n2=texture(tNoise,(p.zx*vec2(1.,.8)+p.y*vec2(.73,-.52))*.47).rgb;'}
  float ao=ink.r,high=ink.g; n=normalize(n+g1.xyz*.16+g2.xyz*.16*near); float c0=cos(vT.w),s0=sin(vT.w); vec3 N=n; N.xz=mat2(c0,-s0,s0,c0)*N.xz;
  // the island's own rock, worn pale where hands and rain have been, dark in the cuts
  vec3 rk=mix(P5(0),P5(1),.62+.5*(n1.r-.5)+.3*(g1.w-.5)); rk=mix(rk,P5(2),smoothstep(.56,.74,n1.b)*.45); rk*=.72+.42*g1.w+.22*(g2.w-.5)*near; rk*=mix(.40,1.22,smoothstep(.22,.72,high))*mix(.72,1.,smoothstep(.15,.6,ao)); float li=smoothstep(.60,.70,n2.r*.7+g1.w*.3); rk=mix(rk,P5(4)*(.8+.4*n2.g),li*.35);
  { float gy=dot(rk,vec3(.3,.5,.2)); rk=mix(vec3(gy),rk,.30)*vec3(.27,.32,.36); }
  // what is left of the paint
  float keep=smoothstep(.36,.60,.70-.75*(high-.5)+(n2.g-.5)*.95+(n1.g-.5)*.8+(g1.w-.5)*.25); vec3 m=mt.rgb; float oc=min(m.r,m.b); vec3 mad=vec3(.25,.045,.026),tin=vC; { float ty=dot(tin,vec3(.3,.6,.1)); tin=mix(vec3(ty),tin,.72)*.62; if(tin.r>tin.b) tin.b*=.30; } if(uYoung>.5){ int k=int(vWk.z+.5); tin=k==1?vec3(.034,.095,.19):k==2?vec3(.37,.040,.022):k==3?vec3(.10,.17,.045):vec3(.55,.30,.045); mad=k==1?vec3(.37,.040,.022):k==2?vec3(.05,.045,.04):k==3?vec3(.55,.30,.045):vec3(.034,.10,.20); } vec3 ink3=mad*max(0.,m.r-oc)+tin*max(0.,m.b-oc)+vec3(.55,.30,.045)*oc; float mk=clamp(max(m.r,m.b),0.,1.); float brow=smoothstep(3.85,4.05,vL.y)*(1.-uYoung)+uYoung*step(1.2,vL.y); vec3 lime=mix(vec3(.17,.19,.20),vec3(.86,.83,.74),brow); vec3 col=mix(rk,lime*(.86+.2*n2.b),m.g*keep*.50); col=mix(col,ink3/max(mk,.01)*(.55+.55*g1.w+.35*(n1.b-.5)),mk*smoothstep(.18,.75,keep)*.72);
  // what has settled on it
  float up=n.y,held=smoothstep(.62,.92,up+(n2.r-.5)*.55+(.5-high)*.7+(n1.g-.5)*.5)*vS.w*(1.-.8*max(mk,m.g))*(1.-.75*smoothstep(.75,.35,abs(vL.x))*step(1.,vL.z)*(1.-uYoung)); held=max(held,smoothstep(.44,.26,high)*smoothstep(.35,.8,up)*vS.w*.9); vec3 cov=mix(vA,vB,clamp(n2.b*1.3-.2,0.,1.))*(.75+.5*g2.w); col=mix(col,cov,held);
  float foot=smoothstep(.55,.0,vL.y+(n2.b-.5)*.5); col*=mix(1.,.80,foot);
  ${far ? 'float sh=shLand(vW+Ng*uShL2.x*1.5,.02);' : `float sh=dot(Ng,uSunDir)<-.12?0.:sunBody(vW+Ng*.02,.02,dist)*sunLand(vW,Ng,vec2(1.5,1.1),vec3(.024,.7,.24)); sh*=cloud(vW.xz);`}
  float nl=max(dot(N,uSunDir),0.)*smoothstep(-.12,.08,dot(Ng,uSunDir)); vec3 S=uSunCol*sh; vec3 am=irr(normalize(N+vec3(0,.1,0)))*ao*1.05+uSunCol*uSunDir.y*mix(P5(1),vA,.4)*(.10+.10*max(0.,-n.y))*ao; am+=uSunCol*(vec3(.030,.034,.040)+vec3(.055,.058,.062)*smoothstep(3.85,4.05,vL.y)*(1.-uYoung))*max(dot(N,vec3(s0,.2,c0)),0.)*ao; vec3 H=normalize(uSunDir+V); vec3 c=col*(S*nl+am)+S*nl*.035*pow(max(dot(N,H),0.),14.);
  // the light that runs through the cuts when work arrives: out from the hearth, then down to embers
  float t=vWk.x,s=length((vL-vec3(0.,1.05,.6))*vec3(1.,.82,.9))*(1.-uYoung)+uYoung*mix(4.2-vL.y*.5,length(vL-vec3(0.,.25,.3))*2.,vWk.w)+(n2.r-.5)*.5; float w=t*2.35-s; float run=t>=0.?smoothstep(0.,.35,w)*exp(-max(w,0.)*.62)*smoothstep(${(WAKE + 1.2).toFixed(1)},${(WAKE - .6).toFixed(1)},t):0.; float eye=smoothstep(4.05,4.15,vL.y)*step(abs(vL.x),.75)*smoothstep(4.95,4.85,vL.y)*(1.-uYoung)+uYoung*step(1.2,vL.y); float fl=.85+.15*sin(uTime*1.3+vS.z*20.+vL.x); float e=ink.b*(run*1.5+vWk.y*fl*mix(.10,.62,eye)); c*=1.-.75*clamp(e*1.6,0.,1.); c+=vec3(11.,2.9,.16)*e*(.6+.6*n2.g); c+=col*vec3(4.2,1.15,.12)*run*(.10+.55*(1.-high))*ao;
  o=vec4(haze(c,vW),dist); }`;
const DEPTHF = 'precision highp float; out vec4 o; void main(){ o=vec4(1.); }';
const HGTF = 'precision highp float; in vec3 vW; out vec4 o; void main(){ float h=clamp((vW.y+3.)/24.,0.,1.)*65535.; float a=floor(h/256.); o=vec4(a/255.,(h-a*256.)/255.,0.,1.); }';

// the inverse of post.js: matrix, grade, curve, log, matrix
export const UNFILM = /* glsl */`const mat3 iB=mat3(.84248,.04233,.04238,.07843,.87847,.07843,.07922,.07917,.87914); const mat3 iA=mat3(1.19688,-.0529,-.05297,-.09802,1.1519,-.09804,-.09903,-.09896,1.15107); vec3 c=iB*clamp(t,0.,1.); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+(c-l)/1.24,vec3(0)); c=pow(c,vec3(1./1.36)); c=clamp(c,.005,.984); vec3 x=(1.05531)+c*((1.46326)+c*((-0.88514)+c*((0.50977)+c*(-0.11581))))+(-1.32359)*sqrt(c)+(0.18638)*log(c+.002)+(-0.07436)*log(1.01-c); return max(iA*exp2(x*16.5-12.47393),vec3(0))/1.02;`;

// The faces: black polished stone. At rest it holds smoke; the work comes up out of it and is shown exactly as it was made.
const FACEV = /* glsl */`precision highp float; in vec2 position; in vec4 iO,iF,iR,iK; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW,vN,vX; out vec2 vU; flat out vec4 vR,vK,vF;
void main(){ float c=cos(iO.w),s=sin(iO.w),a=iF.z; vec3 X=vec3(c,0.,-s),Y=vec3(-s*sin(a),cos(a),-c*sin(a)); vX=X; vN=cross(X,Y); vW=iO.xyz+X*position.x*iF.x+Y*position.y*iF.y; vU=position+.5; vR=iR; vK=iK; vF=iF; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const FACEF = /* glsl */`precision highp float; precision highp sampler2D; in vec3 vW,vN,vX; in vec2 vU; flat in vec4 vR,vK,vF; out vec4 o; uniform sampler2D tNoise,tA,tB,tS; ${LIGHT}${NOISE}${SKY}
// undo the film at the end of the frame, so that a picture leaves the screen as it came
vec3 film(vec3 t){ ${UNFILM} }
void main(){ vec3 V=uCam-vW; float dist=length(V); V/=dist; vec3 N=normalize(vN); vec2 u=vU; float asp=vF.x/vF.y,kind=vF.w,sd=vK.z; float tw=1.,lip=0.; bool wall=false;
  // the picture lies deep in the stone: past its rim the eye meets the inner side of the frame first
  if(kind<1.5||kind>2.5){ vec2 rim=vec2(1.,asp)*(kind<.5||kind>2.5?.012:.020); u=(u-rim)/(1.-2.*rim); vec2 o2=abs(u-.5); lip=smoothstep(.4985,.5015,max(o2.x,o2.y)); u=clamp(u,0.,1.); vec3 Y=cross(N,vX); float D=(kind<.5||kind>2.5?.105:.085)*vF.x; vec2 du=-vec2(dot(V,vX),dot(V,Y))/max(dot(V,N),.2)*D/vF.xy; vec2 k=(step(0.,du)-u)/(abs(du)+1e-5)*sign(du+1e-9); tw=min(k.x,k.y); wall=tw<1.; u=clamp(wall?u+du*tw:(u+du-max(du,0.))/max(1.-abs(du),.08),0.,1.); } vec3 g=texture(tNoise,u*vec2(asp,1.)*.55+sd).rgb,g2=texture(tNoise,u*vec2(asp,1.)*2.3+sd).rgb;
  vec2 e2=min(u,1.-u)*vec2(asp,1.); float ed=min(e2.x,e2.y)+(g2.r-.5)*.010; if(kind>1.5&&kind<2.5&&ed<.012) discard; float in_=kind>1.5&&kind<2.5?smoothstep(.006,.016,ed):1.;
  vec2 dr=vec2(uTime*.010,-uTime*.017); vec3 q=vec3(u*vec2(asp,1.)*1.7+dr,uTime*.045+sd*9.); float sm=vn(q+1.7*vn(q*1.9+3.)); sm=smoothstep(.38,.95,sm*.75+.35*vn(q*4.1)); 
  vec3 im=kind>.5&&kind<1.5?texture(tS,vR.xy+clamp(u,.004,.996)*vR.zw).rgb:kind>2.5?texture(tB,clamp(u,.002,.998)).rgb:texture(tA,vR.xy+clamp(u,.004,.996)*vR.zw).rgb;
  float t=vK.x,show=vK.y,line=0.; if(t>=0.){ vec2 c=(u-vec2(.5,.02))*vec2(asp,1.); float r=length(c)+(vn(vec3(c*2.3,uTime*.25+sd))-.5)*.42+(vn(vec3(c*7.,uTime*.4))-.5)*.09; float f=(t-1.1)*1.12-.1; float gone=smoothstep(.10,.95,t+(g.r-.5)*.5); show=mix(show*(1.-gone),1.,smoothstep(.05,-.05,r-f)*step(1.,t)); line=(exp(-abs(r-f)*70.)+.10*exp(-abs(r-f)*9.))*step(1.02,t)*smoothstep(2.9,1.9,t); sm=mix(sm,min(1.,sm*1.9+.12),smoothstep(0.,.7,t)*(1.-show)); }
  vec3 wn=normalize(N+(vX*(g2.r-.5)+vec3(0,1,0)*(g2.g-.5))*.035); vec3 R=reflect(-V,wn); R.y=abs(R.y); float F=.035+.965*pow(1.-max(dot(N,V),0.),5.); float sh=.8;
  vec3 dark=vec3(.010,.012,.015)+irr(N)*vec3(.050,.056,.062)*sm*(.6+.4*sh); vec3 pg=film(im*.965)*(uAwake.z>0.?mix(1.,mix(.40,1.,smoothstep(.02,.46,texture(tAwake,(vW.xz-uAwake.xy)*uAwake.zw).r)),smoothstep(34.,110.,dist)):1.); vec3 c=mix(dark,pg,clamp(show,0.,1.)*in_); c+=skyCol(R)*F*mix(.9,.22,show)*(.35+.65*sh); c+=uSunCol*sh*pow(max(dot(wn,normalize(V+uSunDir)),0.),260.)*.6*(1.-show*.8); c+=vec3(10.,3.0,.28)*line; c=mix(vec3(.012,.012,.014)+irr(N)*.03,c,in_); if(kind>1.5&&kind<2.5) c+=vec3(5.,2.1,.45)*smoothstep(.05,.012,ed)*.7; c=c*(1.+.20*vK.w)+vec3(1.,.70,.32)*vK.w*.55*smoothstep(.045,.0,ed);
  if(wall){ float rk=texture(tNoise,vec2(abs(u.x-.5)>.4999?u.y:u.x*asp,tw*.16)*1.7+sd).g; vec2 al=abs(u.x-.5)>.4999?vec2(0,1):vec2(1,0); float g5=dot(u,al)*4.,c5=clamp(floor(g5-.5),0.,2.),m5=smoothstep(0.,1.,g5-.5-c5); vec3 far=vec3(0); for(int i=0;i<10;i++){ float side=float(i&1),b=float(i>>1); vec2 p=al*(c5+side+.14+.18*b)/4.+(1.-al)*mix(u,vec2(.5),.06+.09*b); far+=(side>.5?m5:1.-m5)*.8*(kind>.5&&kind<1.5?texture(tS,vR.xy+clamp(p,.01,.99)*vR.zw).rgb:kind>2.5?texture(tB,p).rgb:texture(tA,vR.xy+clamp(p,.01,.99)*vR.zw).rgb); } vec3 st=vec3(.13,.148,.16)*(.45+1.1*rk); c=st*(irr(N)*(.75-.45*tw)+film(far*.25)*show*(.35+1.9*tw*tw)); } if(lip>0.) c=mix(c,vec3(.045,.053,.060)*(.55+.9*texture(tNoise,vU*vec2(asp,1.)*2.3+sd).r)*(irr(N)+uSunCol*.06),lip);
  o=vec4(haze(c,vW),dist); }`;

const SPARKV = /* glsl */`precision highp float; in vec2 position; in vec4 iP; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uCam; uniform vec4 uAt,uWind; uniform vec2 uGo; out vec2 v; out float vA; out vec3 vW;
void main(){ float t=uGo.x-iP.w*1.5,l=1.6+1.6*iP.z,k=t/l; vec3 p=uAt.xyz; float a=iP.x*6.283+k*2.2*(iP.y-.4); float s=uAt.w; p+=vec3(cos(a)*(.15+k*1.5*iP.y),.1+pow(max(k,0.),.75)*(1.8+3.8*iP.z),sin(a)*(.06+k*.55*iP.y)+.25*k)*s+uWind.xyz*uWind.w*k*k*1.6; vA=step(0.,t)*smoothstep(0.,.08,k)*smoothstep(1.,.35,k); float z=max(s*.020*(.5+iP.z),length(uCam-p)*.0011); vec3 f=normalize(uCam-p),x=normalize(vec3(f.z,0.,-f.x)),y=cross(f,x); v=position; vW=p+(x*position.x+y*position.y)*z; gl_Position=vA>0.?projectionMatrix*viewMatrix*vec4(vW,1.):vec4(2.,2.,2.,1.); }`;
const SPARKF = /* glsl */`precision highp float; in vec2 v; in float vA; in vec3 vW; out vec4 o; void main(){ float r=dot(v,v); o=vec4(vec3(7.,3.,.7)*exp(-r*3.5)*vA*step(r,1.),0.); }`;

const at = (f) => new URL(f, import.meta.url).href;
const picture = async (f, repeat) => { const b = await (await fetch(at(f))).arrayBuffer(), im = await createImageBitmap(new Blob([b], { type: 'image/avif' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
/** Everything one distance needs. 'far' is 0.08 MB and enough for the first view; 'lo' (0.4 MB) and 'hi' (3.1 MB) can follow, in any order. */
export const carving = async (k) => { const [bin, meta, ...tex] = await Promise.all([fetch(at(`altar-${k}.bin`)).then((r) => r.arrayBuffer()), fetch(at('altar.json')).then((r) => r.json()), ...['n', 'a', 'c'].map((c) => picture(`altar-${k}-${c}.avif`))]); return { bin, meta: meta[k], tex }; };

const NI = 24; // numbers for each stone standing somewhere
soon(0, STONEV, HGTF, { side: THREE.DoubleSide }); soon(1, STONEV, STONEF(PALS.length, true)); soon(1, FACEV, FACEF, { side: THREE.DoubleSide }); soon(3, STONEV, DEPTHF, { side: THREE.DoubleSide });
export class Altars {
  /** map: from layout, with isle.court. prev: { atlas, big }. tiles: a picture sheet for the young ones. far, lo: from carving(), either will do. cell(isle): where its picture lies on prev.atlas */
  constructor(scene, terra, prev, tn, rock, { far, lo, tiles, tints, cell }) {
    this.scene = scene; this.terra = terra; this.L = []; this.lod = {}; this.gifts = []; this.time = 0; const isles = terra.map.isles; this.base = { ...terra.u, tRock: { value: rock }, tNoise: { value: tn } };
    isles.forEach((I, k) => { const few = I.court.few ?? I.size <= FEW, P = few ? PATH.young : PATH.great, F = few ? TILE : FACE, c = I.court, w = I.stone || stoneOf(I.size), s = w / F.w, x = c.x, z = c.z - (few ? 0 : 0.45 * s), a = clamp(-(x - terra.map.world.x) * .010, -.22, .22), y = this.seat(c, w / 4), at3 = (p) => this.at({ x, y, z, a, s }, p), f = at3([0, F.y, F.z]), id = I.id ?? I.project, seed = seedOf(id);
      const e = { I, id, k: 0, few, P, seed, own: 1 + Math.floor(seed * 97) % 4, a, tilt: LEAN, w, h: F.h * s, x: f.x, y: f.y, z: f.z, base: { x, y, z, a, s }, t: -1, show: 1, fresh: 0, big: 0, tint: tints?.[id] || I.tint || [.034, .095, .19], top: at3([0, P.top, 0]).y, cell: cell?.(I) || [(k % 4) / 4, (3 - ((k >> 2) & 3)) / 4, .25, .25], young: [] };
      I.cells.filter((c) => c.stone).forEach((c, i) => { const q = c.stone, k = q.w / TILE.w, b = { x: q.x, y: c.y - .03, z: q.z, a: q.a, s: k }, m = this.at(b, [0, TILE.y, TILE.z]); e.young.push({ i, g: c.g, cellAt: c, base: b, x: m.x, y: m.y, z: m.z, a: b.a, tilt: LEAN, w: q.w, h: TILE.h * k, top: b.y + PATH.young.top * k, show: 0, cell: null, look: 1 + Math.floor(seed * 97 + i) % 4 }); });
      this.L.push(e); I.stage = e; });
    if (far) this.add('far', far); if (lo) this.add('lo', lo); this.faces(prev, tiles); this.sparks(); this.split(null);
    // whoever makes them calls terra.field() next: the ground then knows about it, where to walk, where light is kept out
  }
  at(b, [x, y, z]) { const c = Math.cos(b.a), s = Math.sin(b.a); return new V3(b.x + (x * c + z * s) * b.s, b.y + y * b.s, b.z + (-x * s + z * c) * b.s); }
  seat(c, s) { const H = []; for (let r = 0; r < s * 4 * .8; r += .45) for (let a = 0; a < 6.28; a += .5) H.push(this.terra.height(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r)); H.sort((a, b) => a - b); return H[H.length * .86 | 0]; }
  add(k, { bin, meta, tex }) { const u = (y) => ({ ...this.base, tNor: { value: tex[0] }, tInk: { value: tex[1] }, tMat: { value: tex[2] }, uYoung: { value: y } }), n = this.L.length;
    const geo = (names) => { let nv = 0, ni = 0; for (const p of names) { nv += meta[p].nv; ni += meta[p].ni; } const P = new Int16Array(nv * 4), U = new Uint16Array(nv * 2), X = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let v0 = 0, i0 = 0; names.forEach((p, j) => { const m = meta[p], a = new Int16Array(bin, m.o, m.nv * 6), b = new Uint16Array(bin, m.o, m.nv * 6), ix = new Uint16Array(bin, m.o + m.nv * 12, m.ni); for (let i = 0; i < m.nv; i++) { P.set([a[i * 6], a[i * 6 + 1], a[i * 6 + 2], Math.sign(a[i * 6 + 3]) * (j ? 12000 : 32767)], (v0 + i) * 4); U.set([b[i * 6 + 4], b[i * 6 + 5]], (v0 + i) * 2); } for (let i = 0; i < m.ni; i++) X[i0 + i] = ix[i] + v0; v0 += m.nv; i0 += m.ni; });
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 4)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setIndex(new THREE.BufferAttribute(X, 1)); return [g, new THREE.Vector2(meta[names[0]].s, meta[names[1] || names[0]].s)]; };
    const mesh = ([g, S], y, cap, cells) => { if (cells) g.setIndex(coarse(g, cells)); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * NI), NI); ib.setUsage(THREE.DynamicDrawUsage); ['iT', 'iS', 'iW', 'iA', 'iB', 'iC'].forEach((q, i) => g.setAttribute(q, new THREE.InterleavedBufferAttribute(ib, 4, i * 4))); g.instanceCount = 0; const uu = { ...u(y), uS: { value: S } }, o = new THREE.Mesh(g, raw(STONEV, STONEF(this.terra.u.uPal.value.length, k === 'far'), uu)); o.frustumCulled = false; o.userData = { lit: o.material, depth: raw(STONEV, DEPTHF, uu, { side: THREE.DoubleSide }), hgt: raw(STONEV, HGTF, uu, { side: THREE.DoubleSide }), still: 1 }; this.scene.add(o); return { o, ib, n: 0 }; };
    this.lod[k] = { main: mesh(geo(['altar', 'court']), 0, n), young: mesh(geo(['small']), 1, n + this.L.reduce((q, e) => q + e.young.length, 0)) };
    if (k === 'far') this.lod.speck = { main: mesh(geo(['altar', 'court']), 0, n, 18), young: mesh(geo(['small']), 1, n + this.L.reduce((q, e) => q + e.young.length, 0), 11) }; }
  /** what the finer carvings are drawn with, on the far one's shape, so that it can be made ready before they are here */
  near() { const L = [this.lod.far, this.lod.speck].flatMap((l) => [l.main.o, l.young.o]).sort((a, b) => b.geometry.instanceCount - a.geometry.instanceCount), q = L[0], o = new THREE.Mesh(q.geometry, raw(STONEV, STONEF(this.terra.u.uPal.value.length, false), q.material.uniforms)); o.frustumCulled = false; o.userData = { lit: o.material, depth: q.userData.depth }; return o; }
  /** hand over a finer carving once the first view stands */
  detail(c, k = 'hi') { if (this.lod[k]) return; this.add(k, c); this.split(this.eye || null); }
  put(T, b, e, i, y) { const c = e.I.court, g = GROUNDS[c.ground], few = e.few ? 1 : 0; T.ib.array.set([b.x, b.y, b.z, b.a, b.s, e.I.ci, (e.seed * 37 + i * .21) % 1, .62, e.t < 0 ? -1 : e.t, e.fresh * (y && !few ? .55 : 1), i, few, ...g.a, 0, ...g.b, 0, ...e.tint, 0], T.n++ * NI); }
  /** which carving each one gets, by how tall it stands in the picture: a sixth of the glass and more is the fine one, a few rows of pixels the far one */
  split(eye) { this.eye = eye; const { hi, lo, far, speck } = this.lod, all = [speck, far, lo, hi].filter(Boolean), px = U.uPix.value; for (const l of all) l.main.n = l.young.n = 0;
    const pick = (b, top, e) => { const tall = eye ? top / px / Math.max(.1, Math.hypot(eye.x - b.x, eye.y - b.y - top * .4, eye.z - b.z)) : 0, l = tall > (e.at === 2 ? 310 : 350) ? hi || lo || far : tall > (e.at ? 100 : 115) ? lo || far || hi : (eye && tall < 22 && speck) || far || lo || hi; e.at = l === hi ? 2 : l === lo ? 1 : 0; return l; };
    for (const e of this.L) { const l = pick(e.base, e.P.top * e.base.s, e); if (e.few) this.put(l.young, e.base, e, e.own, 1); else this.put(l.main, e.base, e, 0, 0); for (const q of e.young) this.put(pick(q.base, PATH.young.top * q.base.s, q).young, q.base, e, q.look, 1); }
    for (const l of all) for (const T of [l.main, l.young]) { T.o.geometry.instanceCount = T.n; T.o.visible = T.n > 0; T.ib.needsUpdate = true; } }
  faces(prev, tiles) { const n = this.L.reduce((q, e) => q + 1 + e.young.length, 0) + 4, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, .5, -.5, .5, .5, -.5, .5]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const ib = this.fb = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 16), 16); ib.setUsage(THREE.DynamicDrawUsage); ['iO', 'iF', 'iR', 'iK'].forEach((q, i) => g.setAttribute(q, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)));
    this.fu = { ...this.base, tA: { value: prev.atlas.texture }, tB: { value: prev.big.texture }, tS: { value: tiles || prev.atlas.texture } }; const o = this.fo = new THREE.Mesh(g, raw(FACEV, FACEF, this.fu, { side: THREE.DoubleSide })); o.frustumCulled = false; o.userData = { lit: o.material, noShadow: 1 }; this.scene.add(o); this.show(); }
  show() { const F = this.fb.array; let n = 0; const put = (f, kind, cell, t, show, seed, tilt = f.tilt) => F.set([f.x, f.y, f.z, f.a, f.w, f.h, tilt, kind, ...cell, t, show, seed, f.hot || 0], n++ * 16); for (const e of this.L) { put(e, e.big ? 3 : 0, e.cell, e.t, e.show, e.seed * 9); for (const q of e.young) put(q, 1, q.cell || [q.i / 4, 1 - ((this.L.indexOf(e) % 4) + 1) / 4, .25, .25], -1, q.show, e.seed * 9 + q.i * .31); } for (const g of this.gifts) if (g.now) put(g.now, 2, g.e.cell, -1, 1, .4, g.now.tilt); this.fo.geometry.instanceCount = n; this.fb.needsUpdate = true; }
  sparks() { const g = new THREE.InstancedBufferGeometry(), n = 90, P = new Float32Array(n * 4); for (let i = 0; i < P.length; i++) P[i] = (Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 * .5 + .5; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.instanceCount = n; this.su = { uAt: { value: new THREE.Vector4() }, uGo: { value: new THREE.Vector2(99, 0) } }; const o = this.so = new THREE.Mesh(g, raw(SPARKV, SPARKF, { ...this.base, ...this.su }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); o.frustumCulled = false; o.visible = false; o.userData = { lit: o.material, noShadow: 1, ord: 8 }; this.scene.add(o); }

  // ---------- what others call
  get(id) { return this.L.find((e) => e.id === id); }
  /** which island shows the sharp, live picture */
  big(id) { for (const e of this.L) e.big = e.id === id ? 1 : 0; this.show(); }
  /** finished work arrives. swap() is called while the stone is dark: change its picture there */
  wake(id, swap) { const e = this.get(id); if (!e) return; e.t = 0; e.swap = swap; e.last = this.time; const h = this.at(e.base, e.P.hearth); this.su.uAt.value.set(h.x, h.y, h.z, e.base.s * e.P.fire); this.su.uGo.value.x = 0; this.so.visible = true; }
  /** the same, but first the piece itself glides from where it was made, over the paving and up the steps */
  bring(id, from, swap) { const e = this.get(id); if (e) this.gifts.push({ e, from: new V3(from.x, from.y, from.z), t: 0, swap }); }
  /** someone has looked: the eyes go out */
  seen(id) { const e = this.get(id); if (e) e.calm = 1; }
  /** the two fires, for whoever draws the flames */
  fires(f) { for (const e of this.L) if (!e.few && (e.show || e.t >= 0)) for (const p of FIRES) { const q = this.at(e.base, p); f(q.x, q.y, q.z, e.base.s * (.62 + (e.t >= 0 ? .5 * Math.sin(clamp(e.t / WAKE) * Math.PI) : 0)), e.seed * 9 + p[0]); } }
  /** origin and direction in, what was touched out: { e } for the great stone, { e, i } for a young one */
  hit(o, d) { let best = null, bt = 1e9; const n = new V3(), c = new V3(), X = new V3(), Y = new V3(); for (const e of this.L) for (const f of [e, ...e.young]) { const s = Math.sin(f.a), k = Math.cos(f.a), a = Math.sin(f.tilt), b = Math.cos(f.tilt); X.set(k, 0, -s); Y.set(-s * a, b, -k * a); n.crossVectors(X, Y); c.set(f.x, f.y, f.z).sub(o); const t = c.dot(n) / d.dot(n); if (!(t > 0 && t < bt)) continue; c.addScaledVector(d, -t).negate(); if (Math.abs(c.dot(X)) < f.w * .52 && Math.abs(c.dot(Y)) < f.h * .56) { bt = t; best = f === e ? { e } : { e, i: f.i, f }; } } return best; }
  /** the four corners of a face in the world, from top left, clockwise */
  corners(f) { const s = Math.sin(f.a), k = Math.cos(f.a), a = Math.sin(f.tilt), b = Math.cos(f.tilt), X = new V3(k, 0, -s), Y = new V3(-s * a, b, -k * a); return [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]].map(([u, v]) => new V3(f.x, f.y, f.z).addScaledVector(X, u * f.w).addScaledVector(Y, v * f.h)); }
  step(dt, eye) { this.time += dt; let move = false; for (const e of this.L) { if (e.t >= 0) { move = true; const b = e.t; e.t += dt; if (b < 1.05 && e.t >= 1.05) { e.show = 1; e.swap?.(); e.swap = null; } if (e.t > 1.5) { e.fresh = Math.max(e.fresh, clamp((e.t - 1.5) / 1.2)); e.calm = 0; } if (e.t > WAKE + 1.3) e.t = -1; } else if (e.calm && e.fresh > 0) { e.fresh = Math.max(0, e.fresh - dt * .5); move = true; } }
    for (const e of this.L) for (const f of [e, ...e.young]) { const to = f === this.lit ? 1 : 0, was = f.hot || 0; if (was !== to) { f.hot = Math.abs(to - was) < .01 ? to : was + (to - was) * Math.min(1, dt * 9); move = true; } } // pointed at
    for (const g of this.gifts) { move = true; g.t += dt; this.carry(g); } this.gifts = this.gifts.filter((g) => !g.done); if (this.so.visible) { this.su.uGo.value.x += dt; if (this.su.uGo.value.x > 5) this.so.visible = false; }
    if (move) this.show(); if (eye && (move || !this.eye || eye.distanceTo(this.eyeAt || eye) > .5 || !this.eyeAt)) { (this.eyeAt ||= new V3()).copy(eye); this.split(eye); } }
  carry(g) { const e = g.e, b = e.base, P = e.P, foot = this.at(b, P.foot), lip = this.at(b, P.lip), h = this.at(b, P.hearth), far = g.from.distanceTo(foot), T1 = clamp(far / 7, .8, 2.6), T2 = 1.1, T3 = .55, t = g.t, p = new V3(), w = P.w * b.s; let k = 1, tilt = .25; if (t < T1) { const q = ease(t / T1); p.lerpVectors(g.from, foot, q); const gy = this.terra.height(p.x, p.z) + .58 * w; p.y = Math.max(gy, g.from.y * (1 - q) + foot.y * q) + .5 * w * Math.sin(q * Math.PI); k = ease(clamp(t / .5)); } else if (t < T1 + T2) { const q = ease((t - T1) / T2); p.lerpVectors(foot, lip, q); tilt = .25 + q * .5; } else { const q = clamp((t - T1 - T2) / T3), r = q * q * (3 - 2 * q); p.lerpVectors(lip, h, r); tilt = .75 + r * .75; k = 1 - r * .55; if (q > .55 && !g.lit) { g.lit = 1; this.wake(e.id, g.swap); } if (q >= 1) { g.done = 1; g.now = null; return; } } g.now = { x: p.x, y: p.y, z: p.z, a: b.a, w: w * k, h: w * k * 9 / 16, tilt }; }
}
