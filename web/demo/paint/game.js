// Dune Runner: someone small with a long red scarf, running down dunes to be able to fly.
import { F, H, W, clamp, fade, fbm, lerp, mix, noise, pixels, rng, smooth, wave } from './pen.js';

// sky top, sky low, sun, far, mid, near light, near dark, ink
const DAY = {
  dusk: ['#d9694f', '#fbd08c', '#fff0c4', '#c9705a', '#a84a45', '#f0a25e', '#8c3440', '#2b1720'],
  dawn: ['#7fb2b4', '#fbe3bf', '#fffbe6', '#c9a88e', '#b98668', '#f3cf98', '#9a5f4c', '#33221f'],
  night: ['#111a3a', '#4b4d80', '#f3ecd2', '#2f3463', '#232650', '#5a5a94', '#14163a', '#080a1e'],
  noon: ['#4fa3b8', '#d8ecd9', '#ffffff', '#d9b27a', '#d0975a', '#f6d38f', '#b56a3c', '#3a2018'],
  storm: ['#5b4138', '#d29a5e', '#f8dca4', '#a5714a', '#855336', '#c98f55', '#5a3328', '#20120f'],
};
export const land = (x, k = 0) => 0.34 * Math.sin(x * 0.9 + k) + 0.2 * Math.sin(x * 2.03 + 1 + k * 2) + 0.05 * Math.sin(x * 4.7 + 0.4);
function runner(p, x, y, a, s, ink, scarf = '#f03e2a', wing = 1) {
  p.at(x, y, s, a, () => {
    const pts = [];
    for (let i = 0; i < 9; i++) pts.push([-6 - i * 17, -30 - i * 1.5 + Math.sin(i * 0.8 - p.t * 8) * i * 1.7]);
    p.line(scarf, pts, 9, true);
    // arms out, a cloak stretched from wrist to heel
    p.shape(
      ink,
      [
        [-66 * wing, 6 - 14 * wing],
        [-30, -12],
        [0, -24],
        [30, -14],
        [70 * wing, 0 - 10 * wing],
        [34, 4],
        [12, 12],
        [2, 34],
        [-6, 14],
        [-34, 6],
      ],
      false,
    );
    p.line(
      ink,
      [
        [-2, 10],
        [-9, 34],
      ],
      6,
    );
    p.line(
      ink,
      [
        [4, 10],
        [9, 32],
      ],
      6,
    );
    p.shape(
      ink,
      [
        [-9, -24],
        [-12, -40],
        [-2, -53],
        [10, -48],
        [17, -36],
        [9, -26],
      ],
      true,
    );
    p.dot('#fff2d6', 9, -38, 2.6);
  });
}
export function world(p, day, X, o = {}) {
  const S = DAY[day] || DAY.dusk,
    sx = o.sun ?? 1130;
  p.fill(p.down([S[0], S[1]], 0, 720));
  if (day === 'night' && !p.tiny) {
    const r = rng(77);
    for (let i = 0; i < 90; i++) p.alpha(0.3 + r() * 0.7, () => p.dot('#fff', r() * W, r() * 560, 0.8 + r() * r() * 3));
  }
  p.glow(S[2], sx, 300, 520, 0.65);
  p.dot(S[2], sx, 300, day === 'night' ? 74 : 108);
  if (day === 'night') p.dot(mix(S[0], S[1], 0.4), sx + 34, 284, 66);
  const far = (y, amp, f, k, col) => {
    const pts = [[0, H]];
    for (let x = 0; x <= W; x += p.tiny ? 80 : 32) pts.push([x, y - amp * fbm((x + X * k) * f, 2.5 + f * 99, 3) * 2]);
    p.shape(col, [...pts, [W, H]]);
  };
  far(690, 150, 0.0034, 40, p.down([S[3], mix(S[3], S[1], 0.55)], 420, 720));
  if (o.ruins !== false) {
    // one old arch, worn by the wind
    const c = mix(S[3], S[4], 0.6),
      bow = (x, w, top, from, to, n = 14) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = Math.PI * (1 - lerp(from, to, i / n));
          return [x + Math.cos(a) * w, 620 - Math.sin(a) * top];
        });
    for (const q of [0, 1900]) {
      const x = 700 - ((X * 60) % 1900) + q;
      p.shape(c, [[x - 236, 660], ...bow(x, 214, 262, 0.04, 1), [x + 232, 660], [x + 128, 660], ...bow(x - 6, 132, 176, 1, 0), [x - 142, 660]]);
    }
  }
  far(760, 130, 0.0022, 110, p.down([S[4], mix(S[4], S[1], 0.3)], 560, 820));
  const u = (x) => x / 640 + X,
    g = (x) => 640 - land(u(x), o.shape || 0) * 240 + (o.cam || 0),
    top = [];
  for (let x = -10; x <= W + 20; x += p.tiny ? 40 : 14) top.push([x, g(x)]);
  p.shape(p.down([S[5], mix(S[5], S[6], 0.5), S[6]], 430, 1000), [[-10, H + 300], ...top, [W + 20, H + 300]]);
  // the shaded side of each dune
  const c = p.c;
  c.save();
  p.trace([[-10, H + 300], ...top, [W + 20, H + 300]], true);
  c.clip();
  for (let x = -20; x < W; x += 24) {
    const s = g(x + 12) - g(x);
    if (s > 0) p.alpha(clamp(s / 13) * 0.62, () => p.fill(S[6], x, g(x) - 12, 25, H));
  }
  if (!p.tiny)
    for (let i = 1; i < 15; i++)
      p.alpha(0.13, () =>
        p.line(
          i % 2 ? S[6] : S[2],
          top.filter((_, j) => j % 3 === 0).map(([x, y]) => [x, y + i * 27 + Math.sin(x * 0.02 + i * 2) * 7]),
          3,
          true,
        ),
      );
  c.restore();
  p.font = '';
  p.line(mix(S[5], S[2], 0.6), top, 5);
  return { g, S };
}
const start = (p) => p.t * 0.55 + (p.seed % 1000) / 7;
function play(p, d) {
  const day = d.day || ['dusk', 'dawn', 'night', 'noon', 'storm'][p.seed % 5],
    X = start(p),
    fly = d.fly ?? 90 + 130 * Math.abs(Math.sin(p.t * 0.7 + p.seed)),
    { g, S } = world(p, day, X, d),
    x = 560,
    y = g(x) - 42 - fly,
    slope = Math.atan2(g(x + 30) - g(x - 30), 60) * 0.6;
  if (!p.tiny)
    for (let i = 0; i < 9; i++) p.alpha(0.5 - i * 0.05, () => p.dot(S[2], x - 60 - i * 44, y + 20 + wave(i * 2 + p.t * 3) * 14 + i * 4, 5 - i * 0.4));
  runner(p, x, y, fly > 30 ? -0.12 + slope * 0.4 : slope, 1.5, S[7]);
  if (day === 'storm' && !p.tiny)
    for (let i = 0; i < 60; i++)
      p.alpha(0.18, () =>
        p.line(
          S[2],
          [
            [((i * 211 + p.t * 900) % 1900) - 150, (i * 97) % H],
            [((i * 211 + p.t * 900) % 1900) - 40, ((i * 97) % H) - 12],
          ],
          3,
        ),
      );
  // things to catch
  for (let i = 0; i < 4; i++) {
    const q = 860 + i * 74,
      Y = g(q) - 190 - Math.sin(i * 0.9 + 0.5) * 46;
    p.glow('#ffd76a', q, Y, 40, 0.6);
    p.at(q, Y, 1, 0.78, () => p.fill('#fff1b8', -9, -9, 18, 18));
  }
  return S;
}
export const game = {
  frame(p, d) {
    const S = play(p, d),
      n = d.score || 1200 + (p.seed % 9000);
    p.text(n.toLocaleString('en'), 70, 118, 84, '#fff', { w: 700 });
    p.text(d.where || 'Third dune', 70, 164, 32, fade('#ffffff', 0.85), { w: 500 });
    p.box(fade('#ffffff', 0.35), 1290, 82, 240, 16, 8);
    p.box('#fff', 1290, 82, 240 * (0.35 + 0.5 * noise(p.t * 0.3, p.seed % 9)), 16, 8);
    p.text('wind', 1530, 142, 28, '#fff', { a: 'right', w: 500 });
    if (d.say) {
      p.box(fade(S[7], 0.82), 800 - p.wide(d.say, 40, { w: 600 }) / 2 - 36, 852, p.wide(d.say, 40, { w: 600 }) + 72, 82, 41);
      p.text(d.say, 800, 907, 40, '#fff', { a: 'center', w: 600 });
    }
  },
  // the level, laid out with handles
  level(p, d) {
    const day = d.day || ['dusk', 'dawn', 'night', 'noon'][p.seed % 4];
    p.inset(0, 72, 1290, 806, 0, () => world(p, day, (p.seed % 50) / 3, { ruins: true }));
    p.fill('#22242a', 0, 0, W, 72);
    p.text(d.title || 'Level 4', 34, 47, 28, '#f1eee6', { w: 600 });
    ['Land', 'Wind', 'Light', 'Things'].forEach((s, i) => p.text(s, 620 + i * 120, 47, 25, i === p.seed % 4 ? '#f7b267' : '#8d9099', { w: 500 }));
    p.box('#e8623c', 1440, 16, 126, 42, 8);
    p.text('Play', 1503, 46, 25, '#fff', { a: 'center', w: 600 });
    const pts = [];
    for (let i = 0; i < 7; i++) pts.push([90 + i * 185, 560 - land(i * 0.62 + (p.seed % 50) / 3) * 190 - 60 * noise(i, p.seed % 7)]);
    p.line('#fff', pts, 5, true);
    pts.forEach(([x, y], i) => {
      if (i === 3) {
        p.line(
          '#fff',
          [
            [x - 90, y + 26],
            [x + 90, y - 26],
          ],
          3,
        );
        p.dot('#f7b267', x - 90, y + 26, 10);
        p.dot('#f7b267', x + 90, y - 26, 10);
      }
      p.fill('#22242a', x - 13, y - 13, 26, 26);
      p.fill(i === 3 ? '#f7b267' : '#fff', x - 9, y - 9, 18, 18);
    });
    p.fill('#22242a', 1290, 72, 310, 928);
    ['Slope', 'Wind', 'Gap', 'Sand', 'Light'].forEach((s, i) => {
      const v = noise(p.seed % 91, i * 3),
        y = 140 + i * 104;
      p.text(s, 1322, y, 25, '#c9cbd2');
      p.text((v * 2).toFixed(2), 1566, y, 25, '#f1eee6', { a: 'right', f: F.mono });
      p.box('#3a3d46', 1322, y + 24, 244, 8, 4);
      p.box('#f7b267', 1322, y + 24, 244 * v, 8, 4);
      p.dot('#fff', 1322 + 244 * v, y + 28, 13);
    });
    p.fill('#1a1c21', 0, 878, W, 122);
    for (let i = 0; i < 9; i++)
      p.inset(34 + i * 139, 896, 126, 86, 6, () =>
        world(Object.assign(Object.create(p), { tiny: true }), ['dusk', 'dawn', 'night', 'noon'][(i + p.seed) % 4], i * 2.3 + (p.seed % 9)),
      );
    p.edge('#f7b267', 34 + 139 * 3, 896, 126, 86, 6, 5);
  },
  sprites(p, d) {
    p.fill('#2a2d36');
    const n = 6,
      on = Math.floor(p.t * 10) % 18;
    if (!p.tiny) for (let y = 0; y < 21; y++) for (let x = y % 2; x < 24; x += 2) p.fill('#30333d', x * 48, y * 48, 48, 48);
    for (let i = 0; i < 18; i++) {
      const x = 40 + (i % n) * 180,
        y = 110 + Math.floor(i / n) * 270,
        a = (i / 18) * 6.28;
      p.edge(i === on ? '#f7b267' : '#474b57', x, y, 168, 240, 6, i === on ? 5 : 2);
      runner(
        Object.assign(Object.create(p), { t: i * 0.09 }),
        x + 100,
        y + 130 + Math.sin(a) * 14,
        Math.sin(a) * 0.4,
        0.92,
        '#f6efe2',
        '#f0563a',
        0.7 + 0.5 * Math.cos(a),
      );
      p.text(i + 1, x + 14, y + 30, 20, '#7d8290');
    }
    p.text(d.title || 'Glide, 18 frames', 40, 70, 34, '#f1eee6', { w: 600 });
    p.fill('#ee8f5a', 1150, 0, 450, H);
    p.at(1375, 430, 1, 0, () => runner(p, 40, 0, Math.sin(p.t) * 0.1, 3.1, '#2b1720', '#fff2cf', 0.8 + 0.3 * Math.cos(p.t * 2)));
    p.text(d.note || 'Scarf leads the turn', 1375, 760, 34, '#2b1720', { a: 'center', w: 550 });
    p.text('24 per second', 1375, 806, 28, '#7e2f33', { a: 'center' });
  },
  // where people fall
  falls(p, d) {
    world(p, 'dawn', (p.seed % 40) / 3, { ruins: false });
    p.fill('rgba(24,20,34,.74)');
    const { g } = { g: (x) => 640 - land(x / 640 + (p.seed % 40) / 3) * 240 },
      hot = 420 + (p.seed % 700),
      r = rng(p.seed);
    p.line(
      '#fbe3bf',
      Array.from({ length: 60 }, (_, i) => [i * 28, g(i * 28)]),
      4,
    );
    for (let i = 0; i < (p.tiny ? 40 : 210); i++) {
      const x = i % 3 ? hot + (r() + r() + r() - 1.5) * 260 : r() * W,
        y = g(x) - r() * r() * 60;
      p.alpha(0.3, () => p.dot('#ff6a3c', x, y, 9 + r() * 15));
    }
    p.glow('#ffb14a', hot, g(hot) - 10, 240, 0.8);
    p.text(d.title || 'They fall at the third dune', 70, 120, 58, '#fff', { w: 650 });
    p.text(d.sub || '61% of falls in one place, 2,140 runs', 70, 172, 32, '#e8cfae');
    p.line(
      '#fff',
      [
        [hot, g(hot) - 60],
        [hot, g(hot) - 210],
      ],
      3,
    );
    p.text(d.mark || 'landing too steep', hot, g(hot) - 230, 34, '#fff', { a: 'center', w: 550 });
  },
  // the build on a phone, with its frame times
  phone(p, d) {
    p.fill('#e9e4da');
    p.at(90, 220, 1, 0, () => {
      p.sheet('#17181b', 0, 0, 1060, 520, 62, 2.4);
      p.inset(16, 16, 1028, 488, 48, () => play(p, d));
    });
    p.text(d.title || 'Old phone, night level', 90, 120, 46, '#24211d', { w: 650 });
    p.text(d.phone || '4 years old, 3 GB', 90, 164, 30, '#7e776b');
    const f = d.fps || 58;
    p.text(f, 1230, 350, 170, f > 50 ? '#2b7d5b' : '#d6452c', { w: 650 });
    p.text('frames a second', 1234, 400, 30, '#7e776b');
    for (let i = 0; i < 28; i++) {
      const h = 40 + 90 * noise(i * 0.6 + Math.floor(p.t * 2), p.seed % 13) * (i === 19 ? 2 : 1);
      p.fill(h > 128 ? '#d6452c' : '#b9b1a2', 1234 + i * 11, 640 - h, 7, h);
    }
    p.dash(
      '#24211d',
      [
        [1230, 512],
        [1546, 512],
      ],
      2,
      [8, 8],
    );
    p.text('Frame by frame', 1234, 690, 26, '#7e776b');
    p.text(d.note || 'One slow frame: the first scarf', 90, 836, 34, '#24211d');
  },
};
