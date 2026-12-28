// From the list of projects to a map: every project a small cluster of isles, every project inside it an isle of its own, every handful of agents a level place on it.
import { rng, hash } from './util.js';
import { makeLand, clear, noise, formsFor, tinyFor } from './land.js';
import { FEW, stoneOf, roomOf } from './size.js';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// rock: two beds, a rust, a dark, a lichen. stone: which blocks it is built of. grow: what stands there
export const CLIMATES = [
  { id: 'highland', rock: [[.27, .205, .145], [.47, .365, .240], [.31, .175, .100], [.17, .165, .165], [.50, .47, .36]], stone: ['bed0', 'bed1', 'bed2'], peak: ['crag0', 'crag1'], rise: 1, tree: 'pine', snow: 9.5, grounds: ['turf', 'snow', 'heather', 'straw', 'fern', 'sand'] },
  { id: 'mesa', rock: [[.33, .115, .055], [.62, .30, .150], [.72, .47, .30], [.19, .065, .04], [.62, .40, .22]], stone: ['butte0', 'butte1'], peak: ['butte0', 'butte1', 'arch'], rise: .85, tree: 'thorn', snow: 99, grounds: ['redsand', 'dry', 'salt', 'redsand', 'dry'] },
  { id: 'lagoon', rock: [[.50, .43, .32], [.74, .66, .52], [.58, .43, .29], [.26, .26, .21], [.35, .38, .20]], stone: ['bed1', 'bed2'], peak: ['arch', 'bed0'], rise: .42, tree: 'palm', snow: 99, grounds: ['jungle', 'sand', 'fern'] },
  { id: 'basalt', rock: [[.050, .050, .056], [.115, .108, .104], [.17, .095, .060], [.030, .030, .034], [.23, .20, .08]], stone: ['col0', 'col1'], peak: ['crag2'], rise: 1, tree: 'lone', snow: 99, grounds: ['turf', 'ash', 'fern'] },
  { id: 'chalk', rock: [[.60, .57, .48], [.80, .77, .68], [.55, .42, .28], [.30, .30, .30], [.42, .45, .28]], stone: ['bed0', 'butte1'], peak: ['bed1', 'crag1'], rise: .8, tree: 'birch', snow: 99, grounds: ['straw', 'turf', 'heather'] },
  { id: 'granite', rock: [[.21, .20, .20], [.36, .345, .33], [.34, .22, .17], [.10, .10, .11], [.42, .40, .20]], stone: ['bed2', 'col1'], peak: ['crag1', 'crag2'], rise: 1.1, tree: 'birch', snow: 6, grounds: ['snow', 'fern', 'heather'] },
];
// cover a, cover b, trodden earth, how it grows: 0 bare 1 short 2 long
export const GROUNDS = {
  turf: { a: [.075, .100, .020], b: [.205, .215, .050], c: [.40, .32, .20], tuft: 1, tip: [.24, .25, .07], air: 'seed' }, snow: { a: [.60, .66, .74], b: [.84, .87, .90], c: [.52, .50, .48], tuft: 0, tip: [.5, .4, .2], air: 'snow' },
  heather: { a: [.115, .060, .035], b: [.38, .120, .115], c: [.36, .27, .19], tuft: 2, tip: [.58, .20, .22], air: 'mist' }, straw: { a: [.26, .165, .045], b: [.62, .43, .13], c: [.46, .35, .20], tuft: 2, tip: [.74, .55, .22], air: 'seed' },
  fern: { a: [.030, .060, .018], b: [.090, .145, .035], c: [.27, .22, .15], tuft: 1, tip: [.13, .21, .05], air: 'mist' }, sand: { a: [.46, .37, .24], b: [.62, .52, .36], c: [.60, .50, .35], tuft: 0, tip: [.4, .4, .15], air: '' },
  redsand: { a: [.46, .195, .085], b: [.66, .34, .165], c: [.70, .42, .24], tuft: 0, tip: [.5, .36, .14], air: 'dust' }, dry: { a: [.34, .205, .075], b: [.55, .38, .16], c: [.62, .40, .24], tuft: 2, tip: [.72, .54, .24], air: 'dust' }, salt: { a: [.62, .56, .48], b: [.82, .77, .69], c: [.76, .66, .54], tuft: 0, tip: [.5, .4, .2], air: '' },
  jungle: { a: [.030, .075, .015], b: [.115, .200, .035], c: [.56, .47, .32], tuft: 1, tip: [.18, .30, .05], air: '' }, ash: { a: [.040, .038, .040], b: [.095, .088, .084], c: [.20, .17, .15], tuft: 0, tip: [.3, .2, .05], air: 'mist' },
};
export const PROP = { lead: 'mast', scout: 'pool', maker: 'hoist', painter: 'menhir', writer: 'page', judge: 'cairn', keeper: 'fire' };
const ROOM = 2.75, STEPS = [1, 2, 3, 5, 8, 12, 17, 24, 34, 48, 66, 90], step = (n) => STEPS.find((q) => q >= n) ?? Math.ceil(n / 30) * 30; // land comes in steps, so that one more agent does not reshape a shore

// The sea is not equally deep everywhere. Land rises only from the shoals, which run in arcs, and between them lies open water.
// The chart is the same for everyone and for ever: that is why there is room for a thousand, and why it never looks sown
const shoal = (x, z, port) => { const d = Math.hypot(x, z), u = x / 64 + noise(x / 90 + 3, z / 90) * .8, v = z / (port ? 64 : 52) + noise(x / 90 + 60, z / 90 + 9) * .8; return noise(u + 31.7, v + 12.3) * .75 + (.45 - Math.abs(noise(u * .55 + 9, v * .55 + 77))) * .7 + .55 * ss(46, 8, d); };

// Which part of the world a place lies in: cold behind, desert to the left, warm water in front. The middle is temperate.
const WINDS = ['granite', 'chalk', 'lagoon', 'basalt', 'mesa', 'highland'], CI = Object.fromEntries(CLIMATES.map((c, i) => [c.id, i]));
export const climateAt = (x, z) => { const d = Math.hypot(x, z), a = Math.atan2(x, -z) + noise(x * .02 + 7, z * .02) * .55 + .26; return d < 9 ? CI.highland : CI[WINDS[((Math.round(a / TAU * 6) % 6) + 6) % 6]]; };

// One project: which lands it needs and who lives on each. A project inside it gets an isle of its own once it is big enough to need one.
function plan(P, team, chief) {
  const G = team.groups, isle = { id: P.key ?? P.id, tint: P.tint, project: P.id, root: P.root, size: P.size, cells: [], lands: [], x: 0, z: 0 }, salt = P.salt ?? P.id * 37 + 11;
  const topOf = (g) => { let k = g; while (G[k].parent >= 0 && G[G[k].parent].parent >= 0) k = G[k].parent; return k; }, total = (g) => G[g].members.length + G[g].kids.reduce((s, k) => s + total(k), 0);
  const land = (key, up) => { const L = { key, up, cells: [], seed: salt + hash(String(key)) % 7919, main: !up, isle }; isle.lands.push(L); return L; };
  const settle = (gid, L, boss) => { const g = G[gid], n = g.members.length, k = Math.max(1, Math.round(n / 11)), own = []; let here = L, load = 0;
    for (let i = 0; i < k; i++) { if (load >= 6) { here = land((g.key ?? gid) + '#' + i, L); load = 0; } const m = g.members.filter((_, j) => (j === 0 ? 0 : (j - 1) % k) === i), c = { i: -1, g: gid, top: topOf(gid), depth: g.depth, members: m, r: Math.max(1.75, Math.sqrt(step(m.length) * ROOM / Math.PI) + (i === 0 && g.depth > 0 ? .6 : 0)), hall: own[0], isle, k: i, land: here }; own.push(c); here.cells.push(c); load++; }
    own[0].boss = boss; for (const kid of g.kids) settle(kid, total(kid) >= 7 ? land(G[kid].key ?? kid, L) : L, own[0]); return own; };
  const main = land(P.key ?? P.id, null), root = settle(P.root, main, null)[0];
  isle.stone = stoneOf(P.size); isle.court = { few: P.size <= FEW, i: -1, g: -2, top: -2, depth: 0, members: [], r: roomOf(P.size), isle, k: 0, boss: root, court: 1, land: main }; main.cells.unshift(isle.court);
  if (chief) { isle.summit = { i: -1, g: -1, top: -1, depth: 0, members: [chief.id], r: 2.6, isle, k: 0, boss: root, chief: 1, land: main }; main.cells.push(isle.summit); }
  for (const L of isle.lands) { let a = 0; for (const c of L.cells) a += (c.r * (c.court ? 1.18 : 1) + .55) ** 2; L.R = Math.sqrt(a * (L.main ? 2.5 : 2.0)) + .4; } isle.lands.forEach((L, i) => { L.joined = i > 0 && !L.up.up && P.size >= 45 && i % 3 !== 0; }); const big = Math.max(0, ...isle.lands.slice(1).map((L) => L.R)); main.R = Math.max(main.R, big * .86 + 1) * (1 + .42 * ss(30, 130, P.size)); main.x = main.z = 0; isle.salt = salt; return isle;
}
// Its isles lie round the main one like stepping stones, on both sides and in front, never behind its mountain
function gather(I, kept, busy) { const put = [I.lands[0]], r = rng(I.salt), side = r() < .5 ? -1 : 1; I.lands.slice(1).forEach((L, i) => { const U = L.up.x === undefined ? put[0] : L.up, was = kept?.[L.key]; if (was) { L.x = was[0]; L.z = was[1]; put.push(L); return; } let best = null; for (let k = 0; k < 60; k++) { const a = k / 60 * TAU, off = Math.abs(wrap(a)), D0 = L.joined ? U.R * .84 + L.R * .66 : (U.R + L.R) * .90 + .3; for (let e = 0; e < 26; e += 1.3) { const x = U.x + Math.sin(a) * (D0 + e) * 1.06, z = U.z + Math.cos(a) * (D0 + e) * .98; let ok = !busy || !busy(I.lands[0].X + x, I.lands[0].Z + z, L.R, I); if (ok) for (const O of put) { const d = Math.hypot(O.x - x, O.z - z), behind = Math.abs(O.x - x) < (O.R + L.R) * .6 && O.z > z ? O.R * .35 : 0; if (d < (L.joined && O === U ? O.R * .84 + L.R * .66 - .01 : (O.R + L.R) * .90 + .2 + behind)) { ok = false; break; } } if (!ok) continue; const c = e * .8 + Math.hypot(x, z * 1.1) * .30 + Math.max(0, off - 1.9) * 9 + Math.max(0, .55 - off) * 8 + (i % 2 ? -1 : 1) * side * Math.sin(a) * 2.2 + r() * 1.6; if (!best || c < best.c) best = { c, x, z }; break; } } L.x = best ? best.x : U.x + (U.R + L.R) * (i + 2); L.z = best ? best.z : U.z; put.push(L); }); }
const wrap = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };

/** memory: { [project id]: { x, z, ci, form, lands } } from the last time, so that nobody's island ever moves. It is filled with what is new. */
export function layout(team, asp, memory = recall(team)) {
  const port = asp < 1, cells = [], isles = [], groups = team.groups.map(() => ({ cells: [], x: 0, z: 0, y: 0, r: 0 }));
  const order = [...team.projects].sort((a, b) => !!memory[b.key] - !!memory[a.key] || b.size - a.size), head = [...team.projects].sort((a, b) => b.size - a.size)[0];
  // the map: a grid that knows which lands are near
  const Q = 24, bins = new Map(), key = (x, z) => Math.floor(x / Q) * 4096 + Math.floor(z / Q), add = (L, x, z) => { L.X = x; L.Z = z; const k = key(x, z); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(L); };
  const near = (x, z, R, fn) => { const m = Math.ceil((R + 34) / Q); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) { const b = bins.get(key(x + i * Q, z + j * Q)); if (b) for (const L of b) if (fn(L)) return true; } return false; };
  // two projects keep open water between them, more behind a mountain, so that nobody is hidden
  const clash = (x, z, R, I) => near(x, z, R, (O) => { if (O.isle === I) return false; const dx = O.X - x, dz = O.Z - z, wide = Math.abs(dx) < (O.R + R) * .75, gap = 3.6 + .12 * Math.min(O.R, R) + (wide ? (dz > 0 ? 1.6 + O.R * .30 : 1.6 + R * .30) : 0); return dx * dx + dz * dz < (O.R + R + gap) ** 2; });
  // how fine the land is drawn depends on how much of it there is
  const plans = order.map((P) => plan(P, team, P === head ? team.chief : null)), area = plans.reduce((s, I) => s + I.lands.reduce((q, L) => q + (3.1 * L.R) ** 2, 0), 0), cell = GRAIN.find((c) => area / c / c < (port ? 260e3 : 420e3)) ?? GRAIN.at(-1), wide = order.length > 80 ? 2.1 : 1.15;
  const full = []; // how far out the map is full, for each size
  order.forEach((P, pi) => { const was = memory[P.key], I = plans[pi], M = I.lands[0]; I.i = pi; isles.push(I); if (was) { M.X = was.x; M.Z = was.z; gather(I, was.lands, clash); } else { gather(I); const r = rng(I.salt + 5); let best = null, seen = 0; const reach = I.lands.reduce((m, L) => Math.max(m, Math.hypot(L.x, L.z) + L.R), 0), cx = I.lands.reduce((s, L) => s + L.x * L.R ** 2, 0) / I.lands.reduce((s, L) => s + L.R ** 2, 0), cz = I.lands.reduce((s, L) => s + L.z * L.R ** 2, 0) / I.lands.reduce((s, L) => s + L.R ** 2, 0); const t0 = isles.length === 1 ? 0 : r() * TAU;
      const cls = I.lands.length > 1 ? 99 : Math.round(I.lands[0].R); for (let k = Math.max(0, (full[cls] || 0) * (wide > 2 ? .94 : .80) | 0); k < 4e5; k++) { const d = isles.length === 1 ? 0 : wide * Math.sqrt(k), a = t0 + k * 2.39996, x = Math.sin(a) * d * (port ? .72 : 1.08) - cx, z = Math.cos(a) * d * (port ? 1.3 : 1.12) - cz + (isles.length > 1 ? 2 : 0); if (I.lands.some((L) => clash(x + L.x, z + L.z, L.R, I))) continue; if (shoal(x + cx, z + cz, port) < .06) continue; const c = d + r() * 5 - Math.min(1, z / 60) * 3 * (I.size < 10 ? 1 : -1); if (!best || c < best.c) best = { c, x, z }; if (!seen) full[cls] = k; if (++seen > (wide > 2 ? 8 : 24) || isles.length === 1) break; } M.X = best.x; M.Z = best.z; }
    for (const L of I.lands) add(L, M.X + L.x, M.Z + L.z);
    // what kind of place it is, and never the same shape as its neighbours
    I.ci = was ? was.ci : climateAt(M.X, M.Z); I.cl = CLIMATES[I.ci]; const taken = new Map(); near(M.X, M.Z, 40, (O) => { if (O.form && O.isle !== I) taken.set(O.form, Math.min(taken.get(O.form) ?? 1e9, Math.hypot(O.X - M.X, O.Z - M.Z))); return false; }); I.lands.forEach((L, li) => { const r = rng(L.seed * 31 + 3), L0 = L.R < 6.4 ? tinyFor : formsFor[I.cl.id]; L.flip = r() < .5; if (was?.forms?.[li] && L0.includes(was.forms[li])) L.form = was.forms[li]; else { let b = -1; for (const f of L0) { const c = Math.min(taken.get(f) ?? 90, 90) / 30 + r() * 1.2; if (c > b) { b = c; L.form = f; } } } taken.set(L.form, 0); });
    memory[P.key] = { x: M.X, z: M.Z, ci: I.ci, forms: I.lands.map((L) => L.form), lands: Object.fromEntries(I.lands.map((L) => [L.key, [L.x, L.z]])) };
    // the land itself, and the level places on it
    const gr = I.cl.grounds, tone = Math.floor((noise(M.X * .03 + 3, M.Z * .03) * .5 + .5) * 2.99); I.lands.forEach((L, li) => { L.x = L.X; L.z = L.Z; const ground = gr[(li ? 1 + (li + tone) % (gr.length - 1) : 0)]; L.ground = ground; const at = new Map(L.cells.map((c, i) => [c, i])); const m = makeLand({ form: L.form, R: L.R, seed: L.seed % 997, rock: I.cl.id, flip: L.flip, tall: L.main ? 1.22 + .16 * ss(40, 200, I.size) : [.62, 1.05, 1.5][(li + tone) % 3], lift: L.main ? [0, .5, 1.1][L.seed % 3] : [-.36, .35, 1.5][(li + tone) % 3], cell: L.R < 6.4 ? cell * 1.12 : cell, seats: L.cells.map((c) => ({ r: c.r, court: c.court, high: c.chief, with: at.get(c.hall || c.boss) })) }); Object.assign(L, m, { x: L.X, z: L.Z }); L.cells.forEach((c, i) => { const q = m.seats[i]; c.x = L.x + q.x; c.z = L.z + q.z; c.y = q.y; c.ground = ground; I.cells.push(c); }); });
    for (const L of I.lands) for (const O of I.lands) if (L !== O && Math.hypot(L.x - O.x, L.z - O.z) < (L.R + O.R) * 1.1) for (const c of O.cells) clear(L, c.x - L.x, c.z - L.z, c.r, c.y);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const L of I.lands) { x0 = Math.min(x0, L.x - L.R * .92); x1 = Math.max(x1, L.x + L.R * .92); z0 = Math.min(z0, L.z - L.R * .92); z1 = Math.max(z1, L.z + L.R * .92); } I.x = (x0 + x1) / 2; I.z = (z0 + z1) / 2; I.rx = (x1 - x0) / 2; I.rz = (z1 - z0) / 2; I.r = rng(I.salt); I.hi = Math.max(...I.cells.map((c) => c.y)); });
  keep(team, memory); isles.sort((a, b) => b.size - a.size);
  let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; for (const I of isles) { for (const c of I.cells) { c.i = cells.length; cells.push(c); } X0 = Math.min(X0, I.x - I.rx); X1 = Math.max(X1, I.x + I.rx); Z0 = Math.min(Z0, I.z - I.rz); Z1 = Math.max(Z1, I.z + I.rz); }
  // where water parts two isles of one project, a bridge
  const links = []; for (const I of isles) for (const L of I.lands) if (L.up) { let best = null; for (const a of L.cells) for (const b of L.up.cells) { if (a.chief || b.chief || b.court) continue; const g = Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r; if (!best || g < best.gap) best = { a, b, gap: g, kind: 'bridge' }; } if (best) links.push(best); }
  const spots = []; for (const c of cells) place(c, team, spots, rng(5003 + (c.isle.salt * 31 + c.g * 71 + c.k * 7)));
  team.groups.forEach((g, i) => { const inside = (q) => { for (let k = q; k >= 0; k = team.groups[k].parent) if (k === i) return true; return false; }; bound(groups[i], cells.filter((c) => (c.g >= 0 && inside(c.g)) || (c.court && c.isle.root === i))); }); const world = bound({}, cells);
  return { cells, isles, links, peaks: [], spots, groups, world, box: { x0: X0 - 13, x1: X1 + 13, z0: Z0 - 17, z1: Z1 + 14 }, port };
}
const GRAIN = [.24, .30, .36, .44, .55, .70];
// where everything was the last time. Only for real projects: the demo is always laid out afresh
const live = (team) => team.w?.world.mode === 'live';
const recall = (team) => { if (!live(team)) return {}; try { return JSON.parse(localStorage.getItem('wilds.map') || '{}'); } catch { return {}; } };
const keep = (team, m) => { if (live(team)) try { localStorage.setItem('wilds.map', JSON.stringify(m)); } catch { /* a private window: the map is made anew next time */ } };
function bound(o, L) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of L) { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); z0 = Math.min(z0, c.z - c.r); z1 = Math.max(z1, c.z + c.r); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); } return Object.assign(o, { cells: L, x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: (y0 + y1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2, y0, y1 }); }
function place(c, team, spots, r) {
  if (c.court) return;
  const L = c.members.map((id) => team.agents[id]); if (c.chief) { spots[L[0].id] = { p: [c.x, c.y, c.z + .3], yaw: .05, cell: c, wind: 1.1 }; return; }
  // a tribe has a small carved display of its own: at the back of its ground, in the middle, looking the way everyone looks
  const own = c.k === 0 && c.depth > 0 ? (c.altar = { x: c.x, z: c.z - c.r + .62, y: c.y, w: clamp(.72 + .13 * Math.sqrt(L.length), .95, 1.5), yaw: 0 }) : null;
  const P = L.map((a, i) => { const lead = a.role === 'lead', tall = { scout: 1, judge: .9, writer: .9, painter: .6, lead: 1, maker: -.3, keeper: -.9 }[a.role] + (a.rank - 1) * .5; return { a, lead, x: lead ? (own ? (r() < .5 ? -1 : 1) * (own.w * .6 + .55) : 0) : (r() - .5) * c.r, z: lead ? -c.r * .45 : -tall * c.r * .35 + (r() - .5) * c.r * .8, tall, q: .60 + (a.rank === 0 ? -.12 : 0), arc: r() }; });
  for (let it = 0; it < 160; it++) { for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = b.x - a.x, dz = (b.z - a.z), d = Math.hypot(dx, dz) || .01, m = (a.q + b.q) * 1.30; if (d < m) { const q = (m - d) / d * .4; a.x -= dx * q; a.z -= dz * q; b.x += dx * q; b.z += dz * q; } } for (const p of P) { const d = Math.hypot(p.x, p.z), m = c.r - .62; if (d > m) { p.x *= m / d; p.z *= m / d; } if (c.k === 0 && c.depth > 0) p.z = Math.min(p.z, c.r * .74 - (/scout|keeper|writer/.test(p.a.role) ? 1.75 : 1.0)); if (own) { const dx = p.x, dz = p.z + c.r - .62, d = Math.hypot(dx, dz) || .01, m = own.w * .55 + p.q; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } if (Math.abs(p.x) < own.w * .5 && p.z < 0) p.x += (p.x < 0 ? -1 : 1) * .05; } if (p.lead) { p.x *= own ? 1 : .9; p.z += (-c.r * .5 - p.z) * .1; } } }
  P.forEach((p) => { spots[p.a.id] = spot(c, p.x, p.z, p.a.role, r); });
}
// a body, the way it faces, and the big thing it works at
export function spot(c, x, z, role, r) { const side = x > 0 ? -1 : 1, yaw = clamp(-x / c.r * .55 + (r() - .5) * .3, -.75, .75), S = { p: [c.x + x, c.y, c.z + z], yaw, cell: c, wind: .8 }; const o = { lead: [.42, -.10], scout: [.0, .74], maker: [.62, .22], painter: [.66, .10], writer: [.05, .72], judge: [.66, .15], keeper: [.10, .82] }[role] || [0, .7]; const cs = Math.cos(yaw), sn = Math.sin(yaw); let X = o[0] * side, Z = o[1]; for (let i = 0; i < 12 && Math.hypot(x + X * cs + Z * sn, z - X * sn + Z * cs) > c.r - .42; i++) { X *= .95; Z -= .09; } S.prop = PROP[role]; S.pp = [S.p[0] + X * cs + Z * sn, c.y, S.p[2] - X * sn + Z * cs]; S.side = side; S.pyaw = yaw + (role === 'painter' ? side * -.55 : 0); S.pseed = r(); S.psc = role === 'maker' ? .72 + .14 * S.pseed : role === 'lead' ? 1 : .92 + .2 * S.pseed; return S; }
