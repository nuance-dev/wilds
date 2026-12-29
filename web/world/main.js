// Wilds. Every project an island, every agent a spirit that keeps it.
import * as THREE from 'three';
import { U, COLS, V3, Shadow, DEFORM } from './gl.js';
import { strandMats, LAWN, PATH, share } from './strands.js';
import { Body } from './cast.js';
import { Parts } from './parts.js';
import { Actor } from './actor.js';
import { Post } from './post.js';
import { laying, spot, PROP, GROUNDS, roomiest } from './layout.js';
import { tanAt, wide } from './sky.js';
import { Terra } from './terra.js';
import { Far, Tools, Props, Plumes, Kites } from './crowd.js';
import { Trees, turf, Air } from './veg.js';
import { Awake } from './awake.js';
import { Gulls } from './gulls.js';
import { names } from './names.js';
import { Altars, carving } from './altar.js';
import { Bridges } from './bridge.js';
import { Ink } from './ink.js';
import { Lines } from './lines.js';
import { Gather } from './gather.js';
import { Pictures } from './pictures.js';
import { Stones, STONE } from './stones.js';
import { rng, breather, pieces } from './util.js';
import { ask, askAll, Usher, kit, rehearse, hand, mark, next, shaders, quiet, lull } from './ready.js';
const at = (f) => new URL(f, import.meta.url).href, bin = (f) => fetch(at(f)).then((r) => r.arrayBuffer()), json = (f) => fetch(at(f)).then((r) => r.json());
const tex = async (f, o = {}) => { const im = await createImageBitmap(await (await fetch(at(f))).blob(), { imageOrientation: o.flip === false ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
const FOV = 24, TAN = Math.tan(FOV * Math.PI / 360), FRESH = 'Lumi Taro Brisa Orsi Vigo Sanna Milan Juna Rune Tikka Osmo Pell Ilka Bodil Coll Merle Aki Roan Sif Tamsin'.split(' ');

// The files, the renderer and its shaders are the same for every world. A page that knows early that there will be one asks for them
// early (prepare), and start finds them there
let early = null;
export const prepare = (o) => (early ||= making(o));
async function making({ canvas, still, ready }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false; renderer.sortObjects = false; renderer.info.autoReset = false; renderer.debug.checkShaderErrors = false; // asking for errors makes the page wait for each shader in turn
  // the shaders take a new chip longest, and need none of the files: so they are asked for first, as soon as the sea is up
  const files = Promise.all([Promise.all([bin('rocks-lo.bin'), json('rocks.json'), bin('far-lo.bin'), json('far.json'), bin('props-lo.bin'), json('props.json'), tex('rock.webp'), tex('wood.webp'), tex('env.webp', { flip: false }), tex('noise.webp'), bin('slate.bin'), json('slate.json')]), carving('far')]);
  files.catch(() => {});
  await ready;
  const post = new Post(renderer, !still && devicePixelRatio >= 1.5 ? 2 : 4); if (!still) askAll(renderer, post); mark('asked');
  const [[rLo, rMeta, fLo, fMeta, pLo, pMeta, rock, wood, env, tn, slate, slateMeta], cut] = await files; mark('files'); U.tRock.value = rock; U.tWood.value = wood;
  return { renderer, post, cut, rLo, rMeta, fLo, fMeta, pLo, pMeta, rock, wood, env, tn, slate, slateMeta };
}

// A small world nobody sees, built and drawn once on a few points: after it the chip has met everything a world is made of. It stops as
// soon as a real one is wanted
let wanted = false,
  dress = null;
const STOP = new Error('wanted');
export const rehearsal = (o) => (dress ||= wanted ? null : dressed(o));
async function dressed(o) {
  const dry = []; // what has to be cleared away after it, however far it came
  try { await start({ ...o, dry }); } catch (e) { if (e !== STOP) console.warn(e); }
  for (const f of dry) f();
}

// from: where the eye starts, as a function of the view it is going to (see opening.js)
// ready: a promise. The long work begins after it, and is cut into pieces, so that whatever is on the page meanwhile keeps moving
export async function start({ canvas, hud, team, still, from, ready, dry }) {
  if (!dry) { wanted = true; await dress; }
  const T0 = performance.now(), { renderer, post, cut, rLo, rMeta, fLo, fMeta, pLo, pMeta, rock, wood, env, tn, slate, slateMeta } = await prepare({ canvas, still, ready }), pause = breather(still); let W = innerWidth, HH = innerHeight, dp = 1, glass = 1; const phone = Math.min(W, HH) < 560;
  // the far view first
  const more = ['parts.bin', 'rocks-hi.bin', 'far-hi.bin', 'props-hi.bin'], late = still ? Promise.all([...more.map(bin), json('parts.json')]) : null;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, W / HH, .5, 700); let usher = null; const breath = () => { if (dry && wanted) throw STOP; usher?.pump(); return pause(); }; team.chief = null; /* the Chief is no longer one of the crowd: see god.js */ const map = await pieces(laying(team, W / HH), breath);
  const CAP = 2 ** Math.ceil(Math.log2(Math.max(512, Math.min(8000, team.agents.length + 100)))), state = new Float32Array(COLS * CAP * 4), tState = new THREE.DataTexture(state, COLS, CAP, THREE.RGBAFormat, THREE.FloatType); tState.needsUpdate = true; U.tChar.value = tState; dry?.push(() => { tState.dispose(); for (const o of scene.children) o.geometry?.dispose(); }); const still0 = [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, .8, 0, 0, 0, 0, 0, 0, 0, 0, 0], GI = CAP - 1; state.set(still0, GI * COLS * 4);
  const terra = new Terra({ scene, renderer, map, noise: tn, env }); dry?.push(() => { for (const { value: v } of Object.values(terra.u)) if (v?.isTexture && v !== tn) v.dispose(); }); await breath(); await pieces(terra.build({ lo: rLo, meta: rMeta }), breath); const shown = new Pictures(renderer, team, map, phone); dry?.push(() => shown.dispose()); const height = (x, z) => terra.height(x, z);
  for (const c of map.cells) c.y = height(c.x, c.z); const soon = () => { if (!still) ask(renderer, scene, cam, post.hdr); }, shC = new Shadow(2048, U.tShC, U.uShC), shL = new Shadow(phone ? 2048 : 3072, U.tShL, U.uShL); dry?.push(() => { for (const s of [shC, shL]) s.rt.dispose(); });
  await breath(); const trees = new Trees(scene, terra, tn); await breath(); const bridges = new Bridges(scene, terra), far = new Far(scene, fMeta, CAP, tn), props = new Props(scene, pMeta, tn, shown.agents.texture, CAP), tools = new Tools(scene, CAP); far.load(fLo, 1); props.load(pLo, 1); soon(); await breath(); const stages = new Altars(scene, terra, { atlas: shown.isles, big: shown.big }, tn, rock, { far: cut, tiles: shown.isles.texture, cell: (I) => shown.isles.at(map.isles.indexOf(I)) }); soon(); terra.rtH.dispose(); terra.rtA.dispose(); await pieces(terra.field(), breath); if (!still) { usher = new Usher(renderer, scene, cam, post.hdr, shL.rt); usher.on = true; } await breath(); await shown.open(breath); shown.set(stages); await breath(); const plumes = new Plumes(scene, tn, 128), kites = new Kites(scene, 128), air = new Air(scene, map, tn), gulls = new Gulls(scene, map); const sea = terra.sea; sea.userData.ord = 6; scene.add(sea); for (const o of scene.children) if (o.geometry?.type === 'SphereGeometry') o.userData.ord = 5; const sheetNames = await names(scene, terra, team, { stones: stages.L.flatMap((e) => e.young).filter((q) => q.base.y < 1) }); let parts = null; await breath();
  const stones = new Stones({ scene, renderer, meta: slateMeta, buf: slate, noise: tn, phone, cap: CAP, still }); await breath();
  // it is made while nobody is doing anything, piece by piece, and is not drawn before somebody calls. whoever calls sooner gets it at once
  let god = null, coming = null, hurry = still, now = null; const called = new Promise((r) => (now = r)); const rest = () => still || (hurry ? next() : Promise.race([lull(), called]));
  const warmed = async (L, pictures) => { const k = new THREE.Scene(); k.add(...L); ask(renderer, k, cam, post.hdr); await shaders(renderer); if (!still) await hand(renderer, pictures); if (!still) await rehearse({ r: renderer, scene: k, cam, lit: post.hdr, dark: shL.rt, rest }); dirty = true; };
  const summon = () => (coming ||= import('./god.js').then(({ God }) => (god = new God(scene, { box: map.box, wide: Math.max(map.box.x1 - map.box.x0, (map.box.z1 - map.box.z0) * .9), noise: tn, rock, phone, rest, warm: warmed })))), call = async () => { hurry = true; now(); await summon(); await god.ready; return god; };
  const ink = new Ink(scene, tn), lines = new Lines(scene, tn); lines.fresh = () => (dirty = true); soon(); if (!dry) mark('land');
  if (dry) { await usher.rest(async () => { if (wanted) throw STOP; await next(); }); return void mark('rehearsed'); }
  // what cuts holes in itself comes after what does not: the chip skips more that way
  const holes = (o) => (o.material && !o.material.transparent && /discard/.test(o.material.fragmentShader) ? .5 : 0); post.last(scene);
  const order = () => { const L = scene.children.map((o, i) => [(o.userData.ord || 0) + holes(o), i, o]); L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); scene.children = L.map((l) => l[2]); }; let dirty = true;

  // everyone
  const actors = [], leads = [], byId = new Map(), eye = new V3(); let time = 0, frame = 0, open = null;
  const world = { scene, state, eye, wide: true, ground: height, get parts() { return parts; }, dirty: () => (dirty = true), cell: (a) => shown.cell(a.key), lum: (a) => shown.lumOf(a.key), team: (k, me) => { const L = me.role === 'chief' ? leads : me.mates; const a = L && L[Math.abs(k) % L.length]; return a && !a.gone ? a.mid(new V3()) : null; }, far: (a, p) => new V3(p.x + Math.sin(a + Math.PI * (p.x > 0 ? .35 : -.35)) * 14, p.y + 1.2, p.z + Math.cos(a) * 12) };
  const enter = (agent, s) => { s.p[1] = height(s.p[0], s.p[2]) - .02; if (s.pp) s.pp[1] = height(s.pp[0], s.pp[2]) - .01; const a = new Actor(agent, actors.length % (CAP - 1), world, s); a.cellAt = s.cell; a.acc = 0; actors.push(a); byId.set(agent.id, a); a.step(1 / 60); return a; };
  // a stone for everyone, where it hides nobody: beside them, a little in front
  const stoneFor = (a) => { const c = a.cellAt, size = (a.role === 'chief' ? 1.15 : .47) * Math.max(.85, a.b.s ** .6), hw = STONE.w * size / 2, r = a.R(.08), side = -(a.spot.side || 1); let best = null; const others = actors.filter((o) => o !== a && !o.gone && o.cellAt === c); for (let i = 0; i < 26; i++) { const an = a.face * .5 + side * (i % 2 ? -1 : 1) * (.62 + (i >> 1) * .10), d = r + hw * .92 + .06 + (i % 3) * .12, x = a.home.x + Math.sin(an) * d, z = a.home.z + Math.cos(an) * d; let cost = Math.abs(an - 1.0 * Math.sign(an)) * .2 + Math.max(0, hw + r * .55 - Math.abs(x - a.home.x)) * 4 + (i % 2) * .1 + Math.max(0, Math.hypot(x - c.x, z - c.z) + hw * .6 - c.r) * 6; if (c.nm && Math.abs(x - c.nm.x) < hw + c.nm.w / 2 && z > c.nm.z - .1) cost += 2.5; if (c.stone) cost += Math.max(0, hw + c.stone.w * .62 - Math.hypot(x - c.stone.x, z - c.stone.z)) * 4; if (a.pp) cost += Math.max(0, hw + .42 - Math.hypot(x - a.pp.x, z - a.pp.z)) * 5; for (const o of others) { const dx = Math.abs(o.home.x - x), dz = z - o.home.z; if (dx < hw + o.R(.1)) cost += dz > -.2 && dz < 1.4 ? (1.4 - dz) * 1.6 : dz <= -.2 && dz > -.7 ? 1.2 : 0; if (o.pp) cost += Math.max(0, hw + .35 - Math.hypot(x - o.pp.x, z - o.pp.z)) * 3; if (o.stone) cost += Math.max(0, hw * 2.05 - Math.hypot(x - o.stone.home.x, (z - o.stone.home.z) * 1.3)) * 4; } if (!best || cost < best[0]) best = [cost, x, z]; } const [, x, z] = best, key = a.agent.key, live = () => team.w.agent(key); a.stone = stones.add({ x, y: height(x, z) - .03, z, yaw: a.face * .5 + (a.home.x > c.x ? -.08 : .08), tilt: -.10, size, seed: a.seed }, live() || { task: a.agent.task, name: a.agent.name, log: [] }, () => live()?.shots.at(-1), map.isles.find((I) => I.project === a.agent.project)?.tint || [.2, .2, .2]); a.stone.of = a; a.stone.state = a.act; };
  for (const ag of team.agents) { const s = map.spots[ag.id]; if (s) enter(ag, s); await breath(); } for (const a of actors) if (a.role !== 'chief') { stoneFor(a); await breath(); } const mates = () => { const M = new Map(); for (const a of actors) { if (!M.has(a.cellAt)) M.set(a.cellAt, []); M.get(a.cellAt).push(a); } for (const a of actors) a.mates = M.get(a.cellAt).filter((b) => b !== a && !b.gone); }; mates(); leads.push(...actors.filter((a) => a.role === 'lead')); for (let k = 0; k < 24; k++) { for (const a of actors) a.step(1 / 20); await breath(); }

  // ---------- the eye. levels: the world (-1), a project, a place inside it, one of them
  const G = team.groups, view = { yaw: 0, pitch: .6, d: 100, x: 0, y: 2, z: 0, sx: 0, sy: 0 }, goal = { ...view }, vel = Object.fromEntries(Object.keys(view).map((k) => [k, 0])), KEYS = Object.keys(view); let T = TAN, vast = 1, broad = 0; const T1 = tanAt(1), broadAt = (d) => wide(d, worldD) * vast; let here = -1, manual = false, orbit = 0, tilt = 0, zoom = 1, worldD = 100, fly = 0; const pan = { x: 0, z: 0 };
  const pitchFor = (d) => { const p1 = W < HH ? .66 : .56; return lerp(lerp(.40, p1, clamp((d - 14) / (worldD * .72 - 14))), home?.pitch ?? .4, wide(d, worldD)); };
  // as large on the glass as from d away through the long lens
  const refit = (d) => { let a = 1, b = worldD * 1.1; if (b * T1 < d * TAN) return d; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; c * tanAt(wide(c, worldD)) < d * TAN ? (a = c) : (b = c); } return b; };
  const frameOf = (id) => { const L = id < 0 ? map.cells : map.groups[id].cells, asp = W / HH; let yaw = 0, many = clamp((map.isles.length - 14) / 500) ** .6, TA = id < 0 ? T1 : TAN, pitch = id < 0 ? (W < HH ? lerp(.50, .62, many) : lerp(.222, .36, many)) : G[id].parent < 0 && L.length > 5 ? .56 : .46; const pts = []; for (const c of L) { const m = id < 0 ? c.r + 1.6 : c.r + .5; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pts.push([c.x + a * m, c.y - (b > 0 ? 1 : 0), c.z + b * m], [c.x + a * c.r * .6, c.y + (c.chief ? 6.5 : 1.8), c.z + b * c.r * .6]); } for (const s of stages.L) if (id < 0 || s.I.root === id) for (const a of [-.5, .5]) for (const b of [-.5, .5]) pts.push(s.k === 2 ? [s.x + a * s.w, 0, s.z + b * s.h] : [s.x + a * s.w, s.y + b * s.h, s.z], [s.x, s.top, s.z]); for (const M of map.isles.flatMap((I) => (id < 0 && map.isles.length < 13 ? I.lands : []))) pts.push([M.x + M.top.x, M.top.y, M.z + M.top.z]); if (id < 0 && W < HH && map.isles.length < 3) for (const I of map.isles) pts.push([I.x - I.rx, 0, I.z], [I.x + I.rx, 0, I.z]); for (const I of map.isles) if (I.name && (id < 0 || (I.root === id && I.size < 150))) for (const a of [-.5, .5]) pts.push([I.name.x + a * I.name.w, 0, I.name.z + I.name.h * .5]);
    const cp = Math.cos(pitch), sp = Math.sin(pitch), top = id < 0 ? (W < HH ? .20 : lerp(.245, .22, many)) : 78 / HH, bot = (W < HH ? 92 : id < 0 ? 10 : 84) / HH, tx = TA * asp * (W < HH ? .985 : .95), ty0 = TA * (1 - 2 * top), ty1 = TA * (1 - 2 * bot); let X = map.world.x, Y = 2, Z = 0, D = 60, z0 = 0, z1 = 1; const near = id < 0 && map.isles.length > 6 ? (W > HH ? .36 : .20) : 0, loose = (z) => 1 + near * ((z - z0) / (z1 - z0)) ** 1.5; { // of the whole world the nearest shores may run out of the picture
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[2]); d = Math.max(d, p[2]); } X = (a + b) / 2; Z = (c + d) / 2; z0 = c; z1 = d; Y = id < 0 ? 2 : map.groups[id].y; }
    for (let it = 0; it < 14; it++) { D = 5; let u0 = 1e9, u1 = -1e9, h0 = 1e9, h1 = -1e9; for (const p of pts) { const dx = p[0] - X, dy = p[1] - Y, dz = p[2] - Z, up = dy * cp - dz * sp, ne = dy * sp + dz * cp; D = Math.max(D, Math.abs(dx) / (tx * loose(p[2])) + ne, up / ty0 + ne, -up / ty1 + ne); } for (const p of pts) { const dx = p[0] - X, dy = p[1] - Y, dz = p[2] - Z, up = dy * cp - dz * sp, ne = D - (dy * sp + dz * cp); const lo = loose(p[2]); u0 = Math.min(u0, dx / ne / lo); u1 = Math.max(u1, dx / ne / lo); h0 = Math.min(h0, up / ne + ty1); h1 = Math.max(h1, up / ne - ty0); } X += (u0 + u1) / 2 * D * .8; const e = ((h0 + h1) / 2 + (id < 0 ? Math.max(0, h0 - h1) * .15 : 0)) * D * .8; Z -= e / Math.max(sp, .2); }
    if (id >= 0) D = refit(D * (L.length > 14 ? (W < HH ? .80 : .88) : 1)); return { x: X, y: Y, z: Z, d: D, pitch, yaw }; };
  const span = (o) => (o.role === 'painter' ? .62 * o.b.s : (o.role === 'judge' ? .5 * o.b.s : .06 * o.b.s) + o.R(.12) * 1.1); // with its hat on, and what it swings
  // The one you come for sets its stone down beside itself, turned to you: a and its stone always stand side by side in the picture.
  const apart = (a) => Math.max(a.R(.1) * (a.act === 'rest' ? (a.role === 'maker' ? 1.55 : 1.24) : a.role === 'maker' ? 1.08 : 1), a.role === 'painter' ? .40 * a.b.s : 0) + STONE.w * a.stone.size / 2 + .05;
  const pair = (a) => { const S = a.beside, w = span(a); if (!S || !S.side) return [-w, w]; const l = S.side * apart(a), h = STONE.w * a.stone.size / 2 + .04; return [Math.min(-w, l - h), Math.max(w, l + h)]; };
  const ahead = (a) => Math.max(a.R(.06) + .42 * a.big, a.stone ? clamp((1.95 * a.stone.size - (a.b.neck[0] + .1 * a.big)) / .36, 0, 1.5 * a.big) : 0); // on a phone the stone stands in front, large, and its owner looks over it
  const crown = (a) => a.H * ({ painter: 1.36, scout: 1.66, lead: 1.56, writer: 1.06, keeper: 1.25 }[a.role] || 1.12); // with hat, ears and plume
  // how far away both are seen whole and fill the picture
  const reach = (a) => {
    const [l, r] = pair(a), x = TAN * W / HH, port = W < HH, tall = port ? a.H * 1.22 / (2 * TAN * .67) : crown(a) / (1.57 * TAN);
    return port ? Math.max(4.2 * a.big, tall, (r - l) / 2 / x, a.stone ? ahead(a) + STONE.w * a.stone.size / 2 / (x * .90) : 0) : Math.max(3.6 * a.big, tall, (r - l) / 2 / (x * .68));
  };
  const lens = (a) => {
    const c = a.mid(new V3()), e = new V3(), m = new V3(), k2 = a.stone, hw = k2 ? STONE.w * k2.size / 2 : 0;
    a.beside = null;
    const d = Math.max(reach(a), k2 ? (span(a) + apart(a) + hw) / 2 / (TAN * W / HH * (W < HH ? 1.6 : .68)) : 0);
    const R = actors.filter((o) => o !== a && !o.gone && Math.abs(o.home.x - c.x) + Math.abs(o.home.z - c.z) < d + 3);
    let best = null, bc = 1e9;
    const sun = U.uSunDir.value, sl = Math.hypot(sun.x, sun.z);
    for (let k = 0; k < 21; k++) {
      const y = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .16, sx = Math.sin(y), cx = Math.cos(y);
      e.set(sx * Math.cos(.14), Math.sin(.14), cx * Math.cos(.14));
      let cost = Math.abs(y) * .16 + Math.abs(y - a.face * .5) * .22;
      // the sun from the side or a little from behind: bright edges, deep colour
      const glow = (sx * sun.x + cx * sun.z) / sl;
      cost += 1.6 * Math.max(0, glow + .10) + 1.3 * Math.max(0, -glow - .66);
      // and behind them the sea, with land far away, not a wall
      let wall = 0, open = 0, mark = 0;
      for (const f of [-.24, -.12, 0, .12, .24]) {
        let near = 0, sea = 0, far = 0;
        for (const s of [1.6, 2.6, 4, 6, 9, 14, 21, 31, 45]) {
          const h = height(c.x - Math.sin(y + f) * s, c.z - Math.cos(y + f) * s), up = (h - c.y) / s;
          if (s < 10) near = Math.max(near, clamp((up - .02) * 3.5) * (1.15 - s / 14));
          else if (h < -.2) sea++;
          else if (up > .01 && up < .25) far = 1;
        }
        wall += near / 5; open += sea / 20; mark += far / 5;
      }
      cost += 2.6 * wall - .8 * open - .5 * Math.min(1, mark * 1.6) * (1 - wall);
      for (let s = 1; s < 13; s++) { m.copy(c).addScaledVector(e, d * s / 12); const g = height(m.x, m.z) - m.y; if (g > -.12) cost += 1.4 + g; }
      cost += trees.hits(c, e, d).length * 1.3 + (bridges.hits(c, e, d) ? 2.2 : 0);
      // neighbours step aside, but the fewer have to, the better
      for (const o of R) { const x = o.home.x - c.x, z = o.home.z - c.z, t = x * sx + z * cx, l = Math.abs(x * cx - z * sx), w = span(o); if (t > .1 && t < d) cost += .9 * clamp(1 - (l - w) / (.4 + .5 * a.big)); if (o.b.s > 1.3 * a.b.s && t > .1 && t < d + 1) cost += 1.2 * clamp(1 - (l - w) / .8); }
      if (a.pp) { m.copy(a.pp).setY(a.pp.y + .9).sub(c); const t = m.dot(e), w = { maker: .95, painter: .75, judge: .7, lead: .4, keeper: .5 }[a.role]; if (t > .05 && w) { const l = Math.hypot(m.x - e.x * t, m.z - e.z * t); if (l < w) cost += 4 * (1 - l / w); } }
      if (!k2) { if (cost < bc) { bc = cost; best = [y, null]; } continue; }
      for (const side of W < HH ? [0] : [-1, 1]) {
        const l = side * apart(a), f = side ? .26 * a.big : ahead(a), x = a.home.x + l * cx + f * sx, z = a.home.z - l * sx + f * cx, g = height(x, z);
        let q = cost + Math.min(3, Math.hypot(x - k2.home.x, z - k2.home.z) * .35) + Math.max(0, Math.abs(g - a.home.y) - .06) * 7;
        for (const [w, v] of [[-hw, 0], [hw, 0], [-hw, .3], [hw, .3], [0, .5]]) q += Math.max(0, Math.abs(height(x + w * cx + v * sx, z - w * sx + v * cx) - g) - .06) * 5; // firm ground all round its foot
        for (const o of R) q += 2.2 * clamp(1 - (Math.hypot(x - o.home.x, z - o.home.z) - o.R(.12)) / (hw * .8)) + (o.pp ? .5 * clamp(1 - Math.hypot(x - o.pp.x, z - o.pp.z) / (hw + .3)) : 0);
        for (let s = 1; s < 9; s++) { const v = d * s / 9, h = height(x + sx * v, z + cx * v) - (g + .5 * k2.size + v * .13); if (h > 0) q += 1.2 + h; }
        // no rise of the ground between you and the foot of either
        const ey = c.y + d * (W < HH ? .33 : .12), px = c.x + sx * d, pz = c.z + cx * d;
        for (const [X, Z] of [[a.home.x, a.home.z], [x - hw * cx, z + hw * sx], [x + hw * cx, z - hw * sx]]) for (let s = 1, G = height(X, Z) + .14; s < 9; s++) { const k = s / 9, h = height(lerp(X, px, k), lerp(Z, pz, k)) - lerp(G, ey, k); if (h > 0) q += .35 + Math.min(1, h * 1.5); }
        if (a.pp) q += 1.5 * clamp(1 - (Math.hypot(x - a.pp.x, z - a.pp.z) - .2) / hw);
        if (q < bc) { bc = q; best = [y, { x, y: g - .03, z, yaw: y - side * .10, tilt: side ? -.10 : -.20, side }]; }
      }
    }
    a.beside = best[1];
    // where a rise of the ground still hides their feet, look down over it
    a.over = 0;
    if (a.beside) for (const X of [a.home, a.beside]) for (let s = 1; s < 12; s++) { const v = d * s / 12, h = height(X.x + Math.sin(best[0]) * v, X.z + Math.cos(best[0]) * v) - X.y - .1; a.over = Math.max(a.over, Math.atan2(h, v)); }
    return best[0];
  };
  // those who stand between you and the one you came for step aside, and their work sinks into the ground
  // Neighbours lean out of the way, and what they put down in front of the camera is taken in for a while.
  LAWN.value = GI;
  const path = strandMats().hair.uniforms.uPath.value; // the grass lies down in front of a stone you came to read
  const part = (a, more = 0) => {
    path.set(0, 0, 0, 0);
    if (a?.beside) path.set(a.beside.x, a.beside.z, a.lens, STONE.w * a.stone.size / 2 + .10);
    for (const o of actors) o.ax.t = o.az.t = o.tuck.t = 0;
    if (!a) bridges.o.visible = bridges.posts.length > 0;
    if (!a) { if (trees.skip?.length) { trees.skip = null; focusAt.set(1e9, 0, 0); } return; }
    const d = reach(a), ex = Math.sin(a.lens), ez = Math.cos(a.lens), [l0, l1] = pair(a), mid0 = (l0 + l1) / 2, half = (l1 - l0) / 2 + .05, view = TAN * W / HH;
    bridges.o.visible = bridges.posts.length > 0 && !bridges.near(a.home, ex, ez, d);
    trees.skip = trees.hits(a.mid(new V3()), new V3(ex * .99, .14, ez * .99), d);
    if (a.beside) for (const t of trees.hits(new V3(a.beside.x, a.beside.y + .2, a.beside.z), new V3(ex, a.beside.side ? .12 : .30, ez), d - (a.beside.side ? 0 : ahead(a)), STONE.w * a.stone.size / 2)) if (!trees.skip.includes(t)) trees.skip.push(t);
    if (trees.skip.length) focusAt.set(1e9, 0, 0);
    // its own things too, when they lie in front of the stone
    a.clear = !!a.beside && !a.beside.side;
    if (a.beside?.side && a.pp) { const X = a.pp.x - a.home.x, Z = a.pp.z - a.home.z, t = X * ex + Z * ez, l = X * ez - Z * ex, S = STONE.w * a.stone.size / 2, m = a.beside.side * apart(a), w = { mast: .3, hoist: .6, menhir: .5, cairn: 2.2, page: .7 }[a.spot.prop] || .4; a.clear = t > (a.spot.prop === 'cairn' ? -1.4 : -.1) && Math.abs(l - m) < S + w; }
    // what has to stay clear at t steps towards you: the two of them, and in front of them most of the picture
    const clear = (t) => t > d + .8 ? 0 : Math.max(half * (1 - clamp(t / d) * .72), t > d * .10 ? view * (d - t) * 1.02 : 0) + more;
    for (const o of actors) {
      if (o === a || o.gone) continue;
      const x = o.home.x - a.home.x, z = o.home.z - a.home.z;
      if (Math.hypot(x, z) < d + 3) {
        const t = x * ex + z * ez, l = x * ez - z * ex - mid0, w = span(o), m = t > .15 ? clear(t) + w * 1.3 : t > -.5 && a.beside && Math.sign(l) === a.beside.side ? half + w * .6 : 0;
        if (Math.abs(l) < m) { const s = (l === 0 ? 1 : Math.sign(l)) * m - l; o.ax.t = ez * s; o.az.t = -ex * s; if (Math.abs(s) > .25) o.tuck.t = 1; }
        if (t > .5 && t < d + 2.5 && Math.abs(l) < 1.6) o.tuck.t = 1;
      }
      // their stones and tools go into the ground for a while
      for (const [q, w, back] of [[o.stone?.home, o.stone ? STONE.w * o.stone.size / 2 : 0, 1.8], [o.pp, { mast: .5, hoist: .95, menhir: .55, cairn: 1.05, pool: 1 }[o.spot.prop] || .3, { cairn: 1, pool: 1.1 }[o.spot.prop] || .25]]) {
        if (!q) continue;
        const X = q.x - a.home.x, Z = q.z - a.home.z, t = X * ex + Z * ez, l = Math.abs(X * ez - Z * ex - mid0);
        if (t > -back && t < d + 1.2 && l < Math.max(half, t > .3 ? view * (d - t) * .9 : 0) + w) o.tuck.t = 1;
      }
    }
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mid = new V3();
  const aim = () => {
    if (!open) { goal.sx = goal.sy = 0; return; }
    const port = W < HH, a = open, [l0, l1] = pair(a), c0 = (l0 + l1) / 2;
    a.mid(mid);
    goal.x = mid.x + c0 * Math.cos(a.lens);
    goal.z = mid.z - c0 * Math.sin(a.lens);
    goal.y = lerp(a.pos.y + a.H * (port ? .52 : .60), mid.y - .10 * a.big, a.role === 'chief' ? 1 : .25);
    goal.d = reach(a) * (a.role === 'chief' ? .92 : 1) * zoom;
    goal.pitch = clamp((a.act === 'hire' || a.act === 'fire' ? .28 : port ? Math.max(.33, Math.min(.6, a.over || 0)) : Math.max(.10, Math.min(.6, a.over || 0))) + tilt, -.02, 1.2);
    goal.yaw = a.lens + orbit;
    if (port && a.beside && !a.beside.side) { // the foot of the stone stays well above the lower edge, with the name under it
      const p = goal.pitch, f = ahead(a), k = .68 * TAN, u = (f * Math.sin(p) - k * (goal.d - f * Math.cos(p))) / (Math.cos(p) - k * Math.sin(p));
      goal.y = Math.min(goal.y, a.beside.y - u);
    }
    // air above the highest part, and ground under the feet for the name
    if (!port && a.role !== 'chief') goal.y = Math.max(Math.min(goal.y, a.pos.y + .67 * TAN * goal.d), Math.min(a.pos.y + crown(a) - .90 * TAN * goal.d, a.pos.y + .70 * TAN * goal.d));
    goal.sy = port ? -.02 : 0;
    goal.sx = 0;
  };
  // grass lies down before the stone of whoever you visit, and stands up again when you leave
  let before = null;
  const bow = () => {
    before = open?.stone || (staged > 0.01 ? before : null);
    const s = before;
    PATH.value.set(s?.x ?? 0, s?.z ?? 0, s ? Math.atan2(eye.x - s.x, eye.z - s.z) : 0, s ? staged * STONE.w * 0.5 * s.size : 0);
  };
  let staged = 0;
  const light = (dt) => { // the sun finds whoever you visit
    staged += ((open ? 1 : 0) - staged) * (dt ? 1 - Math.exp(-dt * 2.2) : 1);
    if (open) U.uStage.value.set(open.home.x, open.home.z, 3.2 * Math.max(1, open.big), staged);
    else U.uStage.value.w = staged < .01 ? 0 : staged;
  };
  let pull = 5.5, hop = 0; const rate = (dt) => { const w = S.pace || (calm.matches ? 9 : P.size && moved > 8 ? 17 : fly > 0 ? 2.0 : open ? 2.6 : 5.5); return (pull = w > pull && w < 10 ? pull + (w - pull) * (1 - Math.exp(-dt * 3)) : w); }; const spring = (k, g, w, dt) => { const n = Math.max(1, Math.ceil(dt * w)), s = dt / n; for (let i = 0; i < n; i++) { vel[k] += ((g - view[k]) * w * w - 2 * w * vel[k]) * s; view[k] += vel[k] * s; } };
  const place = (dt) => { aim(); light(dt); if (dt === 0) { for (const k of KEYS) { view[k] = goal[k]; vel[k] = 0; } fly = 0; } else { const w = rate(dt), gap = Math.hypot(goal.x - view.x, goal.z - view.z); for (const k of KEYS) if (k !== 'd') spring(k, goal[k], w, dt); const g = Math.log(Math.max(goal.d, Math.min(worldD, gap * 1.15))); { let v = Math.log(view.d); const n = Math.max(1, Math.ceil(dt * w)), s = dt / n; for (let i = 0; i < n; i++) { vel.d += ((g - v) * w * w - 2 * w * vel.d) * s; v += vel.d * s; } view.d = Math.exp(v); } fly = Math.max(0, fly - dt); if (gap < .02 * view.d && Math.abs(Math.log(goal.d / view.d)) < .02) fly = 0; }
    vast = dt ? vast + ((court ? 0 : 1) - vast) * (1 - Math.exp(-dt * 2.5)) : court ? 0 : 1; broad = broadAt(view.d); T = tanAt(broad); cam.fov = Math.atan(T) * 360 / Math.PI; U.uPix.value = 2 * T / (HH * dp); if (wall) wall.tan = T;
    const cp = Math.cos(view.pitch); eye.set(Math.sin(view.yaw) * cp, Math.sin(view.pitch), Math.cos(view.yaw) * cp).multiplyScalar(view.d).add(mid.set(view.x, view.y, view.z)); const clear = open ? .30 : .9; { // over a mountain in the way the eye rises early and comes down slowly, never in one step
      const need = height(eye.x, eye.z) + clear - eye.y; let soon = need;
      if (dt) for (const t of [.2, .45, .75]) soon = Math.max(soon, height(eye.x + vel.x * t, eye.z + vel.z * t) + clear - eye.y - vel.y * t);
      hop = dt ? hop + (Math.max(0, soon) - hop) * (1 - Math.exp(-dt * (soon > hop ? 7 : 2.5))) : Math.max(0, need); eye.y += Math.max(hop, need); } cam.position.copy(eye); cam.lookAt(view.x, view.y, view.z); cam.near = open ? clamp(view.d * .26, .5, 3) : clamp(view.d * .06, .12, 6); cam.far = 4000; S.lifted = lift += ((S.lift || 0) - lift) * (1 - Math.exp(-dt * 10)); cam.setViewOffset(W, HH, view.sx * W, view.sy * HH + lift, W, HH); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); U.uCam.value.copy(eye); };
  const settle = () => { manual = true; show = null; court = false; const f = goal; goal.d = clamp(goal.d, 7, worldD * 1.12); goal.x = clamp(goal.x, map.box.x0 + 8, map.box.x1 - 8); goal.z = clamp(goal.z, map.box.z0 + 10, map.box.z1 - 4); goal.pitch = clamp(pitchFor(goal.d) + tilt, .16, 1.35); goal.y = lerp(Math.max(0, level(goal.x, goal.z)), 2, clamp((goal.d - 40) / 50)); let id = -1; if (goal.d < worldD * .74) { let c = null, b = 1e9; for (const q of map.cells) { if (q.g < 0) continue; const e = Math.hypot(q.x - goal.x, q.z - goal.z) - q.r; if (e < b) { b = e; c = q; } } if (c && b < 6) { let g = c.g; while (G[g].parent >= 0 && frames[G[g].parent].d * .80 < goal.d * 1.6 && frames[g].d * 1.25 < goal.d) g = G[g].parent; id = g; } } here = id; };
  const level = (x, z) => { let W0 = .4, L = 0; for (const c of map.cells) { const d = Math.max(0, Math.hypot(x - c.x, z - c.z) - c.r), w = Math.exp(-d * .8); W0 += w; L += w * c.y; } return L / W0 + .5; }; let frames = [];
  const leave = (a) => { a.attend(null, 0); a.beside = null; }; const shut = () => { part(null); if (open) leave(open); open = null; zoom = 1; orbit = 0; };
  let show = null; const stand = (s) => { shut(); show = s; here = s.I ? s.I.root : s.g; tilt = 0; manual = false; const asp = W / HH, p = s.k === 2 ? 1.0 : .24; Object.assign(goal, { x: s.x, y: s.y - (s.k === 2 ? 0 : s.h * .04), z: s.z, yaw: s.a, pitch: s.tilt, d: Math.max(s.w / asp, s.h * 1.7) * 1.12 / (2 * TAN) }); fly = 2.6; const c0 = s.I?.cells.find((c) => c.depth === 0 && !c.chief); if (s.I && s.I.size > 9) for (const o of actors) if (o.cellAt === c0 && (o.role === 'lead' || o.spot.prop === 'menhir')) o.tuck.t = 1; wake?.(); };
  const go = (id) => { court = false; show = null; shut(); here = id; tilt = 0; manual = false; const f = id < 0 ? home : frames[id]; Object.assign(goal, f); fly = 2.6; wake?.(); }; let home = null, lift = 0, wall = null;

  // an audience: the eye goes down and back until every island and the whole of the god are in the glass
  let court = false, courtD = 0; const audience = () => { show = null; shut(); here = -1; tilt = 0; manual = false; court = true; if (!god) return void summon().then(() => court && audience(), () => {}); const asp = W / HH, port = W < HH, top = god.top, zf = map.box.z1 - 8, X = (map.box.x0 + map.box.x1) / 2, half = (map.box.x1 - map.box.x0) / 2 - 8, e = god.s * (port ? 12 : 8.6), up = Math.atan(TAN * (port ? .60 : .95)), low = Math.atan(TAN * (port ? .62 : .52)); let D = 40, a1 = 0, a0 = 0; for (let i = 0; i < 400; i++, D += 1.5) { a0 = Math.atan(e / (D - zf)); a1 = Math.atan((top - e) / (D - god.z)); if (D > zf + 10 && a0 + a1 < up + low && half / (D - (map.box.z0 + map.box.z1) / 2) < TAN * asp * (port ? 1.5 : .94)) break; } const p = clamp((a0 - low + up - a1) / 2, -.1, .5), d = D * .8; courtD = d; Object.assign(goal, { yaw: 0, pitch: p, d, x: X, y: e - Math.sin(p) * d, z: D - Math.cos(p) * d }); fly = 3.4; };

  // ---------- who is close enough to be made of real hair
  const bodies = new Map(), fr = new THREE.Frustum(), fm = new THREE.Matrix4(), sph = new THREE.Sphere(); let used = 0; const N0 = phone ? 8 : 13;
  const bodyFor = (a) => { let b = bodies.get(a.agent.id); if (!b) { b = { body: new Body(a.agent) }; bodies.set(a.agent.id, b); if (bodies.size > 34) { let o = null; for (const [k, q] of bodies) if (!byId.get(k)?.near && (!o || q.t < o[1].t)) o = [k, q]; if (o && o[1] !== b) { for (const m of o[1].body.meshes || []) m.geometry.dispose(); bodies.delete(o[0]); } } } b.t = ++used; return b.body; };
  const sees = (a) => { sph.center.copy(a.pos); sph.center.y += a.H * .6; sph.radius = a.H * 1.1 + .4; return fr.intersectsSphere(sph); };
  const sort = (all) => { fr.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const px = U.uPix.value, L = []; for (const a of actors) { a.seen = !a.gone && sees(a); a.dist = eye.distanceTo(a.pos); a.px = a.H / (a.dist * px); a.want = 0; if (a.gone && a.relic > 0 && a !== open) a.relic = Math.max(0, a.relic - S.dt * .8); if (parts && (!a.gone || (a.near && a.relic > 0)) && (a === open || a.act === 'fire' || a.act === 'hire' || a.act === 'back' || (a.seen && a.px > (a.role === 'chief' ? 330 : 88) && a.dist < 17 * a.big ** .7))) L.push(a); }
    L.sort((a, b) => (b === open) - (a === open) || (b.near ? 1.25 : 1) * b.px - (a.near ? 1.25 : 1) * a.px); L.slice(0, N0).forEach((a) => (a.want = 1)); let left = all ? 99 : 1; for (const a of actors) if (a.near && !a.want) a.detach(); for (const a of L) if (a.want && !a.near && left > 0) { left--; a.attach(bodyFor(a)); } };
  // the lens closes in only at the end of a flight: on the way there the world stays sharp, and it costs nothing
  const lensF = [10, 0, 0, 1]; let lensT = 0;
  const sharpen = () => {
    const dt = time - lensT, near = open ? clamp((3 - Math.max(view.d, goal.d * .8 + eye.distanceTo(mid.set(goal.x + Math.sin(goal.yaw) * goal.d, eye.y, goal.z + Math.cos(goal.yaw) * goal.d))) / goal.d) / 1.8) : clamp((40 - view.d) / 30), at = ink.on ? ink.at : open?.beside && !open.beside.side ? mid.set(open.beside.x, open.beside.y + .6, open.beside.z) : mid.set(view.x, view.y, view.z), k = dt > 0 && dt < .5 && !still ? 1 - Math.exp(-dt * 6) : 1, to = [eye.distanceTo(at), (open ? 1.55 * near * near * (3 - 2 * near) : near * .5) * 0.8, open ? 14 : 7, open ? (W < HH ? 1.4 : .8) * open.big : view.d * .30];
    lensT = time; for (let i = 0; i < 4; i++) lensF[i] += (to[i] - lensF[i]) * (i ? k : 1);
    post.focus.value.set(lensF[0], lensF[1] < .02 ? 0 : lensF[1], lensF[2] * HH * dp / 1520, lensF[3]);
  };
  // turf: the clearings you stand near
  // and thicker grass round the one you visit, put down as you arrive, growing in
  let patch = null; const tufts = () => {
    if (patch && patch.a !== open) { for (const o of patch.L) { scene.remove(o); o.geometry.dispose(); } patch = null; dirty = true; }
    if (!open || still && !parts) return;
    if (!patch) {
      if (view.d > goal.d * 1.9 || Math.hypot(view.x - goal.x, view.z - goal.z) > goal.d) return;
      const b = open.beside, skip = [[open.home.x, open.home.z, open.R(.05) * .75]], c = open.spot.cell; if (b) skip.push([b.x, b.z, .34]); if (b?.side) for (const k of [.35, .6]) skip.push([open.pos.x + Math.sin(open.lens) * (open.R(.05) + k), open.pos.z + Math.cos(open.lens) * (open.R(.05) + k), .24]); for (const a of actors) if (a !== open && a.cellAt === c) skip.push([a.home.x, a.home.z, a.R(.05) * .7]);
      const L = turf(c, terra, GI, skip, { x: open.home.x + Math.sin(open.lens) * (b && !b.side ? 1.7 : .7), z: open.home.z + Math.cos(open.lens) * (b && !b.side ? 1.7 : .7), r: (b && !b.side ? 3.1 : 2.6) * Math.max(1, open.big ** .7) }); for (const o of L) scene.add(o); patch = { a: open, L, t: time }; dirty = true;
    }
    const f = still ? 1 : clamp((time - patch.t) / .9); for (const o of patch.L) if (o.material.uniforms.uFat) o.geometry.instanceCount = Math.ceil(o.userData.n * f);
  };
  const lawns = new Map(); const mow = (all) => { tufts(); let n = all ? 9 : 1; for (const c of map.cells) { if (c.court) continue; const d = Math.hypot(eye.x - c.x, eye.y - c.y, eye.z - c.z) - c.r, on = d < 11, l = lawns.get(c); if (on && !l && n > 0) { n--; const skip = []; for (const a of actors) if (a.cellAt === c) { skip.push([a.home.x, a.home.z, a.R(.05) * .8]); if (a.pp) skip.push([a.pp.x, a.pp.z, a.role === 'writer' ? .8 : .55]); } const m = turf(c, terra, GI, skip); for (const o of m) scene.add(o); lawns.set(c, m); dirty = true; } else if (l && d > 26) { for (const o of l) { scene.remove(o); o.geometry.dispose(); } lawns.delete(c); } else if (l) for (const o of l) { o.visible = on; o.geometry.instanceCount = Math.ceil(o.userData.n * clamp(9 / Math.max(d, 1), .3, 1)); } } };
  const wants = () => actors.filter((a) => !a.gone && a.agent.key && (a === open || (a.seen && a.px > 40 && /pool|menhir/.test(a.spot.prop)))).sort((a, b) => (b === open) - (a === open) || b.px - a.px).map((a) => a.agent);
  let calls = 0; // how many projects ask for you: many smokes stand lower, so that the land is still seen
  const awake = new Awake(), hearths = new Map(); // tribe -> { a, v }: whose fire burns there, and how high
  const COLD = /fire|quiet|rest/;
  // where one works a fire burns: the keeper's own, or a small one beside whoever is at it
  const hearth = (dt) => {
    for (const h of hearths.values()) { h.on = false; h.n = 0; }
    for (const a of actors) {
      if (a.gone || COLD.test(a.act) || a.act === 'ask' || a.act === 'claims' || a.role === 'chief') continue;
      const c = a.spot.cell, h = hearths.get(c);
      if (h) h.n++;
      if (!h) hearths.set(c, { a, v: 0, on: true, n: 1 });
      else if (h.a === a) h.on = true;
      else if (!h.next || (a.spot.prop === 'fire' && h.next.spot.prop !== 'fire')) h.next = a;
    }
    let n = 0;
    for (const [c, h] of hearths) {
      h.v += ((h.on ? 1 : 0) - h.v) * (dt ? 1 - Math.exp(-dt * 1.4) : 1);
      if (!h.on && h.v < .03) { if (h.next) { h.a = h.next; h.spot = null; } else hearths.delete(c); }
      h.next = null;
      n++;
    }
    return clamp((8 / Math.max(n, 1)) ** .6 * (W < HH ? .62 : 1), .2, 1); // one fire on a quiet sea stands tall, many stay low: the red smoke comes first
  };
  // smoke that would blow across the one you visit thins out
  const veil = (a) => { const x = a.home.x - eye.x, z = a.home.z - eye.z, X = open.home.x - eye.x, Z = open.home.z - eye.z, D = Math.hypot(X, Z) || 1, t = (x * X + z * Z) / D; return t < -1 || t > D + 3 ? 1 : clamp((Math.abs(x * Z - z * X) / D - 1.5) / 5); };
  const beside = (h) => {
    const a = h.a, S = a.spot;
    if (S.prop === 'fire') return S.pp;
    if (h.spot) return h.spot;
    let best = null, b = -1e9;
    for (let k = 0; k < 10; k++) { // the free side of the one who works
      const t = a.face + (k % 2 ? 1 : -1) * (.5 + (k >> 1) * .42), r = a.R(.08) + .55, x = a.home.x + Math.sin(t) * r, z = a.home.z + Math.cos(t) * r, y = height(x, z);
      let q = -k * .05 - Math.abs(y - a.home.y) * 4;
      for (const o of actors) if (!o.gone && o !== a) q -= clamp(1 - (Math.hypot(o.home.x - x, o.home.z - z) - o.R(.1) - .2) / .5);
      if (a.stone) q -= 2 * clamp(1 - (Math.hypot(a.stone.home.x - x, a.stone.home.z - z) - .5) / .5);
      if (a.pp) q -= 1.4 * clamp(1 - (Math.hypot(a.pp.x - x, a.pp.z - z) - .5) / .5);
      // and not between you and the one you visit
      if (open && open.cellAt === a.cellAt) { const X = x - open.home.x, Z = z - open.home.z, u = Math.sin(open.lens), v = Math.cos(open.lens); if (X * u + Z * v > 0) q -= 2.5 * clamp(1 - (Math.abs(X * v - Z * u) - open.R(.1) * .6) / .5); }
      if (q > b) { b = q; best = [x, y, z]; }
    }
    return (h.spot = best);
  };
  const flame = (c) => { for (const h of hearths.values()) if (h.a.cellAt === c) { const p = beside(h); return p && (Array.isArray(p) ? p : [p.x, p.y, p.z]); } return null; };
  let lights = [];
  // a fire between you and the one you visit goes out for as long as you are there
  const inWay = (p, a) => {
    if (!open || !p || (a === open && a.beside?.side)) return false;
    const x = p[0] - open.home.x, z = p[2] - open.home.z, ex = Math.sin(open.lens), ez = Math.cos(open.lens), t = x * ex + z * ez, [l, r] = pair(open), s = x * ez - z * ex;
    return t > .2 && t < reach(open) + 1 && s > l - .5 && s < r + .5;
  };
  const crowd = (dt = 0) => {
    far.begin(); props.begin(); plumes.begin(); kites.begin();
    const T = [], smoking = new Set(), low = Math.max(.3, Math.min(1, (14 / Math.max(calls, 1)) ** .5)), tall = hearth(dt);
    // whoever says it is done lifts the stone into the light: one for each island from afar, all of them from near
    const raised = new Set();
    for (const a of actors) if (a.stone) { a.stone.most = a.spot.cell.r * 1.5, a.stone.flag = !a.gone && !a.near && a.act === 'claims' && !raised.has(a.dist > 150 ? a.spot.cell.isle : a.spot.cell) ? a.H + .2 : 0; if (a.stone.flag) raised.add(a.dist > 150 ? a.spot.cell.isle : a.spot.cell); }
    if (sheetNames) sheetNames.sorted ||= () => (dirty = true), sheetNames.block = stones.raised(cam, W, HH);
    for (const a of actors) {
      const S = a.spot, aside = a === open && a.clear, cold = a.gone || COLD.test(a.act) ? 1 : 0, vis = a.seen || (a.gone && sees(a)), up = 1 - a.tuck.v;
      const L = a.px < (map.isles.length > 120 ? 9 : 6) ? 3 : a.px < 10 ? 2 : a.px > 60 && !a.gone ? 0 : 1;
      if (a.seen && !a.near && !a.gone) far.put(a, a.role === 'chief' ? 0 : L);
      // whoever rests has put the tools away: seen from afar only those who work have something in hand
      const out = cold && !a.gone ? clamp((a.px - 34) / 30) : 1;
      if (vis && S.prop && !aside && a.tuck.v < .97 && out > .02) {
        const near = a.px < 6 ? 3 : a.px < 10 ? 2 : a.dist < 13 ? 0 : 1, c = tints(a);
        props.put(S.prop, near, S.pp[0], S.pp[1], S.pp[2], S.pyaw, S.psc * up * out, S.pseed, a.i, cold, c, shown.cell(a.agent.key));
        if (a.act === 'proven') {
          const y = a.face, sd = -(S.side || 1), X = sd * (a.R(.1) + .22), Z = -.28, x = a.home.x + X * Math.cos(y) + Z * Math.sin(y), z = a.home.z - X * Math.sin(y) + Z * Math.cos(y);
          props.put('disc', near, x, height(x, z), z, y * .4 - .25, (.85 + .2 * S.pseed) * Math.min(1, a.t * .8), S.pseed, -1, 0, c, 0);
        }
      }
      if (!a.gone) {
        const near = (open === a ? .35 : 1) * (1 - clamp(a.tuck.v));
        if (near < .03) { if (a.seen) T.push(a); continue; }
        if (a.act === 'ask' && (a.dist < 60 || open === a || !smoking.has(S.cell.isle) && smoking.add(S.cell.isle))) plumes.put(0, a.home.x - .35, a.home.y + a.H * .4, a.home.z - .55, S.cell.isle.size < 10 ? 2.8 : 6.5, S.pseed || .3, Math.min(1, a.t * .5) * near * (open && a !== open ? veil(a) : 1), a.dist < 60 ? 1 : low);
        else if (a.act === 'claims' && a.dist < 60 && open !== a && (!open || a.dist > 16)) { const y = a.yaw.v; kites.put(a.pos.x - Math.cos(y) * a.R(.6) * .8, a.pos.y + a.H * .62, a.pos.z + Math.sin(y) * a.R(.6) * .8, a.H * .5 + 1.5, S.pseed || .3, open === a ? .8 : 1, Math.min(1, a.t * .45) * (1 - clamp(a.tuck.v))); }
        else if (a.act === 'quiet' && a.dist < 40) plumes.put(2, a.home.x, a.home.y, a.home.z + .3, 1.55, S.pseed || .3, Math.min(1, a.t * .2) * (open === a ? .4 : 1));
      }
      if (a.seen) T.push(a);
    }
    lights = [];
    for (const h of hearths.values()) {
      const p = beside(h), a = h.a, v = h.v * (a === open ? 1 : 1 - clamp(a.tuck.v)) * (h.out = lerp(h.out ?? 1, inWay(p, a) ? 0 : 1, dt ? 1 - Math.exp(-dt * 3) : 1)), more = 1 + .09 * Math.min(h.n - 1, 6); // more hands, a bigger fire
      if (!p || v < .03 || (a === open && a.beside && !a.beside.side)) continue;
      if (a.spot.prop !== 'fire' && a.dist < 90) props.put('fire', a.dist < 13 ? 0 : 1, p[0], p[1], p[2], a.face, .62 * Math.min(1, v * 1.5), a.spot.pseed || .4, -1, 0, tints(a), 0);
      plumes.put(3, p[0], p[1] + .08, p[2], (a.spot.prop === 'fire' ? .62 : .46) * (.6 + .4 * v) + .14 * a.beat, a.spot.pseed || .4, 1, a === open ? 0 : tall * more * v);
      if (a.dist > 40) plumes.put(4, p[0], p[1] + .08, p[2], .5, a.spot.pseed || .4, v * clamp((a.dist - 40) / 40), tall * more * v);
      lights.push([p[0], p[2], lerp(3, 9, clamp((a.dist - 20) / 120)) * (.5 + .5 * tall) * more, Math.round(v * 10) / 10]);
    }
    far.end(); props.end(); stages.fires((x, y, z, h, k) => plumes.put(3, x, y, z, h, k, 1, 0)); plumes.end(eye); kites.end(); tools.set(T); calls = smoking.size;
  };
  const TN = new Map(); const DY = [[.42, .05, .028], [.030, .085, .21], [.62, .36, .03], [.10, .16, .045], [.55, .12, .09], [.045, .17, .19]]; const tints = (a) => { let t = TN.get(a); if (!t) { const r = a.cellAt?.isle.cl.rock; t = a.spot.prop === 'mast' ? DY[(a.agent.group * 5 + 1) % DY.length] : [0, 1, 2].map((i) => lerp(r[0][i], r[1][i], .55) * 1.05 + .02); TN.set(a, t); } return t; };

  // the fine things come one at a time, so that no single frame has to take them all
  const close = still ? null : { scene: kit({ ...team.agents[0], role: 'lead', rank: 2, seed: .4 }, GI, shown.agents.texture), go(rest) { const k = close.scene; S.near = null; return rehearse({ r: renderer, scene: k, cam, lit: post.hdr, dark: shL.rt, rest }); } }; close?.scene.add(stages.near());
  const detail = async ([pb, rh, fh, ph, pj]) => {
    const rest = () => still || next(); if (!still) { if (usher.left) await usher.rest(next); if (S.near) { ask(renderer, S.near.scene, cam, post.hdr); await shaders(renderer); } await S.near?.go(next); }
    parts = new Parts(pb, pj, shown.agents.texture, scene); dirty = true; if (!still) await rest();
    for (const more of [() => terra.detail(rh), () => far.load(fh, 0), () => props.load(ph, 0)]) { more(); focusAt.set(1e9, 0, 0); dirty = true; if (!still) await rest(); }
    for (const k of ['lo', 'hi']) { const c = await carving(k); if (S._dead) return; if (!still) await hand(renderer, c.tex); stages.detail(c, k); focusAt.set(1e9, 0, 0); dirty = true; if (!still) await rest(); }
    S.full = 1; if (still) return; while (!S.calm) await rest(); await S.calm; await quiet(); if (!S._dead) summon(); }; const focusAt = new V3(1e9, 0, 0); let litW = 0, litF = -99; if (late) detail(await late);
  const wake = () => { const id = open ? open.agent.project : here >= 0 ? G[here].project : -1; shown.near(id < 0 ? null : G[id].key, time); };
  // how far the picture slid since the last frame, in pixels: a few places near and far, seen from then and from now.
  // The camera breathes up close: what all of them share is a shift of the whole picture, and only what is left over counts as change
  const vp = new THREE.Matrix4(), vp0 = new THREE.Matrix4(), slid = new V3(), slid0 = new V3(), way = { x: 0, y: 0, px: 0, all: 9 };
  const moves = () => {
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); way.px = 0;
    for (const [i, [u, v]] of [[0, 0], [-.2, .15], [.2, .15], [-.4, -.5], [.4, -.5], [0, -3]].entries()) {
      if (i > 2 && open) break; slid.set(u, 0, -v).applyAxisAngle(cam.up, view.yaw).multiplyScalar(view.d).add(mid.set(view.x, view.y, view.z)); slid0.copy(slid).applyMatrix4(vp0); slid.applyMatrix4(vp).sub(slid0);
      if (!i) { way.x = slid.x / 2; way.y = slid.y / 2; way.all = Math.hypot(way.x * W, way.y * HH) * glass; } way.px = Math.max(way.px, Math.abs(slid.x / 2 - way.x) * W * dp, Math.abs(slid.y / 2 - way.y) * HH * dp);
    }
    vp0.copy(vp); if (!(way.all < 1.5)) way.px = 9; return way;
  };
  // beside a spirit with the sun behind us everything in the glass is lit from the front, and straw and stone would burn out: the eye narrows
  const SUN = U.uSunCol.value.clone(), noon = Math.hypot(U.uSunDir.value.x, U.uSunDir.value.z); let squint = 0;
  const shade = (dt) => {
    const x = view.x - eye.x, z = view.z - eye.z, front = -(x * U.uSunDir.value.x + z * U.uSunDir.value.z) / (Math.hypot(x, z) * noon || 1), want = open ? clamp((front - .15) / .7) : 0;
    S.front = front; squint += (want - squint) * (1 - Math.exp(-dt * 2.2)); U.uSunCol.value.copy(SUN).multiplyScalar(1 - .54 * squint);
  };
  const S = { names: sheetNames, audience, get god() { return god; }, get court() { return court; }, call, crowd: { tools, plumes, kites }, clock(t) { time = t; }, home: () => home, get homeD() { return worldD; }, get hdr() { return post.hdr; }, way, dark: shL.rt, eye, renderer, actors, map, terra, U, post, view, goal, cam, team, shown, stones, stages, trees, scene, world, get cast() { return actors.filter((a) => !a.gone).map((a) => a.agent.id); }, opened: () => (open ? open.agent.id : -1), at: () => here, go,
    open(id) { const a = byId.get(id); if (!a || a.gone) return; wall?.close(); show = null; court = false; if (open) leave(open); open = a; here = a.agent.group; a.lens = lens(a); part(a); zoom = 1; orbit = 0; tilt = 0; a.attend(eye, 1); fly = 3; wake(); },
    // the answers on the stone of whoever you came to see: what they are, and where they are on the glass
    keys: {
      offer(what) { if (open?.stone) stones.keys.offer(open.stone, what, W < HH ? 1.35 : 1); },
      rects() { const s = open?.stone, k = stones.keys; if (!s || k.on?.s !== s || k.out.x < .3) return []; return k.on.keys.map((q) => { const P = stones.spots(s, q).map((p) => mid.set(...p).project(cam).toArray()); const x = P.map((p) => (p[0] + 1) / 2 * W), y = P.map((p) => (1 - p[1]) / 2 * HH); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }); },
      over(i) { stones.keys.over = i; }, down(i) { stones.keys.down = i; },
    },
    // what stands or lies on the sea in a few words (lines.js), and where on the glass
    lines,
    // where someone stands, on the glass
    where(k) { const a = actors[k]; if (!a || a.gone) return null; mid.set(a.pos.x, a.pos.y + a.H * .8, a.pos.z); const px = a.H * HH / 2 / T / mid.distanceTo(eye); mid.project(cam); return mid.z > 1 ? null : [(mid.x + 1) / 2 * W, (1 - mid.y) / 2 * HH, px]; },
    feet() { if (!open) return null; const a = open; if (a.beside && !a.beside.side) { mid.set(a.beside.x, a.beside.y, a.beside.z).project(cam); return [(mid.x + 1) / 2 * W, (1 - mid.y) / 2 * HH + 6]; } mid.set(a.pos.x, a.pos.y, a.pos.z).addScaledVector(new V3(Math.sin(view.yaw), 0, Math.cos(view.yaw)), Math.max(a.R(.02), a.R(.25) * .97) + (a.role === 'judge' ? .42 : .26)).project(cam); let x = (mid.x + 1) / 2 * W; const y = (1 - mid.y) / 2 * HH; for (const [fx, fz] of lights) if (Math.hypot(fx - a.pos.x, fz - a.pos.z) < 2.4) { mid.set(fx, height(fx, fz), fz); const one = HH / 2 / T / mid.distanceTo(eye); mid.project(cam); const px = (mid.x + 1) / 2 * W, py = (1 - mid.y) / 2 * HH, room = .34 * one + 44; if (Math.abs(x - px) < room && py + .2 * one > y + 26 && py - .75 * one < y + 66) x = px + (x < px ? -room : room); } return [x, y]; },
    /** the ground at their feet is so pale that light letters would be lost on it */
    get pale() { return !!open && !(open.beside && !open.beside.side) && /^(snow|salt|sand)$/.test(open.cellAt?.ground); },
    // the four corners of the face that shows a project's work, on screen, clockwise from top left
    face({ project, agent }) { const hung = wall?.face({ project, agent }), st = hung || agent != null && actors.find((q) => q.agent.key === agent && !q.gone)?.stone; if (st && st.rise > .5) { const q = stones.corners(st).map((p) => { mid.set(...p).project(cam); return mid.z > 1 ? null : [(mid.x + 1) / 2 * W, (1 - mid.y) / 2 * HH]; }); if (q.every((p) => p && p[0] > -W * .2 && p[0] < W * 1.2 && p[1] > -HH * .2 && p[1] < HH * 1.2)) return q; }
      const g = project != null ? G.find((q) => q.key === project) : G[team.agents.find((q) => q.key === agent)?.group]; let r = g, s = null; for (const e of stages.L) for (const q of e.young) if (g && q.g === g.id) s = q; while (r && r.parent >= 0) r = G[r.parent]; s ||= r && stages.L.find((q) => q.I.root === r.id); if (!s) return null; const c = Math.cos(s.a), n = Math.sin(s.a), q = []; for (const [u, v] of [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]]) { mid.set(s.x + u * s.w * c, s.k === 2 ? s.y : s.y + v * s.h, s.k === 2 ? s.z - v * s.h : s.z - u * s.w * n).project(cam); if (mid.z > 1) return null; q.push([(mid.x + 1) / 2 * W, (1 - mid.y) / 2 * HH]); } return q.every(([x, y]) => x < -W * .2 || x > W * 1.2 || y < -HH * .2 || y > HH * 1.2) ? null : q; },
    stand(root) { const s = stages.L.find((q) => q.I.root === root); if (s) stand(s); }, back() { if (wall?.on) return wall.close(); if (show) return go(here); if (open) { const g = open.agent.group; go(g); } else if (here >= 0) go(G[here].parent); else go(-1); },
    renamed(key, name) { sheetNames.rename(key, name); dirty = true; }, act(id, w, then) { if (w === 'back') { const a = byId.get(id); if (!a) return false; a.back(then); mates(); if (open === a) part(a); return true; } byId.get(id)?.set(w); if (w === 'fire') { setTimeout(mates, 0); if (open?.agent.id === id) part(open, .8); } },
    hire(role, more) { const at = more?.group ?? here, r = rng(1 + time * 1000 | 0), c = !more && open?.cellAt.g >= 0 ? open.cellAt : roomiest(at >= 0 ? map.groups[at].cells : map.cells); if (!c) return null; let best = null; const L = actors.filter((a) => a.cellAt === c && !a.gone), blaze = flame(c); for (let i = 0; i < 400; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * (c.r - .5), x = Math.sin(a) * q, z = Math.cos(a) * q; let d = 9; for (const o of L) { d = Math.min(d, Math.hypot(o.home.x - c.x - x, o.home.z - c.z - z)); if (o.pp) d = Math.min(d, Math.hypot(o.pp.x - c.x - x, o.pp.z - c.z - z) + .25); } d += z / c.r * .25; const f = blaze && [blaze[0] - c.x - x, blaze[2] - c.z - z]; if (f && Math.hypot(...f) < 1) d -= 1; if (f && f[1] > 0 && f[1] < 3 && Math.abs(f[0]) < 1) d -= 1.2; if (!best || d > best[0]) best = [d, x, z]; } const like = team.agents.find((a) => a.role === role && a.project === c.isle.project) || team.agents.find((a) => a.role === role) || team.agents[0], n = S._n = (S._n || 0) + 1; const ag = { ...like, id: team.agents.length, name: FRESH[(n - 1) % FRESH.length], seed: r(), rank: role === 'lead' ? 3 : 0, state: 'work', ask: undefined, praise: 0, scold: 0, log: ['just arrived'], lesson: [], project: c.isle.project, group: c.g, boss: G[c.g].lead, role, ...more?.agent }; team.agents.push(ag); G[c.g].members.push(ag.id); c.members.push(ag.id); const a = enter(ag, spot(c, best[1], best[2], role, r)); a.rise = 0; stoneFor(a); a.set('hire'); mates(); return ag.id; },
    cut() { place(0); for (let k = 0; k < 3; k++) { sort(true); } mow(true); focusAt.set(1e9, 0, 0); litF = -99; },
    // q: how much of the glass's sharpness the world is drawn at. The picture on the glass keeps its size
    sharp(q) { dp = glass * q; post.size(Math.round(W * glass), Math.round(HH * glass), q); U.uPix.value = 2 * T / (HH * dp); U.uBias.value = Math.log2(q); },
    resize(w, h, dpr, q = 1) { const same = home && w === W && h === HH, turn = (W < HH) !== (w < h) || !home; W = w; HH = h; glass = dpr; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); S.sharp(q); cam.aspect = w / h; cam.updateProjectionMatrix(); if (same) return; home = frameOf(-1); worldD = home.d; sheetNames.from(new V3(home.x + Math.sin(home.yaw) * Math.cos(home.pitch) * home.d, home.y + Math.sin(home.pitch) * home.d, home.z + Math.cos(home.yaw) * Math.cos(home.pitch) * home.d), h / 2 / T1); frames = G.map((g) => frameOf(g.id)); if (turn || (!open && !manual)) { Object.assign(goal, here < 0 ? home : frames[here]); if (!S._in) { S._in = 1; place(0); if (from) { Object.assign(view, from(home, worldD)); fly = 3; } } } },
    step(dt) { S.dt = dt; time += dt; frame++; if (god) { god.visiting = !court; god.step(dt); if (court && courtD) goal.d = courtD * (.955 + .06 * god.pull); } stages.step(dt, eye); U.uTime.value = time; U.uWind.value.w = .55 + .25 * Math.sin(time * .23) + .12 * Math.sin(time * .61); if (coast.on && !open) { const e = Math.exp(-dt * 3.6); goal.x += coast.x * dt; goal.z += coast.z * dt; coast.x *= e; coast.z *= e; if (Math.hypot(coast.x, coast.z) < .01 * view.d) coast.on = false; settle(); } place(dt); shade(dt); bow(); world.wide = !open; sort(still); mow(still); trees.thin(view.d * T / TAN); terra.thin(view.d * T / TAN, U.uPix.value); air.o.visible = air.n > 0 && eye.y < 75; gulls.o.visible = view.d < 260; for (let i = 0; i < actors.length; i++) { const a = actors[i]; if (a.gone && a.t > 14 && !(a.near && a.relic > 0)) continue; a.acc += dt; if (a.near || (a.seen && a.px > 120) || (i + frame) % (a.seen ? (a.px < 14 ? 6 : 3) : 9) === 0) { a.step(Math.min(a.acc, .16)); a.acc = 0; } } crowd(dt); awake.step(dt, map, actors, still, lights); awake.point(open || show || wall?.on ? null : hot, map, dt, still, here < 0 ? 1 : .5); tState.needsUpdate = true; parts?.update(); shown.step(time, frame, wants()); wall?.step(dt); stones.step(dt, fr, eye, U.uPix.value, { held: open?.stone, all: still, dpr: dp, hush: shown.hush, fly: way.all > 1.2 }); cam.updateMatrixWorld(); terra.u.uStand.value = broad; sheetNames.stand = broad; sheetNames.step(dt, cam, W, HH, !!open || !!show || ink.on || !!wall?.on, still); terra.u.uNameOn.value = 1; ink.step(dt, { eye, yaw: view.yaw, pitch: view.pitch, px: 2 * T / HH, W, H: HH, cam, bottom: HH + deep() }); if (point.due && performance.now() - point.t > 60) point(mouse[0], mouse[1]); lines.step(dt, { calm: way.all < 1.2 && fly <= .4, still, key: here, hide: !!open || !!show || court || ink.on || !!wall?.on || !(still || S.risen), far: here < 0 && broad > .5, near: here < 0 ? view : { x: map.groups[here].x ?? view.x, y: 0, z: view.z }, cam, W, H: HH, eye, yaw: view.yaw, pitch: view.pitch, px: 2 * T / HH, shores: () => sheetNames.shores(), names: () => sheetNames.places(), clearing: (at, h, w, off) => clearing(at, h, w, 420, off) }); S.bodies(); },
    bodies() { let n = 0; const B = terra.u.uBod.value; for (const a of actors) { if (n >= 16) break; if (!a.near || a.gone) continue; B[n++].set(a.pos.x, a.pos.z, a.R(.05) * 1.25 * (a.role === 'scout' ? .7 : 1) * a.sp.v * (1 - clamp(a.dis * .5)), a.pos.y); } terra.u.uNB.value = n; },
    draw() { renderer.info.reset(); { const rest = !still && S.full && way.all <= 1.2 && !calm.matches; shown.look(time, rest && !stones.roll(open?.stone, rest)); } if (dirty) { order(); dirty = false; } const K = scene.children, D = (k) => { for (const o of K) if (o.userData[k]) o.material = o.userData[k]; }, keep = K.map((o) => o.visible), only = (f) => { for (const o of K) o.visible = !!(o.visible && f(o.userData, o)); }, all = () => K.forEach((o, i) => (o.visible = keep[i]));
      const reach = view.d * T / TAN, haze = clamp((reach - 20) / 60); U.uHaze.value.set(lerp(9, reach * .84, haze), lerp(.0125, Math.min(.0032, .42 / reach), haze), broad, 1 / view.d);
      // stones and trees stand still: their shadow is drawn when you move somewhere else
      const cx = view.x, cz = view.z, wl = clamp(reach * (W > HH ? 1.75 : 1.5), 30, Math.hypot(terra.W, terra.D) * .82); if ((Math.hypot(focusAt.x - cx, focusAt.z - cz) > litW * .16 || wl > litW * 1.25 || wl < litW * .62) && frame - litF > (still ? 0 : 10)) { litF = frame; litW = wl; focusAt.set(cx, view.y, cz); const near = view.d < 45; if (terra.rock && rockHi()) terra.split(eye, near ? 24 : 0); trees.split(eye, near ? 20 : 0); keep.forEach((v, i) => { keep[i] = K[i].visible; }); shL.fit(focusAt, wl, U.uDeep = Math.max(260, wl * 2.3)); U.uShL2.value.set(wl / shL.size, 1 / wl, 0, 0); only((u, o) => u.depth && u.still && (broad < .5 || map.isles.length < 90 || !o.geometry.isInstancedBufferGeometry)); D('depth'); shL.draw(renderer, scene); all(); D('lit'); }
      // from far away their shadows can be a frame late
      if (still || view.d < 60 || frame & 1 || !S._shade) { S._shade = 1; const wc = open ? clamp(view.d * .62, 2.4, 14) : clamp(view.d * T / TAN * (W > HH ? 1.25 : 1.05), 6, Math.max(terra.W, terra.D) * .9), dc = open ? 40 : Math.max(150, wc * 2.3); shC.fit(mid.set(view.x, view.y, view.z).clone(), wc, dc); U.uShInfo.value.set(1 / 2048, wc, dc, U.uDeep || 260); const M = strandMats(); for (const a of actors) if (a.near) { a.lod = clamp(8.5 * a.big ** .7 / a.dist, .30, 1); if (phone) a.lod = Math.min(a.lod, a === open ? .85 : .36); state[(a.i * COLS + 9) * 4 + 1] = 1; for (const o of a.meshes) if (o.userData.n) o.geometry.instanceCount = Math.ceil(o.userData.n * Math.min(.34, a.lod * .7)); }
      tState.needsUpdate = true; M.hairD.uniforms.uFat.value = 2.3; M.flatD.uniforms.uFat.value = 1.6; M.hairD.uniforms.uPix.value = wc / 2048 * .75; M.flatD.uniforms.uPix.value = wc / 2048; only((u) => u.depth && !u.still && !u.noShadow); D('depth'); for (const o of K) if (o.userData.solid) o.geometry.setDrawRange(0, view.d > 40 ? o.userData.solid * 3 : Infinity); shC.draw(renderer, scene); all(); D('lit'); for (const o of K) if (o.userData.solid) o.geometry.setDrawRange(0, Infinity); }
      for (const a of actors) if (a.near) { state[(a.i * COLS + 9) * 4 + 1] = 1 / Math.sqrt(a.lod); for (const o of a.meshes) { o.visible = a.seen && !a.gone; if (o.userData.n) o.geometry.instanceCount = share(o, a.lod); } } tState.needsUpdate = true;
      post.wall.value = wall?.busy ? wall.show : 0; wall?.busy ? post.focus.value.set(wall.D ?? 10, wall.show, 9 * HH * dp / 1520, (wall.D ?? 10) * .6) : sharpen(); post.world(scene, cam, still ? null : moves()); post.run(time); S.calls = renderer.info.render.calls; if (!still && !S._more) { S._more = 1; setTimeout(() => Promise.all([...more.map(bin), json('parts.json'), S.calm]).then((r) => { if (!S._dead) detail(r); }), 60); } },
    dispose() { S._dead = 1; wall?.dispose(); off.forEach((f) => f()); for (const a of actors) if (a.near) a.detach(); shown.dispose(); stones.dispose(); post.dispose(); renderer.dispose(); st.remove(); } };
  const rockHi = () => Object.values(terra.rock).some((r) => r.hi);
  const st = document.createElement('style'); st.textContent = `html,body{margin:0;height:100%;overflow:hidden;background:#2f6684;touch-action:none}#gl{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}`; hud.append(st);

  // ---------- a hand on the place
  const P = new Map(), off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); }, coast = { x: 0, z: 0, on: false }; let moved = 0, pinch = null, lastT = 0; const ray = new THREE.Raycaster(), hitP = new V3();
  const shoot = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / HH * 2), cam); return ray.ray; };
  const ground = (x, y) => { const r = shoot(x, y), o = r.origin, d = r.direction; let t = 0; for (let i = 0; i < 220; i++) { hitP.copy(o).addScaledVector(d, t); const h = Math.max(0, height(hitP.x, hitP.z)), g = hitP.y - h; if (g < .04 + t * .0006) return hitP.clone(); t += Math.max(.05 + t * .001, g * .45); if (t > 600) break; } return null; };
  const agentAt = (x, y) => { const r = shoot(x, y); let best = null, bd = 1e9; const m = new V3(), slack = 16 * 2 * T / HH; for (const a of actors) { if (a.gone || !a.seen) continue; const css = a.px / dp; if (css < 20) continue; for (const f of [.35, .7, 1.0]) { a.def(0, a.H * f, 0, m); const k = eye.distanceTo(m), R = Math.max(a.R(Math.min(f, .8)) * 1.05, f === .7 ? slack * k : 0), q = r.distanceSqToPoint(m); if (q < R * R) { const s = k + Math.sqrt(q) * 4; if (s < bd) { bd = s; best = a; } } } } return best; };
  const stageAt = (x, y) => { const r = shoot(x, y); for (const e of stages.L) for (const s of [e, ...e.young]) { const n = s.k === 2 ? new V3(0, 1, 0) : new V3(Math.sin(s.a), 0, Math.cos(s.a)), c = new V3(s.x, s.y, s.z), t = c.clone().sub(r.origin).dot(n) / r.direction.dot(n); if (t < 0) continue; const p = r.origin.clone().addScaledVector(r.direction, t).sub(c); if (Math.abs(p.x) < s.w / 2 && Math.abs(s.k === 2 ? p.z : p.y) < s.h / 2) return s; } return null; };
  const workOf = (s) => G[s.I ? s.I.root : s.g].key;
  const within = (g, id) => { for (let k = g; k >= 0; k = G[k].parent) if (k === id) return true; return false; };
  // a stone first, then whoever stands there, then the place
  const onGod = (x, y) => { if (!god?.awake || !court) return false; const r = shoot(x, y); return god.hit(r.origin, r.direction); };
  // open water: nothing of anyone's under this point
  const atSea = (x, y) => { const r = shoot(x, y), t = -r.origin.y / r.direction.y; if (r.direction.y >= 0) return true; const X = r.origin.x + r.direction.x * t, Z = r.origin.z + r.direction.z * t; for (const c of map.cells) if (Math.hypot(c.x - X, c.z - Z) < c.r + 2.5) return false; return !agentAt(x, y); };
  // the mask of somebody who was fired, and the words on the sea
  const maskAt = (x, y) => { const m = open?.gone && S.mask(open.agent.key); return !!m && Math.hypot(m[0] - x, m[1] - y) < Math.max(56, .42 * open.H / U.uPix.value / dp); }, lineAt = (x, y) => lines.rects().findIndex((r) => r && x > r[0] - 14 && x < r[2] + 14 && y > r[1] - 10 && y < r[3] + 10);
  const tap = (x, y) => { const l = lineAt(x, y); if (l >= 0) return S.onLine?.(l); if (maskAt(x, y)) return S.onMask?.(); if (onGod(x, y) && atSea(x, y)) return S.onGod?.(); const k = open?.stone ? stones.hit(shoot(x, y), open.stone) : false; if (k) return S.onWork?.({ agent: open.agent.key }); if (open?.stone && stones.hit(shoot(x, y), open.stone, true)) return; const a = agentAt(x, y); if (a && a !== open && (open || view.d < worldD * .55)) return S.open(a.agent.id); if (open) { if (!a) S.back(); else S.onSelf?.(x, y, finger); return; } const nm = !show && sheetNames.hit(x, y); if (nm) { if (here !== nm.g.id) return go(nm.g.id); const [x0, y0, x1, y1] = nm.rect; return S.onName?.({ project: nm.g.key, x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: nm.px, land: !nm.sea }); } if (here >= 0 && !show) { const s = stageAt(x, y); if (s) { stand(s); return S.onWork?.({ project: workOf(s) }); } } if (show) { const s = stageAt(x, y); s ? S.onWork?.({ project: workOf(s) }) : S.back(); return; } const p = ground(x, y); if (!p || long) return; let c = null, b = 1e9; for (const q of map.cells) { const d = Math.hypot(q.x - p.x, q.z - p.z) - q.r; if (d < b) { b = d; c = q; } } if (c?.chief && b < .6) return S.open(team.chief.id); if (!c || b > 3.2) return S.back(); let g = c.g < 0 ? c.isle.root : c.g; if (here < 0 || !within(g, here)) return go(here < 0 ? c.isle.root : within(here, c.isle.root) ? g : c.isle.root); if (g !== here) { while (G[g].parent !== here) g = G[g].parent; return go(g); } let n = null, e = 1.6; for (const o of actors) if (!o.gone && o.cellAt === c) { const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d < e) { e = d; n = o; } } if (n) S.open(n.agent.id); };
  const drag = (dx, dy) => { const k = 2 * T * goal.d / HH, c = Math.cos(goal.yaw), s = Math.sin(goal.yaw), X = -dx * k, Z = -dy * k / Math.max(.35, Math.sin(goal.pitch)); return [X * c + Z * s, -X * s + Z * c]; };
  let held = 0, long = false, ringed = false, finger = false; const hold = (e) => S.onHold?.(e.clientX, e.clientY, e.pointerId, finger) && (long = ringed = true);
  on(canvas, 'pointerleave', () => point()); on(canvas, 'pointerdown', (e) => { clearTimeout(held); long = ringed = false; finger = e.pointerType === 'touch'; const self = !P.size && open && S.onHold && agentAt(e.clientX, e.clientY) === open; if (self && (e.button === 2 || e.ctrlKey)) hold(e); else if (self || (finger && !P.size && S.onCall)) held = setTimeout(() => { if (P.size === 1 && moved < 9 && !(self && hold(e)) && finger) { long = true; S.onCall?.(e.clientX, e.clientY); } }, self ? 340 : 430); canvas.setPointerCapture?.(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { moved = 0; coast.on = false; coast.x = coast.z = 0; } pinch = null; lastT = performance.now(); });
  const notice = (x, y) => { if (!open && view.d > 34) return; const r = shoot(x, y), m = new V3(), p = r.origin.clone().addScaledVector(r.direction, view.d * .72); for (const a of actors) { if ((!a.near && a.px < 26) || !a.seen || a === open || a === ear) continue; a.mid(m); const d = Math.sqrt(r.distanceSqToPoint(m)) / view.d; a.attend(p, d < .09 ? 1 : 0); } };
  on(canvas, 'pointermove', (e) => { const p = P.get(e.pointerId); if (e.pointerType !== 'touch') { notice(e.clientX, e.clientY); point(e.clientX, e.clientY); } if (!p || long) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], now = performance.now(), dt = Math.max(.004, (now - lastT) / 1000); lastT = now; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (fly > 0 && moved > 8 && !open) { for (const k of KEYS) goal[k] = view[k]; fly = 0; } // caught in flight: the world stays where your hand takes it
    if (P.size === 1 && moved > 8) { if (open) { orbit = clamp(orbit - dx * .0050, -2.4, 2.4); tilt = clamp(tilt + dy * .0036, -.14, .75); } else if (e.shiftKey || e.buttons === 2) { goal.yaw = clamp(goal.yaw - dx * .005, -1.3, 1.3); tilt = clamp(tilt + dy * .004, -.35, .6); settle(); } else { const [X, Z] = drag(dx, dy); goal.x += X; goal.z += Z; fly = 0; const q = Math.min(1, dt * 18); coast.x = lerp(coast.x, X / dt, q); coast.z = lerp(coast.z, Z / dt, q); const cv = Math.hypot(coast.x, coast.z), cm = goal.d * .9; if (cv > cm) { coast.x *= cm / cv; coast.z *= cm / cv; } settle(); } }
    else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) { const f = pinch.d / d; if (open) { zoom = clamp(zoom * f, .42, 3.2); orbit = clamp(orbit + wrap(an - pinch.an), -2.4, 2.4); if (zoom > 2.9) S.back(); } else { near(m[0], m[1], f); goal.yaw = clamp(goal.yaw + wrap(an - pinch.an), -1.3, 1.3); const [X, Z] = drag(m[0] - pinch.m[0], m[1] - pinch.m[1]); goal.x += X; goal.z += Z; fly = 0; settle(); } } pinch = { d, an, m }; moved = 99; } });
  // ---------- pointing: whoever and whatever is under your hand notices
  let under = null, hot = null; const mouse = [-9, -9]; const point = (x, y) => { if (x != null) { mouse[0] = x; mouse[1] = y; } const a = x == null || P.size ? null : agentAt(x, y), s = a || x == null || P.size ? null : stoneAt(x, y), f = a || s || x == null || P.size ? null : stageAt(x, y); for (const [o, k, v] of [[under?.a, 'hot', a], [under?.s, 'lit', s]]) if (o && o !== v) o[k] = 0; if (open) S.onPoint?.(a === open); if (a && a !== open) a.hot = 1; if (s) s.lit = 1; stages.lit = f; const now = performance.now(); if (x == null || P.size || open || ink.on) { point.due = 0; hot = null; sheetNames.hover(S.typing || null); } else if (!S.typing && now - (point.t || 0) <= 60) point.due = 1; else if (!S.typing) { point.t = now; point.due = 0; const nm = sheetNames.hit(x, y); point.nm = nm; const key = isleAt(x, y), I = key != null && map.isles.find((q) => G[q.root].key === key); hot = I && (here < 0 || I.root !== G[here].project) ? I : null; sheetNames.hover(nm ? nm.g.key : hot ? key : null); } under = { a, s, f }; const line = x == null || P.size ? -1 : lineAt(x, y); lines.hot = line; const nm = !a && !s && !open && !P.size && x != null && point.nm; canvas.style.cursor = line >= 0 || (x != null && maskAt(x, y)) || (a && a !== open) || s || f ? 'pointer' : nm ? (nm.g.id === here ? 'text' : 'pointer') : ''; };
  const stoneAt = (x, y) => { const r = shoot(x, y); let b = null, bd = 1e9; for (const s of stones.L) if (s.seen && s.px / dp > 22 && s.rise > .5 && s.dist < bd && stones.hit(r, s)) { b = s; bd = s.dist; } return b; };
  // ---------- talking to them where they stand. Who would hear you here: the one you point at, else whoever leads this ground, else the chief
  let ear = null; const leadOf = (g) => { for (let k = g; k >= 0; k = G[k].parent) { const a = byId.get(G[k].lead); if (a && !a.gone) return a; } return null; };
  S.hear = (x, y) => { const p = ground(x, y); let a = agentAt(x, y) || stoneAt(x, y)?.of; if (!a) { const s = stageAt(x, y); if (s) a = leadOf(s.I ? s.I.root : s.g); } if (!a && p) { let c = null, b = 1e9; for (const q of map.cells) { const d = Math.hypot(q.x - p.x, q.z - p.z) - q.r; if (d < b) { b = d; c = q; } } if (c && b < 3.2) a = c.chief ? byId.get(team.chief?.id) : leadOf(view.d > worldD * .45 || c.g < 0 ? c.isle.root : c.g); else { const I = landOf(p); if (I) a = leadOf(I.root); } } const sea = !a; a ||= byId.get(team.chief?.id); return a || sea ? { agent: a?.agent.key, open: !!a && a === open, at: p, sea } : null; };
  // where there is room to write: open water near them first, then level ground that nobody stands on. Looked for on the glass, since that is where it is read
  const deep = () => W < 560 ? 180 : 0; // the sea below the edge of a phone counts too: the view is lifted when you write there
  const clearing = (near, bh = W < 560 ? 150 : 92, wide = 520, reach = 190, off = []) => { const gx = 40, gy = 30, nx = Math.ceil(W / gx), ny = Math.ceil((HH + deep()) / gy), Q = new Array(nx * ny), q = mid.copy(near).project(cam), lx = (q.x + 1) / 2 * W, ly = (1 - q.y) / 2 * HH, bw = Math.min(wide, W - 20), busy = [[W - 38, 38, 44, 40], [38, 38, 44, 40]];
    for (const a of actors) if (!a.gone && a.seen) { const c = a.def(0, a.H * .5, 0, new V3()).project(cam), h = a.px / dp; if (h > 8) busy.push([(c.x + 1) / 2 * W, (1 - c.y) / 2 * HH, h * .55, h * .6]); } for (const e of stages.L) for (const f of [e, ...e.young]) { const c = mid.set(f.x, f.y, f.z).project(cam), w = f.w / (2 * T * eye.distanceTo(new V3(f.x, f.y, f.z)) / HH); if (c.z < 1) busy.push([(c.x + 1) / 2 * W, (1 - c.y) / 2 * HH, w * .6, w * .5]); }
    const at = (i, j) => { i = clamp(i, 0, nx - 1); j = clamp(j, 0, ny - 1); const k = j * nx + i; if (Q[k] === undefined) { const p = ground((i + .5) * gx, (j + .5) * gy); Q[k] = p ? { p, h: height(p.x, p.z) } : null; } return Q[k]; }; let best = null;
    for (let cy = 24 + bh / 2; cy < HH + deep() - 14 - bh / 2; cy += gy) for (let cx = bw / 2 + 8; cx <= Math.max(bw / 2 + 8, W - bw / 2 - 8); cx += gx) { const dx = Math.abs(cx - lx), dy = cy - ly, far = Math.hypot(Math.max(0, dx - bw * .3), dy < 0 ? dy * 1.7 : dy) / reach; if (best && far >= best.c) continue; let n = 0, wet = 0, lo = 1e9, hi = -1e9, no = 0; for (let v = -1; v <= 1; v += bh > 120 ? .4 : 1) for (let u = -bw / 2; u <= bw / 2; u += gx) { const t = at(Math.floor((cx + u) / gx), Math.floor((cy + v * bh / 2) / gy)); n++; if (!t) { no++; continue; } if (t.h < -.12) wet++; else { lo = Math.min(lo, t.h); hi = Math.max(hi, t.h); } }
      const land = (n - wet - no) / n; let c = far + no * 3 + (land === 0 ? 0 : wet ? 1.2 + 7 * Math.min(land, .5) : 1.6) + (land ? Math.min(5, (hi - Math.max(0, lo)) * 2.5) : 0); for (const [x, y, w, h] of busy) if (Math.abs(x - cx) < w + bw / 2 && Math.abs(y - cy) < h + bh / 2) c += .9; for (const [x0, y0, x1, y1] of off) if (cx - bw / 2 < x1 + 10 && cx + bw / 2 > x0 - 10 && cy - bh / 2 < y1 + 8 && cy + bh / 2 > y0 - 8) c = 1e3; if (c < 1e3 && (!best || c < best.c)) best = { c, cx, cy, y: land > .5 ? Math.max(.03, hi) : 0 }; }
    if (!best) return null; const r = shoot(best.cx, best.cy - bh / 2), t = (best.y + .06 - r.origin.y) / r.direction.y; return t > 0 && t < 900 ? Object.assign(r.origin.clone().addScaledVector(r.direction, t), { wet: best.y === 0 ? 1 : 0 }) : null; };
  S.listen = (key, at) => { S.hush(); const a = actors.find((q) => q.agent.key === key && !q.gone); if (!a) return; const q = mid.copy(a.home).project(cam), off = q.z > 1 || Math.abs(q.x) > .96 || q.y < -.9 || q.y > .98, X = Math.sin(view.yaw), Z = Math.cos(view.yaw), m = 2 * T / HH * eye.distanceTo(a.home); ear = a; a.attend(eye, 1); a.hot = 1; const step = clamp(m * 34, .5, 1.1) * a.big; if (!open) { a.ax.t = X * step; a.az.t = Z * step; a.tuck.t = 1; for (const o of actors) { if (o === a || o.gone) continue; const x = o.home.x - a.home.x, z = o.home.z - a.home.z, t = x * X + z * Z, l = x * Z - z * X; if (t > .1 && t < step + 1.6 && Math.abs(l) < 1.5) o.tuck.t = 1; } } const k = open ? null : clearing(off && at ? at : a.home); ink.wet = 0; ink.open(k || new V3(a.home.x + X * (step + a.R(.05) + .1), a.home.y + .05, a.home.z + Z * (step + a.R(.05) + .1))); };
  S.hush = () => { ink.close(); if (!ear) return; if (ear !== open) { ear.attend(null, 0); ear.hot = 0; } ear = null; if (!open) part(null); };
  /** open water at a part of the glass */
  S.water = (u, v) => { const { origin: o, direction: d } = shoot(u * W, v * HH), t = -o.y / d.y; return d.y < 0 && t < 900 ? new V3(o.x + d.x * t, .1, o.z + d.z * t) : null; };
  S.nod = () => ear?.nod(); // it arrived: they nod, and their stone takes the light once
  /** the lower end of the mask of whoever is open, on the glass, or the upper one */
  S.chin = (up) => { const m = open?.maskIt?.m; if (!m) return null; mid.set(0, up ? .5 : -.47, .1).applyMatrix4(m).project(cam); return [(mid.x + 1) / 2 * W, (1 - mid.y) / 2 * HH]; };
  /** nobody is on the way anywhere */
  S.still = () => !!open && Math.abs(goal.d - view.d) < .05 * view.d;
  /** where the mask of somebody who was fired is on the glass, even after they are gone */
  S.mask = (key) => { const a = actors.findLast((q) => q.agent.key === key), e = a?.maskIt?.f && a.maskIt.m.elements; if (!e) return null; mid.set(e[12], e[13] + .34 * a.big, e[14]).project(cam); return mid.z < 1 ? [(mid.x + 1) / 2 * W, (1 - mid.y) / 2 * HH] : null; };
  S.heard = (key) => { const a = actors.find((q) => q.agent.key === key && !q.gone); if (!a) return; a.nod(); if (a.stone) a.stone.flash = 1; };
  S.room = (tall, wide) => clearing(ground(W / 2, HH * .7) || new V3(view.x, 0, view.z), tall, wide, 700);
  S.ink = ink;
  const near = (x, y, f) => { const d0 = goal.d, d1 = clamp(d0 * f, 7, worldD * 1.12), k = 1 - d1 / d0, [X, Z] = drag(-(x - W / 2), -(y - HH / 2)); goal.x += X * k; goal.z += Z * k; goal.d = d1; };
  // the island under a point, and a second tap in the same place: that raises its stones. What was there is noted at the first tap, since the world may be moving at the second
  const landOf = (p) => { let b = 1.5, r = null; for (const I of map.isles) for (const l of I.lands) { const d = Math.hypot(l.x - p.x, l.z - p.z) - l.R; if (d < b) { b = d; r = I; } } return r; };
  const isleAt = (x, y) => { const nm = sheetNames.hit(x, y); if (nm) return G[nm.I.root].key; const s = stageAt(x, y); if (s) return G[s.I ? s.I.root : G[s.g].project].key; const a = agentAt(x, y); if (a && a.agent.project >= 0) return G[a.agent.project].key; const p = ground(x, y), I = p && landOf(p); return I ? G[I.root].key : null; };
  let first = null; const twice = (e) => { const f = first, t = e.timeStamp; if (f && t - f.t < 340 && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 28) { first = null; if (f.key) { S.gather(f.key); return true; } return false; } first = { t, x: e.clientX, y: e.clientY, key: isleAt(e.clientX, e.clientY) }; return false; };
  const up = (e) => { clearTimeout(held); if (ringed) ringed = false; else if (P.size === 1 && moved < 9 && e.type === 'pointerup') { if (S.onCall && (e.button === 2 || (e.button === 0 && e.ctrlKey))) S.onCall(e.clientX, e.clientY); else if (long) S.onCall?.(); else if (!S.onTap?.(e.clientX, e.clientY) && !twice(e)) tap(e.clientX, e.clientY); } else if (P.size === 1 && !open && performance.now() - lastT < 60 && moved < 90000 && pinch === null) coast.on = true; P.delete(e.pointerId); pinch = null; };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up); on(canvas, 'contextmenu', (e) => e.preventDefault()); on(canvas, 'wheel', (e) => { e.preventDefault(); const f = Math.exp(clamp(e.deltaY, -120, 120) * .0016); if (open) { zoom = clamp(zoom * f, .42, 3.2); if (zoom > 2.9) S.back(); } else { near(e.clientX, e.clientY, f); fly = 0; settle(); } }, { passive: false });
  // all the stones of an island at once: twice on it, and they gather in front of you
  wall = new Gather({ S, w: team.w, stones, stages, shown, actors, eye, view, cam, canvas, tan: TAN, groups: G, size: () => [W, HH], here: () => { let r = open ? G[open.agent.project] : here >= 0 ? G[here] : null; if (r) return r.key; return isleAt(mouse[0], mouse[1]) || isleAt(W / 2, HH / 2); } }); S.wall = wall; S.near = close; S.usher = usher;
  S.gather = (key) => { const g = G.find((q) => q.key === key); if (!g || wall.on) return; let r = g; while (r.parent >= 0) r = G[r.parent]; S.hush(); go(r.id); wall.open(r.key); };
  S.boot = performance.now() - T0; return S;
}
