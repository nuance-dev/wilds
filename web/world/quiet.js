const EV = ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove'];

/** Resolves when nobody has touched anything for a moment and the page has nothing else to do. */
export async function quiet(ms = 2500) {
  let last = performance.now();
  const seen = () => (last = performance.now());
  EV.forEach((e) => addEventListener(e, seen, { capture: true, passive: true }));
  while (document.hidden || performance.now() - last < ms) await new Promise((r) => setTimeout(r, 300));
  EV.forEach((e) => removeEventListener(e, seen, true));
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1000 }) : setTimeout(r)));
}
