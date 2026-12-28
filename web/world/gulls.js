// A few white birds over open water. They give the sea its size, and they keep clear of the work.
import * as THREE from 'three';
import { LIGHT } from './gl.js';
import { add } from './crowd.js';
import { rng } from './util.js';

const VERT = /* glsl */ `precision highp float;
in vec3 position; in vec4 iAt, iFly;
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime;
out vec3 vW, vN; out float vT;
void main() {
  // a long slow ring round its island; it beats its wings for a while and then lies on the wind
  float turn = iFly.z, a = iFly.y * 6.2832 + uTime * turn * 3.1 / iAt.w, beat = smoothstep(.15, .5, sin(uTime * .34 + iFly.y * 40.));
  vec3 c = iAt.xyz + vec3(cos(a) * iAt.w, sin(uTime * .23 + iFly.y * 20.) * .8, sin(a) * iAt.w * .72);
  vec3 f = normalize(vec3(-sin(a) * turn, 0., cos(a) * turn * .72)), s = vec3(f.z, 0., -f.x);
  float bank = .32 * turn, x = abs(position.x), wave = sin(uTime * 7.5 + iFly.y * 90. - x * 1.4) * beat;
  float lift = .16 * x - .13 * x * x + wave * .30 * x;
  vec3 p = vec3(position.x * (1. - .10 * abs(wave)), position.y + lift, position.z);
  vec3 up = normalize(vec3(0., 1., 0.) + s * bank), side = normalize(s - up * dot(s, up));
  vec3 w = c + (side * p.x + up * p.y + f * p.z) * iFly.x;
  vW = w; vN = normalize(up - side * sign(position.x) * (.16 + wave * .3)); vT = x;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

const FRAG = /* glsl */ `precision highp float; precision highp sampler2D;
in vec3 vW, vN; in float vT; out vec4 o; ${LIGHT}
void main() {
  vec3 N = normalize(vN); if (dot(N, uCam - vW) < 0.) N = -N;
  vec3 alb = mix(vec3(.90, .89, .86), vec3(.09, .09, .10), smoothstep(.84, .90, vT));
  float d = dot(N, uSunDir), through = max(-d, 0.) * .35;
  vec3 c = alb * (uSunCol * (max(d, 0.) + through) * .42 + irr(N));
  o = vec4(haze(c, vW), length(uCam - vW));
}`;

/** wing tip to wing tip is 2; the nose points along +z */
function bird() {
  const V = [], put = (...p) => V.push(...p);
  for (const s of [-1, 1]) {
    const root = [0.06 * s, 0, 0.17], back = [0.06 * s, 0, -0.13], elbow = [0.46 * s, 0, 0.24], under = [0.48 * s, 0, 0], tip = [s, 0, -0.10];
    put(...root, ...elbow, ...back, ...elbow, ...under, ...back, ...elbow, ...tip, ...under);
    put(0, 0.05, 0.05, ...root, 0, 0, 0.40, 0, 0.05, 0.05, 0.05 * s, 0, -0.2, ...root, 0, 0.05, 0.05, 0, 0, -0.46, 0.09 * s, 0, -0.42, 0, 0.05, 0.05, 0.09 * s, 0, -0.42, 0.05 * s, 0, -0.2);
  }
  return new Float32Array(V);
}

export class Gulls {
  constructor(scene, map) {
    const at = [], fly = [];
    // the same island always has the same birds, and a great map has no more of them than a small one
    for (const I of map.isles.slice(0, 14)) {
      const r = rng(I.salt + 77), n = 1 + Math.floor(r() * 3), way = r() < 0.5 ? -1 : 1, M = I.lands[0], x = M.X + (r() - 0.5) * 8, z = M.Z + 4, y = 3.2 + r() * 3, R = M.R * (1.15 + 0.35 * r());
      for (let i = 0; i < n; i++) { at.push(x, y + i * 0.5, z, R + i * 1.3); fly.push(0.62 + 0.14 * r(), r() * 0.5 + i * 0.09, way, 0); }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(bird(), 3));
    g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
    g.setAttribute('iFly', new THREE.InstancedBufferAttribute(new Float32Array(fly), 4));
    g.instanceCount = at.length / 4;
    this.o = add(scene, g, VERT, FRAG, {}, { side: THREE.DoubleSide });
  }
}
