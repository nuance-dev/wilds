// Small things everyone here needs.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Long work in short pieces. The work is a generator that yields wherever it can wait, now and then with something to wait for;
// breath() lets the page do everything else it has to, but not more often than every few milliseconds
export const breather = (still) => {
  const { port1, port2 } = new MessageChannel();
  let t = performance.now(),
    go;
  port1.onmessage = () => ((t = performance.now()), go());
  return () => (still || performance.now() - t < 9 ? null : new Promise((r) => ((go = r), port2.postMessage(0))));
};
export const pieces = async (work, breath) => {
  for (;;) {
    const { value, done } = work.next();
    if (done) return value;
    await (value || breath());
  }
};
export const len = (x, z) => Math.sqrt(x * x + z * z); // Math.hypot is far slower, and we ask often
export const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const tint = (hex) => (/^#[0-9a-f]{6}/i.test(hex || '') ? [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)) : [0.3, 0.2, 0.08]);
let soft = null;
/** a picture drawn whole on w × h, and what it leaves free takes on the colours of its own edges */
export function fit(g, el, w, h) {
  const W = el.naturalWidth || el.width || 1,
    H = el.naturalHeight || el.height || 1;
  // a phone screen shows its top, and all of its width
  if (H / W > 1.1) return g.drawImage(el, 0, 0, w, (H * w) / W);
  const s = Math.min(w / W, h / H),
    a = W * s,
    b = H * s,
    x = (w - a) / 2,
    y = (h - b) / 2,
    beside = x > y,
    room = Math.max(x, y);
  g.imageSmoothingQuality = 'high';
  if (room > 0.5) {
    // a narrow strip goes on as the edge does. In a wide one that would be streaks: there only its colours go on, softly
    const wide = room > (beside ? w : h) * 0.07;
    for (const end of [0, 1]) {
      const from = beside ? [end * (W - 2), 0, 2, H] : [0, end * (H - 2), W, 2],
        to = beside ? [end * (w - x - 1), 0, x + 1, h] : [0, end * (h - y - 1), w, y + 1];
      if (!wide) {
        g.drawImage(el, ...from, ...to);
        continue;
      }
      soft ||= (typeof document === 'undefined' ? new OffscreenCanvas(5, 5) : document.createElement('canvas')).getContext('2d', { alpha: false });
      const c = soft.canvas;
      [c.width, c.height] = beside ? [1, 5] : [5, 1];
      soft.imageSmoothingQuality = 'high';
      soft.drawImage(el, ...from, 0, 0, c.width, c.height);
      g.drawImage(c, ...to);
    }
  }
  g.drawImage(el, x, y, a, b);
}
