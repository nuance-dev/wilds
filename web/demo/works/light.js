// A small studio for things on a table: many soft shadows added up over a few frames, so that a still picture
// settles into the light of a real room. While something moves it shows the first few samples, always the same ones.
import * as THREE from 'three';
import { through } from './kit.js';

const AIM = new THREE.Vector3(),
  P = new THREE.Vector3(),
  U = new THREE.Vector3(),
  V = new THREE.Vector3();
const halton = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};
const quad = (frag, uniforms) =>
  new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 u;' + frag,
  });

export class Studio {
  // size: radius of what the shadows must cover. sun: how bright, warm and wide it is. sky: colour and strength of the dome.
  constructor(canvas, { size = 3, map = 1024, back = '#ffffff', grade = '', renderer } = {}) {
    const r = (this.renderer =
      renderer || new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.autoClear = true;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(back);
    this.camera = new THREE.PerspectiveCamera(24, 1, 1, 420);
    this.target = new THREE.Vector3();
    this.sun = { dir: new THREE.Vector3(0.5, 0.8, 0.4), color: new THREE.Color('#fff1dc'), power: 3, wide: 0.05 };
    this.sky = { color: new THREE.Color('#dfeaf2'), power: 2.4 };
    this.size = size;
    this.lamps = [0, 1].map(() => {
      const l = new THREE.DirectionalLight();
      l.castShadow = true;
      l.shadow.mapSize.set(map, map);
      Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 6 });
      l.shadow.bias = -0.0006;
      l.shadow.normalBias = size * 0.007;
      l.shadow.radius = 1.5;
      this.scene.add(l, l.target);
      return l;
    });
    this.fill = new THREE.HemisphereLight('#ffffff', '#b9b2a8', 0.35);
    this.scene.add(this.fill);
    const rt = (type) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: type === THREE.HalfFloatType, samples: 0 });
    this.one = rt(THREE.HalfFloatType);
    this.sum = [0, 1].map(
      () =>
        new THREE.WebGLRenderTarget(4, 4, {
          type: THREE.FloatType,
          depthBuffer: false,
          minFilter: THREE.NearestFilter,
          magFilter: THREE.NearestFilter,
        }),
    );
    this.add = quad('uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=mix(texture2D(a,u),min(texture2D(b,u),vec4(12.)),k);}', {
      a: { value: null },
      b: { value: null },
      k: { value: 1 },
    });
    this.out = quad(
      `uniform sampler2D a;uniform float ex;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 c=texture2D(a,u).rgb*ex;${grade}
      vec3 x=max(vec3(0.),c-.004);c=pow((x*(6.2*x+.5))/(x*(6.2*x+1.7)+.06),vec3(1.))*.96+.01;c+=(h(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(c,1.);}`,
      { a: { value: null }, ex: { value: 1 } },
    );
    this.flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.add);
    this.flat.frustumCulled = false;
    this.fs = new THREE.Scene().add(this.flat);
    this.fc = new THREE.Camera();
    this.n = 0;
  }
  resize(w, h) {
    this.renderer.setSize(w, h, false);
    for (const t of [this.one, ...this.sum]) t.setSize(w, h);
    this.w = w;
    this.h = h;
    this.moved();
  }
  moved() {
    this.n = 0;
  }
  // makes the shaders in the background, where the browser can
  async ask() {
    this.renderer.setRenderTarget(this.one);
    const all = [this.renderer.compileAsync(this.scene, this.camera)];
    for (const [m, to] of [
      [this.add, this.sum[1]],
      [this.out, null],
    ]) {
      this.flat.material = m;
      this.renderer.setRenderTarget(to);
      all.push(this.renderer.compileAsync(this.fs, this.fc));
    }
    this.renderer.setRenderTarget(null);
    await Promise.all(all);
  }
  // uses everything once, one thing at a time and with a pause between them, so that the first picture asks nothing new of the chip
  async rehearse(rest) {
    const { renderer: r, scene, camera: c } = this,
      g = r.getContext(),
      L = [];
    scene.traverse((o) => o.isMesh && L.push([o, o.layers.mask]));
    // one of each kind is enough
    const seen = new Set(),
      kinds = L.filter(([o]) => {
        const k = [o.material].flat().map((m) => m.uuid) + ' ' + o.castShadow + !!o.isInstancedMesh + Object.keys(o.geometry.attributes);
        return !seen.has(k) && seen.add(k);
      });
    for (const [it] of kinds) {
      for (const [o, mask] of L) o.layers.mask = o === it ? mask : 0;
      r.setRenderTarget(this.one);
      r.render(scene, c);
      r.setRenderTarget(null);
      for (const [o, mask] of L) o.layers.mask = mask;
      await through(g);
      await rest?.();
    }
  }
  // adds k samples and shows the sum
  draw(k = 4, most = 160) {
    const {
      renderer: r,
      camera: c,
      lamps: [a, b],
      sun,
      sky,
      size,
    } = this;
    if (this.n >= most) return false;
    c.aspect = this.w / this.h;
    c.lookAt(this.target);
    U.set(0, 1, 0).cross(sun.dir).normalize();
    V.copy(sun.dir).normalize().cross(U);
    for (let i = 0; i < k; i++) {
      const j = ++this.n,
        s = halton(j, 2),
        q = halton(j, 3),
        o = Math.sqrt(s) * sun.wide,
        w = q * 6.2832;
      P.copy(sun.dir)
        .normalize()
        .addScaledVector(U, o * Math.cos(w))
        .addScaledVector(V, o * Math.sin(w))
        .normalize();
      a.position
        .copy(P)
        .multiplyScalar(size * 3)
        .add(AIM.set(0, 0, 0));
      a.color.copy(sun.color);
      a.intensity = sun.power;
      // the dome, brighter overhead
      const y = Math.sqrt(1 - halton(j, 5) * 0.97),
        z = Math.sqrt(1 - y * y),
        v = halton(j, 7) * 6.2832;
      b.position.set(z * Math.cos(v), y, z * Math.sin(v)).multiplyScalar(size * 3);
      b.color.copy(sky.color);
      b.intensity = sky.power;
      c.setViewOffset(this.w, this.h, halton(j, 2) - 0.5, halton(j, 3) - 0.5, this.w, this.h);
      r.setRenderTarget(this.one);
      r.render(this.scene, c);
      this.flat.material = this.add;
      const u = this.add.uniforms;
      u.a.value = this.sum[0].texture;
      u.b.value = this.one.texture;
      u.k.value = 1 / j;
      r.setRenderTarget(this.sum[1]);
      r.render(this.fs, this.fc);
      this.sum.reverse();
    }
    this.flat.material = this.out;
    this.out.uniforms.a.value = this.sum[0].texture;
    r.setRenderTarget(null);
    r.render(this.fs, this.fc);
    return true;
  }
  dispose() {
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) m?.dispose?.();
    });
    for (const t of [this.one, ...this.sum]) t.dispose();
    for (const l of this.lamps) l.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
// Stills of all the models take turns with one renderer.
let shared = null;
export const stillRenderer = () =>
  (shared ||= new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, preserveDrawingBuffer: true }));

// Turning with a finger, a wheel or the arrow keys, with some weight.
export function turntable(st, studio, view, { low = 0.05, high = 1.45, near = 0.6, far = 1.5, onTap } = {}) {
  let vx = 0,
    vy = 0,
    at = null,
    gone = 0;
  const fingers = new Map(),
    cv = studio.renderer.domElement;
  cv.style.touchAction = 'none';
  st.on(cv, 'pointerdown', (e) => {
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    cv.setPointerCapture(e.pointerId);
    at = [e.clientX, e.clientY];
    gone = 0;
    vx = vy = 0;
  });
  st.on(cv, 'pointermove', (e) => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    if (fingers.size === 2) {
      const o = [...fingers].find(([id]) => id !== e.pointerId)[1],
        a = Math.hypot(p[0] - o[0], p[1] - o[1]),
        b = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
      view.zoom = Math.min(far, Math.max(near, (view.zoom * a) / b));
    } else {
      vx = -dx * 0.0075;
      vy = dy * 0.006;
      view.turn += vx;
      view.tilt += vy;
    }
    gone += Math.abs(dx) + Math.abs(dy);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    view.dirty = view.held = true;
  });
  st.on(cv, 'pointerup pointercancel', (e) => {
    fingers.delete(e.pointerId);
    view.held = false;
    if (gone < 6 && at && e.type === 'pointerup') onTap?.(e);
  });
  st.on(
    cv,
    'wheel',
    (e) => {
      e.preventDefault();
      view.zoom = Math.min(far, Math.max(near, view.zoom * Math.exp(e.deltaY * 0.001)));
      view.dirty = true;
    },
    { passive: false },
  );
  st.on(st.app, 'keydown', (e) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!k || e.target.matches('input,[role=slider]')) return;
    e.preventDefault();
    vx = k[0] * 0.05;
    vy = k[1] * 0.04;
  });
  return (dt) => {
    if (!view.held && Math.abs(vx) + Math.abs(vy) > 0.0006) {
      const f = Math.exp(-dt * 5);
      vx *= f;
      vy *= f;
      view.turn += vx;
      view.tilt += vy;
      view.dirty = true;
    }
    view.tilt = Math.min(high, Math.max(low, view.tilt));
  };
}
