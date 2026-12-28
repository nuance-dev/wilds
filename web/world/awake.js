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
    this.px = new Uint8Array(N * N * 4);
    this.tex = new THREE.DataTexture(this.px, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    U.tAwake.value = this.tex;
    this.glow = new Float32Array(N * N); // light of the fires on the ground
    this.held = [null, null];
    this.turn = 0;
    this.fires = '';
    this.sum = '';
    this.wait = 0;
    this.moving = false;
  }
  // the island you point at takes the sun. Its shape goes to one of two places in turn, so that the last one can fade meanwhile
  // shade: how much darker the rest becomes. It comes slowly and stays a moment, so that a hand passing over the map does not make it flicker
  point(I, map, dt, still, shade = 1) {
    const v = U.uHot.value;
    this.stay = I ? 0.35 : (this.stay || 0) - dt;
    const dim = this.stay > 0 ? shade : 0;
    v.z = still ? dim : Math.abs(dim - v.z) < 0.004 ? dim : v.z + (dim - v.z) * (1 - Math.exp(-dt * 5));
    if (I !== this.hot) {
      this.hot = I;
      if (I && I !== this.held[this.turn]) {
        if (I === this.held[1 - this.turn]) this.turn = 1 - this.turn;
        else {
          this.turn = 1 - this.turn;
          this.held[this.turn] = I;
          this.shape(I, map.box, this.turn + 2);
          v.setComponent(this.turn, 0);
        }
      }
    }
    for (const i of [0, 1]) {
      const to = I && i === this.turn ? 1 : 0,
        a = v.getComponent(i);
      v.setComponent(i, still ? to : Math.abs(to - a) < 0.004 ? to : a + (to - a) * (1 - Math.exp(-dt * (to ? 11 : 6))));
    }
  }
  shape(I, B, at) {
    const w = (B.x1 - B.x0) / N,
      h = (B.z1 - B.z0) / N;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = B.x0 + (i + 0.5) * w,
          z = B.z0 + (j + 0.5) * h;
        let d = 9;
        for (const L of I.lands) d = Math.min(d, Math.hypot(L.x - x, L.z - z) - L.R);
        this.px[(j * N + i) * 4 + at] = 255 * (1 - soft(-0.5, 3, d));
      }
    this.tex.needsUpdate = true;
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
  // fires: [x, z, how far it reaches, how bright]
  step(dt, map, actors, still, fires) {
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
    const key = fires.map((f) => f.map((v) => v.toFixed(1)).join()).join(' ');
    if (key !== this.fires || this.moving) {
      this.fires = key;
      this.burn(map, fires);
      this.dirty = true;
    }
    if (!this.moving && !this.dirty) return;
    this.dirty = false;
    const k = still ? 1 : 1 - Math.exp(-dt * 1.6);
    let far = 0;
    for (let i = 0; i < this.now.length; i++) {
      const d = this.want[i] - this.now[i];
      this.now[i] += d * k;
      if (Math.abs(d) > far) far = Math.abs(d);
      this.px[i * 4] = this.now[i] * 255 + 0.5;
      this.px[i * 4 + 1] = this.glow[i] * 255;
    }
    this.tex.needsUpdate = true;
    this.moving = far > 0.004;
  }
  burn(map, fires) {
    const B = map.box,
      sx = N / (B.x1 - B.x0),
      sz = N / (B.z1 - B.z0),
      G = this.glow;
    G.fill(0);
    for (const [x, z, r, v] of fires) {
      const X = (x - B.x0) * sx - 0.5,
        Z = (z - B.z0) * sz - 0.5;
      for (let j = Math.max(0, Math.floor(Z - r * sz)); j <= Math.min(N - 1, Z + r * sz); j++)
        for (let i = Math.max(0, Math.floor(X - r * sx)); i <= Math.min(N - 1, X + r * sx); i++) {
          const d = Math.hypot((i - X) / sx, (j - Z) / sz) / r;
          if (d < 1) G[j * N + i] = Math.max(G[j * N + i], v * (1 - d) ** 1.5);
        }
    }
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
    for (const c of map.cells) if (!on.has(c) && !c.chief) disc(c.x, c.z, c.r + 2, alive.has(c.isle) ? 5 : 9, (v, k) => Math.min(v, 0.5 - k * (alive.has(c.isle) ? 0.36 : 0.5)));
    for (const [c, v] of on) disc(c.x, c.z, c.r + 1.5, 6, (q, k) => Math.max(q, q + (0.5 + 0.5 * v - q) * k));
  }
}
