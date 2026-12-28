// What each agent is looking at, drawn live. Every painter works in a 640 x 400 space.
import { rng } from './projects.js';

const W = 640, H = 400, TAU = Math.PI * 2;
const UI = '"Host Grotesk", system-ui, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", monospace';

const fill = (c, col, x = 0, y = 0, w = W, h = H) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const rr = (c, x, y, w, h, r, col) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = col; c.fill(); };
const dot = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = col; c.fill(); };
const line = (c, pts, col, w = 2, close) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath(); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const text = (c, s, x, y, size, col, font = UI, weight = 500, align = 'left') => { c.font = `${weight} ${size}px ${font}`; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
const grad = (c, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const noise = (x) => Math.sin(x) * 0.5 + Math.sin(x * 2.3 + 1.7) * 0.3 + Math.sin(x * 5.1 + 0.6) * 0.2;

const CODE = [
  ['fn ', 'glide', '(wind, slope) {'], ['  let ', 'lift', ' = wind * slope.cos();'], ['  if ', 'lift', ' < 0.2 { return fall(); }'],
  ['  let ', 'speed', ' = keep(lift, 0.98);'], ['  body.', 'push', '(speed, slope);'], ['  trail.', 'draw', '(body.pos);'], ['}', '', ''], ['', '', ''],
  ['test ', '"lands softly"', ' {'], ['  let ', 'run', ' = play(1000);'], ['  expect', '(run.crashes)', '.below(12);'], ['}', '', ''], ['', '', ''],
  ['fn ', 'parse', '(line) {'], ['  for ', 'word', ' in line.split() {'], ['    match ', 'word', ' { _ => next() }'], ['  }', '', ''], ['}', '', ''],
];

export const paint = {
  code(c, t, v, p) {
    const dark = v % 2 === 0, bg = dark ? '#16181c' : '#fbfbf9', a = dark ? '#e9e9e4' : '#25272b', k = p.tint === '#3d3f45' ? '#d98a4b' : p.tint, s = dark ? '#8fb7a2' : '#3f7d63';
    fill(c, bg); fill(c, dark ? '#1e2126' : '#f0f0ec', 0, 0, 132, H);
    for (let i = 0; i < 10; i++) rr(c, 20 + (i % 3) * 10, 30 + i * 30, 50 + ((i * 37) % 40), 9, 4, dark ? '#3a3e45' : '#d5d5cf');
    const n = 11, off = Math.floor(t * 0.7 + v * 5), part = (t * 0.7 + v * 5) % 1;
    for (let i = 0; i < n; i++) {
      const L = CODE[(i + off) % CODE.length], y = 46 + i * 32; let x = 156;
      text(c, '', x, y, 20, a, MONO);
      const last = i === n - 1; let left = last ? Math.floor(part * 40) : 99;
      L.forEach((s0, j) => { const q = s0.slice(0, Math.max(0, left)); left -= s0.length; text(c, q, x, y, 20, j === 0 ? k : j === 1 ? s : a, MONO); x += c.measureText(q).width; });
      if (last && Math.sin(t * 7) > -0.3) fill(c, a, x + 2, y - 18, 11, 23);
    }
  },
  terminal(c, t, v) {
    fill(c, '#0f1512');
    const off = Math.floor(t * 1.6 + v * 9);
    for (let i = 0; i < 12; i++) {
      const k = i + off, ok = (k * 7) % 11 !== 3, y = 42 + i * 30;
      text(c, ok ? '✓' : '…', 26, y, 20, ok ? '#7fd39c' : '#e7b75a', MONO, 600);
      text(c, ['lands on sand', 'keeps the light', 'reads page ' + (k * 13 % 900), 'opens old file', 'survives no signal', 'adds two rivers', 'saves twice'][k % 7], 56, y, 20, '#cfe0d5', MONO);
      text(c, ((k * 37) % 90) + 4 + ' ms', 612, y, 20, '#5f7468', MONO, 400, 'right');
    }
  },
  chart(c, t, v, p) {
    const base = 330, solid = v % 2; fill(c, solid ? p.tint : '#fdfdfb');
    for (let i = 0; i < 5; i++) fill(c, solid ? '#ffffff22' : '#e8e8e3', 40, 70 + i * 65, 560, 2);
    if (solid) {
      for (let i = 0; i < 12; i++) { const h = 60 + 170 * Math.abs(noise(i * 0.8 + v + t * 0.05)); rr(c, 48 + i * 46, base - h, 32, h, 4, i === Math.floor(t * 0.5) % 12 ? '#ffffff' : '#ffffff77'); }
    } else {
      const pts = []; const n = 60; for (let i = 0; i <= n; i++) pts.push([40 + (i / n) * 560, 200 - i * 1.6 + noise(i * 0.16 + v + t * 0.25) * 70]);
      c.beginPath(); c.moveTo(40, base); pts.forEach((q) => c.lineTo(...q)); c.lineTo(600, base); c.closePath(); c.globalAlpha = 0.14; c.fillStyle = p.tint; c.fill(); c.globalAlpha = 1;
      line(c, pts, p.tint, 6); dot(c, ...pts[n], 11, p.tint);
      line(c, pts.map(([x, y], i) => [x, y + 60 + noise(i * 0.1 + 4) * 24]), '#bfc3c0', 4);
    }
    rr(c, 40, 28, 170, 14, 6, solid ? '#fff' : '#25272b'); rr(c, 40, 350, 90, 9, 4, solid ? '#ffffff77' : '#c9ccc8'); rr(c, 510, 350, 90, 9, 4, solid ? '#ffffff77' : '#c9ccc8');
  },
  table(c, t, v, p) {
    fill(c, '#ffffff'); fill(c, p.tint, 0, 0, W, 48); fill(c, p.tint, 0, 0, 10, H);
    const r = rng(v * 91 + 5), scan = Math.floor(t * 2) % 9;
    for (let y = 0; y < 9; y++) {
      if (y === scan) fill(c, p.tint + '22', 0, 48 + y * 40, W, 40);
      for (let x = 0; x < 5; x++) { const w = 30 + r() * 74; rr(c, 26 + x * 124, 62 + y * 40, w, 12, 5, y === scan ? p.tint : x ? '#c4c8c4' : '#4a4d50'); }
      fill(c, '#eceeea', 0, 48 + y * 40, W, 1.5);
    }
    for (let x = 0; x < 5; x++) rr(c, 26 + x * 124, 18, 62, 12, 5, '#ffffffcc');
  },
  paper(c, t, v, p) {
    fill(c, p.tint); const off = (t * 12 + v * 50) % 440;
    for (let k = -1; k < 2; k++) {
      const y0 = 24 + k * 440 - off + 220; fill(c, '#ffffff', 120, y0, 400, 420); const r = rng(v * 7 + k + 3 + Math.floor((t * 12 + v * 50) / 440));
      rr(c, 156, y0 + 34, 230, 18, 4, '#25272b');
      for (let i = 0; i < 15; i++) { const w = i % 5 === 4 ? 150 : 300 + r() * 28; const hot = i === 6 || i === 7; if (hot) fill(c, '#ffe37a', 152, y0 + 76 + i * 21, w + 8, 18); rr(c, 156, y0 + 81 + i * 21, w, 8, 3, hot ? '#4a4632' : '#b9bcb8'); }
    }
  },
  script(c, t, v) {
    fill(c, '#fbfaf6'); const L = [['PIER, BEFORE DAWN', 1], ['The sea is already awake.', 0], ['She counts the boats. One is missing.', 0], ['', 0], ['HER', 2], ['He said the tide would tell us.', 3], ['', 0], ['HIM', 2], ['Then listen.', 3], ['', 0], ['Rain. Then none.', 0], ['', 0]];
    const off = Math.floor(t * 0.5 + v * 3);
    for (let i = 0; i < 10; i++) { const [s, k] = L[(i + off) % L.length]; text(c, s, k === 2 ? 290 : k === 3 ? 170 : 70, 56 + i * 36, 21, i === 9 ? '#25272b' : '#4c4e50', MONO, k === 1 ? 700 : 400); }
  },
  molecule(c, t, v, p) {
    fill(c, v % 2 ? '#eef3f0' : '#0f2623'); const n = 46, pts = [];
    for (let i = 0; i < n; i++) { const a = i * 0.62 + v, y = (i / n - 0.5) * 2, r = 0.62 + 0.3 * Math.sin(i * 0.9 + v * 2), th = a + t * 0.4; const x = Math.cos(th) * r, z = Math.sin(th) * r; pts.push([W / 2 + (y * 230 + x * 60), H / 2 + x * 120 + Math.sin(i * 0.37 + v) * 36, z]); }
    line(c, pts, v % 2 ? '#b9ccc5' : '#2d5a52', 10);
    pts.map((q, i) => [...q, i]).sort((a, b) => a[2] - b[2]).forEach(([x, y, z, i]) => { const s = 15 + z * 8, col = ['#e9b949', '#e6e9e4', p.tint, '#d9543f'][i % 7 === 0 ? 0 : i % 5 === 0 ? 3 : i % 2 ? 1 : 2]; dot(c, x, y, s, col); dot(c, x - s * 0.3, y - s * 0.35, s * 0.26, 'rgba(255,255,255,.6)'); });
  },
  plate(c, t, v, p) {
    fill(c, '#e3e8e6'); rr(c, 40, 24, 560, 352, 22, '#f8faf9');
    for (let y = 0; y < 7; y++) for (let x = 0; x < 11; x++) { const k = Math.abs(noise(x * 0.6 + y * 0.9 + v * 3)), on = (x + y * 11) < (t * 6 + v * 20) % 90; dot(c, 82 + x * 47.5, 62 + y * 46, 18, '#e1e7e4'); if (on) { c.globalAlpha = 0.25 + k * 0.75; dot(c, 82 + x * 47.5, 62 + y * 46, 17, k > 0.62 ? '#d9543f' : p.tint); c.globalAlpha = 1; } }
  },
  game(c, t, v) {
    const S = [['#f7c98b', '#ee8f5a', '#c65a3a', '#7e2f33'], ['#1d2a4d', '#39406f', '#6b5278', '#2b2140'], ['#bfe3de', '#8cc4bb', '#d9a35b', '#8a5a34']][v % 3];
    fill(c, grad(c, [[0, S[0]], [1, S[1]]])); dot(c, 460, 130, 62, v % 3 === 1 ? '#f4ead0' : '#fff2cf');
    for (let L = 0; L < 3; L++) { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) { const X = x + t * (30 + L * 60) + L * 300; c.lineTo(x, 220 + L * 56 + noise(X * 0.007) * 60); } c.lineTo(W, H); c.fillStyle = [S[1], S[2], S[3]][L]; if (!L) c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1; }
    const X = 220 + t * 90 + 300, y = 276 + noise(X * 0.007) * 60 - 34 - Math.abs(Math.sin(t * 1.3)) * 60; line(c, [[180, y + 14], [214, y], [252, y + 12]], '#2a1c1e', 9); dot(c, 214, y - 16, 10, '#2a1c1e'); line(c, [[214, y - 10], [150, y - 18 + Math.sin(t * 6) * 6], [116, y - 8]], '#e8452c', 7);
  },
  sprites(c, t, v) {
    fill(c, '#2b2d31'); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { const X = 34 + x * 118, Y = 28 + y * 120; rr(c, X, Y, 100, 100, 10, (x + y * 5) === Math.floor(t * 6) % 15 ? '#e07a3f' : '#3a3d42'); const a = (x + y * 5) * 0.42; line(c, [[X + 22, Y + 62 + Math.sin(a) * 10], [X + 50, Y + 48], [X + 78, Y + 62 - Math.sin(a) * 10]], '#fff', 8); dot(c, X + 50, Y + 32, 9, '#fff'); }
  },
  film(c, t, v) {
    fill(c, '#000'); c.save(); c.beginPath(); c.rect(0, 44, W, 312); c.clip();
    const S = [['#26364d', '#8b7f86', '#e9b98a', '#1b2a3a'], ['#0d1a26', '#2b4a5c', '#8fa7a5', '#0a151d'], ['#d8d6cc', '#b9bdb8', '#8e989a', '#4b5a60']][v % 3];
    fill(c, grad(c, [[0, S[0]], [0.5, S[1]], [0.62, S[2]], [0.63, S[3]], [1, S[3]]])); dot(c, 200 + v * 40, 208, 34, '#ffe9c4');
    for (let i = 0; i < 26; i++) { const y = 254 + i * 4.6, w = 20 + i * 9; c.globalAlpha = 0.5 - i * 0.012; fill(c, S[2], 200 + v * 40 - w / 2 + noise(i * 1.3 + t * 1.5) * 26, y, w * (0.6 + 0.4 * Math.sin(i * 2 + t * 2)), 2.4); } c.globalAlpha = 1;
    fill(c, '#0a0f14', 400, 226, 240, 10); for (let i = 0; i < 6; i++) fill(c, '#0a0f14', 414 + i * 42, 232, 6, 70 + i * 8); fill(c, '#0a0f14', 470, 186, 10, 42); dot(c, 475, 180, 7, '#0a0f14');
    c.restore();
  },
  timeline(c, t, v, p) {
    fill(c, '#1d1f22'); fill(c, grad(c, [[0, '#5a6d80'], [0.6, '#d9ab84'], [0.61, '#26343f'], [1, '#131c24']], 0, 24, 0, 194), 170, 24, 300, 170); dot(c, 300, 118, 14, '#ffe6bd');
    for (let L = 0; L < 4; L++) { let x = 20; const r = rng(v * 13 + L); while (x < 620) { const w = 40 + r() * 120; rr(c, x, 222 + L * 42, Math.min(w, 620 - x), 34, 5, L === 0 ? p.tint : L === 1 ? '#7c93a6' : '#4d6b5c'); if (L > 1) for (let k = 4; k < Math.min(w, 620 - x) - 4; k += 5) fill(c, '#a9c9b6', x + k, 239 + L * 42 - 12 * Math.abs(noise(k * 0.3 + x)), 2.4, 24 * Math.abs(noise(k * 0.3 + x))); x += w + 5; } }
    const X = 40 + (t * 26 + v * 90) % 560; fill(c, '#ff5533', X, 208, 4, 192);
  },
  wave(c, t, v, p) {
    const L = v % 2 === 0; fill(c, L ? '#f6f3f1' : '#23181b'); const play = (t * 0.06 + v * 0.2) % 1;
    for (let i = 0; i < 90; i++) { const h = 16 + 150 * Math.abs(noise(i * 0.45 + v * 9)) * (0.4 + 0.6 * Math.abs(Math.sin(i * 0.05 + v))); rr(c, 26 + i * 6.6, 200 - h, 4, h * 2, 2, i / 90 < play ? p.tint : L ? '#cfc8c5' : '#5a4349'); }
    fill(c, L ? '#25272b' : '#fff', 26 + play * 594, 24, 3, 352);
  },
  mixer(c, t, v, p) {
    fill(c, '#2a2c30'); for (let i = 0; i < 9; i++) { const x = 34 + i * 66, l = 0.35 + 0.5 * Math.abs(noise(t * 2 + i * 2)); rr(c, x, 40, 40, 320, 8, '#1d1f22'); rr(c, x + 4, 356 - 312 * l, 10, 312 * l, 4, l > 0.72 ? '#e8452c' : '#7fbf95'); fill(c, '#0f1012', x + 25, 56, 4, 288); const y = 100 + 170 * (0.5 + 0.5 * noise(i * 3 + v + t * 0.1)); rr(c, x + 15, y, 25, 44, 5, '#d8d9d6'); fill(c, p.tint, x + 15, y + 20, 25, 4); }
  },
  cover(c, t, v, p) { fill(c, p.tint); for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(320, 200, 20 + i * 24, t * 0.2 * (i % 2 ? 1 : -1) + i, t * 0.2 * (i % 2 ? 1 : -1) + i + 4.4); c.strokeStyle = i % 3 ? '#f3d9c4' : '#23181b'; c.lineWidth = 11; c.lineCap = 'butt'; c.stroke(); } },
  map(c, t, v) {
    fill(c, v % 2 ? '#e9ebdf' : '#dfe6da'); c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const pts = []; for (let x = -10; x <= 650; x += 20) pts.push([x, i * 52 - 20 + noise(x * 0.008 + i * 0.4 + v) * 60]); line(c, pts, '#cfd7c6', 3); }
    const riv = []; for (let x = -20; x <= 660; x += 16) riv.push([x, 210 + noise(x * 0.007 + v * 2) * 110]); const w = 34 + 20 * Math.sin(t * 0.5 + v); line(c, riv, '#a9d0e6', w + 34); line(c, riv, '#2f7fb5', w);
    for (let i = 0; i < 6; i++) line(c, [[i * 130 + 20, -10], [i * 110 + 60, 410]], '#ffffff', 7); line(c, [[-10, 90], [650, 60]], '#ffffff', 9); line(c, [[-10, 330], [650, 350]], '#ffffff', 9);
    line(c, [[60, 330], [170, 336], [172, 80], [430, 70], [470, 20]], '#e8452c', 7); dot(c, 60, 330, 12, '#e8452c');
  },
  sky(c, t, v) {
    fill(c, '#070a16'); const r = rng(v * 31 + 9); const g = c.createRadialGradient(300 + v * 20, 200, 10, 300, 200, 330); g.addColorStop(0, '#5c5a8a88'); g.addColorStop(0.5, '#27305c55'); g.addColorStop(1, '#070a1600'); fill(c, g);
    for (let i = 0; i < 190; i++) { const s = r() ** 5 * 5 + 0.8; dot(c, r() * W, r() * H, s, ['#fff', '#ffe2bd', '#c6d8ff'][i % 3]); }
    const x = 120 + (t * 12 + v * 70) % 400, y = 260 - x * 0.24; c.strokeStyle = '#ffb14a'; c.lineWidth = 3; c.strokeRect(x - 26, y - 26, 52, 52); dot(c, x, y, 5, '#fff'); line(c, [[x - 110, y + 27], [x - 30, y + 7]], '#ffb14a88', 2);
  },
  plan(c, t, v) {
    const L = v % 2 === 0; fill(c, L ? '#23405c' : '#f7f7f3'); const k = L ? '#e4edf4' : '#2b2d30', s = L ? '#ffffff14' : '#0000000d'; for (let i = 0; i < 20; i++) { fill(c, s, i * 32, 0, 1.5, H); fill(c, s, 0, i * 32, W, 1.5); }
    line(c, [[90, 60], [550, 60], [550, 340], [330, 340], [330, 300], [90, 300]], k, 9, true); line(c, [[300, 60], [300, 170]], k, 6); line(c, [[300, 230], [300, 300]], k, 6); line(c, [[300, 200], [430, 200]], k, 6); line(c, [[490, 200], [550, 200]], k, 6);
    c.beginPath(); c.arc(300, 230, 60, -Math.PI / 2, 0); c.strokeStyle = k; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 9; i++) line(c, [[110 + i * 16, 240], [110 + i * 16, 290]], k, 2.5);
    const a = t * 0.3 + v; line(c, [[320, 200], [320 + Math.cos(a) * 400, 200 + Math.sin(a) * 400]], '#f0a63c', 4); dot(c, 320 + Math.cos(a) * 170, 200 + Math.sin(a) * 170, 14, '#f0a63c');
  },
  house(c, t, v) {
    fill(c, grad(c, [[0, '#9db7c4'], [0.7, '#e8dcc4']])); for (let L = 0; L < 2; L++) for (let i = 0; i < 16; i++) { const x = i * 44 + (L ? 10 : -14), h = 150 + 80 * Math.abs(noise(i * 2.1 + L)); c.beginPath(); c.moveTo(x, 290 - h); c.lineTo(x + 30, 310); c.lineTo(x - 30, 310); c.closePath(); c.fillStyle = L ? '#2f4a3c' : '#6d8a7b'; c.fill(); }
    fill(c, '#7d8a5c', 0, 300, W, 100); c.beginPath(); c.moveTo(180, 200); c.lineTo(330, 130); c.lineTo(480, 200); c.lineTo(480, 320); c.lineTo(180, 320); c.closePath(); c.fillStyle = '#3a2f29'; c.fill(); const on = 0.7 + 0.3 * Math.sin(t * 0.6); c.globalAlpha = on; fill(c, '#ffd27a', 212, 224, 110, 96); fill(c, '#ffd27a', 350, 224, 90, 50); c.globalAlpha = 1; fill(c, '#3a2f29', 264, 224, 5, 96);
  },
  fields(c, t, v) {
    fill(c, '#a9a14c'); const r = rng(v * 17 + 2); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const col = ['#c9b04a', '#8f9d4d', '#dcc262', '#6f8a49', '#b7893a'][Math.floor(r() * 5)]; fill(c, col, x * 108 + 3, y * 102 + 3, 103, 97); for (let i = 0; i < 9; i++) fill(c, '#00000014', x * 108 + 6 + (y % 2 ? 0 : i * 11.4), y * 102 + 6 + (y % 2 ? i * 10.6 : 0), y % 2 ? 97 : 3, y % 2 ? 3 : 91); }
    const X = (t * 40 + v * 99) % 760 - 60; c.globalAlpha = 0.18; for (let i = 0; i < 5; i++) dot(c, X + i * 34, 160 + noise(i) * 40, 56, '#1c2416'); c.globalAlpha = 1; const D = (t * 60) % 700; line(c, [[D - 14, 90], [D + 14, 118]], '#fff', 6); line(c, [[D + 14, 90], [D - 14, 118]], '#fff', 6);
  },
  shop(c, t, v, p) {
    const bg = ['#f3d9cf', '#d5e2dc', '#f2e2b8'][v % 3]; fill(c, '#fff'); fill(c, bg, 0, 46, 380, 354); rr(c, 24, 17, 74, 13, 5, '#25272b'); for (let i = 0; i < 3; i++) rr(c, 440 + i * 62, 19, 44, 9, 4, '#b9bcb8');
    const x = 190; c.beginPath(); c.moveTo(x - 46, 130); c.lineTo(x + 46, 130); c.lineTo(x + 88, 230); c.lineTo(x - 88, 230); c.closePath(); c.fillStyle = p.tint; c.fill(); c.globalAlpha = 0.35 + 0.2 * Math.sin(t); fill(c, '#fff3c9', x - 80, 230, 160, 14); c.globalAlpha = 1; fill(c, '#2c2c2e', x - 4, 230, 8, 110); rr(c, x - 52, 338, 104, 14, 7, '#2c2c2e');
    rr(c, 412, 90, 170, 20, 5, '#25272b'); rr(c, 412, 124, 110, 20, 5, '#25272b'); for (let i = 0; i < 4; i++) rr(c, 412, 172 + i * 22, 190 - (i === 3 ? 80 : i * 8), 8, 3, '#c4c8c4'); [p.tint, '#4d6b5c', '#e3b04b'].forEach((k, i) => dot(c, 426 + i * 38, 290, 13, k)); rr(c, 412, 330, 190, 44, 22, '#25272b'); rr(c, 470, 347, 74, 11, 5, '#fff');
  },
  chat(c, t, v, p) {
    fill(c, '#f4f4f1'); const r = rng(v * 3 + 1), off = (t * 16) % 78; for (let i = 0; i < 7; i++) { const k = i + Math.floor((t * 16) / 78), me = k % 2; const w = 180 + ((k * 73) % 160), y = 10 + i * 78 - off; rr(c, me ? W - w - 34 : 34, y, w, 60, 20, me ? p.tint : '#fff'); rr(c, (me ? W - w - 34 : 34) + 22, y + 18, w - 60, 8, 4, me ? '#ffffffcc' : '#b9bcb8'); rr(c, (me ? W - w - 34 : 34) + 22, y + 34, w - 100, 8, 4, me ? '#ffffffcc' : '#b9bcb8'); }
  },
  tree(c, t, v) {
    fill(c, '#f5f4ef'); const go = (x, y, d, w) => { if (d > 3) return; const n = d ? 2 : 3; for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * w, Y = y + 92; line(c, [[x, y], [x, y + 46], [X, y + 46], [X, Y]], '#b9bcb8', 3); go(X, Y, d + 1, w / 2.3); } const hot = (Math.floor(t * 1.5) % 4) === d; rr(c, x - 24 + d * 4, y - 14, 48 - d * 8, 28, 7, hot ? '#d98a4b' : ['#2f3136', '#56606a', '#8a949c', '#b9c0c4'][d]); }; go(320, 46, 0, 196);
  },
  book(c, t, v) {
    fill(c, '#c9b9a0'); rr(c, 60, 34, 520, 332, 8, '#fffdf7'); fill(c, '#0000001a', 312, 34, 16, 332); const r = rng(v + 4); dot(c, 190, 150, 74, '#eee7d6'); dot(c, 190, 150, 58, '#f0c33c'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.1; line(c, [[190, 150], [190 + Math.cos(a) * 50, 150 + Math.sin(a) * 50]], '#fff6d6', 4); } dot(c, 190, 150, 7, '#fff6d6');
    for (let i = 0; i < 5; i++) rr(c, 100, 256 + i * 18, 170 - r() * 40, 7, 3, '#c5bfb0'); rr(c, 356, 74, 130, 18, 4, '#3b352c'); for (let i = 0; i < 12; i++) rr(c, 356, 116 + i * 19, 180 - r() * 50, 7, 3, '#c5bfb0');
  },
  photo(c, t, v) {
    fill(c, ['#3f6f8a', '#dcd6cb', '#234238'][v % 3]); const g = ['#e9b92f', '#e58a2b', '#e3c84a'][v % 3]; dot(c, 330, 380, 260, '#00000022'); dot(c, 320, 330, 190, '#f7f4ee'); dot(c, 320, 330, 160, '#e9e4da'); [[250, 250, 62], [360, 230, 70], [312, 312, 66], [420, 306, 56], [214, 336, 54]].forEach(([x, y, r]) => { dot(c, x + 8, y + 12, r, '#00000022'); dot(c, x, y, r, g); dot(c, x - r * 0.3, y - r * 0.35, r * 0.3, '#ffffff55'); }); line(c, [[360, 166], [384, 120]], '#4d6b3a', 9);
  },
};

export function drawScreen(ctx, w, h, project, variant, t) {
  ctx.save(); ctx.setTransform(w / W, 0, 0, h / H, 0, 0); ctx.globalAlpha = 1;
  (paint[project.screens[variant]] || paint.code)(ctx, t, variant + project.id, project);
  ctx.restore();
}
