// What somebody changed, and what a repository is, as posters: one colour, one sentence.
import { F, W, H, clamp } from './pen.js';

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
  mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k))})`,
  bright = (c) => rgb(c).reduce((s, v, i) => s + v * [0.299, 0.587, 0.114][i], 0) / 255;
function lines(g, text, w, size, most, weight) {
  for (let f = size; ; f -= 6) {
    g.font = `${weight} ${f}px ${F.ui}`;
    const out = [''];
    for (const word of text.split(/\s+/).flatMap((s) => s.match(/.{1,26}/gu) || [])) {
      const next = out.at(-1) ? out.at(-1) + ' ' + word : word;
      if (g.measureText(next).width <= w) out[out.length - 1] = next;
      else out.push(word);
    }
    if (out.length <= most(f) && out.every((l) => g.measureText(l).width <= w)) return [out, f];
    if (f <= 60) return [out.slice(0, most(f)), f];
  }
}
// the sign of what became of it, drawn, not written
function sign(g, state, x, y, s, ink) {
  g.strokeStyle = g.fillStyle = ink;
  g.lineWidth = s * 0.13;
  g.lineCap = 'round';
  const dot = (a, b, full) => (g.beginPath(), g.arc(x + a * s, y + b * s, s * 0.17, 0, 7), full ? g.fill() : g.stroke()),
    line = (...p) => (g.beginPath(), g.moveTo(x + p[0] * s, y + p[1] * s), p.length > 4 ? g.bezierCurveTo(...p.slice(2).map((v, i) => (i % 2 ? y : x) + v * s)) : g.lineTo(x + p[2] * s, y + p[3] * s), g.stroke());
  if (state === 'commit') return line(-0.62, 0, -0.26, 0), line(0.26, 0, 0.62, 0), g.beginPath(), g.arc(x, y, s * 0.25, 0, 7), g.stroke();
  dot(-0.36, -0.42);
  dot(-0.36, 0.42);
  line(-0.36, -0.22, -0.36, 0.22);
  if (state === 'merged') dot(0.36, 0.08), line(-0.36, -0.22, -0.3, 0.04, -0.06, 0.08, 0.16, 0.08);
  else dot(0.36, 0.42), line(0.36, 0.22, 0.36, -0.1, 0.3, -0.42, 0.02, -0.42), line(0.02, -0.42, 0.16, -0.56), line(0.02, -0.42, 0.16, -0.28);
}
const WORD = { merged: 'Merged', open: 'Open', draft: 'Draft', closed: 'Closed', commit: 'Committed' };
export const change = {
  change({ c: g }, d) {
    const waits = d.state === 'open',
      done = /merged|commit/.test(d.state),
      paper = waits ? '#f4efe3' : done ? d.tint : '#dcd6c8',
      ink = bright(paper.startsWith('#') ? paper : '#808080') > 0.5 ? '#16130e' : '#fffaf0';
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    const [L, f] = lines(g, d.title, W - 200, 190, (q) => Math.floor(650 / (q * 1.04)), 680);
    g.fillStyle = ink;
    g.letterSpacing = `${-f * 0.028}px`;
    g.font = `680 ${f}px ${F.ui}`;
    L.forEach((s, i) => g.fillText(s, 96, 96 + f * 0.8 + i * f * 1.04));
    g.letterSpacing = '0px';
    sign(g, d.state, 146, 876, 96, waits ? '#2c6e49' : ink);
    g.font = `600 58px ${F.ui}`;
    g.fillStyle = waits ? '#2c6e49' : ink;
    g.fillText(WORD[d.state] || '', 232, 896);
    if (d.n) {
      g.textAlign = 'right';
      g.fillStyle = ink;
      g.globalAlpha = 0.62;
      g.fillText('#' + d.n, W - 96, 896);
      g.globalAlpha = 1;
      g.textAlign = 'left';
    }
  },
  repo({ c: g }, d) {
    const [who, name] = d.full.split('/'),
      ink = '#fffaf0';
    g.fillStyle = mix('#14181a', d.tint, 0.1);
    g.fillRect(0, 0, W, H);
    g.fillStyle = d.tint;
    g.fillRect(0, 0, W, 26);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = ink;
    const [N, f] = lines(g, name, W - 200, 250, () => 2, 700);
    g.letterSpacing = `${-f * 0.035}px`;
    N.forEach((s, i) => g.fillText(s, 96, 300 + i * f));
    g.letterSpacing = '0px';
    const y = 300 + (N.length - 1) * f,
      [A, q] = lines(g, d.about || who, W - 200, 150, (s) => clamp(Math.floor((760 - y) / (s * 1.18)), 1, 5), 520);
    g.fillStyle = '#d9d2c3';
    A.forEach((s, i) => g.fillText(s, 96, y + 40 + q * (1.1 + i * 1.18)));
    g.font = `600 54px ${F.ui}`;
    g.fillStyle = d.tint;
    g.beginPath();
    g.arc(118, 886, 21, 0, 7);
    if (d.language) g.fill();
    g.fillStyle = ink;
    if (d.language) g.fillText(d.language, 160, 905);
    if (d.people > 1) {
      g.textAlign = 'right';
      g.fillText(`${d.people.toLocaleString('en')} people`, W - 96, 905);
      g.textAlign = 'left';
    }
  },
};
