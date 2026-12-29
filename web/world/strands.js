// Real strands: hair, straw, cord, ribbon, bark, leaf. Every one is a curve with a root, a weight and a colour of its own.
import * as THREE from 'three';
import { U, pickU, LIGHT, NOISE, DEFORM, sinks } from './gl.js';
export const T = { hair: 0, straw: 1, cord: 2, moss: 3, ribbon: 4, bark: 5, leaf: 6, reed: 7 };

const VERT = (flat, depth) => /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
in vec2 position; in vec4 a0,a1,a2,a3,aN,aC,aD; in float aI;
uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uCam,uSunDir; uniform float uTime,uPix,uFat; uniform vec4 uPath; uniform float uLawn;
${DEFORM}${NOISE}
out vec3 vW,vT,vN,vC; out vec4 vP; flat out vec4 vK;
vec3 bz(vec3 a,vec3 b,vec3 c,vec3 d,float t){ float u=1.-t; return a*u*u*u+b*3.*u*u*t+c*3.*u*t*t+d*t*t*t; }
float stf(float ty){ return (ty==5.||ty==3.)?9.:0.; }
void main(){
  int ci=int(aI+.5); float bone=step(.5,fract(a2.w)*1.0+.0001)*1.; float ty=floor(a2.w); float seed=a1.w,t=position.y,x=position.x; vec4 s1=ST(1),s5=ST(5),s9=ST(9);
  float rig=step(1.5,a3.w); vec3 A=a0.xyz,B=a1.xyz,C=a2.xyz,D=a3.xyz; float len=length(D-A)+.0001;
  // hired: lies in a heap first, then every strand finds its place, low ones first
  float r1=h11(seed*917.3),r2=h11(seed*331.7+2.),r3=h11(seed*71.9+5.);
  if(s5.y<.999&&bone<.5){ float k=smoothstep(0.,1.,clamp((s5.y*1.7-(A.y/s1.x)*.45-r1*.25),0.,1.)); float an=r2*6.283,rr=sqrt(r3)*(.16+s1.x*.34); vec3 g=vec3(cos(an)*rr,.02+max(0.,1.-rr/(.18+s1.x*.36))*s1.x*.52*sqrt(r1),sin(an)*rr); float bn=r1*6.283; vec3 q=vec3(cos(bn),.10*(r2-.3),sin(bn))*len; A=mix(g-q*.5,A,k); B=mix(g-q*.17+vec3(0,.05*len,0),B,k); C=mix(g+q*.17+vec3(0,.05*len,0),C,k); D=mix(g+q*.5,D,k); }
  vec3 nl=normalize(aN.xyz);
  float e=.012; vec3 p,q; mat3x4 H=mat3x4(ST(6),ST(7),ST(8)); vec3 N;
  p=bz(A,B,C,D,t); q=bz(A,B,C,D,t<.5?t+e:t-e);
  float wv=ty<.5?1.:ty==2.?.25:0.; vec3 w1=vec3(sin(t*11.+seed*60.),sin(t*7.+seed*91.)*.4,cos(t*9.+seed*37.))*.018*wv*len*smoothstep(0.,.5,t); p+=w1; q+=w1;
  if(bone>.5){ float hg=.8*smoothstep(0.,.5,t)*(1.-smoothstep(1.,4.,stf(ty))); vec3 a0w=vec4(A,1.)*H; vec3 rp=vec4(p,1.)*H,rq=vec4(q,1.)*H; p=mix(rp,a0w+bodyDir(p-A,ci),hg); q=mix(rq,a0w+bodyDir(q-A,ci),hg); N=nl*mat3(H[0].xyz,H[1].xyz,H[2].xyz); if(s5.y<.999){ float k=smoothstep(0.,1.,clamp(s5.y*2.1-.95-r1*.35,0.,1.)); float an=r2*6.283,rr=sqrt(r3)*(.14+s1.x*.30),bn=r1*6.283; vec3 g=vec3(cos(an)*rr,.03+max(0.,1.-rr/(.16+s1.x*.33))*s1.x*.54*sqrt(r1),sin(an)*rr)+ST(0).xyz,qd=vec3(cos(bn),.06,sin(bn))*len; p=mix(g+qd*(t-.5),p,k); q=mix(g+qd*((t<.5?t+e:t-e)-.5),q,k); } }
  else { float pf=ST(3).w,fl=ST(4).w; pf*=(1.-rig)*(ty==2.?.35:1.); fl*=1.-rig; vec3 o=nl*vec3(1.,.15,1.)*len*(pf*(.30+.35*r1)*pow(t,1.2)-fl*.14*t); vec3 o2=vec3(0,-fl*.12*len*t,0); p=bodyDef(p+o+o2,ci); q=bodyDef(q+o+o2,ci); N=bodyDir(nl,ci); }
  p.y=max(p.y,ST(0).y+.006+r1*.02);
  if(uPath.w>0.&&abs(float(ci)-uLawn)<.5){ vec2 g=A.xz-uPath.xy,f=vec2(sin(uPath.z),cos(uPath.z)); float u=dot(g,f),w=abs(g.x*f.y-g.y*f.x); float k=smoothstep(uPath.w+.30,uPath.w,w)*smoothstep(-.35,-.05,u)*smoothstep(3.4,1.4,u)*.86*min(1.,uPath.w*4.); p.y-=(p.y-A.y)*k; q.y-=(q.y-A.y)*k; }
  // the coat arrives after the body does: two lags, blended by each strand's own weight
  float stiff=ty<.5?1.:ty==1.?.42:ty==2.?.8:ty==3.?.35:ty==4.?1.15:ty==5.?.12:.4; stiff*=1.-rig; vec3 lag=mix(ST(3).xyz,ST(4).xyz,r1*.7)*stiff; float tt=pow(t,1.55);
  float gu=(vn(vec3(p.xz*.55-uWind.xz*uTime*.75,uTime*.11))-.33)*1.6; vec3 wd=uWind.xyz*uWind.w*(gu+.28*sin(uTime*(2.1+r2*1.7)+seed*50.+p.y*2.)*(.3+gu))*stiff*s9.z*min(1.,.42/len);
  vec3 mv=(lag+wd*(bone>.5?.20:.38)*len)*tt; mv.y-=dot(mv,mv)*.5/max(len,.1); p+=mv; q+=mv*(t<.5?1.+1.55*e/max(t,.04):1.-1.55*e/t);
  // fired: the wind takes it apart from the top
  float hide=0.; if(s5.x>0.){ float rel=(1.-clamp(A.y/s1.x,0.,1.))*.45+r2*.22; float ta=max(0.,s5.x-rel*2.4); if(ta>0.){ float f=ta*ta; vec3 go=normalize(vec3(uWind.x,.0,uWind.z)); vec3 c0=bodyDef(mix(A,D,.5),ci); float an=ta*(3.+4.*r1); vec3 ax=normalize(vec3(r1-.5,r2-.5,r3-.5)+.01); 
      vec3 dp=p-c0,dq=q-c0; float ca=cos(an),sa=sin(an); dp=dp*ca+cross(ax,dp)*sa+ax*dot(ax,dp)*(1.-ca); dq=dq*ca+cross(ax,dq)*sa+ax*dot(ax,dq)*(1.-ca); vec3 fly=go*f*(1.1+r1*1.6)+vec3(0,f*(.35+r3*.5)*exp(-ta*.35)+sin(ta*3.+r2*9.)*.10*ta,0)+cross(go,vec3(0,1,0))*(r3-.5)*f*1.1; p=c0+dp+fly; q=c0+dq+fly; hide=smoothstep(2.2,3.6,ta+r1*.6); } }
  vec3 tn=normalize((t<.5?q-p:p-q)+1e-6); float w=a0.w*uFat*s9.y*(1.-hide);
  float pr=ty<.5?mix(.75,.12,t*t)*(1.-.2*t):ty==1.?(t>.985?.55:1.-.25*t):ty==2.?1.+.25*smoothstep(.93,1.,t):ty==3.?mix(1.,.2,t):ty==6.||ty==7.?sin(3.1416*pow(clamp(t*.96+.03,0.,1.),ty==6.?.62:.45))*.98+.02:1.; w*=pr;
${depth ? `  vec3 vd=uSunDir;` : `  vec3 vd=normalize(uCam-p);`}
${flat ? /* glsl */`  vec3 nn=normalize(N-tn*dot(N,tn)); float tw=aN.w*3.1416*t+(ty==4.?sin(t*5.+seed*40.+uTime*.6)*.22*t:0.); vec3 sd=cross(tn,nn); sd=sd*cos(tw)+nn*sin(tw); vec3 fn=normalize(cross(sd,tn)); if(dot(fn,nn)<0.&&abs(tw)<1.5) fn=-fn; float cup=ty==5.?.42:ty==4.?.12:.30; p+=sd*x*w-fn*x*x*w*cup*(ty==5.?1.+1.2*t:1.); N=normalize(fn+sd*x*cup*1.4); ${depth ? 'p+=normalize(cross(tn,vd)+1e-5)*x*uPix*.6;' : ''}`
: /* glsl */`  vec3 sd=normalize(cross(tn,vd)+1e-5); float px=length(uCam-p)*uPix; ${depth ? 'w=max(w,uPix);' : 'w=max(w,px*.62);'} p+=sd*x*w; `}
  vW=p; vT=tn; vN=N; vC=mix(aC.rgb,aD.rgb,smoothstep(.05,.95,t)); vP=vec4(x,t,a3.w-rig,p.y-ST(0).y); vK=vec4(ty,seed,aC.a,aD.a);
  float grow=ST(5).z; if(grow>.001){ float m=vn(p*4.1+seed*.6)+vn(p*13.)*.4; float up=clamp(nl.y*.6+A.y/s1.x*.55+.25,0.,1.); vC=mix(vC,mix(vec3(.22,.28,.12),vec3(.40,.46,.20),r2)*(.6+.6*t),smoothstep(.06,-.10,m*.72-grow*up)*.92); }
  { float lit=ST(5).w; vC=mix(vec3(dot(vC,vec3(.33,.45,.22)))*vec3(.70,.72,.76),vC,mix(.42,1.,lit)); }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(hide>.995||s9.w>.5) gl_Position=vec4(2.,2.,2.,1.);
}`;
const FRAG = (flat) => /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
in vec3 vW,vT,vN,vC; in vec4 vP; flat in vec4 vK; out vec4 o; ${LIGHT}${NOISE}
uniform sampler2D tWood;
void main(){
  float x=vP.x,t=vP.y,ty=vK.x,seed=vK.y; vec3 V=normalize(uCam-vW),Tn=normalize(vT),L=uSunDir,Nc=normalize(vN); vec3 alb=vC*vC*1.0; float ao=vP.z; vec3 sd=normalize(cross(Tn,V)); vec3 N;
  float gl=.35,tr=.5;
${flat ? /* glsl */`  N=Nc; if(dot(N,V)<0.) N=-N; vec3 Fw=N;
  float u=x*.5+.5;
  if(ty==4.){ float th=sin(u*150.)*sin(t*900.*vK.w); float fr=smoothstep(.0,.06,min(u,1.-u)); alb*=.86+.16*th*smoothstep(9.,2.,length(uCam-vW)); alb*=mix(.72,1.,fr); alb*=.82+.3*vn(vec3(t*9.,seed*70.,u*2.)); float edge=1.-t+ (h11(floor(u*24.)+seed*99.)-.5)*.05; if(edge<.018) discard; tr=.75; gl=.25; }
  if(ty==5.){ vec2 q=vec2(u*1.5+seed*31.,t*1.2+seed*17.); float bl=smoothstep(.60,.74,vn(vec3(q.x*1.1,q.y*5.,seed*9.))*.8+vn(vec3(q.x*6.,q.y*30.,1.))*.25); float row=floor(q.y*17.); float dash=smoothstep(34.,10.,length(uCam-vW))*smoothstep(.66,.70,vn(vec3(q.x*3.2+row*1.7,row*3.7,seed*3.)))*smoothstep(.30,.16,abs(fract(q.y*17.)-.5)); vec3 pk=vec3(.52,.27,.15); alb=mix(alb,pk*.8,smoothstep(.45,.8,vn(vec3(q*vec2(2.,3.),5.)))*.55); alb=mix(alb,vec3(.018,.014,.012),clamp((bl*.9*step(.45,vK.z)+dash*.85)*mix(.30,1.,smoothstep(15.,6.,length(uCam-vW))),0.,.95)); float ed=min(min(u,1.-u)*3.,(1.-t)*3.)+ (vn(vec3(q*9.,2.))-.5)*.10; if(ed<.02) discard; alb=mix(pk*1.05,alb,smoothstep(.03,.12,ed)); if(!gl_FrontFacing&&dot(Nc,V)<0.) alb=pk*.55; tr=.10; gl=.4; vec2 g=vec2(vn(vec3(q*vec2(9.,30.),1.))-.5,vn(vec3(q*vec2(9.,30.),4.))-.5); N=normalize(N+(Tn*g.y+cross(N,Tn)*g.x)*.5); }
  if(ty==6.||ty==7.){ float rib=smoothstep(.12,.0,abs(x)); alb*=1.-.28*rib; N=normalize(N+cross(N,Tn)*sign(x)*(ty==7.?.55:.35)); alb*=.85+.3*vn(vec3(x*3.+(ty==7.?0.:t*4.),t*(ty==7.?5.:22.),seed*40.)); tr=.8; gl=.5; }`
: /* glsl */`  N=normalize(V*sqrt(max(0.,1.-x*x*.96))+sd*x); 
  if(ty==1.){ alb*=.82+.36*vn(vec3(x*2.,t*26.,seed*80.)); float nd=smoothstep(.02,.0,abs(fract(t*1.7+seed*7.)-.5)); alb*=1.-.45*nd; alb*=mix(.55,1.06,sqrt(max(0.,1.-x*x))); gl=.9; tr=.65; }
  if(ty==2.){ float a=x*1.25+t*vK.z*400.; float st=.5+.5*sin(a*3.1416); alb*=mix(.42,1.12,st)*(.85+.3*vn(vec3(x*5.,t*90.,seed*20.))); N=normalize(N+Tn*cos(a*3.1416)*.55); gl=.12; tr=.28; alb*=mix(.22,1.12,sqrt(max(0.,1.-x*x))); }
  if(ty==0.) { gl=.8; tr=.8; }  if(ty==3.){ gl=.1; tr=.9; }`}
  float under=smoothstep(.0,.42,t); float a0=ao*mix(ty==3.?.30:.38,1.,under); a0*=mix(.55,1.,smoothstep(-.02,.30,vP.w));
  float sh=shBodies(vW+Nc*.012,.018,${flat ? '34.' : '26.'}); if(sh>.01) sh*=shLand(vW+Nc*.03,.06);
  float nl=dot(N,L),nc=dot(Nc,L); vec3 S=uSunCol*sh; vec3 c;
  vec3 am=irr(normalize(Nc*.8+N*.45))*pow(vec3(a0),1./(1.+alb*1.6))*1.0;
  vec3 H=normalize(L+V); float back=max(dot(-V,L),0.);
${flat ? /* glsl */`  float d=max(nl,0.); c=alb*(S*(d+.0)+am)+alb*sqrt(alb+.002)*S*max(-nl,0.)*tr*1.2; float sp=pow(max(dot(N,H),0.),ty==5.?26.:38.)*gl*.22; c+=S*sp*step(0.,nl); c+=irr(reflect(-V,N))*.05*gl*pow(1.-clamp(dot(N,V),0.,1.),3.)*a0*3.;`
: /* glsl */`  float sTL=sqrt(max(0.,1.-pow(dot(Tn,L),2.))),sTV=sqrt(max(0.,1.-pow(dot(Tn,V),2.))); float d=mix(clamp((nc+.30)/1.3,0.,1.),clamp((nl+.45)/1.45,0.,1.),.45)*sTL;
  c=alb*(S*d*1.12+am); float ct=dot(Tn,L)*dot(Tn,V); float r1=pow(max(0.,sTL*sTV-dot(Tn,L-0.)*dot(Tn,V)),1.); vec3 Ts=normalize(Tn+Nc*(.10+.1*seed)); float s1=pow(sqrt(max(0.,1.-pow(dot(Ts,H),2.))),90.),s2=pow(sqrt(max(0.,1.-pow(dot(normalize(Tn-Nc*.16),H),2.))),16.);
  float f=smoothstep(-.25,.5,nc+.15); c+=S*(s1*.085*gl+s2*alb*.55*gl)*f; c+=S*sqrt(alb)*alb*tr*(pow(back,3.)*1.9+.10)*(1.-abs(x)*.4)*(ty==1.?.7:1.);`}
  float on=stage(vW.xz); if(on>0.) c+=uSunCol*sqrt(alb+.004)*pow(1.-clamp(dot(Nc,V),0.,1.),3.)*max(dot(Nc,L)+.25,0.)*.16*on*min(1.,sh+.3);
  c=haze(c,vW); o=vec4(c,length(vW-uCam));
}`;
const DFRAG = `precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
function strip(cols, segs) { const p = [], ix = []; for (let j = 0; j <= segs; j++) for (let i = 0; i < cols; i++) p.push(i / (cols - 1) * 2 - 1, j / segs); for (let j = 0; j < segs; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i; ix.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); } return { p: new THREE.BufferAttribute(new Float32Array(p), 2), i: new THREE.BufferAttribute(new Uint16Array(ix), 1) }; }
export const PATH = { value: new THREE.Vector4() }; // grass that lies down before a stone: x, z, towards whom, half its width
export const LAWN = { value: -1 }; // the row of whatever grows
const mk = (flat, depth) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: depth ? VERT(flat, depth) : sinks(VERT(flat, depth)), fragmentShader: depth ? DFRAG : FRAG(flat), side: THREE.DoubleSide, uniforms: pickU({ uFat: { value: 1 }, uPath: PATH, uLawn: LAWN, ...(depth ? { uPix: { value: 0.006 } } : {}) }) });
let M = null; export const strandMats = () => (M ||= { hair: mk(false, false), flat: mk(true, false), hairD: mk(false, true), flatD: mk(true, true) });
let G = null; const strips = () => (G ||= { hair: strip(2, 6), flat: strip(3, 8) });

// A coat of a few broad plates has no hair to spare: leave some out and there is a hole. They go last
const flat = (kind, n) => kind === 'flat' && n < 400;
export const share = (o, lod) => Math.ceil(o.userData.n * (o.userData.few ? Math.min(1, lod * 2) : lod));

export class Strands { // a growing list, then two meshes
  constructor() { this.h = []; this.f = []; }
  // cp: 12 numbers, n: coat normal, c/d: root and tip colour (sqrt-linear 0..1)
  add(type, cp, width, seed, ao, n, c, d, bone = 0, twist = 0, k1 = 0.25, k2 = 0.25) { (type >= 4 ? this.f : this.h).push([type, cp, width, seed, ao, n, c, d, bone, twist, k1, k2]); }
  static mesh(list, kind, index, rnd) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } // any prefix is a fair sample: that is the level of detail
    const n = list.length, a = new Float32Array(n * 16), b = new Uint8Array(n * 8), m = new Int8Array(n * 4), q = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    list.forEach(([ty, p, w, s, ao, nn, c, d, bone, tw, k1, k2], i) => { const o = i * 16; a.set([p[0], p[1], p[2], w, p[3], p[4], p[5], s, p[6], p[7], p[8], ty + (bone ? 0.75 : 0.25), p[9], p[10], p[11], ao], o); b.set([q(c[0]), q(c[1]), q(c[2]), q(k1), q(d[0]), q(d[1]), q(d[2]), q(k2)], i * 8); const l = Math.hypot(...nn) || 1; m.set([nn[0] / l * 127, nn[1] / l * 127, nn[2] / l * 127, Math.max(-127, Math.min(127, tw * 127))].map(Math.round), i * 4); });
    const g = new THREE.InstancedBufferGeometry(), S = strips()[kind]; g.setAttribute('position', S.p); g.setIndex(S.i); const ia = new THREE.InstancedInterleavedBuffer(a, 16); [0, 4, 8, 12].forEach((o, k) => g.setAttribute('a' + k, new THREE.InterleavedBufferAttribute(ia, 4, o)));
    const ib = new THREE.InstancedInterleavedBuffer(b, 8); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(ib, 4, 0, true)); g.setAttribute('aD', new THREE.InterleavedBufferAttribute(ib, 4, 4, true)); g.setAttribute('aN', new THREE.InstancedBufferAttribute(m, 4, true)); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([index]), 1, false, 1e6));
    g.instanceCount = n; g._maxInstanceCount = n; const mat = strandMats(), o = new THREE.Mesh(g, mat[kind]); o.frustumCulled = false; o.userData = { lit: mat[kind], depth: mat[kind + 'D'], n, kind, few: flat(kind, n) }; return o;
  }
  meshes(index, rnd) { const r = []; if (this.h.length) r.push(Strands.mesh(this.h, 'hair', index, rnd)); if (this.f.length) r.push(Strands.mesh(this.f, 'flat', index, rnd)); return r; }
}

// the dark of the body under the coat, so no one is hollow
const HV = (d) => `precision highp float; precision highp int; precision highp sampler2D; in vec4 position; in vec3 normal,color; in float aI; uniform mat4 viewMatrix,projectionMatrix; ${DEFORM} out vec3 vW,vN,vC; void main(){ int ci=int(aI+.5); vec4 s5=ST(5); vec3 p=position.xyz; float k=smoothstep(.15,.95,s5.y)*(1.-smoothstep(.0,1.5,s5.x)); vec3 w,n; if(position.w>.5){ mat3x4 H=mat3x4(ST(6),ST(7),ST(8)); w=vec4(p*(1.-smoothstep(.2,1.1,s5.x))*smoothstep(.55,.95,s5.y),1.)*H; n=normal*mat3(H[0].xyz,H[1].xyz,H[2].xyz); } else { p.xz*=k*(1.+ST(3).w*.10-ST(4).w*.04); p.y*=mix(.3,1.,k); w=bodyDef(p,ci); n=bodyDir(normal,ci); } vW=w; vN=n; vC=color*color; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(ST(9).w>.5) gl_Position=vec4(2.,2.,2.,1.); }`;
const HF = `precision highp float; precision highp sampler2D; in vec3 vW,vN,vC; out vec4 o; ${LIGHT} void main(){ vec3 N=normalize(vN); float sh=shBodies(vW+N*.02,.03,14.); vec3 c=vC*(uSunCol*sh*max(dot(N,uSunDir),0.)*.55+irr(N)*.38); o=vec4(haze(c,vW),length(vW-uCam)); }`;
let HM = null;
export function hull(b, index) { HM ||= [0, 1].map((d) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: d ? HV(d) : sinks(HV(d)), fragmentShader: d ? DFRAG : HF, side: d ? THREE.DoubleSide : THREE.FrontSide, uniforms: pickU() }));
  const P = [], N = [], C = [], I = [], add = (nu, nv, f, bone, col) => { const o = P.length / 4; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, n] = f(i / nu * Math.PI * 2, j / nv); P.push(...p, bone); N.push(...n); C.push(...col); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } };
  const y0 = b.P[0][0]; add(22, 16, (a, t) => { const y = y0 + (b.H - y0) * t, r = b.R(y) * .955 * (t > .985 ? .02 : 1); return [[Math.sin(a) * r * b.ex, y, Math.cos(a) * r * b.ez], [Math.sin(a), .3, Math.cos(a)]]; }, 0, b.hullCol);
  const m = b.maskAt; if (m) { const rx = m.sc.x * b.hw[0], ry = m.sc.y * b.hw[1], rz = m.p.z * (b.role === 'judge' ? .60 : .95) + m.sc.z * .02; add(16, 10, (a, t) => { const e = t * Math.PI, x = Math.sin(e) * Math.sin(a), y = -Math.cos(e), z = Math.sin(e) * Math.cos(a); return [[x * rx + m.p.x, y * ry + m.p.y, z * rz], [x, y, z]]; }, 1, [.09, .075, .065]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(P.length / 4).fill(index), 1)); g.setIndex(I); const o = new THREE.Mesh(g, HM[0]); o.frustumCulled = false; o.userData = { lit: HM[0], depth: HM[1] }; return o; }
