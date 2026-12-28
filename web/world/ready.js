// Shaders are the slowest thing a page asks of a graphics chip, the first time ever above all. So they are asked for early, while
// files still come in and land is still being laid, and everything a close look needs is drawn once before anyone looks close.
import * as THREE from 'three';
import { Body } from './cast.js';
import { hull } from './strands.js';
import { Parts } from './parts.js';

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

/** Resolves when nobody has touched anything for a moment and the page has nothing else to do. */
export async function quiet(ms = 2500) {
  const EV = ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove'];
  let last = performance.now();
  const seen = () => (last = performance.now());
  EV.forEach((e) => addEventListener(e, seen, { capture: true, passive: true }));
  while (document.hidden || performance.now() - last < ms) await new Promise((r) => setTimeout(r, 300));
  EV.forEach((e) => removeEventListener(e, seen, true));
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1000 }) : setTimeout(r)));
}
export { next };
