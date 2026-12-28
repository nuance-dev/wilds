// Paints the pictures for the stones away from the page. What a picture takes to draw, nobody has to wait for.
import { openShots, fetched, paintShot, paintLine } from './shots.js';

const ready = openShots(false),
  cv = new Map(); // one canvas for each size
const canvas = (w, h) => {
  const k = w + 'x' + h;
  if (!cv.has(k)) cv.set(k, new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true }));
  return cv.get(k);
};
self.onmessage = async ({ data: { id, sizes, shot, agent, t } }) => {
  await ready;
  const all = [];
  try {
    await fetched(shot);
    for (const { w, h, line, levels } of sizes) {
      let g = canvas(w, h + line);
      if (paintShot(g, w, h, shot, agent, t) === false) throw 0;
      if (line) paintLine(g, h, w, line, agent);
      const L = [];
      for (let l = 0; l < levels; l++) {
        const W = w >> l,
          H = (h + line) >> l;
        if (l) {
          const s = canvas(W, H);
          s.imageSmoothingQuality = 'high';
          s.drawImage(g.canvas, 0, 0, W, H);
          g = s;
        }
        L.push(g.getImageData(0, 0, W, H).data);
      }
      all.push(L);
    }
    self.postMessage({ id, all }, all.flat().map((d) => d.buffer));
  } catch {
    self.postMessage({ id });
  }
};
