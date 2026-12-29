// What the great stone shows first: the sign a project already has on GitHub, large enough to know from far away.
const W = 1600,
  H = 1000;
export const avatar = (login, s = 96) => window.__faces?.[login] ?? `https://avatars.githubusercontent.com/${encodeURIComponent(login)}?s=${s}`;

const load = (src) =>
  new Promise((done) => {
    const im = Object.assign(new Image(), { crossOrigin: 'anonymous' });
    setTimeout(done, 5000, null);
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = src;
  });

/** The colour a sign stands on: its own if all of its edge has one, otherwise null (a photograph) */
function edge(im) {
  const n = 24,
    g = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data,
    rim = [];
  for (let i = 0; i < n; i++) for (const [x, y] of [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) rim.push(d.subarray((y * n + x) * 4, (y * n + x) * 4 + 4));
  if (rim.filter((p) => p[3] < 40).length > rim.length * 0.4) {
    // nothing behind it: a dark sign wants light, a light one dark
    let s = 0,
      m = 0;
    for (let i = 0; i < d.length; i += 4) (s += ((d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * d[i + 3]) / 255), (m += d[i + 3] / 255);
    return s / Math.max(m, 1) < 120 ? [244, 239, 227] : [20, 24, 26];
  }
  const mid = [0, 1, 2].map((k) => rim.map((p) => p[k]).sort((a, b) => a - b)[rim.length >> 1]),
    off = rim.filter((p) => Math.max(...mid.map((v, k) => Math.abs(p[k] - v))) > 26).length;
  return off < rim.length * 0.16 ? mid : null;
}

/** → the address of a picture, or null where there is no sign to show */
export async function poster(repo) {
  const owner = repo.full.split('/')[0],
    im = await load(avatar(owner, 460));
  if (!im) return null;
  const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { alpha: false }),
    own = edge(im),
    s = own ? 960 : 900,
    x = (W - s) / 2,
    y = (H - s) / 2;
  g.fillStyle = own ? `rgb(${own})` : '#1d2a30';
  g.fillRect(0, 0, W, H);
  g.imageSmoothingQuality = 'high';
  g.save();
  if (!own) (g.beginPath(), g.arc(W / 2, y + s / 2, s / 2, 0, 7), g.clip());
  g.drawImage(im, x, y, s, s);
  g.restore();
  const blob = await new Promise((r) => g.canvas.toBlob(r, 'image/jpeg', 0.92)).catch(() => null);
  return blob && URL.createObjectURL(blob);
}
