// Land from above: the flood, the buses, the wheat.
import { F, H, TAU, W, channels, clamp, fade, fbm, lerp, mix, noise, pixels, rng, smooth, wave } from './pen.js';

const riverY = (u, s) => 0.52 + 0.17 * Math.sin(u * 4.2 + s) + 0.06 * Math.sin(u * 10.4 + s * 2);
const height = (u, v, s) => fbm(u * 4.4 + s * 3, v * 2.9 + s, 4) * 0.75 + smooth(0, 0.5, Math.abs(v - riverY(u, s))) * 0.75;
const known = new Map();
function heights(s, n, m) {
  if (!known.has(s))
    known.set(
      s,
      Float32Array.from({ length: n * m }, (_, o) => height((o % n) / n, Math.floor(o / n) / m, s)),
    );
  return known.get(s);
}
function relief(s, level) {
  const land = ['#c3d0a2', '#e7dfba', '#d9c39a', '#f6f1e4'].map(channels),
    wet = [channels('#8cc3dc'), channels('#1f6796')];
  // heights first, so that light can be had from the neighbours
  const N = 360,
    M = 225,
    hs = heights(s, N, M);
  return pixels(`relief ${s} ${level}`, N, M, (u, v) => {
    const o = Math.round(v * M) * N + Math.round(u * N),
      h = hs[o],
      sh = clamp(1 + ((hs[o + 1] ?? h) - h + ((hs[o + N] ?? h) - h) * 0.6) * -14, 0.8, 1.12);
    if (h < level) return wet[0].map((x, i) => lerp(x, wet[1][i], clamp((level - h) * 4.5)));
    const k = clamp((h - 0.35) * 3.6, 0, 2.999),
      i = Math.floor(k);
    return land[i].map((x, j) => Math.min(255, lerp(x, land[i + 1][j], k - i) * sh));
  });
}
const streets = (s) => {
  const r = rng(s * 91 + 7),
    L = [];
  for (let i = 0; i < 9; i++)
    L.push([
      i % 3 === 0 ? 12 : 6,
      [
        [-40, 70 + i * 116 + r() * 30],
        [500, 60 + i * 112 + r() * 40],
        [1100, 80 + i * 114 + r() * 40],
        [1660, 40 + i * 118 + r() * 50],
      ],
    ]);
  for (let i = 0; i < 13; i++)
    L.push([
      i % 4 === 1 ? 12 : 6,
      [
        [40 + i * 130 + r() * 40, -30],
        [60 + i * 122 + r() * 40, 480],
        [20 + i * 130 + r() * 50, 1040],
      ],
    ]);
  return L;
};
const pin = (p, x, y, col, s = 1) => {
  p.oval('rgba(0,0,0,.25)', x + 6, y + 3, 16 * s, 7 * s);
  p.shape(
    col,
    [
      [x, y],
      [x - 25 * s, y - 40 * s],
      [x - 22 * s, y - 72 * s],
      [x, y - 86 * s],
      [x + 22 * s, y - 72 * s],
      [x + 25 * s, y - 40 * s],
    ],
    true,
  );
  p.dot('#fff', x, y - 54 * s, 10 * s);
};
const reliefOf = (s, level) => relief(s, Math.round(level * 50) / 50);
export const maps = {
  // how far the water comes
  flood(p, d) {
    const s = (p.seed % 7) * 1.7,
      level = d.level ?? 0.42 + 0.07 * ((p.seed >> 5) % 3);
    p.c.imageSmoothingQuality = 'high';
    p.c.drawImage(reliefOf(s, level), 0, 0, W, H);
    const wet = (x, y) => height(x / W, y / H, s) < level + 0.01;
    if (!p.tiny) {
      const r = rng(p.seed);
      // houses stand along the streets, thicker towards the middle of town
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 46; i++)
          for (const side of [-34, 14]) {
            const x = i * 35 + r() * 5,
              y = 70 + j * 116 + side + r() * 5 + (i % 9) * 1.4,
              w = 15 + r() * 14,
              h = 14 + r() * 8;
            if (noise(i * 0.11 + s, j * 0.6) + r() * 0.45 < 0.68 || height(x / W, y / H, s) < level - 0.2) continue;
            p.fill('rgba(60,50,40,.25)', x + 3, y + 4, w, h);
            p.fill(wet(x, y) ? '#d8583c' : '#8f8378', x, y, w, h);
          }
    }
    streets(p.seed % 9).forEach(([w, pts]) => p.line('rgba(255,253,246,.8)', pts, w, true));
    const way = [
      [210, 890],
      [330, 700],
      [300, 420],
      [520, 220],
      [860, 150],
      [1180, 190],
    ];
    p.line('#ffffff', way, 24, true);
    p.line('#d6402a', way, 13, true);
    p.dot('#fff', 210, 890, 21);
    p.dot('#d6402a', 210, 890, 12);
    pin(p, 1180, 190, '#1d2b30', 1.1);
    p.box('#fffdf6', 60, 50, 640, 150, 14);
    p.text(d.say || d.title, 92, 116, 42, '#1d2b30', { w: 650, max: 580 });
    p.text(d.sub || `Water at ${(3 + level * 4).toFixed(1)} m, 312 homes wet`, 92, 164, 28, '#5f6e72', { max: 580 });
    const k = 0.5 + 0.35 * Math.sin((p.seed % 60) / 9);
    p.box('#fffdf6', 1040, 890, 500, 66, 33);
    p.box('#cddde2', 1080, 918, 420, 10, 5);
    p.box('#2f7fb5', 1080, 918, 420 * k, 10, 5);
    p.dot('#1f6796', 1080 + 420 * k, 923, 17);
  },
  // rain on its way
  rain(p, d) {
    const s = p.seed % 40;
    p.fill('#e9ebe4');
    p.shape(
      '#f8f8f3',
      [
        [0, 0],
        [1040, 0],
        [1130, 200],
        [1010, 420],
        [1190, 640],
        [1070, 1000],
        [0, 1000],
      ],
      true,
    );
    p.fill('#cfdde0', 1230, 0, 370, H);
    p.shape(
      '#cfdde0',
      [
        [1040, 0],
        [1130, 200],
        [1010, 420],
        [1190, 640],
        [1070, 1000],
        [1600, 1000],
        [1600, 0],
      ],
      true,
    );
    const n = p.tiny ? 32 : 64,
      q = W / n;
    for (let j = 0; j * q < H; j++)
      for (let i = 0; i < n; i++) {
        const v = fbm(i * (7 / n) + s - p.t * 0.05, j * (7 / n) + s * 2, 4) + 0.2 * Math.exp(-(((i / n - 0.42) / 0.2) ** 2));
        if (v < 0.52) continue;
        const k = clamp((v - 0.52) * 4.4, 0, 0.99);
        p.alpha(0.85, () => p.fill(['#a9cfe2', '#5fa3c8', '#2b6ea3', '#e9b23c', '#df5a35'][Math.floor(k * 5)], i * q, j * q, q - 2, q - 2));
      }
    for (const [name, x, y] of [
      ['Upper weir', 420, 240],
      ['Mill Bridge', 700, 560],
      ['Lowgate', 940, 800],
    ]) {
      p.dot('#fff', x, y, 13);
      p.dot('#1d2b30', x, y, 8);
      p.text(name, x + 22, y + 10, 31, '#1d2b30', { w: 650 });
    }
    p.box('#1d2b30', 60, 50, 620, 126, 14);
    p.text(d.say || 'Heaviest at 03:40', 92, 108, 44, '#fff', { w: 650, max: 560 });
    p.text(d.sub || '46 mm in two hours, then it moves out to sea', 92, 150, 26, '#a9bcc2', { max: 560 });
  },
  // the network as a diagram
  network(p, d) {
    const dark = p.seed % 2;
    p.fill(dark ? '#14243a' : '#f7f6f1');
    const ink = dark ? '#eef1f4' : '#1a2b45',
      L = [
        [
          '#e8452c',
          [
            [90, 320],
            [420, 320],
            [640, 540],
            [1080, 540],
            [1280, 340],
            [1520, 340],
          ],
        ],
        [
          '#f0ac2b',
          [
            [240, 900],
            [240, 640],
            [420, 460],
            [820, 460],
            [1000, 280],
            [1000, 90],
          ],
        ],
        [
          '#2f8fc4',
          [
            [90, 760],
            [560, 760],
            [780, 540],
            [780, 150],
            [860, 70],
          ],
        ],
        [
          '#3f9a68',
          [
            [1500, 860],
            [1200, 860],
            [900, 560],
            [900, 300],
            [660, 100],
          ],
        ],
        [
          '#b0568f',
          [
            [400, 930],
            [700, 930],
            [1080, 640],
            [1400, 640],
            [1530, 520],
          ],
        ],
      ];
    const names = 'Harbour,Mill Lane,Fairground,Old Baths,Linden Sq,Hospital,Eastgate,Orchard,Glassworks,North Pier,Market,Quarry'.split(',');
    L.forEach(([col, pts], i) => {
      const quiet = d.only != null && d.only !== i;
      p.alpha(quiet ? 0.18 : 1, () => p.line(col, pts, 24));
    });
    L.forEach(([col, pts], i) => {
      if (d.only != null && d.only !== i) return;
      pts.slice(1, -1).forEach(([x, y], j) => {
        p.dot(ink, x, y, 19);
        p.dot(dark ? '#14243a' : '#fff', x, y, 11);
        if ((i + j) % 2 === 0) p.text(names[(i * 3 + j + p.seed) % 12], x + 28, y - 24, 28, ink, { w: 550 });
      });
      const [x, y] = pts[0];
      p.box(col, x - 34, y - 27, 68, 54, 12);
      p.text([4, 9, 12, 17, 31][i], x, y + 13, 36, '#fff', { a: 'center', w: 700 });
    });
    // the buses themselves
    L.forEach(([, pts], i) => {
      for (let b = 0; b < 3; b++) {
        const u = ((p.t * 0.02 * (1 + (i % 2)) + b / 3 + i * 0.13) % 1) * (pts.length - 1),
          j = Math.floor(u),
          k = u - j,
          x = lerp(pts[j][0], pts[j + 1][0], k),
          y = lerp(pts[j][1], pts[j + 1][1], k),
          a = Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]);
        if (d.only == null || d.only === i) p.at(x, y, 1, a, () => p.box(dark ? '#fff' : ink, -21, -9, 42, 18, 6));
      }
    });
    if (d.say) {
      const w = Math.max(p.wide(d.say, 38, { w: 650 }), d.sub ? p.wide(d.sub, 27) : 0) + 68;
      p.box(dark ? '#eef1f4' : '#1a2b45', 1540 - w, 700 + 180, w, d.sub ? 100 : 74, 14);
      p.text(d.say, 1574 - w, 928, 38, dark ? '#14243a' : '#fff', { w: 650 });
      if (d.sub) p.text(d.sub, 1574 - w, 962, 27, dark ? '#5a6a80' : '#a9b7cb');
    }
  },
  // when the next ones go
  times(p, d) {
    p.fill('#14171c');
    p.box('#1c2027', 60, 60, 1480, 880, 18);
    p.text(d.stop || 'Fairground', 110, 160, 70, '#f7f4ea', { w: 650 });
    p.text(`${10 + (p.seed % 12)}:${String(10 + Math.floor(p.t % 49)).padStart(2, '0')}`, 1490, 160, 70, '#f2b53a', { a: 'right', w: 600 });
    const T = ['North Pier', 'Hospital', 'Quarry', 'Old Baths', 'Eastgate', 'Harbour'],
      C = ['#e8452c', '#f0ac2b', '#2f8fc4', '#3f9a68', '#b0568f'];
    for (let i = 0; i < 6; i++) {
      const y = 220 + i * 116,
        late = i === (p.seed % 5) + 1,
        n = [4, 9, 12, 17, 31][(i + p.seed) % 5];
      p.fill('#2a2f38', 110, y, 1380, 2);
      p.box(C[(i + p.seed) % 5], 110, y + 24, 100, 68, 12);
      p.text(n, 160, y + 74, 46, '#fff', { a: 'center', w: 700 });
      p.text(T[(i * 5 + p.seed) % 6], 250, y + 74, 48, '#f7f4ea', { w: 500 });
      if (late) p.text(d.why || 'waits for the ferry', 960, y + 72, 32, '#e8866c', { a: 'right' });
      p.text(i ? `${i * 4 + (p.seed % 3)} min` : 'now', 1490, y + 74, 48, i ? (late ? '#e8866c' : '#f7f4ea') : '#f2b53a', { a: 'right', w: 600 });
    }
  },
  // fields from a drone, each with its number
  fields(p, d) {
    const s = p.seed % 40,
      C = ['#d9b84e', '#93a14f', '#e6cf73', '#6f8c4b', '#b98c3f', '#7d9a55'];
    p.fill('#8a8248');
    const c = p.c;
    p.at(800, 500, 1.22, -0.22 + (s % 5) * 0.08, () => {
      let x = -800;
      const r = rng(p.seed);
      for (let i = 0; i < 6; i++) {
        const w = 190 + r() * 130;
        let y = -560;
        for (let j = 0; j < 5; j++) {
          const h = 160 + r() * 170,
            col = C[(r() * 6) | 0],
            up = r() > 0.5;
          p.fill(col, x + 5, y + 5, w - 10, h - 10);
          c.save();
          c.beginPath();
          c.rect(x + 5, y + 5, w - 10, h - 10);
          c.clip();
          for (let k = 0; k < (p.tiny ? 6 : 26); k++)
            p.alpha(0.09, () =>
              up ? p.fill('#2c2a10', x + (k * w) / (p.tiny ? 6 : 26), y, 4, h) : p.fill('#2c2a10', x, y + (k * h) / (p.tiny ? 6 : 26), w, 4),
            );
          if (!p.tiny)
            for (let k = 0; k < 5; k++)
              p.alpha(0.1, () => p.oval(k % 2 ? '#fff6c8' : '#2b3a14', x + r() * w, y + r() * h, 60 * r() + 20, 34 * r() + 12, 0.5));
          c.restore();
          y += h;
        }
        x += w;
      }
      p.line(
        '#cfc39a',
        [
          [-900, 70],
          [-300, 40],
          [200, 90],
          [900, 30],
        ],
        14,
        true,
      );
      for (let i = 0; i < 22; i++) p.dot(i % 2 ? '#3f5a2e' : '#4d6b36', -600 + i * 56 + wave(i) * 14, 96 + wave(i * 2) * 14, 17 + (i % 3) * 5);
    });
    p.alpha(0.2, () => {
      for (let i = 0; i < 6; i++) p.oval('#141a08', ((p.t * 22 + i * 90 + s * 40) % 2200) - 300, 300 + wave(i) * 80, 150, 80);
    });
    const X = 560 + (p.seed % 500),
      Y = 330 + (p.seed % 300);
    p.c.setLineDash([18, 12]);
    p.edge('#ffffff', X - 130, Y - 100, 260, 200, 6, 5);
    p.c.setLineDash([]);
    p.box('#fffdf3', X + 150, Y - 74, Math.max(330, p.wide(d.say || 'Ready in 9 days', 36, { w: 650 }) + 52), 118, 12);
    p.text(d.say || 'Ready in 9 days', X + 176, Y - 24, 36, '#2b2a18', { w: 650 });
    p.text(d.num || '7.4 t a hectare', X + 176, Y + 18, 28, '#7a7758');
  },
  // steps on a street map: who is close enough
  reach(p, d) {
    p.fill('#e6e8e2');
    streets(p.seed % 9).forEach(([w, pts]) => p.line('#ffffff', pts, w * 2.2, true));
    p.line(
      '#b4d3df',
      [
        [-40, 760],
        [400, 700],
        [800, 820],
        [1240, 740],
        [1660, 830],
      ],
      74,
      true,
    );
    for (const [x, y, w, h] of [
      [280, 160, 210, 150],
      [1110, 330, 260, 190],
      [640, 890, 260, 110],
    ])
      p.box('#c7d9b6', x, y, w, h, 18);
    const cx = 760,
      cy = 470;
    [400, 270, 140].forEach((R, i) => {
      const pts = [];
      for (let j = 0; j < 22; j++) {
        const a = (j / 22) * TAU,
          q = R * (0.72 + 0.5 * noise(j * 0.7 + (p.seed % 50), i));
        pts.push([cx + Math.cos(a) * q * 1.3, cy + Math.sin(a) * q]);
      }
      p.alpha(0.34, () => p.shape(d.tint, [...pts, pts[0]], true));
      p.line(mix(d.tint, '#000000', 0.15), [...pts, pts[0]], 4, true);
      if (!d.bare) p.text(`${15 - i * 5} min`, cx + R * 0.82, cy - R * 0.42, 28, '#1d2b30', { w: 650 });
    });
    if (d.bare) return;
    pin(p, cx, cy + 10, '#1d2b30', 1.1);
    p.box('#fffdf6', 60, 50, Math.max(420, p.wide(d.say || d.title, 42, { w: 650 }) + 64), 140, 14);
    p.text(d.say || d.title, 92, 112, 42, '#1d2b30', { w: 650 });
    p.text(d.sub || 'Walking, with a pushchair', 92, 158, 28, '#5f6e72');
  },
};
