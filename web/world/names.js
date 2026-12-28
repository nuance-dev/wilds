// The names: foam on the water before every island, lime on the ground where a tribe has no shore of its own.
// Each lies in the world where there is room for it, grows a little when you are far away so that it can be read,
// and gives way when another would touch it: the larger place keeps its name.
import * as THREE from 'three';
import { soon, LIGHT, NOISE } from './gl.js';
import { FIELD } from './terra.js';
import { add, SHQ } from './crowd.js';

const FONT = (s) => `600 ${s}px "Host Grotesk", Host, system-ui, sans-serif`,
  LINE = 1.02, // from one line to the next, in letters
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const VS = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 position; in vec4 iA,iB,iC; in vec3 iD; flat out float vL; uniform mat4 viewMatrix,projectionMatrix; uniform float uNameOn,uStand; ${FIELD}
out vec2 v; out vec3 vW; flat out float vA; flat out vec2 vK;
void main(){ vec2 q=position; vA=iD.y*(iC.x<.5?uNameOn:1.); vK=iC.xy; vL=iD.z; vec3 p=vec3(iA.x+(q.x-.5)*iA.z*iD.x,.10,iA.y+(1.-q.y)*iA.w*iD.x); if(iC.x>.5) p.y=max(landH(p.xz),iC.z-.05)+.05;
  if(uStand>0.&&iC.x<.5){ vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); p=mix(p,vec3(iA.x,.1,iA.y)+r*(q.x-.5)*iA.z*iD.x-u*(1.-q.y)*iA.w*iD.x,uStand); }
  vW=p; v=iB.xy+q*iB.zw; gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FS = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 v; in vec3 vW; flat in float vA; flat in vec2 vK; flat in float vL; out vec4 o; uniform float uStand; uniform sampler2D tName,tNoise; ${LIGHT}${NOISE}${SHQ}
float coarse(vec2 q){ vec2 d=fwidth(q)*2048.; return max(0.,log2(max(d.x,d.y))); }
void main(){ float ground=vK.x; if(uStand>.6&&ground<.5){ float t=smoothstep(.30,.52,texture(tName,v,uBias-.5).r),s=textureLod(tName,v,coarse(v)+2.2).r; vec3 c=mix(vec3(2.6,2.5,2.3),vec3(3.4,1.6,.5),vL); float a=max(t,smoothstep(.0,.7,s)*.55)*vA; if(a<.004) discard; o=vec4(c*t*vA,a); return; } vec2 w=vW.xz; vec3 n=texture(tNoise,w*.55).rgb,n2=texture(tNoise,w.yx*1.9+uTime*.006*(1.-ground)).rgb; vec2 q=v+(n.rg-.5)*.0011*(1.-ground);
  float t=texture(tName,q,uBias).r,a=smoothstep(.32,.60,t+(n.r-.5)*.30+(n2.g-.5)*.34)*vA; if(a<.004) discard;
  vec3 N=vec3(0,1,0); float sh=mix(1.,shQ(vW,N,.05),mix(.25,1.,ground)); vec3 c=mix(vec3(.86,.88,.84),vec3(.30,.035,.018),vK.y)*(uSunCol*sh*uSunDir.y+irr(N)); c=mix(c,vec3(3.4,1.25,.34)*(.75+.5*n2.b),vL); a*=.94; o=vec4(haze(c,vW)*a,a); }`;

soon(2, VS, FS, { side: THREE.DoubleSide, transparent: true });
export class Names {
  constructor(scene, terra, team, { stones = [] } = {}) {
    this.team = team;
    this.terra = terra;
    const map = terra.map,
      B = map.box,
      span = Math.max(B.x1 - B.x0, (B.z1 - B.z0) * 1.4);
    this.L = [];
    for (const I of map.isles) {
      const g = team.groups[I.root];
      this.L.push({ I, g, rank: 1e6 + g.size, h: clamp(span / 85, 1.9, 2.6) * (0.86 + 0.32 * clamp(Math.sqrt(g.size) / 12)), max: Math.max(11, I.rx * 2) });
    }
    for (const g of team.groups) {
      const c = g.parent >= 0 && map.cells.find((q) => q.g === g.id && q.k === 0);
      if (c) this.L.push({ I: c.isle, g, c, rank: g.size - g.depth * 1e3, h: g.depth === 1 ? 1.15 : 0.95, max: c.r * 1.9 });
    }
    this.busy = stones.map((s) => [s.x, s.z, s.w * 0.7, s.w * 0.7]);
    const n = this.L.length,
      G = (this.geo = new THREE.InstancedBufferGeometry()),
      P = [],
      X = [],
      nx = 14,
      ny = 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(i / nx, j / ny);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        X.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 2));
    G.setIndex(X);
    this.at = { iA: 4, iB: 4, iC: 4, iD: 3 };
    for (const k in this.at) G.setAttribute(k, (this.at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * this.at[k]), this.at[k]).setUsage(THREE.DynamicDrawUsage)));
    G.instanceCount = n;
    this.canvas = Object.assign(document.createElement('canvas'), { width: 2048, height: 2048 });
    this.tex = new THREE.CanvasTexture(this.canvas);
    Object.assign(this.tex, { colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
    this.paint();
    for (const e of this.L) this.place(e);
    this.fill();
    const over = { side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 },
      mix = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    this.mesh = add(scene, G, VS, FS, { ...terra.u, tName: { value: this.tex } }, { ...over, ...mix }, null, 7);
    this.mesh.visible = n > 0;
  }
  // a long name goes on two lines, and a very long one ends early
  lines(c, s, max) {
    s = s.length > 34 ? s.slice(0, 33).trimEnd() + '…' : s;
    const w = (t) => c.measureText(t).width / 100;
    if (w(s) <= max || s.length < 9) return [s];
    let best = [s],
      b = w(s);
    for (let i = 3; i < s.length - 2; i++) {
      if (!/[\s\-_/.]/.test(s[i])) continue;
      const L = [s.slice(0, i + 1).trim(), s.slice(i + 1).trim()],
        m = Math.max(...L.map(w));
      if (m < b) [best, b] = [L, m];
    }
    return best;
  }
  paint() {
    const c = this.canvas.getContext('2d'),
      W = this.canvas.width;
    c.letterSpacing = '0px';
    c.font = FONT(100);
    for (const e of this.L) {
      e.text = this.lines(c, e.g.name, e.max / e.h);
      e.em = Math.max(...e.text.map((t) => c.measureText(t).width / 100)) * 0.98 + 0.3;
      e.tall = e.text.length * LINE + 0.34;
    }
    // as large as the sheet allows
    let s = 120,
      spots;
    for (; ; s *= 0.88) {
      let x = 0,
        y = 0,
        row = 0;
      spots = [];
      for (const e of this.L) {
        const f = e.c ? s * 0.72 : s,
          w = Math.min(W, Math.ceil(e.em * f)),
          h = Math.ceil(e.tall * f);
        if (x + w > W) [x, y, row] = [0, y + row + 4, 0];
        spots.push([x, y, w, h, f]);
        x += w + 6;
        row = Math.max(row, h);
      }
      if (y + row <= W) break;
    }
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, W);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    this.L.forEach((e, i) => {
      const [x, y, w, h, f] = spots[i];
      c.font = FONT(f);
      c.letterSpacing = `${-0.02 * f}px`;
      e.text.forEach((t, k) => c.fillText(t, x + w / 2, y + (0.17 + (k + 0.52) * LINE) * f, w));
      e.uv = [x / W, 1 - (y + h) / W, w / W, h / W];
      e.w = e.em * e.h;
      e.d = e.tall * e.h;
    });
    this.tex.needsUpdate = true;
  }
  // how much is in the way of a name that hangs from (x, z), as you see it
  wet(x, z, w, d) {
    const H = this.terra;
    let bad = 0;
    for (let i = 0; i <= 8; i++) {
      const X = x + (i / 8 - 0.5) * w;
      for (const k of [0, 0.5, 1]) if (H.height(X, z + k * d) > -0.35) bad++;
      // it is read from where you first see the world: is anything between?
      const Z = z + d * 0.5,
        ex = this.eye ? this.eye.x - X : 0,
        ez = this.eye ? this.eye.z - Z : 1,
        L = Math.hypot(ex, ez),
        up = this.eye ? this.eye.y / L : 0.4;
      for (let s = 1.2; s < 30; s *= 1.3)
        if (H.height(X + (ex / L) * s, Z + (ez / L) * s) > s * up - (s > 5 ? 1.7 : 0)) {
          bad += 0.8;
          break;
        }
    }
    for (const [a, b, rw, rd] of this.busy) if (Math.abs(a - x) < rw + w / 2 + 0.3 && b + rd > z - 0.3 && b - rd < z + d + 0.3) bad += 6;
    return bad;
  }
  // a name has to lie nearer to its own shore than to any other
  astray(e, x, z) {
    const gap = (L) => Math.hypot(L.x - x, L.z - z) - L.R,
      own = e.c ? [e.c.land] : e.I.lands,
      near = Math.min(...own.map(gap));
    let bad = 0;
    for (const I of e.c ? [e.I] : this.terra.map.isles) if (e.c || (I !== e.I && Math.abs(I.x - x) < 60)) for (const L of I.lands) if (!own.includes(L) && !(e.c && L.main)) bad = Math.max(bad, near + 0.8 - gap(L));
    return bad * 3;
  }
  place(e) {
    // as large as it will be when the whole world is in view
    const { I, c } = e,
      far = this.eye && !c ? Math.hypot(this.eye.x - I.x, this.eye.y, this.eye.z - I.z - I.rz) : 0,
      grow = far ? clamp(11 / ((e.h * LINE * this.unit * this.eye.y) / far / far), 1, 1.9) : 1,
      w = e.w * grow,
      d = e.d * grow;
    this.busy = this.busy.filter((b) => b[4] !== e);
    // which shore it belongs to
    const own = c ? (c.land && !c.land.main ? { x: c.land.x, z: c.land.z, rx: c.land.R, rz: c.land.R } : null) : I,
      A = !own ? null : { x: c ? c.x * 0.5 + own.x * 0.5 : I.x, z: own.z, rx: own.rx, rz: own.rz };
    let best = null;
    const all = [];
    if (A)
      for (let k = 0; k < 15 && (!best || k < 9 || best[0] > 0.6 + k * 0.12); k++) {
        const dx = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.17 * A.rx;
        // down from the middle until the water begins, and a little on
        let shore = null;
        for (let z = A.z - (k > 8 ? A.rz * 0.3 : 0); z < A.z + A.rz + 9; z += 0.5) {
          if (this.terra.height(A.x + dx, z) > -0.35) shore = null;
          else shore ??= z;
          if (shore === null || z < shore + 0.5) continue;
          const cost = this.wet(A.x + dx, z, w, d) + Math.abs(dx) * 0.09 + (z - shore) * 0.16 + this.astray(e, A.x + dx, z);
          if (!best || cost < best[0]) best = [cost, A.x + dx, z];
          all.push([cost, A.x + dx, z]);
          if (z > shore + 3.5) break;
        }
      }
    if (c && (!best || best[0] > 2.5)) {
      // no water of its own: on the ground, at the feet of its people
      const k = Math.min(1, (c.r * 1.5) / w);
      Object.assign(e, { x: c.x, z: c.z + c.r * 0.93 - d * k, y: c.y, k, sea: false });
      c.nm = { x: e.x, z: e.z, w: w * k, d: d * k };
    } else {
      Object.assign(e, { x: best?.[1] ?? I.x, z: best?.[2] ?? I.z + I.rz + 1, y: 0, k: 1, sea: true });
      this.busy.push([e.x, e.z + d / 2, w / 2, d / 2, e]);
    }
    // other places near the same shore, for when a mountain or another name is in front of the first
    e.spots = [[e.x, e.z]];
    if (e.sea)
      for (const [, x, z] of all.filter((q) => q[0] < best[0] + 4).sort((a, b) => a[0] - b[0])) if (e.spots.length < 7 && e.spots.every((q) => Math.abs(q[0] - x) > w * 0.2 || Math.abs(q[1] - z) > d * 0.8)) e.spots.push([x, z]);
    if (!c) I.name = { x: e.x, z: e.z + e.d / 2, w: e.w, h: e.d };
  }
  /** where the world is first seen from. Every name finds its place again, so that as many as can be are in view */
  from(eye, unit) {
    this.unit = unit; // pixels for something one wide, one away
    if (this.eye && this.eye.distanceTo(eye) < 5) return;
    this.eye = eye.clone();
    this.busy = this.busy.filter((b) => !b[4]);
    for (const e of this.L) if (e.sea) this.place(e);
    this.fill();
    this.wait = 0;
  }
  fill() {
    const { iA, iB, iC, iD } = this.at;
    this.L.forEach((e, i) => {
      iA.setXYZW(i, e.x, e.z + (e.off || 0), e.w, e.d);
      iB.setXYZW(i, ...e.uv);
      iC.setXYZW(i, e.sea ? 0 : 1, !e.sea && /snow|salt|sand/.test(e.c.ground) ? 1 : 0, e.y, 0);
      e.size ??= e.k;
      e.a ??= 0;
      iD.setXYZ(i, e.size, e.a, 0);
    });
    for (const k in this.at) this.at[k].needsUpdate = true;
  }
  /** the name of this place takes the light: you point at it, or are typing it. null for none */
  hover(key) {
    if (key === this.hot) return;
    this.hot = key;
    this.wait = 0;
  }
  rename(key, name) {
    const e = this.L.find((q) => q.g.key === key);
    if (!e) return;
    e.g.name = name;
    this.paint();
    this.place(e);
    this.fill();
  }
  // the four sides of a name on the glass, in CSS pixels
  box(e, k = e.size) {
    const p = this.p,
      H = this.H,
      x0 = e.x - (e.w * k) / 2,
      Z = e.z + (e.off || 0),
      R = [1e9, 1e9, -1e9, -1e9];
    if (this.upright && e.sea) {
      // it hangs from its shore, as wide as it is and straight
      p.set(e.x, 0.1, Z).project(this.cam);
      if (p.z > 1) return null;
      const X = ((p.x + 1) / 2) * this.W,
        Y = ((1 - p.y) / 2) * H,
        s = (H / 2 / Math.tan((this.cam.fov * Math.PI) / 360) / p.set(e.x, 0.1, Z).applyMatrix4(this.cam.matrixWorldInverse).z) * -k;
      return [X - (e.w * s) / 2, Y, X + (e.w * s) / 2, Y + e.d * s];
    }
    for (const [x, z] of [
      [x0, Z],
      [x0 + e.w * k, Z],
      [x0, Z + e.d * k],
      [x0 + e.w * k, Z + e.d * k],
    ]) {
      p.set(x, e.y + 0.05, z).project(this.cam);
      if (p.z > 1) return null;
      const X = ((p.x + 1) / 2) * this.W,
        Y = ((1 - p.y) / 2) * H;
      R[0] = Math.min(R[0], X);
      R[1] = Math.min(R[1], Y);
      R[2] = Math.max(R[2], X);
      R[3] = Math.max(R[3], Y);
    }
    return R;
  }
  // letters that grow would run up their own beach: how far out they have to float to stay whole
  afloat(e, k) {
    if (!e.sea || (this.map && e.c)) return 0;
    for (let s = 0, far = this.map ? 2.5 : 4; s < far; s += 0.4) {
      let dry = 0;
      for (let i = 0; i <= 12 && !dry; i++) for (const j of [0.1, 0.5, 0.9]) if (this.terra.height(e.x + (i / 12 - 0.5) * e.w * k, e.z + s + e.d * k * j) > -0.1) dry++;
      if (!dry) return s;
    }
    return 0;
  }
  // a name behind a mountain is not a name any more. From high above it is written over the land, as on a map
  hidden(e, k, off) {
    const c = this.cam.position,
      most = this.map ? this.lax : 1;
    let n = 0;
    for (let i = 0; i < 26; i++) {
      const x = e.x + ((i % 13) / 12 - 0.5) * e.w * k * 0.96,
        z = e.z + off + e.d * k * (i < 13 ? 0.7 : 0.3),
        L = Math.hypot(c.x - x, c.z - z),
        up = (c.y - e.y) / L;
      for (let s = this.map && !e.c ? 0.3 : 1.2; s < Math.min(L, 40); s += Math.min(s * 0.32, 1.2))
        if (this.terra.height(x + ((c.x - x) / L) * s, z + ((c.z - z) / L) * s) > e.y + s * up + (s > 5 ? -0.3 : 0.1)) {
          if (++n > most) return true;
          break;
        }
    }
    return false;
  }
  /** quiet: nobody should be named now, because you are looking at someone or at a work */
  step(dt, cam, W, H, quiet, all) {
    Object.assign(this, { cam, W, H });
    this.p ||= new THREE.Vector3();
    this.upright = !quiet && this.stand > 0.5;
    this.map = !quiet && (this.upright || cam.position.y > 28);
    this.mesh.material.depthTest = !this.map;
    const ord = this.map ? 9 : 7; // on the map a name is never lost in smoke
    if (this.mesh.userData.ord !== ord) (this.mesh.userData.ord = ord), this.sorted?.();
    this.wait = (this.wait || 0) - dt;
    if (this.wait <= 0 || all) {
      this.wait = 0.12;
      const taken = this.block ? [...this.block] : []; // what floats above the land comes first
      if (this.map) this.people = this.crowds();
      if (this.upright) this.coasts = this.shores();
      // a great map names few of its places: who needs you, then the largest. The rest are read as you come closer
      const seen = this.map ? this.within() : 0;
      this.many = !this.upright && seen > 70;
      let room = this.upright ? Math.max(7, Math.min(12, W / 130)) : this.many ? 34 : 1e9;
      const asks = this.many ? new Set(this.team.agents.filter((a) => a.state === 'ask').map((a) => a.project)) : null;
      this.order ||= [...this.L].sort((a, b) => b.rank - a.rank);
      const hot = this.hot != null && this.order.find((e) => e.g.key === this.hot);
      let L = this.order;
      if (this.many) {
        this.must = new Set([...L.slice(0, 6), ...L.filter((e) => !e.c && asks.has(e.g.id))]);
        L = [...this.must, ...L.filter((e) => !this.must.has(e))];
      }
      if (this.upright) L = this.first();
      if (hot) L = [hot, ...L.filter((q) => q !== hot)];
      const unseen = this.terra.u.uNameOn.value < 0.05; // while the land still rises
      for (const e of L) {
        e.want = 0;
        if (quiet || room < 1 || (this.upright && e.c)) continue;
        // it only moves while nobody can see it
        const spots = (e.a < 0.05 || unseen) && e.spots?.length > 1 ? e.spots : [null];
        // first where nothing stands before a single letter, then where a peak may touch one
        if (![0, 1, 3].some((lax) => ((this.lax = lax), [1, 0.76].some((less) => spots.some((at) => this.fits(e, at, taken, W, H, less)))))) continue;
        room--;
      }
    }
    if (this.moved) this.fill((this.moved = false));
    const f = all ? 1 : 1 - Math.exp(-dt * 6),
      D = this.at.iD;
    let any = false;
    this.L.forEach((e, i) => {
      const a = e.a + (e.want - e.a) * f,
        s = e.a < 0.02 ? (e.aim ?? e.k) : e.size + ((e.aim ?? e.k) - e.size) * f;
      const lit = e.g.key === this.hot ? 1 : 0,
        off = e.a < 0.02 ? e.out || 0 : (e.off || 0) + ((e.out || 0) - (e.off || 0)) * f,
        l = (e.l || 0) + (lit - (e.l || 0)) * (all ? 1 : 1 - Math.exp(-dt * 10));
      if (Math.abs(off - (e.off || 0)) > 1e-3) {
        e.off = off;
        this.at.iA.setXYZW(i, e.x, e.z + off, e.w, e.d);
        this.at.iA.needsUpdate = true;
      }
      if (Math.abs(a - e.a) + Math.abs(s - e.size) + Math.abs(l - (e.l || 0)) < 1e-4) return;
      e.l = l;
      e.a = a;
      e.size = s;
      D.setXYZ(i, s, a, l);
      any = true;
    });
    if (any) D.needsUpdate = true;
  }
  // from afar few places are named: the large and the near, and whoever needs you. The rest when you point at them
  first() {
    const c = this.cam.position,
      asks = new Set(this.team.agents.filter((a) => a.state === 'ask').map((a) => this.team.groups[a.project]?.root ?? a.project)),
      L = this.L.filter((e) => !e.c);
    for (const e of L) e.worth = (Math.sqrt(e.g.size) + 2 + (asks.has(e.g.id) ? 4 : 0)) / Math.hypot(c.x - e.x, c.z - e.z) ** 0.6;
    return [...L.sort((a, b) => b.worth - a.worth), ...this.L.filter((e) => e.c)];
  }
  // every land as it stands on the glass, from its peak to its near shore
  shores() {
    const L = [],
      p = this.p,
      on = (x, y, z) => (p.set(x, y, z).project(this.cam), [((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H, p.z]);
    for (const I of this.terra.map.isles)
      for (const M of I.lands) {
        const [l, y, z] = on(M.x - M.R * 0.85, 0, M.z),
          [r] = on(M.x + M.R * 0.85, 0, M.z),
          [, low] = on(M.x, 0, M.z + M.R * 0.7),
          [, top] = on(M.x, M.top ? M.top.y * 0.8 : 1, M.z);
        if (z < 1) L.push([l, Math.min(top, y) - 3, r, low + 2, I]);
      }
    for (const c of this.terra.map.cells) {
      if (!c.court) continue;
      const [l, y, z] = on(c.x - 2.6, c.y, c.z),
        [r] = on(c.x + 2.6, c.y, c.z),
        [, top] = on(c.x, c.y + 6.5, c.z);
      if (z < 1) L.push([l, top, r, y]);
    }
    return L;
  }
  // how many islands are in view
  within() {
    let n = 0;
    for (const I of this.terra.map.isles) {
      this.p.set(I.x, 0, I.z).project(this.cam);
      if (this.p.z < 1 && Math.abs(this.p.x) < 1 && Math.abs(this.p.y) < 1) n++;
    }
    return n;
  }
  // from high above a name keeps off the places where people live, as they stand on the glass
  over(R, e) {
    if (e.c) return false;
    const c = this.cam.position,
      far = Math.hypot(c.x - e.x, c.z - e.z);
    return this.people.some((p) => p[2] < far && p[0] > R[0] - 2 && p[0] < R[2] + 2 && p[1] > R[1] && p[1] < R[3]);
  }
  crowds() {
    const L = [],
      c = this.cam.position,
      p = this.p;
    for (const q of this.terra.map.cells)
      for (const [x, z] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.6]]) {
        p.set(q.x + x * q.r, q.y + 0.6, q.z + z * q.r).project(this.cam);
        L.push([((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H, Math.hypot(c.x - q.x, c.z - q.z)]);
      }
    for (const I of this.terra.map.isles)
      for (const M of I.lands || [])
        if (M.top)
          for (const k of [1, 0.6]) {
            p.set(M.x + M.top.x, M.top.y * k, M.z + M.top.z).project(this.cam);
            L.push([((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H, Math.hypot(c.x - M.x, c.z - M.z)]);
          }
    return L;
  }
  // do letters that stand on the glass have land behind them instead of water?
  ashore(R) {
    const c = this.cam.position,
      p = this.p;
    for (let i = 0; i <= 10; i++)
      for (const j of [0.15, 0.5, 0.85]) {
        p.set(((R[0] + (R[2] - R[0]) * (i / 10)) / this.W) * 2 - 1, 1 - ((R[1] + (R[3] - R[1]) * j) / this.H) * 2, 0.5).unproject(this.cam).sub(c);
        if (p.y >= 0) return true;
        const far = -c.y / p.y, // where it meets the sea
          up = c.y / (far * Math.hypot(p.x, p.z));
        for (let s = 0; s * up < 14; s += 0.5) {
          const k = far - s / Math.hypot(p.x, p.z);
          if (this.terra.height(c.x + p.x * k, c.z + p.z * k) > s * up - 0.1) return true;
        }
      }
    return false;
  }
  // is there room for it here, and is it in view?
  fits(e, at, taken, W, H, less = 1) {
    const was = [e.x, e.z],
      air = this.many ? 40 : 6;
    if (at) [e.x, e.z] = at;
    const no = () => {
      [e.x, e.z] = was;
      return false;
    };
    // measured from its shore, not from where it floats now: or its size would depend on itself and never settle
    const o0 = e.off;
    e.off = 0;
    let R = this.box(e, e.k);
    e.off = o0;
    if (!R || R[2] < 0 || R[0] > W || R[3] < 0 || R[1] > H) return no();
    // letters, as tall as they come out on the glass
    const px = (R[3] - R[1]) / e.tall,
      still = this.upright && 12.5 + Math.max(5 * clamp(Math.sqrt(e.g.size) / 9), 11 * clamp(1.4 - this.terra.map.isles.length / 7)),
      least = still || (e.c ? 9 : 11),
      most = still || (e.c ? 24 : 40);
    if (e.c && px < 7.5) return no();
    const k = still ? (e.k * still) / px : e.k * clamp(clamp(px, least, most) / px, 0.3, !e.sea ? 1 : this.many ? 4 : 1.9) * less;
    if ((px * k) / e.k < (e.c ? 7 : 5)) return no();
    let off = still ? 0 : this.afloat(e, k);
    e.off = off;
    R = this.box(e, k);
    if (still) {
      const rim = Math.max(10, W * 0.026), // clear of the edge of the picture
        hit = () => !R || R[0] < rim || R[2] > W - rim || R[3] > H - 6 || this.coasts.some((q) => R[0] < q[2] && R[2] > q[0] && R[1] + 3 < q[3] && R[3] > q[1]) || taken.some((q) => R[0] < q[2] + 14 && R[2] > q[0] - 14 && R[1] < q[3] + 8 && R[3] > q[1] - 8) || this.ashore(R);
      // if a shore is in the way, a little further out
      while (hit() && (off += 1.2) < 5) (e.off = off), (R = this.box(e, k));
    }
    e.off = o0;
    if (still && off >= 5) return no();
    if (!still && R && this.map && !this.lax && (R[0] < 4 || R[2] > W - 4)) return no(); // whole, if there is a place for it
    if (!still && (!R || (this.map && !(this.many && this.must.has(e)) && this.over(R, e)) || taken.some((q) => R[0] < q[2] + air && R[2] > q[0] - air && R[1] < q[3] + air / 2 && R[3] > q[1] - air / 2) || this.hidden(e, k, off))) return no();
    taken.push(R);
    e.want = 1;
    e.aim = k;
    e.out = off;
    if (at && (at[0] !== was[0] || at[1] !== was[1])) this.moved = true;
    return true;
  }
  /** where the names stand or are about to, on the glass. Whatever else is written on the sea keeps off them */
  places() {
    return this.L.filter((e) => e.want).map((e) => this.box(e, e.aim)).filter(Boolean);
  }
  /** which name is under the finger */
  hit(x, y) {
    for (const e of this.order || [])
      if (e.a > 0.5) {
        const R = this.box(e);
        if (R && x > R[0] - 6 && x < R[2] + 6 && y > R[1] - 6 && y < R[3] + 6) return { ...e, rect: R, px: (R[3] - R[1]) / e.tall };
      }
    return null;
  }
}
/** the letters have to be there before they are painted */
export async function names(...a) {
  try {
    await Promise.race([Promise.all([document.fonts.load('600 100px "Host Grotesk"'), document.fonts.load('600 100px Host')]), new Promise((r) => setTimeout(r, 900))]);
  } catch {
    /* the system's own letters will do */
  }
  return new Names(...a);
}
