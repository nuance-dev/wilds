// The picture that travels: what you are looking at, wide, with its name on it.
const W = 1600,
  H = 840;
export async function card({ S, title, address, w = W, h = H }) {
  const c = S.renderer.domElement,
    had = S.hold;
  S.hold = true;
  await document.fonts.ready;
  const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { alpha: false });
  S.resize(w, h, 1, 1);
  // someone is seen anew in the wider picture, so the eye has to get there first
  const go = () => {
    if (S.opened() == null) return S.cut();
    for (let n = 0; n < 6; n++) {
      for (let i = 0; i < 60; i++) S.step(0.05);
      // the tall ones need a step back, or their face is above the picture
      if (!(S.chin?.(true)?.[1] < 24)) break;
      c.dispatchEvent(new WheelEvent('wheel', { deltaY: 90, clientX: w / 2, clientY: h / 2, cancelable: true }));
    }
    S.cut();
  };
  go();
  // the picture shows a place and its people, not what is left to do
  for (let i = 0; i < 3; i++) {
    S.step(1e-4);
    for (const l of S.lines.L) l.o.visible = false;
    S.draw();
  }
  g.drawImage(c, 0, 0, w, h);
  S.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2), 1);
  go();
  S.step(1e-4);
  S.draw();
  S.hold = had;
  // the words, as large for a picture of any width
  const k = w / W,
    x = 56 * k;
  g.fillStyle = '#fffaf0';
  g.shadowColor = '#0b1a20cc';
  g.shadowBlur = 26 * k;
  g.textBaseline = 'alphabetic';
  // under it where to find it
  const under = (/127\.0|localhost/.test(address) ? address.replace(/^https?:\/\/[^/]+/, 'nuance-dev.github.io/wilds') : address).replace(/^https?:\/\/|\/$/g, '');
  let f = 88;
  do g.font = `680 ${(f -= 4) * k}px Host, system-ui, sans-serif`;
  while (g.measureText(title).width > w * 0.9 && f > 34);
  g.letterSpacing = `${-f * k * 0.03}px`;
  for (let i = 0; i < 2; i++) g.fillText(title, x, h - x - 44 * k);
  g.letterSpacing = '0px';
  let u = 32;
  do g.font = `600 ${(u -= 2) * k}px Host, system-ui, sans-serif`;
  while (g.measureText(under).width > w * 0.9 && u > 16);
  for (let i = 0; i < 2; i++) g.fillText(under, x + 2, h - 52 * k);
  return new Promise((done) => g.canvas.toBlob(done, 'image/png'));
}
