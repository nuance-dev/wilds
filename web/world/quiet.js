// What can wait does so while anybody is doing something: touching, travelling, or looking somebody in the eye.
let last = 0;
const seen = () => (last = performance.now());
for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove']) addEventListener(e, seen, { capture: true, passive: true });
const busy = () => {
  const S = globalThis.S;
  return document.hidden || S?.way?.all > 1.2 || S?.opened?.() != null || S?.wall?.on;
};

/** Resolves when nothing has happened for a moment. */
export async function quiet(ms = 2500) {
  seen();
  for (;;) {
    if (busy()) seen();
    if (performance.now() - last >= ms) return;
    await new Promise((r) => setTimeout(r, 60));
  }
}
/** The pause between two pieces of such work: a few frames, and for as long as somebody is busy. */
export async function lull() {
  await new Promise((r) => setTimeout(r, 48));
  while (busy() || performance.now() - last < 500) await new Promise((r) => setTimeout(r, 60));
}
