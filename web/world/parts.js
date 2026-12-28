// Carved, cast and split things. One mesh for each kind of thing, one instance for each time it is worn, held or stood on the ground.
import * as THREE from 'three';
import { pickU, LIGHT, NOISE, DEFORM, SKY, sinks } from './gl.js';
export const K = { paint: 0, horn: 1, bronze: 2, slate: 3, stone: 4, weave: 5, wood: 6, fan: 7 };
const VERT = (depth) => /* glsl */`
precision highp float; in vec4 position,normal,color; in vec4 m0,m1,m2,dA,dB,dC; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uBox;
out vec3 vW,vN,vL,vLn; out vec4 vC; flat out vec4 vA,vB,vD; flat out mat3 vR;
void main(){ vec3 l=position.xyz/32767.*uBox.w+uBox.xyz; vec4 p=vec4(l,1.); vL=l; vLn=normal.xyz; vW=vec3(dot(m0,p),dot(m1,p),dot(m2,p)); vR=mat3(m0.xyz,m1.xyz,m2.xyz); vN=normal.xyz*vR; vC=color; vA=dA; vB=dB; vD=dC; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const FRAG = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; in vec3 vW,vN,vL,vLn; in vec4 vC; flat in vec4 vA,vB,vD; flat in mat3 vR; out vec4 o;
uniform sampler2D tWood,tRock,tPic,tEnv; ${LIGHT}${NOISE}${SKY}
vec3 env(vec3 d,float r){ vec2 uv=vec2(atan(d.x,-d.z)/6.28318+.5,acos(clamp(d.y,-1.,1.))/3.14159); vec3 c=textureLod(tEnv,uv,r*6.).rgb; return c*c*6.; }
float gx(float nh,float a){ float d=nh*nh*(a-1.)+1.; return a/(3.14159*d*d); }
void main(){
  int kind=int(vB.w+.5),pat=int(vA.w+.5); float seed=vD.x,wear=vD.y; vec3 V=normalize(uCam-vW),L=uSunDir,N0=normalize(vN); float flip=1.; if(dot(N0,V)<0.&&kind==5){ }
  vec3 ln=normalize(vLn),l=vL; float ao=vC.r,ed=vC.g; int reg=int(vC.b*4.+.5); float al=vC.a; vec3 alb; float rough=.7,metal=0.,pic=0.; vec3 emi=vec3(0);
  // relief from the tile, laid along the thing's own grain
  vec3 tn=vec3(0); float hgt=.5; { vec2 u1=l.xy*1.1+seed*7.,u2=l.zy*1.1+seed*3.; if(kind==6||kind==7){ u1=vec2(l.x+l.z,al)*vec2(1.6,.55)+seed; u2=u1; } vec4 a,b; if(kind==0||kind==6||kind==7||kind==1){ a=texture(tWood,u1); b=texture(tWood,u2); } else { u1*=.8; u2*=.8; a=texture(tRock,u1); b=texture(tRock,u2); } float w=smoothstep(.35,.75,abs(ln.x)); vec3 m=mix(a.xyz,b.xyz,w); hgt=m.z; vec2 d=(m.xy*2.-1.); tn=mix(vec3(d.x,d.y,0),vec3(0,d.y,d.x),w); }
  vec3 raw=mix(vec3(.13,.075,.038),vec3(.42,.29,.17),hgt)*(.75+.5*fbm(l*3.+seed*9.));
  if(kind==0){ // paint over carved wood: broad, few shapes, rubbed off where hands and weather reach
    vec3 A=vA.rgb,B=vB.rgb,P=A; float x=l.x+(.5-hgt)*.010,y=l.y+(.5-hgt)*.012; float w=.004;
    #define SS(a,b) smoothstep(-w,w,(a)-(b))
    if(pat==1) P=mix(A,B,SS(-.10,y)); else if(pat==2) P=mix(A,B,SS(x,0.)); else if(pat==3) P=mix(A,B,SS(.052,abs(x))); else if(pat==4) P=mix(A,B,SS(y,.13)); else if(pat==5) P=mix(A,B,SS(.055,abs(y-.045))); else if(pat==6) P=mix(A,B,SS(.0,min(abs(fract(y*6.5)-.5)-.24,.05-abs(abs(x)-.0)+.25-.14)*-1.)*SS(-.1,y)); else if(pat==7) P=mix(A,B,SS(length(l.xy),.375)); else if(pat==8){ vec2 q=vec2(abs(x)-.20,y+.14); P=mix(A,B,SS(.055,length(q))); }
    float n1=fbm(l*7.+seed*13.),n2=vn(l*34.+seed*5.); float gone=(ed-.63)*3.7+(n1-.5)*1.1*wear+(n2-.5)*.22-(hgt-.45)*.34-.40+wear*.22; float g=smoothstep(.02,.10,gone); vec3 pt=P*(.80+.34*n1)*(.90+.2*hgt); pt=mix(pt,pt*.55+vec3(.02),smoothstep(.7,.3,ao)*.55); alb=mix(pt,raw,g); if(reg==1) alb=raw*.35; rough=mix(.62,.74,g); tn*=mix(.35,.8,g); ao*=1.; }
  else if(kind==1){ alb=mix(vA.rgb,vB.rgb,smoothstep(.25,1.,al+.12*(hgt-.5))); alb*=.55+.75*ed; alb*=.8+.4*vn(vec3(l.xy*4.,al*30.)); rough=.42; tn*=.35; }
  else if(kind==2){ float pt=smoothstep(.45,.72,fbm(l*3.2+seed*11.)+(.55-ed)*.8); alb=mix(vec3(.62,.40,.19),vec3(.20,.13,.07),pt); metal=1.-pt*.55; rough=mix(.30,.62,pt)+.12*hgt; tn*=.22; }
  else if(kind==3){ alb=mix(vec3(.055,.062,.072),vec3(.17,.18,.19),hgt*.6+ed*.45-.1); alb*=.8+.5*fbm(l*4.+seed*7.); rough=.62; tn*=.7; if(reg==1){ vec2 uv=vec2(l.x/.94+.5,l.y/.588+.5); float c=vD.z; vec2 cell=vec2(mod(c,8.),floor(c/8.)); vec2 q=(cell+clamp(uv,.012,.988))/8.; vec3 pc=texture(tPic,vec2(q.x,1.-(cell.y+1.-clamp(uv.y,.012,.988))/8.)).rgb; pc*=pc; pc*=.93+.12*hgt; pic=vD.w; float mx=max(pc.r,max(pc.g,pc.b)),mn=min(pc.r,min(pc.g,pc.b)),sat=(mx-mn)/max(mx,.02); float neu=smoothstep(.45,.15,sat); vec3 chalk=alb*.42+vec3(.62,.58,.50)*pow(clamp(1.-mx,0.,1.),2.2)*.85; vec3 pig=pc*.62+.012; vec3 dk=pc*.55+alb*.18; vec3 pn=mix(dk,chalk,step(.42,vA.w)); alb=mix(alb*.5,mix(pig,pn,neu),pic); alb*=.72+.5*hgt; rough=.6; tn*=.5; emi=alb*pic*.16; vec2 q2=min(uv,1.-uv)*vec2(.94,.588); ao=mix(.45,1.,smoothstep(0.,.05,min(q2.x,q2.y))); } }
  else if(kind==4){ alb=mix(vA.rgb*.7,vA.rgb*1.25,fbm(l*5.+seed*9.)); alb=mix(alb,vB.rgb,smoothstep(.02,.0,abs(l.y-.08+.05*sin(l.x*5.+seed*8.))-.03)*.8); rough=.6; tn*=.3; }
  else if(kind==5){ float r=length(l.xz),a=atan(l.z,l.x); float rg=r*52.; float row=floor(rg); float s=sin(a*(6.+floor(row*.5)*3.)*2.+mod(row,2.)*3.14159); alb=mix(vA.rgb*.5,vA.rgb*1.2,.5+.5*s*(1.-pow(abs(fract(rg)-.5)*2.,3.)))*(.75+.5*vn(vec3(l.xz*22.,row))); float bd=smoothstep(.006,.0,abs(r-.40)-.028)+smoothstep(.006,.0,abs(r-.545)-.012); alb=mix(alb,vB.rgb*(.7+.4*s),clamp(bd,0.,1.)*.88); if(reg==1) alb=vB.rgb; tn=vec3(cos(a),0,sin(a))*(fract(rg)-.5)*.7*(reg==0?1.:0.)+tn*.1; rough=.66; }
  else if(kind==6){ alb=mix(raw*.42,raw*.95,ed)*(vA.rgb*2.); rough=.8; tn*=.7; }
  else { vec3 P=reg==1?vA.rgb:vB.rgb; float tip=smoothstep(.835,.845,al+(hgt-.5)*.02); P=mix(P,reg==1?vB.rgb:vec3(.030,.055,.115),tip); if(reg==2) P=vec3(.24,.03,.018); float g=smoothstep(.05,.2,(fbm(l*8.+seed*3.)-.62)*2.+(hgt<.3?.12:0.)+wear*.15); alb=mix(P*(.8+.35*hgt),raw,g); rough=.7; tn*=.5; }
  vec3 N=normalize(N0+(tn*vR)/max(length(vR[0]),1e-4)*.8); if(dot(N0,V)<0.){ N=-N; N0=-N0; }
  float sh=shBodies(vW+N0*.012,.012,0.); if(sh>.01) sh*=shLand(vW+N0*.03,.06);
  float nl=dot(N,L),nv=clamp(dot(N,V),.02,1.),dl=clamp(nl,0.,1.); vec3 H=normalize(L+V); float a2=rough*rough; a2*=a2; vec3 F0=mix(vec3(.04),alb,metal); float vh=clamp(dot(V,H),0.,1.); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); float kv=rough*rough*.5; float vis=.25/((dl*(1.-kv)+kv)*(nv*(1.-kv)+kv));
  float gnd=smoothstep(-.05,.35,vW.y-vD.w*0.); vec3 df=alb*(1.-metal); float tr=0.; if(kind==5){ tr=.35; } if(kind==0||kind==7) tr=.0;
  vec3 aoc=pow(vec3(ao),1./(1.+alb*1.2)); vec3 S=uSunCol*sh; vec3 c=df*(S*dl+irr(N)*aoc)+S*dl*F*gx(max(dot(N,H),0.),max(a2,.002))*vis+df*S*max(-nl,0.)*tr;
  vec3 R=reflect(-V,N); vec3 Fr=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.); c+=Fr*env(R,rough)*ao*ao*mix(.7,1.,metal); c+=emi;
  c=haze(c,vW); o=vec4(c,length(vW-uCam)); }`;
const DF = `precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
export class Parts {
  constructor(bin, meta, tPic, scene, cap = 24) { this.kinds = {}; this.tips = meta.tips; this.scene = scene;
    for (const [k, m] of Object.entries(meta.parts)) { const g = new THREE.InstancedBufferGeometry(), i16 = new Int16Array(bin, m.o, m.nv * 8), i8 = new Int8Array(bin, m.o, m.nv * 16), u8 = new Uint8Array(bin, m.o, m.nv * 16), a = new THREE.InterleavedBuffer(i16, 8), b = new THREE.InterleavedBuffer(i8, 16), c = new THREE.InterleavedBuffer(u8, 16);
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(a, 4, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 4, 8, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(c, 4, 12, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, m.o + m.nv * 16, m.ni), 1));
      const uni = { uBox: { value: new THREE.Vector4(...m.c, m.s) }, tPic: { value: tPic } }; const mat = (d) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: d ? VERT(d) : sinks(VERT(d)), fragmentShader: d ? DF : FRAG, side: THREE.DoubleSide, uniforms: pickU(uni) });
      const o = new THREE.Mesh(g, mat(0)); o.frustumCulled = false; o.userData = { lit: o.material, depth: mat(1), noShadow: ['token', 'pebble', 'hand', 'yoke'].includes(k) }; scene.add(o); this.kinds[k] = { g, o, items: [], cap: 0 }; } }
  // item: { m: Matrix4, a:[r,g,b,pattern], b:[r,g,b,kind], c:[seed,wear,cell,on], hide }
  add(k, it) { it.m = new THREE.Matrix4(); it.kind = k; this.kinds[k].items.push(it); return it; }
  drop(it) { const L = this.kinds[it.kind].items; L.splice(L.indexOf(it), 1); }
  update() { for (const k of Object.values(this.kinds)) { const L = k.items; if (L.length > k.cap) { k.cap = Math.max(4, L.length * 2); k.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(k.cap * 24), 24); k.buf.setUsage(THREE.DynamicDrawUsage); ['m0', 'm1', 'm2', 'dA', 'dB', 'dC'].forEach((n, i) => k.g.setAttribute(n, new THREE.InterleavedBufferAttribute(k.buf, 4, i * 4))); k.g._maxInstanceCount = undefined; }
      let n = 0; for (const it of L) { if (it.hide) continue; const e = it.m.elements, d = k.buf.array, o = n++ * 24; d[o] = e[0]; d[o + 1] = e[4]; d[o + 2] = e[8]; d[o + 3] = e[12]; d[o + 4] = e[1]; d[o + 5] = e[5]; d[o + 6] = e[9]; d[o + 7] = e[13]; d[o + 8] = e[2]; d[o + 9] = e[6]; d[o + 10] = e[10]; d[o + 11] = e[14]; d.set(it.a, o + 12); d.set(it.b, o + 16); d.set(it.c, o + 20); }
      k.g.instanceCount = n; k.o.visible = n > 0; if (k.buf) k.buf.needsUpdate = true; } }
}
