// Finds the World (real agents through live.js, otherwise the demo), opens the 3D world on it, then the controls.
import { NAME } from './name.js';
import { start } from './world/main.js';
import { toTeam, keyed } from './world/adapt.js';
import { mark } from './world/ready.js';
import { opening, lands, warm, prime, drawn, low, same } from './world/opening.js';
// another page can bring its own World and its own controls (island/boot.js)
const own = await window.__own; document.title = own?.title ?? NAME; const still = !!window.__still, sea = window.sea, now = () => (Date.now() - sea.born) / 1000, canvas = document.getElementById('gl'), hud = document.getElementById('hud');
// while real history is read, the water already says how far it is and how many projects there are
const reading = ({ done, total, projects }) => { sea.light(0.2 + (0.45 * done) / Math.max(total, 1)); sea.found(projects); };
const demo = own?.w ?? (await import('./demo/index.js')).createDemo(), w = own?.w ?? (await import('./live.js').then((m) => m.connect({ demo, reading })).catch(() => demo)), { mount } = own ?? (await import('./ui/index.js'));
const team = toTeam(w), S = keyed(await start({ canvas, hud, team, still, ready: sea.up, from: still && !window.__open ? null : (home, far) => { const v = sea.full ? low(home, far) : same(home, far); sea.to(v); return v; } }), team, w);
const top = Math.min(devicePixelRatio || 1, 2), LEVELS = [1, 0.87, 0.75, 0.66, 0.58, 0.5, 0.45].filter((q) => q === 1 || top * q >= 0.75), big = () => !still && innerWidth * innerHeight * top * top > 4.5e6;
let at = big() ? 2 : 0, q = LEVELS[at], rising = false;
const size = () => S.resize(innerWidth, innerHeight, Math.max(0.75, top), q); size(); addEventListener('resize', size);
const sharp = (v) => { if (v !== q) S.sharp((q = v)); };
// Sharpness follows the machine: a step down when frames keep coming late, one up when they have been on time for a while,
// and longer until the next try each time that was too much. If fewer pixels do not help, something else is slow: they come back.
let sum = 0, n = 0, late = 0, good = 0, wait = 1500, from = null, tried = false, pause = 0, held = 9; const six = [];
// A phone that saves its battery draws every other time, however little there is to draw. Then twice the time is on time.
// A busy chip can look just the same. So it is asked: for six frames nothing is drawn, and if they come no sooner, it is the phone.
// It is asked again later, and more rarely each time the answer was the same
let half = false, ask = 20000, left = 0, even = 0, rise = 0, blank = 0, soon = 0;
const saves = (a) => a > 31 && a < 35.5 && even > n * 0.8;
const answer = (yes) => {
  ask = yes === half ? Math.min(ask * 4, 3e5) : 20000; left = ask; blank = sum = n = even = 0;
  if (yes && !half) { from = null; pause = 0; tried = true; level(Math.min(at, near ? NEAR : big() ? 2 : 0)); }
  half = yes;
};
const level = (i) => { at = i; sharp(LEVELS[at]); late = good = 0; };
const pace = (ms) => {
  if (ms > 200) return;
  if (blank) { soon += ms < 24; if (soon > 1) answer(false); else if (!--blank) answer(true); return; }
  sum += ms; six[n++ % 6] = half ? ms / 2 : ms; even += ms > 28 && ms < 39;
  // far too late already: straight to what should fit, not one step after another. Most of the six have to say so: a hand that
  // takes hold of the map costs a frame or two, and that is no reason
  const mid = n === 6 ? [...six].sort((a, b) => a - b)[2] : 0;
  if (!rising && mid > 28 && !(pause > 0) && at < LEVELS.length - 1) {
    const a = mid, i = LEVELS.findIndex((v) => v <= q * Math.sqrt(17 / a)); from ??= { at, a }; sum = n = even = 0;
    // a step up that was too much only goes back: a screen shows a frame that is a little late as twice as long
    if (tried) { wait = Math.min(60000, wait * 2); tried = false; held = at + 1; return level(held); }
    return level(i <= at ? LEVELS.length - 1 : i);
  }
  if (n < (rising ? 20 : 24)) return;
  const raw = sum / n, span = sum, held30 = saves(raw), a = half ? raw / 2 : raw; sum = n = even = 0;
  if (rising) { if (a > 19) { if (held30 && rise > 31 && raw > rise * 0.93) { sharp(Math.min(1, q / 0.82)); half = true; left = 0; return; } rise = raw; sharp(Math.max(0.45, q * 0.82)); } return; }
  left -= span; if (half && raw < 24) { half = false; ask = 20000; left = 0; }
  if (half && left < 0) { blank = 6; soon = 0; return; }
  if ((pause -= span) > 0) return;
  if (a > 19) {
    good = 0; if (a < 26 && !late++) return;
    if (tried) { wait = Math.min(60000, wait * 2); tried = false; held = at + 1; }
    if (at === LEVELS.length - 1 && held30 && !half && (!from || raw > from.a * 0.93)) { if (left < 0) { blank = 6; soon = 0; return; } }
    if (at < LEVELS.length - 1) { from ??= { at, a }; level(at + 1); } else if (from && from.at < at && a > from.a * 0.93) { level(from.at); from = null; pause = 60000; }
    return;
  }
  late = 0; from = null; good = a < 17.4 ? good + span : 0; if (good > 4 * wait) tried = false;
  if (good > 1500) held = Math.min(held, at);
  // back to what has held before without much waiting
  if (at > (near ? NEAR : 0) && good > (at > held ? 700 : wait)) { level(at - 1); tried = true; }
};
// A visit starts softer, because whoever is near costs the most, and finds its own level. A resting picture adds up to all of it anyway
let near = false, wide = 0, close = -1;
const NEAR = Math.min(3, LEVELS.length - 1), FACE = Math.min(4, LEVELS.length - 1); // more than that nobody can see beside a spirit
const visit = () => {
  const v = S.opened() != null; if (v === near) return; near = v; from = null; tried = false; pause = sum = n = even = 0;
  const known = close >= 0;
  if (v) { wide = Math.min(at, held); level(Math.max(at, close < 0 ? FACE : close)); } else { close = Math.min(at, held); level(wide); } held = v && !known ? 9 : at;
};
const ui = mount({ S, w }), step = S.step; S.step = (dt) => { step.call(S, dt); ui.step(dt); };

// the sea is up already. light gathers in it where land is about to rise, as far as the loading has come. then the world is drawn
// once behind it, and when the graphics chip is done with that, takes over in the same place, and the islands come up
const land = lands(S);
if (still && window.__open) S.opening = opening(S, { full: sea.full, still: sea.still, land, lit: window.__lit });
if (still && !window.__open) document.documentElement.classList.remove('opening');
if (!still) {
  sea.light(0.65); sea.land(land); await warm(S, (p) => sea.light(0.7 + 0.3 * p)); mark('shaders');
  await prime(S); mark('up');
  S.opening = opening(S, { full: sea.full, still: sea.still, land, lit: 1 }); rising = true;
  w.opened?.(Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('wilds:')).map((m) => [m.name.slice(6), m.startTime])));
  S.clock(now()); S.step(1e-4); S.draw(); await drawn(S);
  // how long one frame takes says how sharp the rise can be: smooth matters more while everything moves
  const t1 = performance.now(); S.step(1e-4); S.draw(); await drawn(S); const ms = performance.now() - t1; const q0 = q, fit = (goal) => Math.min(1, q0 * Math.sqrt(goal / ms)); sharp(Math.max(0.5, fit(13)));
  S.calm.then(() => { S.risen = true; rising = false; sum = n = even = 0; const v = Math.max(q, fit(17)), i = LEVELS.findIndex((l) => l <= v + 0.02); level(i < 0 ? LEVELS.length - 1 : i); });
  S.opening.lit = await sea.lit(); S.clock(now()); S.step(1e-4); S.draw(); sea.leave(S.calm); let last = performance.now();
  const tick = (t) => { if (!S.hold) { if (!rising) visit(); pace(t - last); } const dt = Math.max(0, Math.min(0.1, (t - last) / 1000)); last = t; if (!S.hold && !blank) { S.step(dt); S.draw(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
Object.assign(window, { S, w, ui, __ready: true });
