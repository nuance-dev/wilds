// What the sea has to say, in a few words: how many need you, how many are asleep.
// Over the whole world it stands far out on the water, under the sky, with its reflection at its feet.
// At an island it lies on open water near it, like the names.
import * as THREE from 'three';
import { LIGHT } from './gl.js';
import { raw } from './terra.js';

const CAP = { w: 1024, h: 128, size: 92 }, // of the sheet one line is painted on
  FOOT = 0.7, // how far the reflection reaches down, in lines
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  V3 = THREE.Vector3;

const VS = /* glsl */ `precision highp float; in vec2 position; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uO,uX,uY; uniform float uUp; out vec2 v;
void main(){ v=vec2(position.x,mix(0.,-${FOOT.toFixed(2)}*uUp,1.-position.y)+position.y); gl_Position=projectionMatrix*viewMatrix*vec4(uO+uX*(v.x-.5)+uY*v.y,1.); }`;
const FS = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D tInk,tNoise; uniform vec4 uSay; uniform float uWide; ${LIGHT}
void main(){ vec2 q=v; float a=uSay.x,down=step(v.y,0.); vec2 g=vec2(v.x*uWide,v.y);
  vec2 n=texture(tNoise,g*vec2(.10,.45)+uTime*vec2(.004,.030)).rg-.5;
  if(down>0.){ q.y=-v.y*1.35; q+=vec2(n.x*.10/uWide*8.,n.y*.5)*smoothstep(0.,.4,-v.y); a*=.32*smoothstep(-${FOOT.toFixed(2)},-.02,v.y); } else q+=n*vec2(.004,.03)*uSay.z;
  if(q.x<=0.||q.x>=1.||q.y>=1.) discard;
  vec4 t=texture(tInk,vec2(q.x,q.y)); float word=smoothstep(.34,.60,t.r+t.g),num=t.r/max(t.r+t.g,.01);
  // the number burns like the stones of those who ask. It is what you came to read
  vec3 c=mix(vec3(2.5,2.4,2.2),mix(vec3(3.4,.26,.07),vec3(4.4,.55,.12),.5+.5*sin(uTime*1.7+q.x*9.+n.r*4.)),num*uSay.w); c*=1.+uSay.y*.55;
  float dark=(1.-down)*smoothstep(.0,.8,t.b)*.42; a=max(word*a,dark*a); if(a<.004) discard; o=vec4(c*word*uSay.x*(down>0.?.32*smoothstep(-${FOOT.toFixed(2)},-.02,v.y):1.),a); }`;

export class Lines {
  constructor(scene, noise) {
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    this.g.setIndex([0, 1, 2, 0, 2, 3]);
    this.noise = noise;
    this.scene = scene;
    this.L = [];
    this.want = [];
    this.wait = 0;
    this.p = new V3();
  }
  row() {
    const c = Object.assign(document.createElement('canvas'), { width: CAP.w, height: CAP.h }),
      tex = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }),
      u = { tInk: { value: tex }, tNoise: { value: this.noise }, uO: { value: new V3() }, uX: { value: new V3() }, uY: { value: new V3() }, uUp: { value: 1 }, uWide: { value: 8 }, uSay: { value: new THREE.Vector4() } },
      o = new THREE.Mesh(this.g, raw(VS, FS, u, { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    o.frustumCulled = false;
    o.visible = false;
    o.userData = { lit: o.material, noShadow: 1, ord: 9 };
    this.scene.add(o);
    this.fresh?.();
    return { c, tex, u, o, a: 0, over: 0, sig: '' };
  }
  /** what there is to say, first line first: { n, words, burn }. The same lines again cost nothing */
  offer(list) {
    this.want = list;
    while (this.L.length < list.length) this.L.push(this.row());
  }
  paint(e, { n, words, burn }) {
    const g = e.c.getContext('2d'),
      num = String(n),
      rest = ` ${words}`;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000';
    g.fillRect(0, 0, CAP.w, CAP.h);
    g.globalCompositeOperation = 'lighter';
    g.font = `640 ${CAP.size}px "Host Grotesk", Host, system-ui, sans-serif`;
    g.letterSpacing = '-1.5px';
    g.textBaseline = 'alphabetic';
    const a = g.measureText(num).width,
      w = a + g.measureText(rest).width,
      k = Math.min(1, (CAP.w - 60) / w),
      x = (CAP.w - w * k) / 2,
      put = (blur) => {
        g.filter = blur ? `blur(${blur}px)` : 'none';
        g.setTransform(k, 0, 0, k, x, CAP.h * 0.8);
        g.fillStyle = blur ? '#00f' : '#f00';
        g.fillText(num, 0, 0);
        g.fillStyle = blur ? '#00f' : '#0f0';
        g.fillText(rest, a, 0);
      };
    put(11);
    put(0);
    g.filter = 'none';
    e.tex.needsUpdate = true;
    e.part = (w * k) / CAP.w; // how much of the sheet the words take
    e.burn = burn ? 1 : 0;
    e.sig = `${n} ${words}`;
  }
  /** where a line is on the glass: [x0, y0, x1, y1], or nothing while it cannot be read */
  rects() {
    return this.want.map((_, i) => {
      const e = this.L[i];
      return e.a > 0.6 && e.on ? e.box : null;
    });
  }
  /** the places they take, for the names to keep off */
  get taken() {
    return this.L.filter((e) => e.on && e.box).map((e) => e.box);
  }
  // where they go. far: they stand on the horizon side of the islands, as near the middle as there is room
  seat({ cam, W, H, far, shores, clearing, near }) {
    const n = this.want.length,
      wide = Math.max(...this.want.map((_, i) => this.L[i].part)) * CAP.w;
    if (far) {
      const size = clamp(W / 34, 25, 44),
        w = ((wide * size) / CAP.size) * 1.04,
        h = size * 1.12 * n,
        p = this.p.set(0, 0, -1).transformDirection(cam.matrixWorld),
        flat = p.setY(0).normalize().multiplyScalar(4000).add(cam.position).setY(0).project(cam),
        sky = ((1 - flat.y) / 2) * H,
        L = shores();
      let best = null;
      for (let y = Math.max(sky + size * 0.6, size * 2.6); y < sky + H * 0.34; y += 6)
        for (const u of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) {
          const x = u * W,
            R = [x - w / 2, y - h, x + w / 2, y + size * 0.45];
          if (R[0] < 12 || R[2] > W - 12 || L.some((q) => R[0] < q[2] + 12 && R[2] > q[0] - 12 && R[1] < q[3] + 6 && R[3] > q[1] - 8)) continue;
          const cost = Math.abs(u - 0.5) * 260 + Math.abs(y - sky - size * 1.7);
          if (!best || cost < best[0]) best = [cost, x, y];
        }
      if (best) {
        const [, x, y] = best,
          d = this.p.set((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(cam).sub(cam.position);
        if (d.y < 0) return { at: cam.position.clone().addScaledVector(d, -(cam.position.y - 0.12) / d.y), up: 1, size };
      }
    }
    const size = W < 560 ? 23 : 29,
      at = clearing(near, size * 1.5 * n + 12, Math.min(W - 24, (wide * size) / CAP.size + 24));
    return at ? { at, up: 0, size } : null;
  }
  /** calm: the eye rests. still: a single picture, everything at once */
  step(dt, { calm, hide, still, key, ...view }) {
    const { cam, W, H, eye, yaw, pitch, px } = view,
      n = this.want.length;
    this.want.forEach((q, i) => {
      const e = this.L[i];
      // a number changes where it stands. Other words wait until the old ones are gone
      if (e.sig !== `${q.n} ${q.words}` && (e.a < 0.03 || e.words === q.words)) (this.paint(e, q), (e.words = q.words));
    });
    this.wait -= dt;
    if (this.key !== key || this.n !== n) this.good = false;
    else if (this.spot && this.wait < 0) {
      this.wait = 0.2;
      const { shores, far } = view,
        L = this.spot.up ? shores() : [];
      this.good = !!far === !!this.spot.far && this.L.slice(0, n).every(({ box: b }) => b && b[0] > 4 && b[2] < W - 4 && b[1] > 4 && b[3] < H - 4 && !L.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]));
    }
    const gone = this.L.every((e) => e.a < 0.03);
    if (!this.good && n && !hide && (calm || still) && (gone || still)) {
      if (still || !(this.rest > 0)) {
        this.spot = this.seat(view);
        if (this.spot) this.spot.far = !!view.far;
        this.good = !!this.spot;
        this.key = key;
        this.n = n;
        this.wait = 0.4;
        this.rest = 0.5;
      }
      this.rest -= dt;
    }
    const s = this.spot;
    this.L.forEach((e, i) => {
      e.on = i < n && !hide && !!s && this.good && e.words === this.want[i].words;
      e.a = still ? +e.on : e.a + (e.on - e.a) * (1 - Math.exp(-dt * (e.on ? 4 : 10)));
      e.over += ((this.hot === i ? 1 : 0) - e.over) * (1 - Math.exp(-dt * 12));
      e.o.visible = !!s && e.a > 0.01;
      if (!e.o.visible) return void (e.box = null);
      const m = px * eye.distanceTo(s.at) * (s.size / CAP.size),
        lie = s.up ? Math.PI / 2 - pitch : clamp(0.72 - pitch, 0, 0.5),
        up = Math.sin(lie),
        back = Math.cos(lie),
        c = Math.cos(yaw),
        z = Math.sin(yaw),
        tall = s.up ? 1 : 0.88 / Math.max(0.5, Math.sin(Math.min(Math.PI / 2, pitch + lie))),
        X = e.u.uX.value.set(c, 0, -z).multiplyScalar(CAP.w * m),
        Y = e.u.uY.value.set(-z * back, up, -c * back).multiplyScalar(CAP.h * m * tall),
        O = e.u.uO.value.copy(s.at).addScaledVector(Y, s.up ? n - 1 - i - 0.06 : -(i + 1) * 1.02);
      e.o.material.depthTest = !s.up; // its reflection is below the water, and nothing stands in front of it
      if (!s.up) O.y += 0.12;
      e.u.uUp.value = s.up && i === n - 1 ? 1 : 0;
      e.u.uWide.value = CAP.w / CAP.h;
      e.u.uSay.value.set(e.a, e.over, s.up ? 0 : 1, e.burn);
      const B = [1e9, 1e9, -1e9, -1e9];
      for (const u of [-e.part / 2, e.part / 2])
        for (const v of [0.05, 0.95]) {
          const q = this.p.copy(O).addScaledVector(X, u).addScaledVector(Y, v).project(cam);
          if (q.z > 1) return void (e.box = null);
          const x = ((q.x + 1) / 2) * W,
            y = ((1 - q.y) / 2) * H;
          B[0] = Math.min(B[0], x);
          B[1] = Math.min(B[1], y);
          B[2] = Math.max(B[2], x);
          B[3] = Math.max(B[3], y);
        }
      e.box = B;
    });
  }
}
