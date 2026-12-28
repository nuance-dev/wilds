// Finds the World (real agents through live.js, otherwise the demo), opens the 3D world on it, then the controls.
import { NAME } from './name.js';
import { createDemo } from './demo/index.js';
import { start } from './world/main.js';
import { toTeam, keyed } from './world/adapt.js';
import { mount } from './ui/index.js';
import { mark } from './world/ready.js';
import { opening, lands, warm, prime, drawn, low, same } from './world/opening.js';
document.title = NAME; const still = !!window.__still, sea = window.sea, now = () => (Date.now() - sea.born) / 1000, canvas = document.getElementById('gl'), hud = document.getElementById('hud');
// while real history is read, the water already says how far it is and how many projects there are
const reading = ({ done, total, projects }) => { sea.light(0.2 + (0.45 * done) / Math.max(total, 1)); sea.found(projects); };
const demo = createDemo(), w = await import('./live.js').then((m) => m.connect({ demo, reading })).catch(() => demo);
const team = toTeam(w), S = keyed(await start({ canvas, hud, team, still, ready: sea.up, from: still && !window.__open ? null : (home, far) => { const v = sea.full ? low(home, far) : same(home, far); sea.to(v); return v; } }), team, w);
const top = Math.min(devicePixelRatio || 1, 2); let q = 1, slow = 0, n = 0, rising = false; const size = () => S.resize(innerWidth, innerHeight, Math.max(0.75, top * q)); size(); addEventListener('resize', size);
// sharpness follows the machine: down when frames come late, up again when there is room
const pace = (ms) => { if (ms > 200) return; slow += ms; if (++n < (rising ? 20 : 40)) return; const a = slow / n; slow = n = 0; const v = a > (rising ? 19 : 24) ? Math.max(0.45, q * 0.82) : !rising && a < 13 && q < 1 ? Math.min(1, q * 1.08) : q; if (v !== q) { q = v; size(); } };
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
  S.clock(now()); S.step(1e-4); S.draw(); await drawn(S);
  // how long one frame takes says how sharp the rise can be: smooth matters more while everything moves
  const t1 = performance.now(); S.step(1e-4); S.draw(); await drawn(S); const ms = performance.now() - t1; const q0 = q = Math.max(0.5, Math.min(1, Math.sqrt(13 / ms))); if (q < 1) size();
  S.calm.then(() => { rising = false; slow = n = 0; const v = Math.max(q, (Math.min(1, Math.sqrt(24 / ms)) * q) / q0); if (v !== q) { q = v; size(); } });
  S.opening.lit = await sea.lit(); S.clock(now()); S.step(1e-4); S.draw(); sea.leave(S.calm); let last = performance.now();
  const tick = (t) => { pace(t - last); const dt = Math.max(0, Math.min(0.1, (t - last) / 1000)); last = t; if (!S.hold) { S.step(dt); S.draw(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
Object.assign(window, { S, w, ui, __ready: true });
