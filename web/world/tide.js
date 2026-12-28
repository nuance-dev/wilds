// How far each island is under the sea. The land, and all that stands on it, keeps its place, its light and its shadows: only where
// it is drawn goes down (sinks() in gl.js), the water closes over it, runs off it when it comes up, and it dries.
//
//   const tide = new Tide(S)      for the land as it is now
//   tide.set(tide.of(isle), up, dt, wet)      up: 0 under water, 1 in its place. wet: 0 to 1
//   tide.show()                   after the last set of a frame
//   tide.off()                    everything is where it belongs, and costs nothing any more
import * as THREE from 'three';
import { U } from './gl.js';
import { clamp, smooth } from './util.js';

const N = 192; // the sea is told on a grid this fine which island is where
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
      at = new Map(map.isles.map((I, i) => [I, i])),
      rounds = [...map.cells.map((c) => [c.x, c.z, c.r, at.get(c.isle)]), ...map.peaks.map((p) => [p.x, p.z, p.w * 0.6, at.get(p.isle)])];
    this.box = B;
    this.places = at;
    // whose water is whose: every point belongs to the island nearest to it
    this.own = new Uint16Array(N * N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = B.x0 + ((i + 0.5) / N) * W,
          z = B.z0 + ((j + 0.5) / N) * D;
        let least = 1e9;
        for (const [cx, cz, r, k] of rounds) {
          const d = Math.hypot(cx - x, cz - z) - r;
          if (d < least) {
            least = d;
            this.own[j * N + i] = k;
          }
        }
      }
    this.isles = map.isles.map((I) => {
      let top = 1;
      for (const c of I.cells) top = Math.max(top, c.y + 7);
      for (const p of map.peaks) if (p.isle === I) top = Math.max(top, p.h * 1.12 + 0.6);
      if (I.court) top = Math.max(top, terra.height(I.court.x, I.court.z) + (I.court.w ?? I.court.r * 1.8));
      return { I, top: top + 1.4, up: 1, down: 0, wet: 0, v: 0 };
    });
    this.px = new Float32Array(N * N * 4);
    this.tex = new THREE.DataTexture(this.px, N, N, THREE.RGBAFormat, THREE.FloatType);
    U.tSink.value = this.tex;
    U.uSink.value.set(B.x0, B.z0, 1 / W, 1 / D);
  }
  of(isle) {
    return this.isles[this.places.get(isle)];
  }
  // how far up the ground at this place is
  at(x, z) {
    const i = Math.floor(clamp((x - this.box.x0) / this.W, 0, 0.999) * N),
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
    const { own, px, isles } = this;
    if (!isles.length) return;
    for (let k = 0; k < own.length; k++) {
      const s = isles[own[k]];
      px[k * 4] = s.down;
      px[k * 4 + 1] = s.wet;
      px[k * 4 + 2] = s.v;
    }
    this.tex.needsUpdate = true;
  }
  off() {
    U.uSink.value.set(0, 0, 0, 0);
    this.tex.dispose();
  }
}
