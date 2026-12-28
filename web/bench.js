// Times single frames of the real engine: script, drawing commands, and the whole frame with the graphics chip waited for.
//   bench.html?n=1000                 made-up agents (more than one crew's worth: the same islands again)
//   &views=map,island,spirit          which of the three to measure
//   &q=0.75                           sharpness, fixed. &w=1800&h=1000&dpr=2 for a fixed size, otherwise the window's
//   &frames=60                        frames for each number
//   &hide=giants,sea                  leave parts out; &sweep measures every view again without each part in turn
//   &fly=0                            do not measure the flights between the views
// The result is also in window.bench, once window.benchDone is true.
import { createDemo } from './demo/index.js';
import { start } from './world/main.js';
import { toTeam, keyed } from './world/adapt.js';

const ask = new URLSearchParams(location.search),
  num = (k, or) => (ask.has(k) ? +ask.get(k) : or),
  list = (k) => (ask.get(k) || '').split(',').filter(Boolean),
  $ = (id) => document.getElementById(id),
  tell = (s) => ($('say').textContent = s),
  nap = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const N = num('n', 1000), Q = num('q', 0.75), FRAMES = num('frames', 60), VIEWS = ask.get('views') ? list('views') : ['map', 'island', 'spirit'];

// one crew has up to about a thousand; past that, whole islands are repeated under other ids
function crowd(n) {
  const crews = Math.max(1, Math.ceil(n / 1000)), each = n / crews;
  let size = each * 1.28, w = createDemo({ size, run: false }).world;
  for (let i = 0; i < 3; i++) { size = Math.min(1500, (size * each) / w.agents.length); w = createDemo({ size, run: false }).world; }
  const world = { ...w, agents: [...w.agents], projects: [...w.projects] };
  for (let c = 1; c < crews; c++) {
    const own = (id) => (id == null ? id : `${id}~${c}`);
    for (const p of w.projects) world.projects.push({ ...p, id: own(p.id), parent: own(p.parent), lead: own(p.lead) });
    for (const a of w.agents) if (a.role !== 'chief') world.agents.push({ ...a, id: own(a.id), project: own(a.project), boss: own(a.boss), seed: (a.seed + c * 0.137) % 1 });
  }
  const A = new Map(world.agents.map((a) => [a.id, a])), P = new Map(world.projects.map((p) => [p.id, p]));
  return { world, agent: (id) => A.get(id), project: (id) => P.get(id), on: () => () => {}, focus() {} };
}

const t0 = performance.now(), w = crowd(N), team = toTeam(w);
tell(`Building a world for ${w.world.agents.length} agents`);
await nap(30);
const S = keyed(await start({ canvas: $('gl'), hud: $('hud'), team, still: false, from: null }), team, w);
const W = num('w', innerWidth), H = num('h', innerHeight), DPR = num('dpr', Math.min(devicePixelRatio || 1, 2)), gl = S.renderer.getContext();
S.resize(W, H, DPR, Q);

// ---------- one frame, waited for: reading a pixel back is the only wait every browser honours
const px = new Uint8Array(4), wait = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); S.renderer.resetState(); };
const frame = (dt = 1 / 60) => { const a = performance.now(); S.step(dt); const b = performance.now(); S.draw(); const c = performance.now(); wait(); const d = performance.now(); return { step: b - a, draw: c - b, all: d - a }; };
const at = (l, k, f) => { const v = l.map((e) => e[k]).sort((a, b) => a - b); return +v[Math.min(v.length - 1, Math.floor(v.length * f))].toFixed(2); };
const sum = (l) => ({ ms: at(l, 'all', 0.5), slow: at(l, 'all', 0.95), step: at(l, 'step', 0.5), draw: at(l, 'draw', 0.5) });
const run = async (n) => { const l = []; for (let i = 0; i < n; i++) { l.push(frame()); if (i % 4 === 3) await nap(); } return l; };

// everything fine is loaded only after the first picture
S.step(1 / 60); S.draw(); wait();
for (let i = 0; i < 1200 && !S.full; i++) { if (i % 10 === 0) tell(`Loading the fine carvings (${Math.round((performance.now() - t0) / 1000)} s)`); await nap(50); }

// ---------- the parts, by who made them. A part is hidden by its layer: the engine itself never looks at those
const parts = () => {
  const of = new Map(), seen = new Set([S.map, S.team, S.world, S.renderer, S.post]);
  const claim = (name, o, deep = 0) => {
    if (!o || typeof o !== 'object' || seen.has(o) || deep > 5 || o.isTexture || ArrayBuffer.isView(o) || o.isScene || o.isMaterial || o.isBufferGeometry) return;
    seen.add(o);
    if (o.isMesh) { if (o.parent === S.scene && !of.has(o)) of.set(o, name); return; }
    for (const v of o instanceof Map ? o.values() : Object.values(o)) claim(name, v, deep + 1);
  };
  const T = S.terra;
  claim('land', [T.base, T.wide]); claim('rocks', T.rock); claim('sea', T.sea);
  for (const o of S.scene.children) if (o.material?.fragmentShader === T.base.material.fragmentShader) claim('seabed', o);
  claim('faces', S.stages.fo); claim('giants', S.stages.lod); claim('giants', S.stages.so);
  claim('smoke', S.crowd.plumes); claim('kites', S.crowd.kites); claim('spirits', S.crowd.tools);
  claim('trees', { ...S.trees, terra: 0, scene: 0 }); claim('stones', { ...S.stones, scene: 0 }); claim('names', S.names);
  for (const a of S.actors) for (const o of a.meshes || []) claim('spirits', o);
  for (const o of S.scene.children) if (!of.has(o)) {
    const at = o.geometry?.attributes || {}, u = o.material?.uniforms || {};
    of.set(o, o.geometry?.type === 'SphereGeometry' ? 'sky' : u.tPic || u.tShots ? 'things' : u.tChar && (at.iA || at.iI || at.iC) ? 'spirits' : 'rest');
  }
  return of;
};
const PARTS = ['giants', 'faces', 'land', 'rocks', 'seabed', 'sea', 'sky', 'trees', 'spirits', 'things', 'stones', 'names', 'smoke', 'kites', 'rest', 'shadows'];
let hidden = new Set(list('hide'));
const hide = (what = hidden) => {
  hidden = what; const of = parts();
  for (const o of S.scene.children) {
    hidden.has(of.get(o)) ? o.layers.disableAll() : o.layers.enable(0);
    const u = o.userData;
    if (hidden.has('shadows') && u.depth) { u.kept = u.depth; u.depth = null; } else if (!hidden.has('shadows') && u.kept) { u.depth = u.kept; u.kept = null; }
  }
};

// ---------- the three views: everything, the fullest island, someone at work on it
const isle = team.projects.map((p) => p.root).sort((a, b) => count(b) - count(a))[0];
function count(g) { return team.groups[g].members.length + team.groups[g].kids.reduce((n, k) => n + count(k), 0); }
const who = team.agents.find((a) => a.project === isle && a.state === 'work' && a.role !== 'lead' && w.agent(a.key).shots?.length) || team.agents.find((a) => a.project === isle);
const go = { map: () => S.go(null), island: () => S.go(team.groups[isle].key), spirit: () => S.open(who.key) };

const rows = [], shape = ['view', 'ms', 'slow', 'step', 'draw', 'sharp', 'calls', 'triangles'];
const add = (r) => {
  rows.push(r); const t = $('rows');
  t.innerHTML ||= `<table><tr>${['view', 'ms a frame', 'slowest 5%', 'script', 'commands', 'sharpness', 'calls', 'triangles'].map((h) => `<th>${h}</th>`).join('')}</tr></table>`;
  const tr = t.firstChild.insertRow(); for (const k of shape) tr.insertCell().textContent = typeof r[k] === 'number' ? r[k].toLocaleString('en') : (r[k] ?? '');
};
const measure = async (view) => {
  hide(); await run(Math.min(4, FRAMES)); const l = await run(FRAMES), i = S.renderer.info.render;
  return { view, ...sum(l), sharp: Q, calls: i.calls, triangles: i.triangles };
};
async function all(views = VIEWS, sweep = ask.has('sweep')) {
  rows.length = 0; $('rows').innerHTML = ''; window.benchDone = false;
  tell('Measuring: leave this window in front'); let first = true;
  for (const v of views) {
    go[v](); hide();
    if (first || num('fly', 1) === 0) { for (let i = 0; i < 5; i++) S.step(1e-4); S.cut(); await run(2); } // be there at once
    else { const l = await run(Math.max(12, Math.min(180, FRAMES * 3))); add({ view: `flying to ${v}`, ...sum(l), sharp: Q }); for (let i = 0; i < 90; i++) S.step(1 / 30); }
    await run(first ? FRAMES : Math.min(12, FRAMES)); first = false; // the first view pays for what is made only once: that is not measured
    const base = await measure(v); add(base);
    if (sweep) { const was = hidden; for (const p of PARTS) if (!was.has(p)) { hidden = new Set([...was, p]); const m = await measure(`  without ${p}`); add({ ...m, saves: +(base.ms - m.ms).toFixed(2) }); } hidden = was; hide(); }
  }
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  window.bench = { agents: team.agents.length, islands: team.projects.length, css: [W, H], density: DPR, sharpness: Q, chip: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '', rows: [...rows] };
  tell(`${team.agents.length} agents, ${team.projects.length} islands, ${W} x ${H} at ${DPR}, sharpness ${Q}`); window.benchDone = true;
}

// ---------- by hand
const T = $('tools'), button = (text, f) => { const b = document.createElement('button'); b.textContent = text; b.onclick = f; T.append(b); };
let busy = false; const once = (f) => async () => { if (busy) return; busy = true; try { await f(); } finally { busy = false; } };
for (const p of PARTS) { const l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = !hidden.has(p); c.onchange = () => { c.checked ? hidden.delete(p) : hidden.add(p); hide(); S.cut(); }; l.append(c, p); T.append(l); }
T.append(document.createElement('br'));
button('Measure again', once(() => all())); button('Without each part', once(() => all(VIEWS, true)));
for (const v of ['map', 'island', 'spirit']) button(`Only ${v}`, once(() => all([v])));
button('Copy result', () => navigator.clipboard.writeText(JSON.stringify(window.bench, null, 1)));
Object.assign(window, { S, w, team, parts, hide, go, frame });
await once(() => all())();
