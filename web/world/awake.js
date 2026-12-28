// The sun falls on those who work. An island where everyone rests lies in the shade of a cloud,
// and where one still works, the cloud opens above them. When nobody works anywhere, all of it is in the sun.
import * as THREE from 'three';
import { U } from './gl.js';

const N = 192, // texels each way, for the whole world
  LIT = /work|ask|claims|proven|praise|hire|scold/,
  soft = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

export class Awake {
  constructor() {
    this.now = new Float32Array(N * N).fill(0.5); // .5 the usual sky, 0 shade, 1 always sun
    this.want = new Float32Array(N * N).fill(0.5);
    this.px = new Uint8Array(N * N).fill(128);
    this.tex = new THREE.DataTexture(this.px, N, N, THREE.RedFormat, THREE.UnsignedByteType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    U.tAwake.value = this.tex;
    this.sum = '';
    this.wait = 0;
    this.moving = false;
  }
  // which tribes have someone at work, or someone waiting for you
  read(map, actors) {
    const on = new Map();
    for (const a of actors) {
      if (a.gone) continue;
      const c = a.spot.cell;
      if (!c || !LIT.test(a.act)) continue;
      on.set(c, Math.max(on.get(c) || 0, a.act === 'claims' || a.act === 'proven' ? 0.8 : 1));
    }
    return on;
  }
  step(dt, map, actors, still) {
    this.wait -= dt;
    if (this.wait < 0 || still) {
      this.wait = 0.5;
      const on = this.read(map, actors),
        sum = map.cells.map((c) => (on.get(c) || 0) * 10).join('') + map.world.x + map.box.x0;
      if (sum !== this.sum) {
        this.sum = sum;
        this.paint(map, on);
        this.moving = true;
      }
    }
    if (!this.moving) return;
    const k = still ? 1 : 1 - Math.exp(-dt * 1.6);
    let far = 0;
    for (let i = 0; i < this.now.length; i++) {
      const d = this.want[i] - this.now[i];
      this.now[i] += d * k;
      if (Math.abs(d) > far) far = Math.abs(d);
      this.px[i] = this.now[i] * 255 + 0.5;
    }
    this.tex.needsUpdate = true;
    this.moving = far > 0.004;
  }
  paint(map, on) {
    const B = map.box,
      w = B.x1 - B.x0,
      h = B.z1 - B.z0,
      T = this.want;
    U.uAwake.value.set(B.x0, B.z0, 1 / w, 1 / h);
    T.fill(0.5);
    if (!on.size) return;
    const disc = (x, z, r, edge, f) => {
      const R = r + edge,
        i0 = Math.max(0, Math.floor(((x - R - B.x0) / w) * N)),
        i1 = Math.min(N - 1, Math.ceil(((x + R - B.x0) / w) * N)),
        j0 = Math.max(0, Math.floor(((z - R - B.z0) / h) * N)),
        j1 = Math.min(N - 1, Math.ceil(((z + R - B.z0) / h) * N));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const d = Math.hypot(B.x0 + ((i + 0.5) / N) * w - x, B.z0 + ((j + 0.5) / N) * h - z);
          T[j * N + i] = f(T[j * N + i], 1 - soft(r, R, d));
        }
    };
    const alive = new Set([...on.keys()].map((c) => c.isle));
    for (const c of map.cells) if (!on.has(c) && !c.chief) disc(c.x, c.z, c.r + 2, alive.has(c.isle) ? 5 : 9, (v, k) => Math.min(v, 0.5 - k * (alive.has(c.isle) ? 0.26 : 0.5)));
    for (const [c, v] of on) disc(c.x, c.z, c.r + 1.5, 6, (q, k) => Math.max(q, q + (0.5 + 0.5 * v - q) * k));
  }
}
