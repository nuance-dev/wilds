// The standing stones: one beside every spirit, showing its latest work, and a great one for each project.
// Their pictures live on three shelves. Everyone has a small one in an atlas; whoever is close enough gets a
// medium or a large one, and the one you hold has a page of its own at the size of the glass.
import * as THREE from 'three';
import { soon, LIGHT, NOISE } from './gl.js';
import { raw } from './terra.js';
import { ib, SHQ } from './crowd.js';
import { paintShot, paintLine, moves, ready, filmOf } from './shots.js';
import { film, unfilm } from './sheet.js';
import { Reel } from './reel.js';
import { away, order, land, pending } from './painter.js';
import { UNFILM } from './altar.js';
import { Keys, KEYS_U, KEYS } from './keys.js';

const FACE = { w: 1.57, h: 0.98, y: 0.93 },
  FOOT = { h: 0.17, y: 0.325 };
export const STONE = { w: 1.77, h: 1.53, mid: FACE.y, foot: 0.3 };
// how wide the stone of someone who is done stands in the picture from afar, in pixels
const LIFTED = 24;
const FAR = { w: 64, h: 40, cols: 32, rows: 51 };

const VS = /* glsl */ `precision highp float; precision highp int;
in vec4 position,normal,color; in vec4 iT,iS,iP,iC,iX; uniform float uS; uniform mat4 viewMatrix,projectionMatrix;
out vec3 vW,vN,vL; out vec4 vK; flat out vec4 vP,vC,vX; flat out float vSeed,vHot,vAir,vSun;
void main(){
  vec3 l=position.xyz/32767.*uS,n=normal.xyz; vL=l;
  // no two alike: the outline leans and swells, the face stays true
  float s=iS.y*40.;
  l.x+=(sin(l.y*2.6+s)*.022+sin(l.y*6.+s*3.)*.012)*smoothstep(.80,.87,abs(l.x)); l.y+=(sin(l.x*2.2+s*2.)*.050+sin(l.x*5.1+s)*.022+.02)*smoothstep(1.42,1.5,l.y);
  // whoever says it is done has raised the stone: it stands on a tall foot, planted in the ground
  if(iX.z<0.){ float u=-iX.z; l.y=l.y>.40?l.y+u:l.y*(1.+u/.40); l.xz*=1.-.16*smoothstep(u+.40,.0,l.y); vL.y=l.y>u+.40?vL.y:l.y; }
  vec3 p=l*iS.x; float a=iS.z,ca=cos(a),sa=sin(a); p.yz=mat2(ca,-sa,sa,ca)*p.yz; n.yz=mat2(ca,-sa,sa,ca)*n.yz;
  float c=cos(iT.w),q=sin(iT.w); mat2 R=mat2(c,-q,q,c); p.xz=R*p.xz; n.xz=R*n.xz;
  vW=p+iT.xyz; vN=n; vK=color; vP=iP; vC=iC; vX=iX; vSeed=iS.y; float air=floor(iS.w); vSun=step(20.,air); vAir=(air-20.*vSun)*.1; vHot=fract(iS.w)/.9;
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const FS = /* glsl */ `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec3 vW,vN,vL; in vec4 vK; flat in vec4 vP,vC,vX; flat in float vSeed,vHot,vAir,vSun; out vec4 o;
uniform sampler2D tRock,tNoise,tFar; uniform sampler2DArray tMid,tNear,tHeld; uniform vec4 uCut; ${LIGHT}${NOISE}${SHQ}${KEYS_U}
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
// undo the film at the end of the frame, so that a picture leaves the screen as it came
vec3 film(vec3 t){ ${UNFILM} }
vec3 picture(vec2 u,int tier,float at){ u=clamp(u,.004,.996);
  if(tier==0){ vec2 c=vec2(mod(at,${FAR.cols}.),floor(at/${FAR.cols}.)); vec2 q=(c+clamp(u,vec2(.02,.03),vec2(.98,.97)))*vec2(${FAR.w}.,${FAR.h}.)/2048.; return texture(tFar,q).rgb; }
  if(tier==1) return texture(tMid,vec3(u,at),uBias).rgb; u.y*=uCut.x; return tier==2?texture(tNear,vec3(u,at),uBias).rgb:texture(tHeld,vec3(u,at),uBias).rgb; }
void main(){
  if(vAir>0.&&vL.y<vAir*.375+(texture(tNoise,vL.xy*.9+vSeed*3.).g-.5)*.05) discard; // hanging in the air it has left its foot in the ground
  vec3 V=uCam-vW; float dist=length(V); V/=dist; vec3 N=normalize(vN); float front=smoothstep(.02,.05,vL.z);
  vec3 l=vL; vec2 st=abs(vN.y)>.7?l.xz:l.xy; vec3 r=texture(tRock,st*.55+vSeed*7.).rgb,r2=texture(tRock,st*2.3+vSeed*3.).rgb,n1=texture(tNoise,l.xy*.31+vSeed*5.).rgb;
  float heat=vX.x,gold=vX.y,cold=max(vX.z,0.),big=vX.w,up1=max(-vX.z,0.); vec3 base=mix(vec3(.066,.078,.088),vec3(.145,.160,.170),n1.r*.8+.2*r.z); base=mix(base,base*(.35+vC.rgb*2.2),.18); base*=.62+.7*r.z+.3*(r2.z-.5);
  base*=mix(1.,.72,cold); float up=smoothstep(.35,.8,N.y); base=mix(base,base*1.7+.03,vK.g*.7); // chipped edges are paler
  float lift=int(vP.x+.5)==3?uOut.y:0.; float moss=(1.-vAir)*smoothstep(.24,.0,l.y+lift+(n1.g-.5)*.42)+up*smoothstep(.42,.6,n1.b)*.8; vec3 mo=mix(vec3(.060,.095,.022),vec3(.135,.165,.040),r2.z); base=mix(base,mo,clamp(moss,0.,1.)*(1.-heat*.8));
  N=normalize(N+(vec3(r.xy,0.)-vec3(.5,.5,0.))*.55*(1.-.75*front)+(vec3(r2.xy,0.)-vec3(.5,.5,0.))*.35*(1.-.8*front));
  ${KEYS.cut}
  vec2 u=vec2(l.x/${FACE.w}+.5,(l.y-${FACE.y})/${FACE.h}+.5); vec2 e=min(u,1.-u)*vec2(${FACE.w},${FACE.h}); float ins=smoothstep(.0,.012,min(e.x,e.y)-.006)*front; int tier=int(vP.x+.5);
  float sh=shQ(vW,N,.04*max(1.,big*.3)),nl=max(dot(N,uSunDir),0.),ao=mix(.4,1.,vK.r)*mix(.55,1.,smoothstep(0.,.35,l.y+lift)); vec3 S=uSunCol*sh,am=irr(normalize(N+vec3(0,.1,0)))*ao; vec3 c=base*(S*nl+am);
  float spec=pow(max(dot(N,normalize(uSunDir+V)),0.),40.); c+=S*spec*.10*(1.-moss);
  if(ins>.0){
    vec2 uu=vec2(u.x,1.-u.y); vec3 pic=lin(picture(uu,0,vP.y)); if(tier>0) pic=mix(pic,lin(picture(uu,tier,vP.z)),vP.w); pic=mix(vec3(.030,.034,.034)+vC.rgb*.10*(1.-u.y),pic,vC.a);
    // polished: the picture has its own light, and a little of the sky's
    vec3 F=normalize(cross(dFdx(vW),dFdy(vW))); float dayl=dot(irr(F),vec3(.3))*.22; vec3 g=pic*(uCut.y+dayl+vAir*.65+.5*step(.001,up1))*mix(1.,.30,cold); vec3 Rf=reflect(-V,F); float f=.03+.5*pow(1.-max(dot(F,V),0.),5.); if(tier>1&&vC.a>.5) g=mix(g,film(picture(uu,tier,vP.z)*.955)*mix(1.,.62,cold),vP.w*vC.a); g+=irr(Rf)*f*.30*(1.-.7*vAir);
    // on the wall it is there to be compared: exactly the colours it was made in
    if(vAir>0.){ vec3 s=picture(uu,0,vP.y); if(tier>0) s=mix(s,picture(uu,tier,vP.z),vP.w); g=mix(g,film(s*.965),smoothstep(0.,.25,vAir)*vC.a); }
    g*=mix(.55,1.,smoothstep(0.,.05,min(e.x,e.y)+.012)); c=mix(c,g*(1.+.22*vHot*step(vAir,0.)),ins); }
  c+=vec3(1.,.72,.34)*vHot*(.10*r.z+.55*smoothstep(.16,.0,max(abs(l.x)-.785,abs(l.y-.93)-.49))*(1.-ins)*front); // the frame takes the light when you point at it
  // the last line of the log is cut into the foot, and lit from behind
  vec2 q=vec2(l.x/${FACE.w}+.5,(l.y-${FOOT.y})/${FOOT.h}+.5); if(tier>1&&front>.2&&min(min(q.x,1.-q.x),min(q.y,1.-q.y))>0.){ vec3 at=vec3(q.x,uCut.x+(1.-q.y)*(1.-uCut.x),vP.z);
    vec2 ln=tier==2?texture(tNear,at).rg:texture(tHeld,at).rg; float t=ln.r; float b=(1.-clamp((ln.g-ln.r)*3.,0.,1.))*smoothstep(0.,.03,min(min(q.x,1.-q.x)*9.,min(q.y,1.-q.y)))*vP.w*(tier==3?1.-uOut.x:1.); if(vAir>0.){ float w=1.-smoothstep(.5,.9,vHot); b*=w; t*=w; } c=mix(c,min(c*.22,vec3(.050,.038,.028)),b*.95); c+=vec3(1.0,.90,.70)*t*.95*vP.w*(tier==3?1.-uOut.x:1.); }
  if(up1>0.&&vW.y>0.){ float fr=smoothstep(.16,.02,max(abs(l.x)-.785,abs(l.y-.93)-.49))*step(.42,l.y); c=mix(c,vec3(3.6,1.75,.42)*(.7+.5*r.z),fr*(1.-ins)*(.35+.6*front)); c*=mix(vec3(1.),vec3(1.12,1.,.80),ins); } // raised: the frame burns like brass in the sun
  float rim=smoothstep(.13,.0,min(min(l.x+.885,.885-l.x),1.52-l.y)+(n1.g-.5)*.10); float edge=1.-ins; float pulse=.75+.25*sin(uTime*2.1+vSeed*9.);
  if(heat>.0){ float k=clamp(rim*1.25+vK.g*.6,0.,1.)*edge*heat*(1.-key)*(1.-joint); k*=.45+.9*r.z; c=mix(c,c*.35,heat*edge*.6*(1.-key)); c+=mix(vec3(1.9,.10,.012),vec3(4.4,1.05,.12),k*k)*k*pulse*1.35; }
  if(vAir>0.&&heat>.0){ float e2=max(abs(l.x)-.785,abs(l.y-.93)-.49); c=mix(c,film(mix(vec3(.70,.075,.045),vec3(1.,.40,.15),clamp(smoothstep(.06,.0,e2)*.6+(r.z-.5)*1.1+(n1.g-.5)*.5,0.,1.))*(.90+.10*sin(uTime*2.1))),(1.-ins)*front*smoothstep(0.,.25,vAir)); } // on the wall they burn: seen before anything else
  if(gold>.0){ float v=smoothstep(.045,.0,abs(n1.r-.5+(r2.z-.5)*.12)-.004)+smoothstep(.020,.0,abs(min(e.x,e.y)+.020))*front; float g=clamp(v,0.,1.)*edge*gold; vec3 G=vec3(1.,.66,.20); c=mix(c,G*(S*nl*.55+am*.8)+G*S*pow(max(dot(N,normalize(uSunDir+V)),0.),9.)*.8+G*.28,g); }
  ${KEYS.light}
  o=vec4(mix(haze(c,vW),c,min(1.,vAir*4.)),dist); }`;
const DS = `precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;

// a shelf of pictures the card can read, written one at a time with its smaller copies
class Shelf {
  constructor(renderer, w, h, n, levels, flat = false) {
    const gl = (this.gl = renderer.getContext());
    Object.assign(this, { r: renderer, w, h, n, levels, flat, T: flat ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY, used: 0 });
    this.id = gl.createTexture();
    this.map = flat ? new THREE.Texture() : new THREE.DataArrayTexture(null, 1, 1, 1);
    Object.assign(renderer.properties.get(this.map), { __webglTexture: this.id, __webglInit: true });
    this.bind();
    const f = gl.TEXTURE_MIN_FILTER;
    if (flat) gl.texStorage2D(this.T, levels, gl.RGBA8, w, h);
    else gl.texStorage3D(this.T, levels, gl.RGBA8, w, h, n);
    gl.texParameteri(this.T, f, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(this.T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(this.T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(this.T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an && !flat) gl.texParameteri(this.T, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.who = new Array(n).fill(null);
    this.when = new Float64Array(n);
    this.cv = [];
    for (let l = 0; l < levels; l++) {
      const c = Object.assign(document.createElement('canvas'), { width: (flat ? FAR.w : w) >> l, height: (flat ? FAR.h : h) >> l });
      this.cv.push(c.getContext('2d', { alpha: false, willReadFrequently: true }));
    }
    this.g = this.cv[0];
  }
  bind() {
    this.r.state.activeTexture(this.gl.TEXTURE0 + 15);
    this.r.state.bindTexture(this.T, this.id);
  }
  // send what is on the canvas
  put(i) {
    const { gl, cv } = this;
    this.bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    for (let l = 0; l < this.levels; l++) {
      const c = cv[l].canvas;
      if (l) {
        cv[l].imageSmoothingQuality = 'high';
        cv[l].drawImage(cv[l - 1].canvas, 0, 0, c.width, c.height);
      }
      if (this.flat) gl.texSubImage2D(this.T, l, (i % FAR.cols) * c.width, Math.floor(i / FAR.cols) * c.height, gl.RGBA, gl.UNSIGNED_BYTE, c);
      else gl.texSubImage3D(this.T, l, 0, 0, i, c.width, c.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
    }
    this.used++;
  }
  // a picture that was painted elsewhere, in pieces: see painter.js
  land(i, l, y, w, rows, h, px) {
    const { gl } = this;
    this.bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (this.flat) gl.texSubImage2D(this.T, l, (i % FAR.cols) * w, Math.floor(i / FAR.cols) * h + y, w, rows, gl.RGBA, gl.UNSIGNED_BYTE, px);
    else gl.texSubImage3D(this.T, l, 0, y, i, w, rows, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  }
  // a frame of a film on the upper part of the only picture of this shelf: the line at its foot stays
  film(el, h) {
    const { gl } = this;
    film(this.r, (this.frame ||= {}), el, 0, this.w, h, false, () => gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.id, 0, 0));
    this.bind();
    gl.generateMipmap(this.T);
  }
  // the place that was looked at longest ago
  take(who, now) {
    let b = 0;
    for (let i = 0; i < this.n; i++) {
      if (!this.who[i]) {
        b = i;
        break;
      }
      if (this.when[i] < this.when[b]) b = i;
    }
    if (this.who[b] && now - this.when[b] < 2) return -1;
    if (this.who[b]) this.who[b].slot = -1;
    this.who[b] = who;
    this.when[b] = now;
    return b;
  }
  dispose() {
    unfilm(this.gl, this.frame);
    this.gl.deleteTexture(this.id);
  }
}

soon(2, VS, FS);
soon(3, VS, DS, { side: THREE.DoubleSide });
export class Stones {
  constructor({ scene, renderer, meta, buf, noise, phone, cap, still }) {
    this.L = [];
    this.scene = scene;
    this.still = still;
    this.cap = cap;
    this.free = Array.from({ length: FAR.cols * FAR.rows }, (_, i) => FAR.cols * FAR.rows - 1 - i);
    const nw = phone ? 768 : 1024,
      nh = (nw * 5) / 8;
    this.line = (nw / 9.1) | 0;
    const all = nh + (this.line = Math.round(this.line / 16) * 16);
    this.shelves = [
      new Shelf(renderer, 2048, 2048, FAR.cols * FAR.rows, 3, true),
      new Shelf(renderer, 256, 160, phone ? 72 : 110, 4),
      new Shelf(renderer, nw, all, phone ? 8 : 12, 5),
      new Shelf(renderer, nw * 1.5, all * 1.5, 1, 5),
    ];
    this.cut = nh / all;
    const u = {
      tNoise: { value: noise },
      tFar: { value: this.shelves[0].map },
      tMid: { value: this.shelves[1].map },
      tNear: { value: this.shelves[2].map },
      tHeld: { value: this.shelves[3].map },
      uCut: { value: new THREE.Vector4(this.cut, 0.8, 0, 0) },
    };
    this.keys = new Keys(u);
    this.u = u;
    this.lod = meta.slate.map((m) => {
      const g = new THREE.InstancedBufferGeometry(),
        nv = m.nv,
        a = (A, n, o, norm) => new THREE.InterleavedBufferAttribute(A, n, o, norm);
      g.setAttribute('position', a(new THREE.InterleavedBuffer(new Int16Array(buf, m.o, nv * 8), 8), 4, 0));
      g.setAttribute('normal', a(new THREE.InterleavedBuffer(new Int8Array(buf, m.o, nv * 16), 16), 4, 8, true));
      g.setAttribute('color', a(new THREE.InterleavedBuffer(new Uint8Array(buf, m.o, nv * 16), 16), 4, 12, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, m.o + nv * 16, m.ni), 1));
      const b = ib(g, ['iT', 'iS', 'iP', 'iC', 'iX'], cap),
        v = { ...u, uS: { value: m.s } },
        o = new THREE.Mesh(g, raw(VS, FS, v));
      o.frustumCulled = false;
      o.userData = { lit: o.material, depth: raw(VS, DS, v, { side: THREE.DoubleSide }), ord: 1 };
      scene.add(o);
      return { o, b, n: 0 };
    });
    this.sph = new THREE.Sphere();
    this.queue = [];
    this.now = 0;
    this.painted = 0;
  }
  // at { x, y, z, yaw, tilt, size, seed }, agent gives the words, shot() what is on it now
  add(at, agent, shot, tint, great = false) {
    const s = {
      ...at,
      home: { ...at },
      agent,
      shot,
      tint,
      great,
      cell: this.free.pop() ?? -1, // more than the sheet can hold: see room()
      tier: 0,
      slot: -1,
      fade: 0,
      shown: 0,
      dirty: true,
      asked: 0,
      last: -9,
      heat: 0,
      gold: 0,
      cold: 0,
      rise: 1,
      px: 0,
      seen: true,
      held: false,
      state: agent?.state,
    };
    this.L.push(s);
    return s;
  }
  drop(s) {
    const i = this.L.indexOf(s);
    if (i >= 0) this.L.splice(i, 1);
    this.leave(s);
    if (s.cell >= 0) this.free.push(s.cell);
  }
  // the sheet of small pictures is smaller than a great crowd: a place on it goes to whoever is looked at, from whoever is not
  room(s) {
    let cell = this.free.pop() ?? -1;
    if (cell < 0) {
      let v = null;
      for (const q of this.L) if (q.cell >= 0 && (!v || q.need < v.need)) v = q;
      if (!v || s.need < v.need * 1.3 + 2) return;
      cell = v.cell;
      Object.assign(v, { cell: -1, shown: 0, dirty: true });
    }
    Object.assign(s, { cell, shown: 0, dirty: true });
  }
  leave(s) {
    if (s.slot >= 0 && this.shelves[s.tier].who[s.slot] === s) this.shelves[s.tier].who[s.slot] = null;
    s.slot = -1;
    s.tier = 0;
    s.fade = 0;
  }
  face(s, tier) {
    return tier > 2 && s.asks ? { kind: 'text', text: s.asks } : s.shot();
  }
  // have it painted while the world goes on
  send(s) {
    const shot = this.face(s, s.tier),
      sig = () => {
        const q = this.face(s, s.tier),
          a = s.agent;
        return [q?.id, q?.t, q?.text, a?.line, a?.log?.length, a?.state, a?.shots?.length].join('|');
      },
      was = sig(),
      to = [];
    for (const tier of new Set([(!s.shown || (s.dirty && s.tier < 2)) && s.cell >= 0 ? 0 : -1, s.tier || -1])) {
      if (tier < 0) continue;
      const S = this.shelves[tier],
        { width: w, height } = S.g.canvas,
        i = tier ? s.slot : s.cell,
        h = tier > 1 ? Math.round(height * this.cut) : height;
      to.push({ sheet: S, i, w, h, line: height - h, levels: S.levels, ok: () => (tier ? s.tier === tier && s.slot === i : s.cell === i) });
    }
    if (!to.length) return void (s.dirty = false);
    s.job = true;
    order(to, shot, s.agent, this.now + s.seed * 40, (ok) => {
      s.job = false;
      if (!ok) return void (s.here = shot ?? null); // then it has to be painted here
      const fit = to.every((q) => q.ok());
      if (fit) s.last = this.now;
      if (to[0].i === s.cell && to[0].sheet === this.shelves[0]) s.shown ||= 1e-3;
      if (fit && was === sig()) s.dirty = false;
      this.painted++;
    });
  }
  paint(s, tier) {
    if (!tier && s.cell < 0) return true;
    const S = this.shelves[tier],
      c = S.g.canvas,
      h = tier > 1 ? Math.round(c.height * this.cut) : c.height;
    if (!paintShot(S.g, c.width, h, this.face(s, tier), s.agent, this.now + s.seed * 40)) return false;
    if (tier > 1) paintLine(S.g, h, c.width, c.height - h, s.agent);
    S.put(tier ? s.slot : s.cell);
    s.last = this.now;
    this.painted++;
    return true;
  }
  // before a frame is drawn: the film on the stone one looks at runs, while the camera rests. True if there is one
  roll(s, calm) {
    const f = s && s.tier === 3 && s.slot >= 0 && !s.dirty && !s.asks ? filmOf(s.shot()) : null;
    if (this.reel && this.reel.src !== f?.src) this.reel = this.reel.close();
    if (f && calm) this.reel ||= new Reel(f.src, f.at);
    if (this.reel && this.rolled !== s.last) [this.rolled, this.reel.fresh] = [s.last, true]; // the still was painted again: over it at once
    const el = this.reel?.next(calm);
    if (el) this.shelves[3].film(el, Math.round(this.shelves[3].h * this.cut));
    return !!f;
  }
  // where the lifted stones are on the glass, in CSS pixels: names keep clear of them
  raised(cam, W, H) {
    const out = [],
      v = this.sph.center;
    for (const s of this.L) {
      if (!s.flag || !(s.fly > 0.05)) continue;
      v.set(s.home.x, s.home.y + s.flag + s.wide * 1.0, s.home.z).project(cam);
      if (v.z > 1) continue;
      const x = ((v.x + 1) / 2) * W,
        y = ((1 - v.y) / 2) * H,
        r = LIFTED * this.few * 0.62;
      out.push([x - r, y - r, x + r, y + r]);
    }
    return out;
  }
  // which picture everyone should have, then as much painting as a frame can bear
  step(dt, frustum, eye, px, { held = null, all = false, dpr = 1, hush = false, fly = false } = {}) {
    this.now += dt;
    const now = this.now,
      Q = this.queue;
    Q.length = 0;
    let poor = null;
    for (const s of this.L) {
      const r = s.size * 1.1;
      this.sph.center.set(s.x, s.y + r * 0.75, s.z);
      this.sph.radius = r;
      s.seen = s.rise > 0.01 && frustum.intersectsSphere(this.sph);
      s.dist = Math.hypot(s.x - eye.x, s.y + r - eye.y, s.z - eye.z);
      s.px = (s.size * FACE.w) / (s.dist * px);
      s.held = s === held;
      s.need = s.flag || s.guest || s.held ? 1e4 + s.px : s.seen ? s.px : 0;
      if (s.cell < 0 && (!poor || s.need > poor.need)) poor = s;
      const want = !s.seen ? 0 : s.held ? 3 : s.px > (s.tier === 2 ? 300 : 340) ? 2 : s.px > (s.tier === 1 ? 74 : 84) ? 1 : 0;
      if (s.tier && s.slot < 0) s.tier = 0;
      if (want !== s.tier && want) {
        const slot = this.shelves[want].take(s, now);
        if (slot >= 0) {
          const old = s.tier;
          if (old && s.slot >= 0) this.shelves[old].who[s.slot] = null;
          s.tier = want;
          s.slot = slot;
          s.fade = 0;
          s.dirty = true;
        }
      }
      if (s.tier && s.seen && want === s.tier) this.shelves[s.tier].when[s.slot] = now;
      if (!s.seen && !s.guest && !(all && !s.shown)) {
        if (s.shown || !s.dirty) continue;
      }
      const alive = moves(s.shot()),
        age = now - s.last,
        every = s.held ? 0.12 : s.great ? (s.tier ? 0.25 : 2.5) : s.tier === 2 ? 0.8 : s.tier === 1 ? 4 : 30;
      // while the land rises only what can be read from here is painted, one at a time
      if (hush && s.far !== 0 && !s.flag) s.asked = 0;
      else s.asked = s.dirty ? 1e3 + s.px + (s.guest ? 1e4 : 0) : alive && s.seen && age > every ? (age / every) * (s.tier + 1) : 0;
      if (s.asked) Q.push(s);
    }
    if (poor) this.room(poor);
    Q.sort((a, b) => b.asked - a.asked);
    land(hush ? 6e5 : fly ? 1.2e6 : 2.5e6);
    let mine = 0; // what only the page can paint: one in a frame, and nothing large while the camera flies
    for (const s of Q) {
      if (all && !s.dirty) break;
      if (!all) {
        const shot = this.face(s, s.tier);
        if (s.job) continue;
        if (s.here !== (shot ?? null) && away(shot)) {
          if (pending() < 4) this.send(s);
          continue;
        }
        if (mine || (fly && s.tier > 1 && s.shown)) continue;
        if (!ready(shot, s.asked)) continue; // nobody waits for a picture that is still on its way
        mine++;
      }
      if ((!s.shown || (s.dirty && s.tier < 2)) && !this.paint(s, 0)) continue;
      s.shown ||= 1e-3;
      if (s.tier && !this.paint(s, s.tier)) continue;
      s.dirty = false;
    }
    this.keys.step(dt, held, all);
    const k = all ? 1 : Math.min(1, dt * 4);
    for (const l of this.lod) l.n = 0;
    this.few = Math.max(0.62, Math.min(1, (7 / Math.max(1, this.L.reduce((n, s) => n + (s.flag && s.far ? 1 : 0), 0))) ** 0.5)); // the more of them, the smaller each
    for (const s of this.L) {
      if (s.shown) s.shown = Math.min(1, s.shown + k);
      if (s.tier && !s.dirty) s.fade = Math.min(1, s.fade + k);
      const q = s.state;
      s.heat += ((q === 'ask' ? 1 : 0) - s.heat) * k * 0.5;
      s.gold += ((q === 'proven' ? 1 : 0) - s.gold) * k * 0.5;
      s.cold += ((q === 'quiet' ? 1 : q === 'rest' ? 0.8 : 0) - s.cold) * k * 0.5; // the light in a stone goes out with its owner
      // from afar only the giants and the stones of the tribes are to be read
      const far = s.held || s.air || s.px > (s.far ? 58 : 48) * dpr ? 0 : 1;
      s.far = far;
      s.fly = (s.fly || 0) + ((far && s.flag ? (this.wait?.(s.x, s.z) ?? 1) : 0) - (s.fly || 0)) * k * 0.4;
      s.up = (s.up ?? 1 - far) + (1 - far - (s.up ?? 1 - far)) * k;
      const rise = s.rise * Math.max(s.up, s.fly),
        size = s.size * (1 - s.fly) + s.fly * Math.max(s.size, Math.min(s.most ?? 1e9, LIFTED * this.few * dpr * s.dist * px) / FACE.w); // never wider than its ground
      s.wide = size;
      if (rise <= 0.01) continue;
      const m = this.lod[s.held || (s.seen && s.px > 260) ? 0 : s.seen && s.px > 90 ? 1 : s.fly > 0.1 || (s.seen && s.px > 34) ? 2 : 3];
      if (m.n >= this.cap) continue;
      const o = m.n++ * 20,
        d = m.b.array;
      d[o] = s.fly ? s.x + (s.home.x - s.x) * s.fly : s.x;
      d[o + 1] = (s.fly ? s.y + (s.home.y - s.y) * s.fly : s.y) + this.keys.lift(s) - (1 - rise) * size * 1.7;
      d[o + 2] = s.fly ? s.z + (s.home.z - s.z) * s.fly : s.z;
      d[o + 3] = s.yaw;
      d[o + 4] = size;
      d[o + 5] = s.seed;
      d[o + 6] = s.tilt;
      s.hot = (s.hot || 0) + ((+s.lit || 0) - (s.hot || 0)) * Math.min(1, dt * 9);
      if (s.flash) s.flash = s.flash < 0.01 ? 0 : s.flash * Math.exp(-dt * 1.9);
      d[o + 7] = Math.min(1, Math.max(0, s.hot + (s.flash || 0))) * 0.9 + Math.round((s.air || 0) * 10);
      d[o + 8] = s.tier;
      d[o + 9] = Math.max(0, s.cell);
      d[o + 10] = Math.max(0, s.slot);
      d[o + 11] = s.cell < 0 ? 1 : s.fade; // whoever has no small picture never shows another's
      d[o + 12] = s.tint[0];
      d[o + 13] = s.tint[1];
      d[o + 14] = s.tint[2];
      d[o + 15] = s.cell < 0 && !s.tier ? 0 : s.shown;
      d[o + 16] = s.heat * (s.air ? 0.55 : 1);
      d[o + 17] = s.gold;
      d[o + 18] = s.fly > 0.01 ? -s.fly * ((s.flag || 1.5) / size + 0.15) : s.cold;
      d[o + 19] = s.size;
    }
    for (const l of this.lod) {
      l.o.visible = l.n > 0;
      l.o.geometry.instanceCount = l.n;
      l.b.clearUpdateRanges();
      l.b.addUpdateRange(0, l.n * 20);
      l.b.needsUpdate = true;
    }
  }
  // the four corners of the picture on a stone, clockwise from top left
  corners(s) {
    return this.spots(s, [0, FACE.y, FACE.w / 2, FACE.h / 2]);
  }
  // the corners of any part of its face: middle and half size
  spots(s, [X, Y, hw, hh]) {
    const c = Math.cos(s.yaw),
      n = Math.sin(s.yaw),
      k = Math.cos(s.tilt),
      m = Math.sin(s.tilt);
    return [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([u, v]) => {
      const x = (X + u * hw) * s.size,
        y = (Y + v * hh) * s.size,
        z = y * m;
      return [s.x + x * c + z * n, s.y + this.keys.lift(s) + y * k, s.z - x * n + z * c];
    });
  }
  // does a ray land on the picture?
  hit(ray, s, whole = false) {
    // whole: anywhere on the stone, with its keys and what is asked
    const h = STONE.h / 2 + 0.04,
      [a, b, , d] = (whole ? this.spots(s, [0, h - 0.04, STONE.w / 2 + 0.04, h]) : this.corners(s)).map((p) => new THREE.Vector3(...p)),
      X = b.sub(a),
      Y = d.sub(a),
      n = X.clone().cross(Y),
      t = a.clone().sub(ray.origin).dot(n) / ray.direction.dot(n);
    if (!(t > 0)) return false;
    const p = ray.origin.clone().addScaledVector(ray.direction, t).sub(a),
      u = p.dot(X) / X.lengthSq(),
      v = p.dot(Y) / Y.lengthSq();
    return u > -0.05 && u < 1.05 && v > -0.08 && v < 1.06;
  }
  dispose() {
    this.reel?.close();
    this.keys.dispose();
    this.shelves.forEach((s) => s.dispose());
  }
}
