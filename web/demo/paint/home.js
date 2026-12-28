// The house, the album, the cookbook.
import { F, H, TAU, W, clamp, fade, fbm, lerp, mix, noise, pixels, rng, smooth, wave } from './pen.js';

// ---- the house in the pines
function pine(p, x, y, h, col) {
  for (let i = 0; i < 5; i++) {
    const k = i / 5,
      w = h * (0.09 + 0.17 * k),
      Y = y - h * (1 - k * 0.8);
    p.shape(col, [
      [x, Y - h * 0.05],
      [x + w, Y + h * 0.24],
      [x + w * 0.3, Y + h * 0.2],
      [x - w * 0.3, Y + h * 0.2],
      [x - w, Y + h * 0.24],
    ]);
  }
  p.fill(col, x - h * 0.012, y - h * 0.1, h * 0.024, h * 0.11);
}
const HOURS = {
  morning: ['#a9c4cd', '#f4e3c4', '#8aa39a', '#2f4a40', '#8c955f', 0.25],
  noon: ['#8fb8cc', '#e5efec', '#8fae9f', '#34584a', '#93a25f', 0.05],
  evening: ['#4c5f86', '#f0a878', '#6e7f86', '#23343a', '#6a6d4a', 0.9],
  snow: ['#b9c6cf', '#eef0ee', '#a9b9bd', '#3d5553', '#eef1f0', 0.75],
};
const PLAN = [
  {
    w: [
      [120, 170],
      [1180, 170],
      [1180, 800],
      [760, 800],
      [760, 700],
      [120, 700],
    ],
    in: [
      [
        [560, 170],
        [560, 380],
      ],
      [
        [560, 500],
        [560, 700],
      ],
      [
        [560, 420],
        [840, 420],
      ],
      [
        [960, 420],
        [1180, 420],
      ],
      [
        [840, 420],
        [840, 170],
      ],
    ],
    stairs: [150, 560],
    names: [
      ['Kitchen', 330, 440],
      ['Living', 960, 640],
      ['Bath', 700, 310],
      ['Bed', 1010, 300],
    ],
  },
  {
    w: [
      [120, 170],
      [900, 170],
      [900, 330],
      [1180, 330],
      [1180, 800],
      [120, 800],
    ],
    in: [
      [
        [470, 170],
        [470, 420],
      ],
      [
        [470, 540],
        [470, 800],
      ],
      [
        [470, 480],
        [700, 480],
      ],
      [
        [820, 480],
        [1180, 480],
      ],
    ],
    stairs: [510, 700],
    names: [
      ['Bed', 290, 340],
      ['Workshop', 290, 660],
      ['Kitchen', 680, 340],
      ['Living', 880, 660],
    ],
  },
];
export const house = {
  view(p, d) {
    const n = d.hour || Object.keys(HOURS)[p.seed % 4],
      [a, b, far, dark, grass, on] = HOURS[n],
      s = p.seed % 50;
    p.fill(p.down([a, b], 0, 640));
    for (let L = 0; L < 2; L++)
      p.shape(mix(b, far, 0.4 + L * 0.35), [
        [0, H],
        ...Array.from({ length: 27 }, (_, i) => [i * 64, 470 + L * 60 - 170 * fbm(i * 0.23 + s, L * 7, 3)]),
        [W, H],
      ]);
    for (let i = 0; i < 26; i++)
      pine(p, i * 66 - 20 + noise(i, s) * 40, 690, 240 + 170 * noise(i * 1.7, s + 2), mix(far, dark, 0.45 + 0.4 * noise(i, 4)));
    p.fill(p.down([mix(grass, '#ffffff', 0.1), mix(grass, '#1c2414', n === 'snow' ? 0.12 : 0.45)], 670, H), 0, 670, W, H);
    // the house: dark boards, a long roof, one big window
    const x = 470,
      y = 740,
      w = 700;
    p.alpha(0.3, () => p.oval('#10140c', x + w * 0.45, y + 8, w * 0.68, 26));
    p.shape(p.down(['#4a3a30', '#2c221d'], 470, 740), [
      [x, y],
      [x, y - 220],
      [x + 170, y - 400],
      [x + 340, y - 220],
      [x + 340, y],
    ]);
    p.fill(p.down(['#5b483b', '#3b2e27'], 520, 740), x + 340, y - 220, w - 340, 220);
    if (!p.tiny) for (let i = 1; i < 44; i++) p.alpha(0.2, () => p.fill('#120c08', x + i * 16, y - 220, 2, 220));
    p.shape(n === 'snow' ? '#f3f5f5' : '#2a2726', [
      [x + 170, y - 416],
      [x + w - 130, y - 416],
      [x + w + 34, y - 208],
      [x + 348, y - 208],
    ]);
    p.line(
      n === 'snow' ? '#fff' : '#1d1a19',
      [
        [x - 26, y - 206],
        [x + 170, y - 414],
        [x + 352, y - 206],
      ],
      17,
    );
    const warm = mix('#6f7f86', '#ffcf7d', on);
    p.shape(warm, [
      [x + 60, y],
      [x + 60, y - 196],
      [x + 170, y - 312],
      [x + 280, y - 196],
      [x + 280, y],
    ]);
    p.fill(warm, x + 410, y - 156, 210, 100);
    if (on > 0.5) {
      p.glow('#ffb85c', x + 170, y - 90, 330, 0.55);
      p.alpha(0.3, () =>
        p.shape('#ffcf7d', [
          [x + 50, y],
          [x + 290, y],
          [x + 350, y + 120],
          [x - 60, y + 120],
        ]),
      );
    }
    p.fill('#2c221d', x + 166, y - 320, 9, 320);
    p.fill('#2c221d', x + 60, y - 130, 220, 7);
    p.fill('#2c221d', x + 512, y - 156, 7, 100);
    p.fill('#8a7a68', x + 560, y - 480, 46, 100);
    pine(p, 250, 830, 560, dark);
    pine(p, 1360, 860, 640, mix(dark, '#000000', 0.2));
    if (n === 'snow' && !p.tiny)
      for (let i = 0; i < 90; i++) p.alpha(0.8, () => p.dot('#fff', (i * 197 + p.t * 20) % W, (i * 311 + p.t * 60) % H, 2 + (i % 4)));
    p.grain(0.07);
  },
  plan(p, d) {
    const blue = p.seed % 2,
      bg = blue ? '#1f3f5c' : '#faf8f2',
      ink = blue ? '#eaf1f5' : '#25282b',
      P = PLAN[(p.seed >> 1) % 2];
    p.fill(bg);
    if (!p.tiny) for (let i = 0; i < 40; i++) (p.fill(fade(ink, 0.07), i * 40, 0, 1.5, H), i < 25 && p.fill(fade(ink, 0.07), 0, i * 40, W, 1.5));
    p.alpha(blue ? 0.09 : 0.05, () => p.shape(ink, P.w));
    p.line(ink, [...P.w, P.w[0]], 20);
    P.in.forEach((l) => p.line(ink, l, 11));
    // windows, doors
    for (const [x, y, w] of [
      [240, 170, 220],
      [980, 170, 150],
    ]) {
      p.fill(bg, x, y - 12, w, 24);
      p.line(
        ink,
        [
          [x, y - 5],
          [x + w, y - 5],
        ],
        3,
      );
      p.line(
        ink,
        [
          [x, y + 5],
          [x + w, y + 5],
        ],
        3,
      );
    }
    const hot = '#e8843a';
    P.in.slice(0, 2).forEach(([, b], i) => {
      p.ring(fade(ink, 0.7), b[0], b[1], 118, 3, i ? Math.PI : 0, i ? Math.PI * 1.5 : Math.PI / 2);
    });
    const [sx, sy] = P.stairs;
    for (let i = 0; i < 10; i++)
      p.line(
        ink,
        [
          [sx + i * 28, sy],
          [sx + i * 28, sy + 90],
        ],
        3,
      );
    p.line(
      hot,
      [
        [sx + 6, sy + 45],
        [sx + 250, sy + 45],
      ],
      5,
    );
    p.line(
      hot,
      [
        [sx + 230, sy + 30],
        [sx + 252, sy + 45],
        [sx + 230, sy + 60],
      ],
      5,
    );
    P.names.forEach(([s, x, y], i) => {
      p.text(s, x, y, 36, ink, { a: 'center', w: 550 });
      p.text(`${(9 + noise(i, p.seed % 40) * 26).toFixed(1)} m²`, x, y + 40, 26, fade(ink, 0.65), { a: 'center' });
    });
    p.line(
      fade(ink, 0.6),
      [
        [120, 890],
        [1180, 890],
      ],
      2.5,
    );
    p.line(
      fade(ink, 0.6),
      [
        [120, 876],
        [120, 904],
      ],
      2.5,
    );
    p.line(
      fade(ink, 0.6),
      [
        [1180, 876],
        [1180, 904],
      ],
      2.5,
    );
    p.text('11.40', 650, 930, 28, ink, { a: 'center' });
    const a = -2.4 + Math.sin(p.t * 0.15) * 0.3;
    p.ring(fade(ink, 0.5), 1400, 250, 90, 3);
    p.line(
      hot,
      [
        [1400, 250],
        [1400 + Math.cos(a) * 90, 250 + Math.sin(a) * 90],
      ],
      6,
    );
    p.dot(hot, 1400 + Math.cos(a) * 90, 250 + Math.sin(a) * 90, 17);
    p.text('N', 1400, 144, 30, ink, { a: 'center', w: 700 });
    p.para(d.say || d.title, 1250, 460, 300, 40, 50, ink, { w: 600 });
    p.text(d.note || 'Third version', 1250, 900, 28, fade(ink, 0.65));
  },
  // cut through the middle, with the sun of two seasons
  cut(p, d) {
    p.fill('#f5f2ea');
    p.fill('#d8d0bf', 0, 760, W, 240);
    if (!p.tiny)
      for (let i = 0; i < 70; i++)
        p.line(
          '#bdb39e',
          [
            [i * 26 - 40, 1000],
            [i * 26 + 60, 760],
          ],
          2,
        );
    const k = '#2b2a28';
    p.shape('#ffffff', [
      [420, 760],
      [420, 420],
      [760, 210],
      [1160, 420],
      [1160, 760],
    ]);
    p.line(
      k,
      [
        [420, 760],
        [420, 420],
      ],
      24,
    );
    p.line(
      k,
      [
        [1160, 760],
        [1160, 430],
      ],
      24,
    );
    p.line(
      k,
      [
        [350, 463],
        [760, 210],
        [1230, 457],
      ],
      26,
    );
    p.line(
      k,
      [
        [420, 560],
        [900, 560],
      ],
      16,
    );
    p.line(
      k,
      [
        [360, 768],
        [1220, 768],
      ],
      26,
    );
    for (let i = 0; i < 9; i++)
      p.line(
        k,
        [
          [900 + i * 24, 582 + i * 20],
          [924 + i * 24, 582 + i * 20],
          [924 + i * 24, 602 + i * 20],
        ],
        6,
      );
    // someone reading, for size
    p.dot('#c8653a', 640, 652, 19);
    p.shape(
      '#c8653a',
      [
        [616, 676],
        [664, 676],
        [672, 756],
        [608, 756],
      ],
      true,
    );
    p.line(
      '#7a756a',
      [
        [540, 700],
        [600, 700],
        [600, 756],
      ],
      8,
    );
    const s = 0.5 + 0.5 * Math.sin(p.t * 0.2);
    p.alpha(0.4, () =>
      p.shape('#ffd56b', [
        [1160, 480],
        [1160, 620],
        [560, 755],
        [420 + s * 60, 755],
      ]),
    );
    p.line(
      '#e59a1f',
      [
        [1540, 300],
        [1160, 480],
      ],
      5,
    );
    p.dot('#f2b53a', 1540, 300, 40);
    p.text(d.a || 'winter, noon', 1570, 380, 28, '#8a7a56', { a: 'right' });
    p.dash(
      '#e59a1f',
      [
        [1330, 70],
        [1186, 420],
      ],
      4,
    );
    p.dot('#f2b53a', 1330, 70, 30);
    p.text(d.say || 'Sun reaches the back wall in January', 70, 100, 46, k, { w: 620 });
    p.text(d.title, 70, 148, 28, '#8f8878');
    p.line(
      k,
      [
        [300, 210],
        [300, 760],
      ],
      2.5,
    );
    p.text('6.2', 280, 500, 28, k, { a: 'right' });
  },
  // how two beams meet
  joint(p, d) {
    p.fill('#e7ddcb');
    const side = '#b98550',
      top = '#dcae78',
      end = '#96653a',
      beam = (x, y, L, a) => {
        const ux = Math.cos(a) * L,
          uy = Math.sin(a) * L;
        p.shape(top, [
          [x, y],
          [x + ux, y + uy],
          [x + ux + 120, y + uy - 62],
          [x + 120, y - 62],
        ]);
        p.shape(side, [
          [x, y],
          [x + ux, y + uy],
          [x + ux, y + uy + 170],
          [x, y + 170],
        ]);
        if (!p.tiny)
          for (let i = 0; i < 9; i++)
            p.alpha(0.28, () =>
              p.line(
                end,
                [
                  [x + 6, y + 14 + i * 18],
                  [x + ux * 0.5, y + uy * 0.5 + 18 + i * 17 + wave(i * 3) * 9],
                  [x + ux - 6, y + uy + 14 + i * 18],
                ],
                3,
                true,
              ),
            );
      };
    const g = 60 + 50 * Math.sin(p.t * 0.5);
    beam(60, 470, 560 - g / 2, 0.14);
    p.shape(end, [
      [620 - g / 2, 548],
      [740 - g / 2, 486],
      [740 - g / 2, 656],
      [620 - g / 2, 718],
    ]);
    p.shape(top, [
      [640 - g / 2, 590],
      [860 - g / 2, 621],
      [900 - g / 2, 600],
      [690 - g / 2, 566],
    ]);
    p.shape(side, [
      [640 - g / 2, 590],
      [860 - g / 2, 621],
      [860 - g / 2, 680],
      [640 - g / 2, 650],
    ]);
    beam(940 + g / 2, 592, 620, 0.14);
    p.shape(end, [
      [940 + g / 2, 592],
      [1060 + g / 2, 530],
      [1060 + g / 2, 540],
      [940 + g / 2, 762],
    ]);
    p.shape('#4a3018', [
      [965 + g / 2, 640],
      [1000 + g / 2, 622],
      [1000 + g / 2, 690],
      [965 + g / 2, 706],
    ]);
    p.dash(
      '#7a4a22',
      [
        [870 - g / 2, 650],
        [960 + g / 2, 662],
      ],
      4,
    );
    p.text(d.say || 'Oak peg, no metal', 70, 110, 50, '#3a2614', { w: 620 });
    p.text(d.title, 70, 158, 29, '#8d7354');
    p.text('60', 760, 790, 30, '#3a2614', { a: 'center' });
    p.line(
      '#3a2614',
      [
        [640 - g / 2, 722],
        [860 - g / 2, 752],
      ],
      3,
    );
  },
  stuff(p, d) {
    p.fill('#dfd9cd');
    const M = [
        ['#b98a58', 'wood'],
        ['#6f7a6a', 'plain'],
        ['#c9c2b2', 'stone'],
        ['#7d3f2c', 'tile'],
        ['#e9e2d2', 'wool'],
        ['#2f3a3a', 'plain'],
      ],
      R = [
        [90, 90, 520, 560],
        [580, 60, 420, 380],
        [960, 130, 520, 420],
        [500, 470, 460, 420],
        [920, 580, 420, 340],
        [200, 620, 330, 300],
      ];
    M.forEach(([col, k], i) => {
      const [x, y, a, b] = R[i];
      p.at(x, y, 1, (noise(i, p.seed % 30) - 0.5) * 0.12, () => {
        p.sheet(col, 0, 0, a, b, 3, 1.4);
        if (p.tiny) return;
        p.clip(0, 0, a, b, 3, () => {
          if (k === 'wood')
            for (let j = 0; j < 26; j++)
              p.alpha(0.24, () =>
                p.line(
                  '#6b4420',
                  Array.from({ length: 9 }, (_, q) => [
                    q * a * 0.13,
                    j * 24 + 26 * wave(q * 0.5 + j * 0.21) + 14 * Math.exp(-((q - 4) ** 2) / 3) * (j - 12),
                  ]),
                  3,
                  true,
                ),
              );
          if (k === 'stone')
            for (let j = 0; j < 260; j++)
              p.alpha(0.35, () => p.dot(j % 3 ? '#8f8878' : '#f4efe2', noise(j, 1) * a, noise(j, 7) * b, 2 + 6 * noise(j, 3)));
          if (k === 'tile')
            for (let j = 0; j < 7; j++)
              for (let q = 0; q < 5; q++)
                p.box(mix(col, q % 2 ? '#a2573c' : '#5b2a1c', noise(j, q) * 0.6), q * 110 - (j % 2) * 55, j * 66, 104, 60, 4);
          if (k === 'wool')
            for (let j = 0; j < 30; j++)
              for (let q = 0; q < 34; q++)
                p.alpha(0.16, () =>
                  p.line(
                    '#8d8163',
                    [
                      [q * 16, j * 16 + 4],
                      [q * 16 + 8, j * 16 + 12],
                      [q * 16 + 16, j * 16 + 4],
                    ],
                    3,
                  ),
                );
        });
      });
    });
    p.text(d.say || 'Pine, lime, wool. Nothing that peels.', 90, 960, 34, '#4a4438', { w: 550 });
  },
};

// ---- the album
const NOTE = ['Kick', 'Brushes', 'Bass', 'Piano', 'Voice', 'Doubles', 'Strings', 'Room'];
const shape = (p, x, y, w, h, col, k, step = 5) => {
  p.c.beginPath();
  for (let i = 0; i < w; i += step) {
    const q = 1.5 + (h / 2) * Math.abs(wave(i * 0.31 + k * 7)) * (0.25 + 0.75 * noise(i * 0.017 + k, 3));
    p.c.rect(x + i, y + h / 2 - q, step * 0.6, q * 2);
  }
  p.c.fillStyle = col;
  p.c.fill();
};
export const music = {
  tracks(p, d) {
    p.fill('#26201f');
    p.fill('#1b1615', 0, 0, W, 92);
    const C = ['#e2603a', '#e8a33d', '#d8c46a', '#7fae8a', '#e58f7a', '#c46a78', '#7f9fc0', '#8d8177'],
      n = 8,
      h = (H - 110) / n,
      play = 300 + ((p.t * 34 + (p.seed % 900)) % 1280);
    p.text(d.title, 36, 58, 34, '#f3e8dc', { w: 650, max: 900 });
    p.text(`${1 + (p.seed % 4)}:${String((p.t | 0) % 60).padStart(2, '0')}`, 1560, 58, 34, '#f3e8dc', { a: 'right', f: F.mono });
    for (let i = 0; i < n; i++) {
      const y = 104 + i * h,
        r = rng(p.seed + i * 5);
      p.fill(i % 2 ? '#2b2423' : '#2f2827', 0, y, W, h - 4);
      p.text(NOTE[i], 36, y + h * 0.58, 29, '#d9cbbd', { w: 500 });
      p.box('#1b1615', 200, y + h * 0.42, 74, 12, 6);
      p.box(C[i], 200, y + h * 0.42, 74 * (0.4 + r() * 0.6), 12, 6);
      let x = 300 + ((r() * 3) | 0) * 90;
      while (x < W) {
        const w = 170 + ((r() * 5) | 0) * 90;
        p.box(C[i], x, y + 5, w - 6, h - 14, 8);
        if (!p.tiny) p.clip(x, y + 5, w - 6, h - 14, 8, () => shape(p, x + 8, y + 10, w - 20, h - 26, 'rgba(30,14,8,.55)', i + x, 6));
        x += w + ((r() * 3) | 0) * 90;
      }
    }
    p.fill('#fff4e2', play, 92, 4, H);
  },
  wavef(p, d) {
    const v = p.seed % 3,
      [bg, a, b, ink] = [
        ['#f6efe6', d.tint, '#d9cbbb', '#2a1d1a'],
        ['#1d1517', '#f08a5c', '#5a4343', '#f6e8db'],
        [d.tint, '#fff1dc', mix(d.tint, '#ffffff', 0.35), '#fff1dc'],
      ][v],
      k = (p.t * 0.02 + (p.seed % 100) / 100) % 1,
      n = p.tiny ? 40 : 104;
    p.fill(bg);
    p.text(d.title, 80, 130, 62, ink, { w: 650, max: 1440 });
    p.text(d.say || 'Voice, take 9, cleaned', 80, 184, 32, fade(ink, 0.65));
    for (let i = 0; i < n; i++) {
      const u = i / n,
        q = 18 + 270 * Math.abs(wave(i * 0.5 + (p.seed % 50))) * (0.35 + 0.65 * Math.sin(Math.PI * u) ** 0.6);
      p.box(u < k ? a : b, 80 + u * 1440, 560 - q, 1440 / n - 5, q * 2, 5);
    }
    p.fill(ink, 80 + k * 1440, 250, 4, 620);
    p.text(`${(k * 4) | 0}:${String(((k * 240) | 0) % 60).padStart(2, '0')}`, 80, 940, 36, ink, { f: F.mono });
    p.text('4:00', 1520, 940, 36, fade(ink, 0.6), { f: F.mono, a: 'right' });
  },
  // sound seen as heat
  heard(p, d) {
    const s = p.seed % 30,
      mark = 0.3 + (p.seed % 40) / 100;
    p.c.drawImage(
      pixels('heard ' + s, 260, 130, (u, v) => {
        const f = 1 - v;
        let e = 0.08 + 0.5 * noise(u * 60, f * 40) * (1 - f);
        for (let h = 1; h < 9; h++)
          e +=
            (0.95 / h ** 0.5) *
            Math.exp(-(((f - h * (0.085 + 0.018 * Math.sin(u * 12 + s) + 0.02 * Math.floor(noise(u * 9, s) * 3))) / 0.009) ** 2)) *
            smooth(0.2, 0.5, noise(u * 14, s));
        e = clamp(e);
        return [
          255 * smooth(0.1, 0.7, e),
          210 * smooth(0.35, 1, e) + 12,
          40 + 80 * smooth(0, 0.3, e) - 60 * smooth(0.4, 0.8, e) + 120 * smooth(0.85, 1, e),
        ];
      }),
      0,
      0,
      W,
      H,
    );
    p.edge('#ffffff', mark * W, 120, 150, 520, 10, 6);
    p.text(d.say || 'a chair, not a breath', mark * W, 96, 40, '#fff', { w: 650 });
    p.text(d.title, 50, 950, 34, '#ffe3c2', { w: 550 });
  },
  score(p, d) {
    p.fill('#cbbfae');
    p.sheet('#fffcf3', 180, 40, 1240, 1100, 2, 1.4);
    p.text(d.head || d.title, 800, 140, 58, '#1e1b18', { f: F.serif, a: 'center', w: 560, max: 1100 });
    p.text(d.how || 'Slowly, as if late', 250, 206, 30, '#1e1b18', { f: F.serif, i: true });
    const r = rng(p.seed);
    for (let s = 0; s < 5; s++) {
      const y = 260 + s * 156,
        k = '#1e1b18';
      for (let i = 0; i < 5; i++) p.fill(k, 250, y + i * 15, 1100, 2);
      for (let b = 0; b <= 4; b++) p.fill(k, 250 + b * 275, y, b === 4 ? 5 : 2.5, 62);
      // a clef, near enough
      p.line(
        k,
        [
          [288, y + 84],
          [276, y + 70],
          [292, y + 62],
          [290, y + 10],
          [300, y - 14],
          [308, y + 4],
          [270, y + 36],
          [276, y + 56],
          [302, y + 54],
          [298, y + 34],
          [282, y + 40],
        ],
        4.5,
        true,
      );
      for (let b = 0; b < 4; b++) {
        const n = [2, 4, 3, 4][(b + s + p.seed) % 4],
          pts = Array.from({ length: n }, (_, i) => [250 + b * 275 + (b ? 46 : 92) + i * ((b ? 210 : 165) / n), y + 52 - Math.round(r() * 7) * 7.5]);
        const top = Math.min(...pts.map((q) => q[1])) - 58;
        pts.forEach(([x, Y]) => {
          p.oval(k, x, Y, 11, 8, -0.4);
          p.fill(k, x + 8, top, 3, Y - top);
        });
        if (n > 2)
          p.shape(k, [
            [pts[0][0] + 8, top],
            [pts[n - 1][0] + 11, top],
            [pts[n - 1][0] + 11, top + 10],
            [pts[0][0] + 8, top + 10],
          ]);
      }
    }
    p.at(1010, 470, 1, -0.06, () => {
      p.c.beginPath();
      p.c.ellipse(0, 0, 150, 62, 0, 0, TAU);
      p.c.strokeStyle = '#c8452c';
      p.c.lineWidth = 6;
      p.c.stroke();
      p.text(d.say || 'breathe here', 170, 0, 46, '#c8452c', { f: F.hand });
    });
  },
  cover(p, d) {
    const v = p.seed % 5,
      r = rng(p.seed);
    p.fill('#d9d2c6');
    const x = 340,
      q = 920;
    p.sheet('#000', x, 40, q, q, 2, 2);
    p.clip(x, 40, q, q, 2, () => {
      if (v === 0) {
        p.fill(d.tint, x, 40, q, q);
        for (let i = 0; i < 13; i++)
          p.ring(
            ['#f6dcc0', '#2a1217', '#e8743f'][i % 3],
            800,
            500,
            40 + i * 31,
            17,
            p.t * 0.1 * (i % 2 ? 1 : -1) + i,
            p.t * 0.1 * (i % 2 ? 1 : -1) + i + 4.3,
          );
      } else if (v === 1) {
        p.fill('#f0e4cf', x, 40, q, q);
        for (let i = 0; i < 26; i++)
          p.line(
            mix(d.tint, '#2a1217', i / 26),
            Array.from({ length: 13 }, (_, j) => [
              x - 20 + j * 80,
              250 + i * 24 + 90 * wave(j * 0.6 + i * 0.13 + p.t * 0.2) * Math.sin((j / 12) * Math.PI),
            ]),
            7,
            true,
          );
      } else if (v === 2) {
        p.fill('#17212b', x, 40, q, q);
        p.dot('#f0e4cf', 800, 430, 190);
        p.dot('#17212b', 870, 400, 178);
        p.shape(
          d.tint,
          [
            [x, 960],
            [x, 700],
            [560, 640],
            [800, 720],
            [1040, 640],
            [1260, 700],
            [1260, 960],
          ],
          true,
        );
      } else if (v === 3) {
        p.fill('#e8b23a', x, 40, q, q);
        for (let i = 0; i < 9; i++)
          p.box(['#17212b', d.tint, '#f0e4cf'][(r() * 3) | 0], x + 90 + (i % 3) * 260, 130 + Math.floor(i / 3) * 260, 220, 220, r() > 0.5 ? 110 : 0);
      } else {
        p.fill('#2f5d57', x, 40, q, q);
        for (let i = 0; i < 40; i++)
          p.oval(i % 4 ? '#6fa08a' : '#f0e4cf', 800 + Math.cos(i * 2.4) * i * 9.5, 500 + Math.sin(i * 2.4) * i * 9.5, 46, 17, i * 2.4);
      }
      p.text(d.name || 'Late, and Lovely', x + 50, 890, 74, v === 1 ? '#2a1217' : '#fff6e6', { f: v % 2 ? F.young : F.cond, w: 600 });
    });
    if (!p.tiny) p.text(`${1 + (p.seed % 40)} of 40`, 60, 100, 30, '#7d7567');
  },
  eq(p, d) {
    p.fill('#2b2624');
    p.text(d.title, 70, 100, 44, '#f3e8dc', { w: 650 });
    p.text(d.say || 'Less boxy: 3 dB out at 320', 70, 148, 30, '#a3958a');
    const Y = (g) => 520 - g * 190,
      f = (u) =>
        -0.95 * Math.exp(-(((u - 0.36) / 0.05) ** 2)) +
        0.6 * smooth(0.7, 0.95, u) -
        1.9 * smooth(0.12, 0, u) +
        0.3 * Math.exp(-(((u - 0.56) / 0.08) ** 2));
    for (let i = 0; i <= 8; i++) p.fill('#3a3431', 70 + i * 182.5, 220, 2, 600);
    for (let i = 0; i < 5; i++) p.fill(i === 2 ? '#5a514b' : '#3a3431', 70, 330 + i * 95, 1460, 2);
    const n = 120,
      s = Array.from({ length: n }, (_, i) => [70 + (i / (n - 1)) * 1460, 800 - 330 * (0.9 - i / n) * (0.55 + 0.45 * noise(i * 0.4, p.t * 1.5))]);
    p.alpha(0.35, () => p.shape(d.tint, [[70, 820], ...s, [1530, 820]]));
    const pts = Array.from({ length: n }, (_, i) => [70 + (i / (n - 1)) * 1460, Y(f(i / (n - 1)))]);
    p.line('#f6c27a', pts, 8);
    [
      [0.08, '#e2603a'],
      [0.36, '#7fae8a'],
      [0.56, '#7f9fc0'],
      [0.9, '#e8a33d'],
    ].forEach(([u, c]) => {
      p.dot(c, 70 + u * 1460, Y(f(u)), 24);
      p.dot('#2b2624', 70 + u * 1460, Y(f(u)), 9);
    });
    ['50', '200', '1k', '5k', '16k'].forEach((q, i) => p.text(q, 70 + i * 365, 880, 28, '#a3958a', { a: i === 4 ? 'right' : 'left' }));
  },
};

// ---- the cookbook
const CLOTH = ['#3f6f8a', '#e6ddcf', '#2f4a3c', '#c9744f', '#efd9a0'];
function lemon(p, x, y, r, a, cut) {
  p.oval('rgba(20,14,0,.22)', x + r * 0.16, y + r * 0.24, r * 1.15, r * 0.92, a);
  p.at(x, y, 1, a, () => {
    if (cut) {
      p.oval('#e9b41f', 0, 0, r, r * 0.96);
      p.oval('#fdf3cf', 0, 0, r * 0.9, r * 0.86);
      for (let i = 0; i < 9; i++) {
        const b = (i / 9) * TAU;
        p.shape(
          '#f6cf46',
          [
            [Math.cos(b + 0.08) * r * 0.12, Math.sin(b + 0.08) * r * 0.12],
            [Math.cos(b + 0.07) * r * 0.78, Math.sin(b + 0.07) * r * 0.75],
            [Math.cos(b + 0.35) * r * 0.82, Math.sin(b + 0.35) * r * 0.78],
            [Math.cos(b + 0.62) * r * 0.78, Math.sin(b + 0.62) * r * 0.75],
          ],
          true,
        );
      }
    } else {
      const g = p.c.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.1, 0, 0, r * 1.3);
      g.addColorStop(0, '#fff0a0');
      g.addColorStop(0.35, '#f4c93a');
      g.addColorStop(1, '#c98a12');
      p.shape(
        g,
        [
          [-r * 1.24, 0],
          [-r * 0.94, -r * 0.42],
          [-r * 0.3, -r * 0.9],
          [r * 0.5, -r * 0.8],
          [r * 1.0, -r * 0.3],
          [r * 1.26, 0],
          [r * 1.0, r * 0.34],
          [r * 0.5, r * 0.8],
          [-r * 0.3, r * 0.9],
          [-r * 0.94, r * 0.42],
        ],
        true,
      );
    }
  });
}
const leaf = (p, x, y, r, a, col = '#4d7040') =>
  p.at(x, y, 1, a, () => {
    p.shape(
      col,
      [
        [-r, 0],
        [-r * 0.2, -r * 0.46],
        [r, 0],
        [-r * 0.2, r * 0.46],
        [-r, 0],
      ],
      true,
    );
    p.line(
      mix(col, '#ffffff', 0.3),
      [
        [-r * 0.7, 0],
        [r * 0.7, 0],
      ],
      3,
    );
  });
function bowl(p, x, y, r, rim, soup) {
  p.oval('rgba(20,14,0,.24)', x + r * 0.1, y + r * 0.16, r * 1.03, r);
  p.dot(rim, x, y, r);
  p.dot(mix(rim, '#000000', 0.12), x, y, r * 0.9);
  const g = p.c.createRadialGradient(x - r * 0.3, y - r * 0.3, 10, x, y, r);
  g.addColorStop(0, mix(soup, '#ffffff', 0.22));
  g.addColorStop(1, mix(soup, '#000000', 0.14));
  p.dot(g, x, y, r * 0.84);
}
export const DISHES = {
  cake(p) {
    p.oval('rgba(20,14,0,.24)', 830, 540, 390, 384);
    p.dot('#f7f2e7', 800, 500, 388);
    p.ring('#e3dac7', 800, 500, 330, 5);
    p.dot('#c98a3a', 800, 500, 286);
    p.dot('#f6e3a8', 800, 500, 270);
    p.shape('#f7f2e7', [
      [800, 500],
      [1120, 380],
      [1130, 640],
    ]);
    p.line(
      '#d9a951',
      [
        [800, 500],
        [1052, 400],
      ],
      22,
    );
    p.line(
      '#d9a951',
      [
        [800, 500],
        [1056, 608],
      ],
      22,
    );
    for (let i = 0; i < 7; i++) {
      const a = 0.7 + i * 0.78;
      lemon(p, 800 + Math.cos(a) * 180, 500 + Math.sin(a) * 180, 56, a, true);
    }
    for (let i = 0; i < 5; i++) leaf(p, 800 + Math.cos(i * 1.3 + 1) * 70, 500 + Math.sin(i * 1.3 + 1) * 70, 40, i * 1.4);
  },
  lemons(p) {
    bowl(p, 800, 510, 380, '#f4efe4', '#dcd5c4');
    [
      [680, 400, 105, 0.3],
      [880, 380, 112, 1.2],
      [780, 560, 118, -0.5],
      [980, 540, 100, 2],
      [620, 590, 98, 1.6],
    ].forEach(([x, y, r, a], i) => lemon(p, x, y, r, a, i === 3));
    leaf(p, 560, 440, 74, 2.5);
    leaf(p, 890, 250, 70, -0.8);
    lemon(p, 1330, 760, 92, 0.6, true);
    lemon(p, 250, 230, 96, -0.4);
  },
  soup(p) {
    bowl(p, 800, 500, 390, '#2f3b46', '#d9662c');
    p.line(
      '#fbe9c8',
      Array.from({ length: 44 }, (_, i) => [800 + Math.cos(i * 0.36) * i * 4.6, 500 + Math.sin(i * 0.36) * i * 4.4]),
      17,
      true,
    );
    for (let i = 0; i < 26; i++)
      p.at(800 + Math.cos(i * 2.4) * (40 + i * 9), 500 + Math.sin(i * 2.4) * (40 + i * 8.6), 1, i, () =>
        p.oval(i % 3 ? '#3f6b3a' : '#7a4a1e', 0, 0, 17, 7),
      );
    p.line(
      '#b9bdbf',
      [
        [1290, 180],
        [1330, 520],
        [1320, 860],
      ],
      20,
      true,
    );
    p.oval('#c9cdcf', 1284, 170, 46, 74, -0.1);
  },
  bread(p) {
    p.box('#9a6a3e', 300, 170, 1000, 690, 40);
    for (let i = 0; i < 12; i++)
      p.alpha(0.2, () =>
        p.line(
          '#5b3a1c',
          [
            [310, 210 + i * 54],
            [800, 200 + i * 55 + wave(i) * 16],
            [1290, 212 + i * 54],
          ],
          4,
          true,
        ),
      );
    p.oval('rgba(20,10,0,.3)', 800, 540, 420, 250, -0.15);
    p.oval('#8a4a1f', 780, 510, 410, 236, -0.15);
    p.oval('#c07a38', 770, 492, 380, 206, -0.15);
    p.alpha(0.5, () => p.oval('#f1d7a8', 740, 460, 300, 130, -0.15));
    for (let i = 0; i < 5; i++)
      p.line(
        '#7a3f16',
        [
          [510 + i * 118, 560 - i * 20],
          [600 + i * 110, 400 - i * 14],
        ],
        20,
      );
    for (let i = 0; i < 5; i++)
      p.line(
        '#f0d3a0',
        [
          [518 + i * 118, 556 - i * 20],
          [604 + i * 110, 410 - i * 14],
        ],
        9,
      );
  },
  salad(p) {
    bowl(p, 800, 500, 400, '#efe7d8', '#6f8c4b');
    for (let i = 0; i < 40; i++)
      leaf(p, 800 + Math.cos(i * 2.4) * i * 7.4, 500 + Math.sin(i * 2.4) * i * 7.4, 74, i * 1.7, ['#5d8544', '#86a857', '#3f6b3a'][i % 3]);
    for (let i = 0; i < 9; i++) {
      const x = 800 + Math.cos(i * 2.1 + 1) * (70 + i * 22),
        y = 500 + Math.sin(i * 2.1 + 1) * (70 + i * 22);
      p.dot('#c23a2a', x, y, 40);
      p.dot('#ec7a5c', x - 8, y - 8, 27);
    }
  },
};
const dish = (p, d) => d.dish || Object.keys(DISHES)[p.seed % 5];
const cloth = (p, k) => {
  const col = CLOTH[k % 5];
  p.fill(p.down([mix(col, '#ffffff', 0.1), mix(col, '#000000', 0.12)], 0, H, 0, W));
  if (k % 3 === 1) for (let i = 0; i < 16; i++) p.alpha(0.13, () => (p.fill('#a2412c', i * 110, 0, 34, H), p.fill('#a2412c', 0, i * 110, W, 34)));
};
export const food = {
  dish(p, d) {
    cloth(p, p.seed >> 3);
    DISHES[dish(p, d)](p);
    p.alpha(0.1, () =>
      p.shape('#fff', [
        [0, 0],
        [520, 0],
        [0, 760],
      ]),
    );
    p.grain(0.08);
  },
  spread(p, d) {
    const k = dish(p, d);
    p.fill('#a99a84');
    p.sheet('#fffdf6', 90, 60, 1420, 880, 6, 1.8);
    p.clip(90, 60, 710, 880, 4, () => p.at(-190, -40, 1.14, 0, () => (cloth(p, p.seed >> 3), p.at(-170, 0, 1, 0, () => DISHES[k](p)))));
    p.fill(p.down(['rgba(60,40,10,.22)', 'rgba(60,40,10,0)'], 0, 0, 800, 880), 800, 60, 80, 880);
    let y =
      p.para(
        d.name ||
          { cake: 'Lemon cake that forgives', lemons: 'Salt lemons', soup: 'Orange soup', bread: 'Three-day bread', salad: 'What the garden gave' }[
            k
          ],
        880,
        200,
        560,
        68,
        72,
        '#33291c',
        { f: F.young },
      ) + 10;
    p.text(d.time || '50 minutes, feeds six or two', 880, y, 27, '#a08c6c');
    y += 60;
    (d.need || ['3 lemons', '200 g sugar', '4 eggs', '250 g flour', 'a pinch of nerve']).forEach((s, i) =>
      p.text(s, 880 + (i % 2) * 280, y + Math.floor(i / 2) * 42, 29, '#4d3f2c', { w: 550 }),
    );
    y += 170;
    p.copy(880, y, 550, Math.floor((900 - y) / 40), 27, 40, '#5c5040', { f: F.serif, prose: COOK });
  },
  steps(p, d) {
    p.fill('#fbf3e0');
    const k = '#3b3022',
      S = d.steps || ['Grate first, squeeze later', 'Beat until it is pale', 'Fold. Do not stir', '35 minutes, then look'];
    S.slice(0, 4).forEach((s, i) => {
      const x = 60 + (i % 2) * 750,
        y = 50 + Math.floor(i / 2) * 465;
      p.box(['#f4d98b', '#e7b49a', '#c4d3b0', '#b9cfd6'][(i + p.seed) % 4], x, y, 730, 440, 24);
      const X = x + 365,
        Y = y + 200;
      if (i === 0) {
        p.shape('#8f979a', [
          [X - 60, Y - 120],
          [X + 30, Y - 150],
          [X + 80, Y + 90],
          [X - 10, Y + 120],
        ]);
        for (let j = 0; j < 12; j++) p.dot('#5d6669', X - 28 + (j % 3) * 30 + Math.floor(j / 3) * 11, Y - 84 + Math.floor(j / 3) * 46, 6);
        lemon(p, X + 130, Y - 30, 62, 0.4);
      } else if (i === 1) {
        p.shape('#fff', [
          [X - 170, Y - 20],
          [X + 170, Y - 20],
          [X + 110, Y + 120],
          [X - 110, Y + 120],
        ]);
        p.oval('#f7e3a0', X, Y - 20, 170, 32);
        for (let j = 0; j < 4; j++)
          p.line(
            k,
            [
              [X + 10, Y - 160],
              [X - 40 + j * 22, Y - 60],
              [X + 4 + j * 4, Y + 10],
            ],
            5,
            true,
          );
        p.line(
          k,
          [
            [X + 10, Y - 160],
            [X + 60, Y - 190],
          ],
          14,
        );
      } else if (i === 2) {
        p.shape('#fff', [
          [X - 170, Y - 20],
          [X + 170, Y - 20],
          [X + 110, Y + 120],
          [X - 110, Y + 120],
        ]);
        p.oval('#f3d26a', X, Y - 20, 170, 32);
        p.line(
          k,
          [
            [X - 120, Y - 80],
            [X - 20, Y - 150],
            [X + 100, Y - 90],
          ],
          8,
          true,
        );
        p.line(
          k,
          [
            [X + 66, Y - 118],
            [X + 104, Y - 88],
            [X + 58, Y - 78],
          ],
          8,
        );
      } else {
        p.box('#fff', X - 170, Y - 140, 340, 270, 24);
        p.box('#4a3b2a', X - 130, Y - 70, 260, 160, 14);
        p.oval('#e9a93c', X, Y + 40, 90, 34);
        p.glow('#ffb84a', X, Y + 20, 150, 0.7);
        for (let j = 0; j < 4; j++) p.dot(k, X - 110 + j * 72, Y - 104, 12);
      }
      p.text(i + 1, x + 34, y + 70, 56, k, { f: F.young });
      p.text(s, x + 34, y + 408, 33, k, { w: 600 });
    });
  },
  jacket(p, d) {
    const v = p.seed % 4,
      bg = ['#f2c12e', '#2f5d57', '#e8623c', '#efe3cb'][v],
      ink = v === 3 || v === 0 ? '#33220c' : '#fff4d9';
    p.fill('#cfc7b8');
    p.sheet(bg, 440, 40, 720, 930, 6, 2);
    p.clip(440, 40, 720, 930, 6, () => {
      if (v % 2) p.at(440 - 260, 300, 0.78, 0, () => DISHES[['lemons', 'cake'][(p.seed >> 2) % 2]](p));
      else
        for (let i = 0; i < 12; i++)
          lemon(p, 520 + (i % 4) * 190 + (Math.floor(i / 4) % 2) * 80, 470 + Math.floor(i / 4) * 190, 78, i * 1.3, i % 3 === 1);
    });
    p.text('Sunday', 800, 220, 150, ink, { f: F.young, a: 'center' });
    p.text(d.line || 'things to cook when nobody is in a hurry', 800, 290, 31, ink, { a: 'center', f: F.serif, i: true, w: 500 });
    if (!p.tiny) p.text(`Cover ${1 + (p.seed % 22)}`, 60, 100, 32, '#7d7567');
  },
};
const COOK =
  'Grate the lemons before you squeeze them. Afterwards it is no fun at all. Beat the butter with the sugar until it goes pale. Add the eggs one at a time and wait for each to settle. ' +
  'Fold in the flour, gently, with something large. Pour it all into the tin and leave it alone for 35 minutes. Do not open the door. The smell will tell you. Eat it warm, or do not tell anyone.';
