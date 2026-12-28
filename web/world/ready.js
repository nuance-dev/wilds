// Shaders are the slowest thing a page asks of a graphics chip, the first time ever above all. So they are asked for early, while
// files still come in and land is still being laid, and everything a close look needs is drawn once before anyone looks close.
import * as THREE from 'three';
import { Body } from './cast.js';
import { hull } from './strands.js';
import { Parts } from './parts.js';
import { KINDS } from './gl.js';
import { raw } from './terra.js';

const next = () => new Promise((r) => setTimeout(r, 24));
export const mark = (name) => performance.mark(`wilds:${name}`);

/** Asks for the shaders of everything in a scene, for the picture and for its shadow. Asking twice costs nothing. */
export function ask(r, scene, cam, target) {
  const was = r.getRenderTarget(),
    all = scene.children.map((o) => o.material);
  r.setRenderTarget(target);
  r.compile(scene, cam);
  scene.children.forEach((o) => o.userData.depth && (o.material = o.userData.depth));
  r.compile(scene, cam);
  scene.children.forEach((o, i) => (o.material = all[i]));
  r.setRenderTarget(was);
}

/** Asks for every kind of shader the world is made of, before there is a world. The chip works on them while the land is laid. */
export function askAll(r, post) {
  const cam = new THREE.PerspectiveCamera(),
    scene = new THREE.Scene(),
    film = new THREE.Scene(),
    shape = new THREE.BufferGeometry();
  for (const [, vs, fs, how] of [...KINDS].sort((a, b) => a[0] - b[0])) scene.add(new THREE.Mesh(shape, raw(vs, fs, {}, how)));
  for (const m of Object.values(post)) if (m?.isMaterial) film.add(new THREE.Mesh(shape, m));
  r.setRenderTarget(post.hdr);
  r.compile(scene, cam);
  r.compile(film, cam);
  r.setRenderTarget(null);
}

// A chip that has other work answers late, however little it is asked. Then it is asked several things at a time.
export const LATE = 120,
  MANY = 4;

/**
 * The first time a thing is drawn, the chip stops to fit its shader to the shape of its data. The usher has that done one kind at a
 * time, on a few points of a picture nobody sees, as soon as the shader is there: in the pauses of the loading, and never two at once.
 */
export class Usher {
  constructor(r, scene, cam, lit, dark) {
    Object.assign(this, { r, scene, cam, lit, dark, on: false, done: new Set(), ready: new Set(), fences: [], late: false, left: 1, must: 1 });
    this.stage = new THREE.Scene();
  }
  free() {
    const g = this.r.getContext(),
      L = this.fences;
    while (L.length && g.clientWaitSync(L[0].f, 0, 0) !== g.TIMEOUT_EXPIRED) g.deleteSync(L.shift().f);
    if (L.length && performance.now() - L[0].t > LATE) this.late = true;
    return L.length < (this.late ? MANY : 1);
  }
  /** One kind, if the chip has time for it. */
  pump() {
    if (!this.on || !this.free()) return;
    this.left = this.must = 0;
    let go = null;
    // what is seen first comes first
    for (const o of [...this.scene.children].sort((a, b) => b.visible - a.visible)) {
      const { lit = o.material, depth } = o.userData;
      for (const m of [lit, depth]) {
        const p = m && this.r.properties.get(m).currentProgram;
        if (!p) continue;
        const key = `${p.id} ${m === depth} ${this.shape(o.geometry)}`;
        if (this.done.has(key)) continue;
        this.left++;
        if (o.visible) this.must++;
        if (go || (!this.ready.has(p) && !p.isReady())) continue;
        this.ready.add(p);
        go = () => (this.done.add(key), this.draw(o.geometry, m, m === depth ? this.dark : this.lit));
      }
    }
    go?.();
  }
  /** What was left when the world had to come up without it, one kind at a time. */
  async rest(pause) {
    this.on = true;
    for (const t0 = performance.now(); performance.now() - t0 < 60000; await pause()) {
      this.pump();
      if (!this.left) break;
    }
    this.on = false;
  }
  shape(g) {
    return (g.userData.shape ??= Object.entries(g.attributes)
      .map(([k, a]) => k + a.itemSize + a.normalized + a.array.constructor.name + (a.data ? a.offset + '/' + a.data.stride : ''))
      .join());
  }
  draw(geometry, material, to) {
    const { r, stage, cam } = this,
      g = r.getContext(),
      o = new THREE.Mesh(geometry, material),
      n = geometry.instanceCount;
    o.frustumCulled = false;
    stage.add(o);
    if (geometry.isInstancedBufferGeometry) geometry.instanceCount = 1;
    to.scissor.set(0, 0, 8, 8);
    to.scissorTest = true;
    r.setRenderTarget(to);
    r.render(stage, cam);
    to.scissorTest = false;
    r.setRenderTarget(null);
    if (geometry.isInstancedBufferGeometry) geometry.instanceCount = n;
    stage.remove(o);
    this.fences.push({ f: g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now() });
    g.flush();
  }
}

/** One spirit and one carved piece nobody sees: made of all that a spirit up close is made of. */
export function kit(agent, row, pictures) {
  const scene = new THREE.Scene(),
    body = new Body(agent),
    zero = [0, 0, 0, 0];
  for (const o of [hull(body, row), ...body.S.meshes(row, body.r)]) scene.add(o);
  const one = new Parts(new ArrayBuffer(64), { parts: { piece: { o: 0, nv: 3, ni: 3, c: [0, 0, 0], s: 1 } } }, pictures, scene);
  one.add('piece', { a: zero, b: zero, c: zero });
  one.update();
  return scene;
}

/** Draws each thing of a kit once on a few points, in the light and in the shadow, one at a time. */
export async function rehearse({ r, scene, cam, lit, dark, rest }) {
  const all = [...scene.children],
    look = (o, to) => {
      for (const q of all) q.visible = q === o;
      to.scissor.set(0, 0, 8, 8);
      to.scissorTest = true;
      r.setRenderTarget(to);
      r.render(scene, cam);
      to.scissorTest = false;
      r.setRenderTarget(null);
    };
  for (const o of all) {
    look(o, lit);
    await rest();
    if (!o.userData.depth) continue;
    o.material = o.userData.depth;
    look(o, dark);
    o.material = o.userData.lit;
    await rest();
  }
}

/** Puts textures on the chip one by one, a pause between them. */
export async function hand(r, textures) {
  for (const t of textures) {
    r.initTexture(t);
    await next();
  }
}
/** Resolves when the graphics chip has every shader it was asked for, or after a while. Nothing waits for it meanwhile. */
export async function shaders(r) {
  if (!r.extensions.has('KHR_parallel_shader_compile')) return;
  const L = [...r.info.programs];
  for (const t0 = performance.now(); performance.now() - t0 < 8000 && !L.every((p) => p.isReady()); ) await next();
}

export { quiet, lull } from './quiet.js';
export { next };
