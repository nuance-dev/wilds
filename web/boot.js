// Finds the World (real agents through live.js, otherwise the demo), opens the 3D world on it, then the controls.
import { NAME } from './name.js';
import { createDemo } from './demo/index.js';
import { start } from './world/main.js';
import { toTeam, keyed } from './world/adapt.js';
import { mount } from './ui/index.js';
document.title = NAME; const still = !!window.__still, veil = document.getElementById('wait'), canvas = document.getElementById('gl'), hud = document.getElementById('hud'); veil.textContent = NAME;
const demo = createDemo(), w = await import('./live.js').then((m) => m.connect({ demo })).catch(() => demo);
const team = toTeam(w), S = keyed(await start({ canvas, hud, team, still }), team, w);
const top = Math.min(devicePixelRatio || 1, 2); let q = 1, slow = 0, n = 0; const size = () => S.resize(innerWidth, innerHeight, Math.max(0.75, top * q)); size(); addEventListener('resize', size);
// sharpness follows the machine: down when frames come late, up again when there is room
const pace = (ms) => { if (ms > 200) return; slow += ms; if (++n < 40) return; const a = slow / n; slow = n = 0; const v = a > 24 ? Math.max(0.45, q * 0.82) : a < 13 && q < 1 ? Math.min(1, q * 1.08) : q; if (v !== q) { q = v; size(); } };
const ui = mount({ S, w }), step = S.step; S.step = (dt) => { step.call(S, dt); ui.step(dt); };
Object.assign(window, { S, w, ui, __ready: true });
if (still) veil.style.display = 'none'; else { setTimeout(() => veil.classList.add('off'), 250); let last = performance.now(); const tick = (t) => { pace(t - last); const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!S.hold) { S.step(dt); S.draw(); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
