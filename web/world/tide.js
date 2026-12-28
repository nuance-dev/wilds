// How far each island is under the sea. The land, and all that stands on it, keeps its place, its light and its shadows: only where
// it is drawn goes down (sinks() in gl.js), the water closes over it, runs off it when it comes up, and it dries.
//
//   const tide = new Tide(S)      for the land as it is now
//   tide.set(tide.of(isle), up, dt, wet)      up: 0 under water, 1 in its place. wet: 0 to 1
//   tide.show()                   after the last set of a frame
//   tide.off()                    everything is where it belongs, and costs nothing any more
import * as THREE from 'three';
import { U } from './gl.js';
import { at as ground } from './land.js';
import { clamp, smooth } from './util.js';

// a great weight: slow to start, long to settle, never past its place
export const heave = (t) => {
  t = clamp(t);
  return 1 - (1 - t) ** 3 * (1 + 3 * t);
};

export class Tide {
  constructor({ map, terra }) {
    const B = map.box,
      W = (this.W = B.x1 - B.x0),
      D = (this.D = B.z1 - B.z0),
      N = (this.N = Math.round(clamp(Math.max(W, D) / 1.6, 192, 640))), // the sea is told on a grid this fine which island is where
      at = new Map(map.isles.map((I, i) => [I, i])),
      rounds = map.isles.flatMap((I, i) => I.lands.map((L) => [L.x, L.z, L.R, i]));
    // a name lying in the water and the stacks off a headland go with their island too, however near they are to another one
    for (const [I, i] of at) if (I.name) for (let k = -4; k <= 4; k++) rounds.push([I.name.x + (k / 8) * I.name.w, I.name.z, I.name.h / 2 + 1.2, i]);
    for (const list of Object.values(terra.L)) for (const e of list) if (e.of) rounds.push([e.t[0], e.t[2], e.s[0] + 1.2, at.get(e.of)]);
    this.box = B;
    this.places = at;
    // whose water is whose: every point belongs to the island nearest to it
    this.own = new Uint16Array(N * N);
    const Q = 16; // a square of points at a time: only lands that could be the nearest to one of them are asked
    for (let b = 0; b < N; b += Q)
      for (let a = 0; a < N; a += Q) {
        const mx = B.x0 + ((a + Q / 2) / N) * W,
          mz = B.z0 + ((b + Q / 2) / N) * D,
          far = rounds.map(([cx, cz, r]) => Math.hypot(cx - mx, cz - mz) - r),
          lim = far.reduce((m, d) => Math.min(m, d), 1e9) + Math.hypot(W, D) * (Q / N),
          few = rounds.filter((_, i) => far[i] <= lim);
        for (let j = b; j < Math.min(N, b + Q); j++)
          for (let i = a; i < Math.min(N, a + Q); i++) {
            const x = B.x0 + ((i + 0.5) / N) * W,
              z = B.z0 + ((j + 0.5) / N) * D;
            let least = 1e9;
            for (const [cx, cz, r, k] of few) {
              const d = Math.hypot(cx - x, cz - z) - r;
              if (d < least) {
                least = d;
                this.own[j * N + i] = k;
              }
            }
          }
      }
    // and land is its own island's to the last rock of its shore, even where it reaches towards the next one
    const sx = W / N,
      sz = D / N;
    for (const [I, k] of at)
      for (const L of I.lands) {
        const e = L.R * 1.4,
          dry = (x, z) => ground(L, x - L.x, z - L.z) > -0.1;
        for (let j = Math.max(0, Math.floor((L.z - e - B.z0) / sz)); j < Math.min(N, (L.z + e - B.z0) / sz); j++)
          for (let i = Math.max(0, Math.floor((L.x - e - B.x0) / sx)); i < Math.min(N, (L.x + e - B.x0) / sx); i++) {
            const x = B.x0 + (i + 0.5) * sx,
              z = B.z0 + (j + 0.5) * sz;
            if (dry(x, z) || dry(x - sx * 0.6, z) || dry(x + sx * 0.6, z) || dry(x, z - sz * 0.6) || dry(x, z + sz * 0.6)) this.own[j * N + i] = k;
          }
      }
    this.isles = map.isles.map((I) => {
      let top = 1;
      for (const c of I.cells) top = Math.max(top, c.y + 7);
      for (const L of I.lands) for (const h of L.H) if (h + 0.6 > top) top = h + 0.6;
      if (I.court) top = Math.max(top, terra.height(I.court.x, I.court.z) + (I.court.w ?? I.court.r * 1.8));
      return { I, top: top + 3, up: 1, down: 0, wet: 0, v: 0 };
    });
    // one picture that never changes says whose water it is, and a single row how far down each island is: only that is sent anew
    const who = new Uint8Array(N * N * 4);
    this.own.forEach((o, k) => ((who[k * 4] = o & 255), (who[k * 4 + 1] = o >> 8)));
    this.who = new THREE.DataTexture(who, N, N);
    this.px = new Float32Array(Math.max(1, this.isles.length) * 4);
    this.tex = new THREE.DataTexture(this.px, this.px.length / 4, 1, THREE.RGBAFormat, THREE.FloatType);
    this.who.needsUpdate = true;
    U.tSink.value = this.who;
    U.tRise.value = this.tex;
    U.uSink.value.set(B.x0, B.z0, 1 / W, 1 / D);
  }
  of(isle) {
    return this.isles[this.places.get(isle)];
  }
  // how far up the ground at this place is
  at(x, z) {
    const { N } = this,
      i = Math.floor(clamp((x - this.box.x0) / this.W, 0, 0.999) * N),
      j = Math.floor(clamp((z - this.box.z0) / this.D, 0, 0.999) * N);
    return this.isles[this.own[j * N + i]]?.up ?? 1;
  }
  set(s, up, dt = 0, wet = 0) {
    s.v = dt > 0 ? clamp(((up - s.up) * s.top) / dt / 5) * smooth(0, 0.1, up) : 0;
    s.up = up;
    s.down = s.top * (1 - up);
    s.wet = wet;
  }
  show() {
    const { px, isles } = this;
    if (!isles.length) return;
    isles.forEach((s, k) => px.set([s.down, s.wet, s.v], k * 4));
    this.tex.needsUpdate = true;
  }
  off() {
    U.uSink.value.set(0, 0, 0, 0);
    this.who.dispose();
    this.tex.dispose();
  }
}
