// The opening. The sea was there first (sea-worker.js); each island comes up out of it, streams, dries, and its spirits stand.
// It only ever covers loading: the world is live from the first moment, and any touch, key or scroll ends it.
import * as THREE from 'three';
import { U, COLS } from './gl.js';
import { Tide, heave } from './tide.js';
import { ask, LATE, MANY } from './ready.js';
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

const KEY = 'wilds:eye',
  EV = ['pointerdown', 'wheel', 'keydown', 'touchstart'];

/** The low view over open water that the first opening starts from, given the view it ends on. */
export const low = (home, far) => ({ x: home.x, y: 4, z: home.z, d: home.d * 1.04, pitch: 0.13, yaw: 0, sx: 0, sy: -0.12, home: far });
/** Later openings start where they end. */
export const same = (home, far) => ({ x: home.x, y: home.y, z: home.z, d: home.d, pitch: home.pitch, yaw: 0, sx: home.sx || 0, sy: home.sy || 0, home: far });
const keep = (S) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(same(S.home(), S.homeD)));
  } catch {}
};

const FINE = 160;
/** Where there will be land, for the light in the water: n by n bytes over box [x, z, width, depth]. */
export function lands({ map, terra }) {
  // wider than the map, so that the glow has died out before the edge
  const { box: M } = map,
    more = Math.max(M.x1 - M.x0, M.z1 - M.z0) * 0.16,
    B = { x0: M.x0 - more, z0: M.z0 - more },
    w = M.x1 - M.x0 + more * 2,
    d = M.z1 - M.z0 + more * 2,
    n = FINE;
  let a = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) a[j * n + i] = smooth(-2.6, 0.6, terra.height(B.x0 + ((i + 0.5) / n) * w, B.z0 + ((j + 0.5) / n) * d));
  // soft shores
  for (let i = 0; i < 16; i++) {
    const step = i % 2 ? n : 1;
    const b = new Float32Array(n * n);
    for (let k = 0; k < a.length; k++) {
      let s = 0;
      for (let q = -3; q <= 3; q++) s += a[k + q * step] ?? 0;
      b[k] = s / 7;
    }
    a = b;
  }
  return { px: Uint8Array.from(a, (v) => v * 255), n, box: [B.x0, B.z0, w, d] };
}

const ENOUGH = 2500;
/** Lets the graphics chip prepare everything that will be drawn, without holding the page up. told(0..1) as it gets on. */
export async function warm(S, told) {
  const { renderer: r, scene, cam } = S;
  ask(r, scene, cam, S.hdr);
  const L = [...r.info.programs],
    first = new Set([...scene.children.filter((o) => o.visible).flatMap((o) => [o.material, o.userData.depth]), ...Object.values(S.post)].map((m) => m?.isMaterial && r.properties.get(m).currentProgram).filter(Boolean));
  // for a close look, so nobody waits for it later. On a chip that is slow anyway it would only stand in front of the island in the queue
  if (S.near && performance.now() < 2600) ask(r, S.near.scene, cam, S.hdr);
  const n = L.length,
    ready = new Set();
  let most = 1;
  for (const t0 = performance.now(); performance.now() - t0 < 9000; ) {
    for (const p of L) if (!ready.has(p) && p.isReady()) ready.add(p);
    S.usher.pump();
    most = Math.max(most, S.usher.left);
    told((ready.size / n) * 0.6 + (1 - S.usher.left / most) * 0.4);
    if (ready.size === n && !S.usher.left) break;
    // a chip that is busy with something else: what is seen first has to be there, the rest follows when the islands stand
    if (performance.now() - t0 > ENOUGH && !S.usher.must && [...first].every((p) => ready.has(p))) break;
    await new Promise((f) => setTimeout(f, 4));
  }
  S.usher.on = false;
}

/** Resolves when the graphics chip has done all it was asked so far. */
export async function drawn(S) {
  const g = S.renderer.getContext(),
    f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
  g.flush();
  while (g.clientWaitSync(f, 0, 0) === g.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 2));
  g.deleteSync(f);
}

/** The same, one after another. A chip that answers late although it has little to do is busy with something else: then not every answer is waited for. */
const answers = (S) => {
  const L = [];
  let many = 1;
  return async () => {
    L.push(drawn(S));
    if (L.length < many) return new Promise((f) => setTimeout(f));
    const t = performance.now();
    await L.shift();
    if (performance.now() - t > LATE) many = MANY;
  };
};

/**
 * Behind the sea, before anything rises: the world as it will stand, a few things at a time on a few points of the picture. Every
 * mesh and texture is on the chip after it, and every way of drawing has been used once, so the rise has nothing left to wait for.
 */
export async function prime(S) {
  const { renderer: r, scene, cam, view, post, dark } = S,
    was = { ...view },
    answer = answers(S),
    t0 = performance.now();
  Object.assign(view, S.home());
  // the pictures that can be read from there
  do {
    S.step(1e-4);
    S.shown.hush = true;
    await new Promise((f) => setTimeout(f));
  } while (S.stones.queue.length && performance.now() - t0 < 350);
  const L = scene.children.filter((o) => o.visible),
    all = [...scene.children],
    seen = all.map((o) => o.visible),
    look = async (part, to, depth) => {
      for (const o of all) o.visible = part.includes(o);
      if (depth) for (const o of part) o.material = o.userData.depth;
      to.scissor.set(0, 0, 8, 8);
      to.scissorTest = true;
      r.setRenderTarget(to);
      r.render(scene, cam);
      to.scissorTest = false;
      if (depth) for (const o of part) o.material = o.userData.lit;
      all.forEach((o, i) => (o.visible = seen[i]));
      r.setRenderTarget(null);
      await answer();
    };
  for (let i = 0; i < L.length; i += 5) {
    const part = L.slice(i, i + 5),
      dim = part.filter((o) => o.userData.depth && o.userData.lit);
    await look(part, post.hdr);
    if (dim.length) await look(dim, dark, true);
  }
  await post.rehearse(answer);
  Object.assign(view, was);
  // what a close look needs, if there is still time for it. otherwise it follows when everything stands
  while (S.near && performance.now() < 2600) {
    if (!r.extensions.has('KHR_parallel_shader_compile') || r.info.programs.every((p) => p.isReady())) await S.near.go(() => drawn(S));
    else await new Promise((f) => setTimeout(f, 16));
  }
}

/** Takes S.step over until everything stands. full: the whole of it, otherwise under a second. */
export function opening(S, { full, still, land, lit = 0 }) {
  const { map, terra, actors, crowd } = S,
    state = S.world.state,
    tide = new Tide(S),
    { isles } = tide,
    n = isles.length;
  // the light that was gathering in the water while it loaded, until the shallows are really there
  if (lit > 0.01 && land) {
    const l = new THREE.DataTexture(land.px, land.n, land.n, THREE.RedFormat);
    l.minFilter = l.magFilter = THREE.LinearFilter;
    l.unpackAlignment = 1;
    l.needsUpdate = true;
    U.tLight.value = l;
    U.uLand.value.set(land.box[0], land.box[1], 1 / land.box[2], 1 / land.box[3]);
  } else lit = 0;

  // the greatest first, the others close behind it. With many islands they come faster one after another, never longer in all
  const span = full ? 1.3 : 0.16,
    long = full ? 2.8 : 0.85;
  [...isles]
    .sort((a, b) => b.I.size - a.I.size)
    .forEach((s, i) => {
      s.t0 = (full ? -0.25 : -0.1) + (n > 1 ? span * (i / (n - 1)) ** 0.8 : 0);
      s.len = long * (i ? 0.92 + 0.12 * ((i * 0.618) % 1) : 1.12);
    });
  // whoever was here before finds everything where it was, and sees only what is new come up, one after another, nearest first
  const news = full ? [] : isles.filter((s) => s.I.fresh);
  if (news.length && news.length < n) {
    for (const s of isles) [s.t0, s.len] = [-9, 1];
    const x = S.view.x,
      z = S.view.z;
    news
      .sort((a, b) => Math.hypot(a.I.x - x, a.I.z - z) - Math.hypot(b.I.x - x, b.I.z - z))
      .forEach((s, i) => ([s.t0, s.len] = [0.5 + i * Math.min(0.55, 2.4 / news.length), 2.6]));
  } else news.length = 0;
  const comes = (a) => full || (news.length > 0 && !!a.spot.cell.isle.fresh);
  // a spirit stands once its ground is out of the water, from the middle of the island to its shores
  const stand = (a) => {
    const s = tide.of(a.spot.cell.isle);
    if (!s) return 0;
    const far = Math.hypot(a.home.x - s.I.x, a.home.z - s.I.z) / Math.hypot(s.I.rx, s.I.rz);
    return s.t0 + s.len * 0.56 + far * 0.55 + 0.4 * (a.seed ?? 0.5);
  };
  const when = new WeakMap(),
    rises = 1.15,
    settled = Math.max(0, ...isles.map((s) => s.t0 + s.len)),
    end = Math.max(settled, ...actors.filter(comes).map((a) => stand(a) + rises)),
    last = end + (full ? 1.6 : 0.2);
  let t = 0,
    rush = 1,
    over = false,
    out = false,
    rest;
  S.calm = new Promise((r) => (rest = r)); // what is heavy waits for this

  // smoke and kites wait for the ground they belong to
  const { plumes, kites, tools } = crowd,
    puts = [plumes.put, kites.put],
    set = tools.set;
  plumes.put = function (k, x, y, z, h, seed, a, ...more) {
    const u = smooth(0.93, 1, tide.at(x, z));
    if (u > 0) puts[0].call(this, k, x, y, z, h * (0.4 + 0.6 * u), seed, a * u, ...more);
  };
  kites.put = function (x, y, z, h, seed, s, a, ...more) {
    const u = smooth(0.95, 1, tide.at(x, z));
    if (u > 0) puts[1].call(this, x, y, z, h * u, seed, s, a * u, ...more);
  };
  S.stones.wait = (x, z) => smooth(0.97, 1, tide.at(x, z)); // so does the raised stone of finished work
  // hands are empty until there is somebody to hold something
  tools.set = (L) => set.call(tools, L.filter((a) => state[(a.i * COLS + 5) * 4 + 1] > 0.97));

  const pose = (dt) => {
    for (const s of isles) tide.set(s, heave((t - s.t0) / s.len), dt, 1 - smooth(0, full || news.length ? 2.2 : 0.5, t - s.t0 - s.len * 0.62));
    tide.show();
    U.uLight.value = lit * smooth(full ? 2.4 : 0.7, full ? 0.7 : 0.1, t);
    if (full || news.length)
      for (const a of actors) {
        if (a.act === 'hire' || a.gone || !comes(a)) continue;
        if (!when.has(a)) when.set(a, stand(a));
        const u = clamp((t - when.get(a)) / rises),
          o = (a.i * COLS + 5) * 4 + 1;
        state[o] = u < 1 ? u : Math.max(state[o], 1); // it is only asked now and then how it stands
      }
    if (t > settled * 0.75) free();
    if (!news.length) terra.u.uNameOn.value *= smooth(end - 0.55, end + 0.15, t);
    // the eye lifts once there is something to look at
    if (full && rush === 1 && !out) S.pace = 0.45 + 1.05 * smooth(0.1, 2.1, t);
  };
  // the land is up: the world is theirs, while the last water runs off and the last ones stand up
  const free = () => {
    if (out) return;
    out = true;
    S.pace = 0;
    document.documentElement.classList.remove('opening');
    EV.forEach((e) => removeEventListener(e, skip, true));
  };
  const finish = () => {
    if (over) return;
    over = true;
    free();
    S.shown.hush = false;
    tide.off();
    U.uLight.value = 0;
    U.tLight.value?.dispose();
    plumes.put = puts[0];
    kites.put = puts[1];
    S.stones.wait = null;
    tools.set = set;
    S.step = step;
    S.pace = 0;
    document.documentElement.classList.remove('rising');
    rest();
    setTimeout(() => keep(S), 50);
  };
  const skip = () => {
    if (rush > 1) return;
    rush = Math.max(1, (last - t) / 0.4);
    S.pace = 4.5;
    document.documentElement.classList.remove('opening');
  };
  const step = S.step;
  S.step = function (dt) {
    step.call(S, dt);
    t += dt * rush;
    pose(dt * rush);
    if (t >= last) finish();
  };
  document.documentElement.classList.add('rising');
  pose(1);
  EV.forEach((e) => addEventListener(e, skip, { capture: true, passive: true }));
  keep(S);
  if (still || !n) finish();
  return {
    end,
    last,
    skip,
    finish,
    isles,
    // how bright the water was when the sea handed over
    set lit(v) {
      lit = land ? v : 0;
      if (!over) U.uLight.value = lit;
    },
    get t() {
      return t;
    },
  };
}
