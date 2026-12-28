// Pictures come from a worker, already in every size, and are handed to the graphics card a little in every frame.
import { portable, refuse } from './shots.js';

const waiting = new Map(), // id → what to do with it
  landing = [];
let worker = null,
  last = 0;
const off = () => {
  worker = false;
  for (const f of waiting.values()) f(null);
  waiting.clear();
};
function start() {
  try {
    worker = new Worker(new URL('painter-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const f = waiting.get(data.id);
      waiting.delete(data.id);
      f?.(data.all || null);
    };
    worker.onerror = off;
  } catch {
    off();
  }
}
/** can this one be painted there? Films and anything that needs the page itself cannot */
export const away = (shot) => worker !== false && !globalThis.__still && typeof OffscreenCanvas !== 'undefined' && portable(shot);
/** how many are on their way */
export const pending = () => waiting.size + landing.length;
/**
 * to: [{ sheet, i, w, h, line, levels, ok }], where each size goes, and whether it is still wanted there.
 * done(true) once all of it is on the card, done(false) if it could not be painted.
 */
export function order(to, shot, agent, t, done) {
  if (worker === null) start();
  if (!worker) return done(false);
  const id = ++last,
    { name, state, line, task, log, shots } = agent || {};
  waiting.set(id, (all) => {
    if (all) return landing.push({ to, all, done, k: 0, l: 0, y: 0 });
    if (shot?.src) refuse(shot.src); // the page may still be able to
    done(false);
  });
  try {
    worker.postMessage({
      id,
      sizes: to.map(({ w, h, line, levels }) => ({ w, h, line, levels })),
      shot: shot?.src ? { ...shot, src: new URL(shot.src, document.baseURI).href } : shot || null,
      agent: { name, state, line, task, log: (log || []).slice(-1).map((l) => ({ say: l?.say })), shots: { length: shots?.length || 0 } },
      t,
    });
  } catch {
    waiting.delete(id);
    done(false);
  }
}
/** hand over as many bytes as this frame can bear */
export function land(bytes) {
  while (landing.length && bytes > 0) {
    const J = landing[0],
      T = J.to[J.k];
    if (!T) {
      landing.shift();
      J.done(true);
      continue;
    }
    const L = J.all[J.k],
      w = T.w >> J.l,
      h = (T.h + T.line) >> J.l,
      rows = Math.min(h - J.y, Math.max(16, Math.floor(bytes / (w * 4))));
    if (J.l < T.levels && T.ok()) {
      T.sheet.land(T.i, J.l, J.y, w, rows, h, L[J.l].subarray(J.y * w * 4, (J.y + rows) * w * 4));
      bytes -= rows * w * 4;
      J.y += rows;
      if (J.y < h) continue;
      J.y = 0;
      if (++J.l < T.levels) continue;
      T.sheet.landed?.(T.i, L[T.levels - 1]);
    }
    J.k++;
    J.l = J.y = 0;
  }
}
