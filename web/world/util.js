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
