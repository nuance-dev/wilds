// The Long Tide: stills, boards, the edit, the grade, the poster. All of them show the same eight places.
import { F, H, TAU, W, clamp, fade, fbm, lerp, mix, noise, pixels, rng, smooth, wave, channels } from './pen.js';

// sky top, sky low, light, sea far, sea near, dark
const LIGHT = {
  dawn: ['#3d5474', '#e9b08c', '#ffe2b8', '#8d8790', '#1c2d3d', '#0c141c'],
  noon: ['#8fa6ad', '#dfe2da', '#ffffff', '#8ba3a3', '#38545a', '#152226'],
  dusk: ['#27304f', '#d6705a', '#ffc68a', '#7a5a68', '#1b2238', '#0a0e18'],
  night: ['#070d18', '#1b3347', '#cfe4e6', '#16303f', '#08131d', '#03070c'],
  storm: ['#1b2327', '#66756f', '#d9e0d2', '#4a5c59', '#141f21', '#080d0f'],
};
const cloud = (name, L) =>
  pixels(`cloud ${name}`, 200, 90, (u, v) => {
    const [a, b, c] = [L[0], L[1], L[2]].map(channels),
      k = smooth(0.1, 1, v),
      n = smooth(0.42, 0.78, fbm(u * 5 + 3, v * v * 9 + 1, 5)),
      lit = smooth(0.2, 1, v) * n * 0.55,
      dim = (1 - v) * n * 0.35;
    return a.map((x, i) => lerp(lerp(lerp(x, b[i], k * k), c[i], lit), 12, dim));
  });
function sky(p, name, y = 560) {
  p.c.drawImage(cloud(name, LIGHT[name]), 0, 0, W, y + 2);
}
function sea(p, name, y = 560, sun = 800, k = 1) {
  const L = LIGHT[name],
    n = p.tiny ? 26 : 90,
    r = rng(p.seed + 5);
  p.fill(p.down([L[3], L[4], L[5]], y, H), 0, y, W, H - y);
  for (let i = 0; i < n; i++) {
    const d = (i / n) ** 1.7,
      Y = y + 4 + d * (H - y),
      far = 1 - d;
    for (let j = 0; j < 3; j++) {
      const w = 30 + d * 340 * r(),
        x = ((r() * 1900 + p.t * (6 + d * 40) * (j - 1)) % 1900) - 150;
      p.alpha(0.1 + 0.16 * r(), () => p.oval(j ? L[1] : L[5], x, Y, w, 1.2 + d * 7));
    }
    const w = (14 + 200 * d + 40 * far) * (0.5 + r()) * k,
      x = sun + wave(i * 2.1 + p.t * 1.3) * (16 + d * 120);
    p.alpha(clamp(0.75 - d * 0.7) * k, () => p.oval(L[2], x, Y, w / 2, 1.3 + d * 4));
  }
}
// a small person seen from afar, standing. never a face
function person(p, x, y, s, col, coat = 0) {
  p.oval(col, x, y - s * 0.93, s * 0.058, s * 0.07);
  p.shape(col, [
    [x - s * 0.045, y - s * 0.86],
    [x - s * 0.12, y - s * 0.76],
    [x - s * (0.13 + coat * 0.05), y - s * 0.32],
    [x - s * 0.075, y - s * 0.32],
    [x - s * 0.07, y],
    [x - s * 0.01, y],
    [x, y - s * 0.3],
    [x + s * 0.02, y],
    [x + s * 0.08, y],
    [x + s * 0.08, y - s * 0.32],
    [x + s * (0.13 + coat * 0.04), y - s * 0.34],
    [x + s * 0.11, y - s * 0.76],
    [x + s * 0.045, y - s * 0.86],
  ]);
}
function boat(p, x, y, s, col, lamp) {
  p.shape(col, [
    [x - s, y - s * 0.3],
    [x - s * 0.82, y + s * 0.12],
    [x + s * 0.7, y + s * 0.12],
    [x + s * 1.05, y - s * 0.42],
    [x + s * 0.5, y - s * 0.24],
  ]);
  p.fill(col, x - s * 0.45, y - s * 0.72, s * 0.5, s * 0.5);
  p.line(
    col,
    [
      [x - s * 0.1, y - s * 0.6],
      [x - s * 0.1, y - s * 1.5],
    ],
    s * 0.05,
  );
  p.line(
    col,
    [
      [x - s * 0.1, y - s * 1.4],
      [x + s * 0.95, y - s * 0.36],
    ],
    s * 0.018,
  );
  if (lamp) {
    p.fill(lamp, x - s * 0.36, y - s * 0.62, s * 0.13, s * 0.16);
    p.glow(lamp, x - s * 0.1, y - s * 1.42, s * 0.7, 0.9);
  }
}
const rain = (p, col, n = 90) => {
  if (p.tiny) return;
  const r = rng(p.seed);
  for (let i = 0; i < n; i++) {
    const x = r() * 1800 - 60,
      y = ((r() * 1300 + p.t * 900) % 1300) - 150,
      l = 40 + r() * 70;
    p.line(
      fade(col, 0.1 + r() * 0.16),
      [
        [x, y],
        [x - l * 0.22, y + l],
      ],
      1.6,
    );
  }
};

export const SCENES = {
  pier(p, n) {
    const L = LIGHT[n];
    sky(p, n);
    p.glow(L[2], 610, 540, 520, 0.85);
    p.dot(L[2], 610, 528, 38);
    sea(p, n, 560, 610);
    const D = L[5];
    p.shape(D, [
      [1700, 640],
      [900, 588],
      [900, 597],
      [1700, 712],
    ]);
    for (let i = 0; i < 9; i++) {
      const k = (i / 8) ** 1.5,
        x = lerp(925, 1560, k);
      p.fill(D, x, lerp(590, 660, k), lerp(4, 20, k), lerp(50, 330, k));
      p.fill(D, x, lerp(566, 560, k), lerp(2, 8, k), lerp(26, 100, k));
    }
    p.line(
      D,
      [
        [912, 570],
        [1700, 548],
      ],
      4,
    );
    person(p, 1010, 595, 104, D, 1);
  },
  storm(p, n) {
    const L = LIGHT[n];
    sky(p, n, 620);
    p.glow(L[2], 1050, 250, 520, 0.28);
    for (let i = 0; i < 8; i++) {
      const y = 440 + i * i * 9 + i * 20,
        amp = 26 + i * 15,
        f = 0.0072 - i * 0.00062,
        pts = [];
      for (let x = -40; x <= 1660; x += 20) {
        const q = x * f + i * 2.4 + p.t * (0.25 + i * 0.05),
          s = Math.sin(q + 0.45 * Math.sin(q));
        pts.push([x, y - amp * (s * 0.9 + 0.35 * Math.sin(q * 0.43 + i)) - amp * 0.2 * wave(q * 4.1)]);
      }
      if (i === 2) boat(p, 1040, pts[54][1] - 8, 92, L[5], '#ffcf87');
      p.shape(p.down([mix(L[1], L[3], 0.25 + i * 0.08), mix(L[4], L[5], i / 8), L[5]], y - amp * 1.3, y + amp * 2.4), [[-40, H], ...pts, [1660, H]]);
      if (p.tiny) continue;
      const r = rng(p.seed + i);
      for (let j = 3; j < pts.length - 3; j++) {
        const [x, Y] = pts[j],
          high = clamp((y - Y) / amp - 0.35);
        if (high > 0.1) p.alpha(high * 0.6, () => p.line(L[2], [pts[j - 1], pts[j], pts[j + 1]], 2 + i * 0.7 * high * 2));
        if (r() < 0.6)
          p.alpha(0.1 + r() * 0.12, () =>
            p.line(
              L[2],
              [
                [x, Y + 10 + r() * amp],
                [x + 22 + i * 7, Y + 26 + r() * amp * 1.6],
              ],
              1.5 + i * 0.4,
            ),
          );
      }
    }
    rain(p, L[2]);
  },
  window(p, n) {
    const L = LIGHT[n];
    p.fill('#0b0d0f');
    p.inset(520, 130, 640, 600, 0, () => {
      sky(p, n, 640);
      sea(p, n, 640, 700);
    });
    p.fill('#0b0d0f', 832, 130, 16, 600);
    p.fill('#0b0d0f', 520, 402, 640, 14);
    const g = p.down([fade(L[1], 0.34), fade(L[1], 0)], 730, 1000);
    p.shape(g, [
      [520, 744],
      [1160, 744],
      [1420, 1000],
      [300, 1000],
    ]);
    p.fill('#1a1613', 480, 730, 720, 22);
    // someone at the sill, their back to us
    p.shape(
      '#050607',
      [
        [930, 1000],
        [936, 700],
        [968, 590],
        [1040, 548],
        [1112, 590],
        [1150, 700],
        [1166, 1000],
      ],
      true,
    );
    p.oval('#050607', 1040, 500, 48, 62);
    p.shape(
      '#050607',
      [
        [1000, 470],
        [1040, 430],
        [1084, 470],
        [1094, 560],
        [1040, 580],
        [990, 560],
      ],
      true,
    );
    p.line(
      fade(L[2], 0.5),
      [
        [1088, 470],
        [1096, 540],
        [1128, 600],
        [1154, 690],
      ],
      4,
      true,
    );
    p.dot('#1a1613', 640, 716, 24);
    p.fill('#1a1613', 616, 690, 48, 34);
    if (!p.tiny) {
      const r = rng(p.seed);
      for (let i = 0; i < 46; i++) {
        const x = 524 + r() * 632,
          y = 134 + ((r() * 590 + p.t * (4 + r() * 20)) % 590);
        p.alpha(0.5, () => p.oval(L[2], x, y, 1.6, 3 + r() * 5));
      }
    }
  },
  above(p, n) {
    const L = LIGHT[n],
      a = channels(L[4]),
      b = channels(L[3]),
      c = channels(L[2]);
    p.c.drawImage(
      pixels('above ' + n, 200, 125, (u, v) => {
        const f = fbm(u * 9, v * 15 + 4, 5),
          s = smooth(0.62, 0.7, fbm(u * 26 + 7, v * 40, 3) * 0.6 + f * 0.5);
        return a.map((x, i) => lerp(lerp(x, b[i], f * 0.8), c[i], s * 0.55));
      }),
      0,
      0,
      W,
      H,
    );
    const x = 850,
      y = 430;
    p.alpha(0.55, () => {
      for (const s of [-1, 1])
        p.line(
          L[2],
          [
            [x + s * 12, y - 60],
            [x + s * 60, y + 170],
            [x + s * 190, y + 620],
          ],
          7,
          true,
        );
      for (let i = 0; i < 16; i++) p.oval(L[2], x + wave(i * 3 + p.t) * (8 + i * 5), y + 130 + i * 30, 8 + i * 2.6, 9);
    });
    p.shape(
      '#10161a',
      [
        [x, y - 150],
        [x + 44, y - 60],
        [x + 42, y + 110],
        [x - 42, y + 110],
        [x - 44, y - 60],
      ],
      true,
    );
    p.shape(
      '#b9a07c',
      [
        [x, y - 122],
        [x + 30, y - 52],
        [x + 30, y + 92],
        [x - 30, y + 92],
        [x - 30, y - 52],
      ],
      true,
    );
    p.fill('#5c4a38', x - 30, y - 20, 60, 14);
    p.fill('#5c4a38', x - 30, y + 48, 60, 14);
    p.dot('#c94f36', x, y + 20, 17);
    p.dot('#2a211c', x, y + 20, 9);
  },
  lighthouse(p, n) {
    const L = LIGHT[n],
      a = p.t * 0.25 + 0.4;
    sky(p, n, 660);
    sea(p, n, 650, 1100, 0.5);
    const c = p.c,
      beam = (s) => {
        const w = Math.cos(a) * s,
          g = c.createLinearGradient(430, 0, 430 + 1200 * w, 0);
        g.addColorStop(0, fade('#ffeec2', 0.75));
        g.addColorStop(1, fade('#ffeec2', 0));
        c.globalCompositeOperation = 'lighter';
        p.shape(g, [
          [430, 288],
          [430 + 1300 * w, 288 - 130 - 70 * Math.abs(w)],
          [430 + 1300 * w, 288 + 110 + 60 * Math.abs(w)],
          [430, 300],
        ]);
        c.globalCompositeOperation = 'source-over';
      };
    beam(1);
    beam(-1);
    p.shape(
      L[5],
      [
        [0, 1000],
        [0, 720],
        [160, 700],
        [300, 640],
        [560, 650],
        [700, 740],
        [860, 830],
        [900, 1000],
      ],
      true,
    );
    p.shape(p.down(['#c9c4b4', '#c9c4b4', '#4a4d4f'], 0, 0, 386, 476), [
      [398, 330],
      [462, 330],
      [484, 660],
      [376, 660],
    ]);
    p.shape(p.down(['#b2402f', '#b2402f', '#4d1f1c'], 0, 0, 386, 476), [
      [393, 420],
      [467, 420],
      [473, 510],
      [387, 510],
    ]);
    p.fill(L[5], 386, 318, 88, 14);
    p.fill('#fff3cf', 406, 268, 48, 50);
    p.shape(L[5], [
      [396, 268],
      [430, 232],
      [464, 268],
    ]);
    p.glow('#ffeec2', 430, 292, 230, 0.9);
    p.fill('#ffcf87', 560, 640, 20, 24);
    p.shape(L[5], [
      [520, 612],
      [580, 580],
      [640, 612],
      [640, 690],
      [520, 690],
    ]);
    p.fill('#ffcf87', 548, 632, 22, 22);
  },
  road(p, n) {
    const L = LIGHT[n];
    sky(p, n, 470);
    sea(p, n, 460, 250, 0.7);
    p.shape(
      L[5],
      [
        [520, 1000],
        [560, 700],
        [700, 560],
        [900, 480],
        [1080, 400],
        [1300, 330],
        [1600, 250],
        [1600, 1000],
      ],
      true,
    );
    p.shape(
      mix(L[4], L[5], 0.35),
      [
        [640, 1000],
        [760, 720],
        [960, 580],
        [1040, 520],
        [1064, 520],
        [1010, 590],
        [1030, 720],
        [1300, 1000],
      ],
      true,
    );
    p.dash(
      fade(L[2], 0.5),
      [
        [960, 1000],
        [890, 760],
        [980, 610],
        [1048, 526],
      ],
      5,
      [34, 30],
    );
    p.glow('#ffdf9e', 1020, 566, 260, 0.9);
    p.dot('#fff6dc', 1006, 566, 8);
    p.dot('#fff6dc', 1034, 566, 8);
    p.c.globalCompositeOperation = 'lighter';
    p.shape(p.down([fade('#ffdf9e', 0.32), fade('#ffdf9e', 0)], 566, 960), [
      [1000, 566],
      [1040, 566],
      [1220, 980],
      [700, 980],
    ]);
    p.c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 7; i++)
      p.fill('#cfcabd', lerp(700, 940, (i / 6) ** 0.6) - 60, lerp(820, 600, (i / 6) ** 0.6), lerp(9, 3, i / 6), lerp(66, 20, i / 6));
  },
  table(p) {
    p.fill('#120d0b');
    p.glow('#e59a4c', 800, 430, 780, 0.6);
    p.shape(p.down(['#6e4428', '#22130c'], 560, 1000), [
      [180, 600],
      [1420, 600],
      [1700, 1000],
      [-100, 1000],
    ]);
    p.line(
      '#1b1411',
      [
        [800, 0],
        [800, 190],
      ],
      6,
    );
    p.shape('#26201c', [
      [770, 190],
      [830, 190],
      [930, 290],
      [670, 290],
    ]);
    p.oval('#ffe9bd', 800, 290, 128, 16);
    p.glow('#ffd58f', 800, 310, 420, 0.75);
    // two cups, one of them untouched, and an empty chair
    for (const [x, y, f] of [
      [600, 700, 1],
      [1010, 690, 0],
    ]) {
      p.oval('rgba(0,0,0,.45)', x + 14, y + 44, 92, 18);
      p.oval('#d8cdb8', x, y + 38, 84, 17);
      p.shape(p.down(['#efe6d3', '#8c7f6c'], 0, 0, x - 50, x + 60), [
        [x - 54, y - 34],
        [x + 54, y - 34],
        [x + 38, y + 34],
        [x - 38, y + 34],
      ]);
      p.oval(f ? '#3a2114' : '#c8bca6', x, y - 34, 54, 12);
      p.ring('#cbbfa9', x + 62, y - 6, 19, 8, -1.5, 1.7);
    }
    p.line(
      '#070504',
      [
        [1190, 640],
        [1206, 330],
        [1390, 350],
        [1390, 700],
      ],
      26,
    );
    p.line(
      '#070504',
      [
        [1206, 420],
        [1390, 436],
      ],
      16,
    );
    if (!p.tiny)
      for (let i = 0; i < 3; i++)
        p.line(
          fade('#ffe9bd', 0.1),
          [0, 1, 2, 3, 4].map((j) => [600 + i * 9 + wave(j + p.t * 0.6 + i) * 18, 650 - j * 52]),
          14,
          true,
        );
  },
  shore(p, n) {
    const L = LIGHT[n];
    sky(p, n, 420);
    sea(p, n, 420, 1150);
    p.shape(
      p.down([mix(L[1], '#8a7f70', 0.5), mix(L[4], '#5b5248', 0.4)], 660, 1000),
      [
        [0, 1000],
        [0, 660],
        [400, 676],
        [860, 730],
        [1240, 830],
        [1600, 940],
        [1600, 1000],
      ],
      true,
    );
    const k = Math.sin(p.t * 0.5) * 24;
    p.line(
      fade(L[2], 0.8),
      [
        [0, 652 + k],
        [400, 668 + k],
        [860, 722 + k],
        [1240, 822 + k],
        [1620, 936 + k],
      ],
      12,
      true,
    );
    p.line(
      fade(L[2], 0.4),
      [
        [0, 622 + k],
        [420, 640 + k],
        [900, 690 + k],
        [1300, 800 + k],
        [1620, 890 + k],
      ],
      6,
      true,
    );
    person(p, 420, 830, 236, L[5], 1);
    person(p, 566, 800, 150, L[5]);
    if (!p.tiny) for (let i = 0; i < 14; i++) p.alpha(0.4, () => p.oval(L[5], 400 - i * 24 + (i % 2) * 14, 850 + i * 13, 8 + i, 3 + i * 0.4));
  },
};
const PLACES = Object.keys(SCENES);
const at = (p, d) => {
  const s = d.scene || PLACES[p.seed % PLACES.length];
  return [s, d.light || { storm: 'storm', lighthouse: 'night', table: 'night' }[s] || ['dawn', 'dusk', 'noon', 'night'][(p.seed >> 4) % 4]];
};
const still = (p, d) => {
  const [s, l] = at(p, d);
  SCENES[s](p, l);
};
const WORDS_SAID = [
  'The tide does not wait to be told.',
  'Count them again.',
  'He left the lamp on.',
  'You said an hour.',
  'It was never the storm.',
  'Then listen.',
];

// small pictures inside a picture leave out what nobody could see
const rough = (p) => (p.k < 0.6 ? Object.assign(Object.create(p), { tiny: true }) : p);

export const film = {
  still(p, d) {
    still(p, d);
    p.grain(0.1);
    p.fill('#000', 0, 0, W, 104);
    p.fill('#000', 0, 896, W, 104);
    if (d.say !== '') {
      const s = d.say || WORDS_SAID[p.seed % WORDS_SAID.length];
      p.text(s, 800, 850, 40, 'rgba(0,0,0,.6)', { a: 'center', w: 500 });
      p.text(s, 799, 847, 40, '#fdf6df', { a: 'center', w: 500 });
    }
  },
  // six drawn frames with arrows and notes in pencil
  board(p, d) {
    p.fill('#e9e6de');
    p.text(d.title, 70, 84, 38, '#2a2a28', { w: 600 });
    p.text(d.sub || 'Boards, second pass', 1530, 84, 28, '#7d7a72', { a: 'right' });
    const notes = d.notes || ['she counts', 'hold on hands', 'too wide?', 'push in, slow', 'no music', 'cut on the bell'];
    const first = p.seed % PLACES.length;
    for (let i = 0; i < 6; i++) {
      const x = 70 + (i % 3) * 496,
        y = 124 + Math.floor(i / 3) * 430;
      p.fill('#fbfaf6', x, y, 468, 292);
      p.clip(x, y, 468, 292, 0, () => {
        p.c.filter = 'none';
        p.inset(x, y, 468, 292, 0, () => SCENES[PLACES[(first + i * 3) % 8]](p, 'noon'));
        p.c.globalCompositeOperation = 'saturation';
        p.fill('#808080', x, y, 468, 292);
        p.c.globalCompositeOperation = 'screen';
        p.fill('#5e5a52', x, y, 468, 292);
        p.c.globalCompositeOperation = 'source-over';
        if (!p.tiny)
          for (let j = 0; j < 40; j++)
            p.line(
              'rgba(251,250,246,.34)',
              [
                [x - 260 + j * 20, y + 292],
                [x - 60 + j * 20, y],
              ],
              3,
            );
      });
      p.edge('#2a2a28', x, y, 468, 292, 0, 4);
      if (i % 2) {
        const Y = y + 150;
        p.line(
          '#d6452c',
          [
            [x + 90, Y + 60],
            [x + 200, Y + 16],
            [x + 340, Y + 30],
          ],
          8,
          true,
        );
        p.line(
          '#d6452c',
          [
            [x + 306, Y + 2],
            [x + 342, Y + 31],
            [x + 302, Y + 54],
          ],
          8,
        );
      }
      p.text(`${d.no || 12}${'ABCDEF'[i]}`, x, y + 340, 28, '#2a2a28', { w: 700 });
      p.text(notes[(i + p.seed) % notes.length], x + 74, y + 342, 32, '#3d5a80', { f: F.hand });
      p.text(`${2 + ((p.seed >> i) % 6)} s`, x + 466, y + 340, 26, '#8d8a80', { a: 'right' });
    }
  },
  // the cutting room
  edit(p, d) {
    p.fill('#191b1d');
    p.fill('#222527', 0, 0, 470, 590);
    ['Rushes', 'Scenes', 'Sound'].forEach((s, i) => p.text(s, 34 + i * 134, 52, 26, i === 1 ? '#f0ede4' : '#83888a', { w: 550 }));
    const first = p.seed % 8;
    for (let i = 0; i < 6; i++) {
      const x = 34 + (i % 2) * 208,
        y = 82 + Math.floor(i / 2) * 164;
      p.inset(x, y, 194, 112, 6, () => SCENES[PLACES[(first + i) % 8]](rough(p), ['dusk', 'dawn', 'noon'][i % 3]));
      if (i === 1) p.edge('#f2b84b', x, y, 194, 112, 6, 5);
      p.text(`${d.no || 12}${'abcdef'[i]}  take ${1 + ((p.seed >> i) % 7)}`, x, y + 140, 20, '#a5aaa9');
    }
    p.inset(510, 40, 1050, 500, 4, () => still(p, d));
    p.fill('#000', 510, 40, 1050, 34);
    p.fill('#000', 510, 506, 1050, 34);
    const play = 0.18 + ((p.t * 0.014 + (p.seed % 97) / 97) % 0.7);
    const tc = (k) =>
      `00:${String(11 + (p.seed % 40)).padStart(2, '0')}:${String(Math.floor(k * 60)).padStart(2, '0')}:${String(Math.floor((k * 1500) % 25)).padStart(2, '0')}`;
    p.text(tc(play), 510, 578, 26, '#f2b84b', { f: F.mono, w: 500 });
    p.icon('play', 1034, 569, 34, '#f0ede4');
    p.text(d.note || 'Cut 4 s shorter than yesterday', 1560, 578, 24, '#83888a', { a: 'right' });
    p.fill('#121415', 0, 606, W, 394);
    const r = rng(p.seed + 3),
      rows = [
        ['Picture', '#4f7ea0', 84],
        ['Voices', '#5d8f6e', 70],
        ['Sea', '#3f7f83', 70],
        ['Music', '#a9743d', 70],
      ];
    let y = 648;
    rows.forEach(([name, col, h], row) => {
      p.text(name, 34, y + h / 2 + 8, 22, '#83888a');
      let x = 150;
      while (x < 1600) {
        const w = (row === 0 ? 60 + r() * 190 : 120 + r() * 420) | 0;
        if (row === 0 || r() > 0.24) {
          p.box(col, x, y, w - 5, h, 5);
          if (row === 0 && w > 90)
            p.inset(x + 5, y + 5, 92, h - 10, 3, () =>
              SCENES[PLACES[((first + x) % 8) | 0]](Object.assign(Object.create(p), { tiny: true }), 'dusk'),
            );
          if (row && !p.tiny) {
            p.c.beginPath();
            for (let i = 6; i < w - 10; i += 6) {
              const q = 3 + (h / 2 - 8) * Math.abs(wave(i * 0.11 + x)) * (0.4 + 0.6 * noise(i * 0.05, row));
              p.c.rect(x + i, y + h / 2 - q, 3, q * 2);
            }
            p.c.fillStyle = 'rgba(255,255,255,.55)';
            p.c.fill();
          }
        }
        x += w;
      }
      y += h + 12;
    });
    const X = 150 + play * 1450;
    p.fill('#ff5a36', X - 2, 612, 4, 388);
    p.shape('#ff5a36', [
      [X - 14, 612],
      [X + 14, 612],
      [X, 634],
    ]);
  },
  // before | after, with wheels
  grade(p, d) {
    const [s, l] = at(p, d),
      cut = 800 + Math.sin(p.t * 0.4) * 120;
    p.fill('#1c1c1d');
    p.inset(0, 0, W, 640, 0, () => {
      SCENES[s](p, l);
      p.c.globalCompositeOperation = 'saturation';
      p.fill('rgba(128,128,128,.72)', 0, 0, cut, H);
      p.c.globalCompositeOperation = 'screen';
      p.fill('rgba(96,98,96,.55)', 0, 0, cut, H);
      p.c.globalCompositeOperation = 'source-over';
    });
    p.fill('#fff', cut - 2, 0, 4, 640);
    p.text('Camera', cut - 24, 606, 26, '#fff', { a: 'right', w: 600 });
    p.text(d.look || 'Look 7', cut + 24, 606, 26, '#fff', { w: 600 });
    ['Shadows', 'Middle', 'Lights'].forEach((name, i) => {
      const x = 180 + i * 290,
        y = 816,
        c = p.c;
      if (c.createConicGradient) {
        const g = c.createConicGradient(0, x, y);
        ['#c8503c', '#c9a13f', '#5e9c55', '#4aa09c', '#4a6bb0', '#a14c8f', '#c8503c'].forEach((k, j) => g.addColorStop(j / 6, k));
        p.ring(g, x, y, 104, 16);
      }
      p.dot('#29292b', x, y, 92);
      const a = [3.7, 0.3, 0.6][i] + wave(p.seed + i) * 0.6,
        m = 20 + ((p.seed >> (i * 3)) % 40);
      p.line(
        '#555',
        [
          [x - 84, y],
          [x + 84, y],
        ],
        1.5,
      );
      p.line(
        '#555',
        [
          [x, y - 84],
          [x, y + 84],
        ],
        1.5,
      );
      p.dot('#f4f0e6', x + Math.cos(a) * m, y + Math.sin(a) * m, 11);
      p.text(name, x, 964, 24, '#a7a59f', { a: 'center' });
    });
    p.fill('#111112', 1010, 690, 540, 250);
    if (!p.tiny)
      p.alpha(0.2, () => {
        for (let i = 0; i < 260; i++) {
          const x = 1020 + (i / 260) * 520,
            m = 160 * (0.3 + 0.7 * noise(i * 0.05, p.seed % 9)),
            q = 60 * noise(i * 0.09, 4);
          p.fill(['#e06a52', '#7bc28a', '#6d95d6'][i % 3], x, 920 - m - q, 3, q * 2.2);
        }
      });
    else
      p.shape(
        '#5d7d74',
        [
          [1010, 940],
          [1100, 780],
          [1260, 850],
          [1420, 730],
          [1550, 940],
        ],
        true,
      );
    for (let i = 1; i < 4; i++) p.fill('#ffffff18', 1010, 690 + i * 62, 540, 2);
  },
  // every take of one shot, with a grease pencil round the good one
  takes(p, d) {
    p.fill('#111');
    const [s] = at(p, d),
      good = p.seed % 15,
      L = ['dawn', 'dusk', 'noon', 'night', 'storm'];
    for (let i = 0; i < 15; i++) {
      const x = 46 + (i % 5) * 304,
        y = 44 + Math.floor(i / 5) * 312;
      p.inset(x, y, 292, 190, 0, () =>
        p.at(-60 * noise(i, 1), -50 * noise(i, 2), 1.05 + 0.25 * noise(i, 3), (noise(i, 5) - 0.5) * 0.05, () =>
          SCENES[s](rough(p), L[(p.seed + Math.floor(i / 3)) % 5]),
        ),
      );
      p.text(`${d.no || 7}–${i + 1}`, x + 4, y + 226, 24, '#d9b24c', { f: F.mono });
      p.text(['soft', 'late', 'wind', 'good', 'no'][(i * 7 + p.seed) % 5], x + 290, y + 226, 26, '#8a877e', { f: F.hand, a: 'right' });
      for (let j = 0; j < 12; j++) p.box('#2c2c2c', x + 6 + j * 24, y + 246, 12, 16, 3);
    }
    const x = 46 + (good % 5) * 304 + 146,
      y = 44 + Math.floor(good / 5) * 312 + 95;
    p.at(x, y, 1, -0.06, () => {
      p.c.beginPath();
      p.c.ellipse(0, 0, 172, 124, 0, 0.2, TAU + 0.5);
      p.c.strokeStyle = '#f0432c';
      p.c.lineWidth = 11;
      p.c.stroke();
    });
  },
  poster(p, d) {
    const [s, l] = at(p, d),
      v = p.seed % 3;
    p.fill(['#d9d4c7', '#2d3336', '#c8cfcc'][v]);
    const x = 480,
      w = 640;
    p.sheet('#fff', x, 30, w, 940, 0, 1.6);
    p.clip(x, 30, w, 940, 0, () => {
      if (v === 1) {
        p.fill('#d8492f', x, 30, w, 940);
        p.dot('#f2e4c8', 800, 400, 210);
        for (let i = 0; i < 9; i++)
          p.shape(
            i % 2 ? '#d8492f' : '#16242e',
            [
              [x, 480 + i * 52],
              ...Array.from({ length: 17 }, (_, j) => [x + j * 40, 470 + i * 52 + Math.sin(j * 0.9 + i) * 16]),
              [x + w, 1000],
              [x, 1000],
            ],
            true,
          );
        boat(p, 800, 470, 66, '#16242e');
      } else {
        p.at(x + (w - 940 * 1.6) / 2 + (s === 'pier' ? -120 : s === 'lighthouse' ? 330 : 0), 30, 0.94, 0, () => SCENES[s](p, l));
        p.fill(p.down(['rgba(8,12,16,.55)', 'rgba(8,12,16,0)', 'rgba(8,12,16,.75)'], 30, 970), x, 30, w, 940);
      }
      p.text('THE', 800, 150, 54, '#fbf3e2', { f: F.cond, a: 'center', w: 600, track: 0.1 });
      p.text('LONG TIDE', 800, 290, 158, '#fbf3e2', { f: F.cond, a: 'center', w: 600 });
      p.text(d.line || 'It comes back for everyone', 800, 850, 30, '#fbf3e2', { f: F.serif, i: true, a: 'center' });
      p.text('IN CINEMAS THIS WINTER', 800, 925, 26, '#fbf3e2', { f: F.cond, a: 'center', w: 600, track: 0.14 });
    });
    p.text(d.note || `Version ${1 + (p.seed % 14)}`, 60, 92, 30, v === 1 ? '#b8b5ac' : '#5b5a54');
  },
  // pages of the script
  script(p, d) {
    p.fill('#cfcabf');
    const off = p.tiny ? 0 : 16;
    p.sheet('#fdfcf7', 860, 40 - off, 640, 1100, 2);
    p.sheet('#fdfcf7', 110, 40, 690, 1100, 2);
    const S = d.lines || SCRIPT[p.seed % SCRIPT.length],
      put = (L, x, w, y) => {
        for (const l of L) {
          const [k, s] = [l[0], l.slice(1)],
            o = { f: F.courier, w: 400 };
          if (k === '#') y = p.para(s.toUpperCase(), x, y + 14, w, 25, 32, '#1d1d1b', { ...o }) + 14;
          else if (k === '@') y = p.para(s.toUpperCase(), x + w * 0.42, y + 8, w, 25, 32, '#1d1d1b', o);
          else if (k === '"') y = p.para(s, x + w * 0.2, y, w * 0.6, 25, 32, '#1d1d1b', o) + 14;
          else if (k === '-') {
            const y0 = y;
            y = p.para(s, x, y, w, 25, 32, '#9d978b', o) + 14;
            p.line(
              '#d6452c',
              [
                [x - 6, y0 - 7],
                [x + Math.min(w, s.length * 15), y0 - 9],
              ],
              3,
            );
          } else y = p.para(s.replace(/^/, k), x, y, w, 25, 32, '#1d1d1b', o) + 14;
        }
      };
    put(S, 180, 540, 130);
    put([...SCRIPT[(p.seed + 1) % SCRIPT.length]], 920, 500, 110);
    p.text(String(40 + (p.seed % 50)) + '.', 740, 84, 24, '#1d1d1b', { f: F.courier, a: 'right' });
    p.at(545, 760, 1, -0.05, () => p.text(d.note || 'shorter. trust the sea', 0, 0, 42, '#3a62a8', { f: F.hand }));
    p.line(
      '#3a62a8',
      [
        [520, 735],
        [470, 700],
        [440, 640],
      ],
      4,
      true,
    );
  },
};
const SCRIPT = [
  [
    '#ext. pier, before dawn',
    'The sea is already awake. MARA counts the boats.',
    'One mooring is empty. The rope is dry.',
    '@mara',
    '"How long is a tide?',
    '@father',
    '"Six hours. Then it changes its mind.',
    '-He laughs, but not for long.',
    'She unties the last boat.',
  ],
  [
    '#int. kitchen, night',
    'Two cups. One has a skin on it.',
    '@mara',
    '"You laid his place.',
    '@aunt',
    '"I laid a place.',
    'Rain finds the window. Neither of them looks.',
    '-@aunt',
    'The lamp swings, though nothing touched it.',
  ],
  [
    '#ext. open water, storm',
    'No horizon. The boat climbs.',
    '@mara',
    '"Say when.',
    'Nobody says when.',
    '#ext. lighthouse, same',
    'The beam goes round. It finds nothing. It goes round again.',
  ],
];
