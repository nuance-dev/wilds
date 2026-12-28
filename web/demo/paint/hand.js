// A new hand: the printed hand and its parts, held, taken apart, cut open, measured, printed and voted on.
import { F, H, TAU, W, clamp, fade, lerp, mix, noise, rng, wave } from './pen.js';
import { ONE, all, cast, cord, kit, lathe, move, mul, put, size, turnX, turnY, turnZ } from './cast.js';

// soft parts, joints, cords, and a ground they look good on
const COLOURS = {
  Tangerine: ['#ff6a1f', '#ff8a2b', '#1f3fd0', '#f08a96'],
  'Swimming pool': ['#1273e6', '#2b8ff5', '#ff5a1f', '#f6c944'],
  Frog: ['#1e9e55', '#38b768', '#ffd21c', '#f4a7b4'],
  Lemon: ['#ffc60a', '#ffd53a', '#e2302a', '#6fb7c9'],
  Midnight: ['#1c2438', '#2c3856', '#ff4f7b', '#f3a08c'],
};
const NAMES = Object.keys(COLOURS),
  SHELL = '#f3f1ec',
  INK = '#2a1c22',
  colour = (d, p) => COLOURS[d.col] || COLOURS[NAMES[p.seed % 5]],
  inksOf = (c) => [SHELL, c[0], c[1], '#aab0b5', c[2], '#c9cf3e', '#ffd21c', '#4d2f1a', '#2447a8', '#e3b681', '#9aa09f'];

// ---- the whole hand, closed as far as it goes round a thing
const PEAR = [
    [0, -1.72],
    [0.42, -1.7],
    [1.05, -1.5],
    [1.52, -1.1],
    [1.8, -0.55],
    [1.86, 0],
    [1.72, 0.5],
    [1.38, 1],
    [1.02, 1.45],
    [0.82, 1.9],
    [0.7, 2.35],
    [0.46, 2.68],
    [0.16, 2.78],
    [0, 2.8],
  ],
  pearAt = (y) => {
    const i = Math.max(
      1,
      PEAR.findIndex((q) => q[1] > y),
    );
    return lerp(PEAR[i - 1][0], PEAR[i][0], (y - PEAR[i - 1][1]) / (PEAR[i][1] - PEAR[i - 1][1]));
  };
const lean = (x, y, z) => {
  // turns "up" towards a direction
  const l = Math.hypot(x, y, z);
  return mul(turnZ(-Math.atan2(x, y)), turnX(Math.asin(z / l)));
};
const THINGS = {
  pear: {
    at: mul(move(0.22, 4.07, 2.75), lean(0.62, 0.74, 0.24)),
    gap: ([x, y, z]) => (y > 2.7 || y < -1.68 ? Math.hypot(x, z, y > 0 ? y - 2.7 : y + 1.68) : (Math.hypot(x, z) - pearAt(y)) * 0.88),
    list: (m) => [
      [lathe('pear', PEAR, 40), 5, m],
      [
        lathe('stem', [
          [0.09, 2.6],
          [0.07, 3.5],
          [0, 3.52],
        ]),
        7,
        m,
      ],
    ],
  },
  pencil: {
    at: mul(move(3.31, 5.28, 0.57), lean(0.55, 0.27, -0.79)),
    gap: ([x, y, z]) => Math.hypot(x, z, Math.max(0, Math.abs(y) - 7)) - 0.36,
    list: (m) => [
      [
        lathe(
          'pencil',
          [
            [0.37, -5.2],
            [0.37, 4.3],
          ],
          6,
        ),
        6,
        m,
      ],
      [
        lathe('point', [
          [0.03, -6.7],
          [0.37, -5.2],
        ]),
        9,
        m,
      ],
      [
        lathe('rubber', [
          [0.4, 4.3],
          [0.4, 4.9],
          [0.36, 5.4],
          [0, 5.5],
        ]),
        1,
        m,
      ],
    ],
  },
  ball: {
    at: move(0.25, 4.15, 2.75),
    gap: (q) => Math.hypot(...q) - 1.85,
    list: (m) => [
      [
        lathe(
          'ball',
          Array.from({ length: 25 }, (_, i) => [1.85 * Math.sin((i / 24) * Math.PI), -1.85 * Math.cos((i / 24) * Math.PI)]),
          40,
        ),
        8,
        m,
      ],
    ],
  },
};
const PIN = [
  [0.178, -0.12],
  [0.178, 0],
  [0.15, 0.05],
  [0.115, 0.02],
  [0.05, 0.05],
  [0, 0.05],
];
const segs = (i) => (i === 4 ? ['ta', 'tb'] : ['a', 'b', 'c']),
  root = (i) => {
    const f = kit.fingers[i];
    return i === 4 ? [...f.x, ...f.y, ...f.z, ...f.at] : mul(move(...f.at), turnZ((f.lean * Math.PI) / 180));
  },
  REST = [0.12, 0.2, 0.12],
  MOST = [1.5, 1.66, 0.95];
// how far each joint goes before its part, or one beyond it, touches
const held = new Map();
function grip(thing) {
  if (held.has(thing)) return held.get(thing);
  const T = THINGS[thing],
    m = T.at,
    back = [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8], 0, 0, 0],
    out = kit.fingers.map((f, i) => {
      const n = segs(i).length,
        a = i === 4 ? [0.02, 0.14] : [...REST],
        most = i === 4 ? [0.95, 1.15] : MOST,
        pace = i === 4 ? [0.62, 0.8] : [1, 1.08, 0.62];
      let free = 0;
      for (let s = 0; s < 90 && free < n; s++) {
        const was = [...a];
        for (let j = free; j < n; j++) a[j] = Math.min(most[j], a[j] + pace[j] * 0.029);
        let at = root(i),
          hit = -1;
        for (let j = 0; j < n; j++) {
          at = mul(at, turnX(a[j]));
          const L = f.L[j] - (j === n - 1 ? 0.44 : 0);
          for (let k = 0; k < 5; k++) {
            const q = put(at, [0, L * lerp(0.32, j === n - 1 ? 1 : 0.92, k / 4), 0.05]);
            if (T.gap(put(back, [q[0] - m[9], q[1] - m[10], q[2] - m[11]])) < 0.44) hit = j;
          }
          at = mul(at, move(0, f.L[j], 0));
        }
        if (hit >= 0) {
          for (let j = 0; j <= hit; j++) a[j] = was[j];
          free = Math.max(free, hit + 1);
        }
      }
      return a;
    });
  held.set(thing, out);
  return out;
}
const curled = (k) => kit.fingers.map((_, i) => (i === 4 ? [0.02 + 0.6 * k, 0.14 + 0.7 * k] : REST.map((r, j) => lerp(r, MOST[j] * 0.92, k))));
// a finger: its parts, with `apart` as the room between them
function finger(i, a, base = ONE, apart = 0) {
  const f = kit.fingers[i],
    out = [],
    line = [];
  let at = base;
  lathe('pin', PIN, 16);
  const pin = (m, half) => {
    for (const e of [1, -1]) out.push(['pin', 3, all(m, move(e * (half + apart * 0.5), 0, 0), turnZ((-e * Math.PI) / 2), size(f.w))]);
  };
  pin(at, i === 4 ? 0.665 : 0.562);
  segs(i).forEach((n, j, all3) => {
    at = mul(at, turnX(a[j]));
    out.push([n + 'core', 2, at], [n + 'shell', 0, mul(at, move(0, apart * 0.2, -apart))], [n + 'pad', 1, mul(at, move(0, 0, apart * 0.9))]);
    const z = [0.5, 0.47, 0.44][j] * f.w,
      last = j === all3.length - 1;
    line.push(put(at, [0, 0.74, z]), put(at, [0, last ? f.L[j] * 0.45 : f.L[j] - 0.62, z]));
    at = mul(at, move(0, f.L[j] + apart, 0));
    if (!last) pin(at, i === 4 ? 0.625 : 0.55);
  });
  return { out, line };
}
function hand({ thing, curl = 0, bend, bare, apart = 0, sleeve = true } = {}) {
  const out = [
      ['palm', 0, ONE],
      ['palmpad', 1, move(0, 0, apart * 1.4)],
      ['palmcore', 2, move(0, 0, apart * 0.4)],
    ],
    a = bend || (thing ? grip(thing) : curled(curl));
  if (sleeve) out.push(['sleeve', 0, move(0, -apart, 0)], ['liner', 1, move(0, -apart * 1.6, 0)]);
  kit.fingers.forEach((f, i) => {
    const r = root(i),
      g = finger(i, a[i], apart ? mul(r, move(0, apart, 0)) : r, apart * 0.26);
    out.push(...g.out);
    if (!bare && !apart) out.push([cord([...kit.cords[i].slice().reverse(), ...g.line]), 4, ONE]);
  });
  if (!apart) {
    lathe('pin', PIN, 16);
    for (const e of [1, -1]) out.push(['pin', 3, all(move(e * 2.135, 0, 0), turnZ((-e * Math.PI) / 2), size(1.5))]);
  }
  if (thing) out.push(...THINGS[thing].list(THINGS[thing].at));
  return out;
}
const look = (yaw, pitch, roll = 0) => all(turnZ(roll), turnX(pitch), turnY(yaw)),
  // where a point of the hand lands on the picture
  spot = (o, q) => {
    const [x, y] = put(o.view, q);
    return [o.x + x * o.s, o.y - y * o.s];
  };
const VIEWS = {
  front: [0.35, 0.12, -0.06],
  thumb: [-0.75, 0.16, -0.1],
  back: [2.75, 0.14, 0.08],
  side: [1.25, 0.1, -0.05],
};
// a thin line from a thing to its name
const point = (p, a, b, s, sub, ink = INK, right = true) => {
  p.dot(ink, ...a, 7);
  p.line(ink, [a, b], 2.5);
  p.text(s, b[0] + (right ? 14 : -14), b[1] + 11, 34, ink, { w: 600, a: right ? 'left' : 'right' });
  if (sub) p.text(sub, b[0] + (right ? 14 : -14), b[1] + 48, 26, fade(ink, 0.62), { a: right ? 'left' : 'right' });
};
const head = (p, d, ink = INK) => {
  if (p.tiny) return;
  p.text(d.say || d.title, 72, 104, 50, ink, { w: 620, max: d.room || 1000 });
  if (d.sub) p.text(d.sub, 72, 152, 29, fade(ink, 0.62));
};

export const hands = {
  // it holds something, or nothing
  grasp(p, d) {
    const c = colour(d, p),
      way = d.way || (d.thing === 'none' ? ['front', 'back', 'thumb'] : ['thumb', 'side'])[p.seed % (d.thing === 'none' ? 3 : 2)],
      thing = d.thing === 'none' ? null : d.thing || 'pear',
      ground = d.ground || c[3],
      right = p.seed % 2 ? 60 : 0;
    p.fill(p.down([mix(ground, '#ffffff', 0.1), mix(ground, '#7a2f3c', 0.1)]));
    const o = {
      list: () => hand({ thing, curl: d.curl || 0 }),
      inks: inksOf(c),
      view: look(...VIEWS[way]),
      s: thing ? 78 : 64,
      x: 900 + right,
      y: thing ? 850 : 800,
      wall: -4,
      dark: 0.2,
    };
    cast(p, `grasp ${way} ${thing} ${d.col || p.seed % 5} ${right} ${d.curl || 0}`, o);
    head(p, { ...d, room: 560 });
  },
  // one finger, or all of it, taken apart
  apart(p, d) {
    const c = colour(d, p),
      dark = p.seed % 3 === 0 && c !== COLOURS.Midnight,
      ink = dark ? '#fbeee8' : INK;
    p.fill(dark ? '#33222b' : mix(c[3], '#ffffff', 0.62));
    if (d.whole) {
      const o = {
        list: () => hand({ apart: 1.5 }),
        inks: inksOf(c),
        view: look(0.75, 0.24, -1.36),
        s: 52,
        x: 620,
        y: 640,
        wall: -7,
        dark: 0.16,
      };
      cast(p, `whole ${d.col || p.seed % 5}`, o);
      head(p, d, ink);
      return;
    }
    const i = +(d.finger ?? p.seed % 4),
      o = {
        list: () => finger(i, [0, 0, 0], ONE, 1.35).out,
        inks: inksOf(c),
        view: look(0.95, 0.28, -Math.PI / 2 + 0.12),
        s: 142,
        x: 210,
        y: 545,
        wall: -3.4,
        dark: 0.16,
      };
    cast(p, `apart ${i} ${d.col || p.seed % 5}`, o);
    head(p, d, ink);
    if (p.tiny || d.plain) return;
    const L = kit.fingers[i].L;
    point(p, spot(o, [0, 1.9, -1.6]), [430, 222], 'Shell, 1.2 mm', '', ink);
    point(p, spot(o, [0, L[0] + 2.2, 1.7]), [900, 850], 'Soft pad', 'Printed in one go', ink);
    point(p, spot(o, [1.25, L[0] + (L[2] ? L[1] + 2.7 : 1.35), 0]), [1180, 330], 'Pin, 2 mm steel', '', ink);
  },
  // drawn, not lit: three sides and the numbers
  draft(p, d) {
    const blue = d.blue ?? p.seed % 3 === 0,
      bg = blue ? '#1f4a8a' : '#fbfaf6',
      ink = blue ? '#e8f0fb' : '#23272b',
      dim = blue ? '#9dbbe4' : '#c2415c';
    p.fill(bg);
    p.edge(fade(ink, 0.5), 36, 36, 1528, 928, 0, 3);
    const whole = d.of === 'hand',
      i = +(d.finger ?? p.seed % 4),
      L = whole ? 0 : kit?.fingers[i].L.reduce((a, b) => a + b, 0),
      s = whole ? 47 : Math.min(125, 740 / (L + 0.8)),
      base = whole ? 710 : 850,
      list = whole ? () => hand({ bare: true, sleeve: false }) : () => finger(i, [0, 0, 0]).out;
    [
      [0, whole ? 350 : 260],
      [Math.PI / 2, whole ? 770 : 610],
      [Math.PI, whole ? 1290 : 960],
    ].forEach(([a, x], k) => {
      const o = {
        list,
        inks: [],
        view: turnY(a),
        s,
        x,
        y: base,
        line: ink,
        hatch: k === 1,
        box: [x - (whole ? 250 : 120), 60, whole ? 440 + (k === 1 ? 0 : 60) : 240, 880],
      };
      cast(p, `draft ${whole} ${i} ${k} ${ink}`, o);
      if (!p.tiny && !whole)
        p.dash(
          fade(dim, 0.7),
          [
            [x, 70],
            [x, 940],
          ],
          2,
          [26, 8, 5, 8],
        );
    });
    if (p.tiny) return;
    const across = (x0, x1, y, t) => {
        p.line(dim, [[x0, y], [x1, y]], 2.5); // prettier-ignore
        for (const x of [x0, x1]) p.line(dim, [[x - 8, y + 8], [x + 8, y - 8]], 3); // prettier-ignore
        p.text(t, (x0 + x1) / 2, y - 12, 27, dim, { a: 'center', w: 550 });
      },
      up = (x, y0, y1, t) => {
        p.line(dim, [[x, y0], [x, y1]], 2.5); // prettier-ignore
        for (const y of [y0, y1]) p.line(dim, [[x - 8, y + 8], [x + 8, y - 8]], 3); // prettier-ignore
        p.at(x - 12, (y0 + y1) / 2, 1, -Math.PI / 2, () => p.text(t, 0, 0, 27, dim, { a: 'center', w: 550 }));
      };
    if (whole) {
      across(350 - 2.65 * s, 350 + 2.65 * s, base + 110, `${d.wide || 58}`);
      up(118, base - 12.6 * s, base + 0.4 * s, `${d.tall || 122}`);
    } else {
      let y = base;
      kit?.fingers[i].L.forEach((l, j) => {
        up(120, y - l * s, y, (l * 9.2).toFixed(1));
        y -= l * s;
      });
      across(260 - 0.56 * s, 260 + 0.56 * s, 944, '10.4');
    }
    p.fill(bg, 1130, 740, 434, 224);
    p.edge(fade(ink, 0.5), 1130, 740, 434, 224, 0, 3);
    p.text(d.title, 1156, 796, 34, ink, { w: 620, max: 380 });
    p.text(d.say || 'All sizes in mm', 1156, 846, 26, fade(ink, 0.7), { max: 380 });
    p.fill(fade(ink, 0.4), 1130, 878, 434, 2);
    p.text(`Sheet ${1 + (p.seed % 14)}`, 1156, 930, 28, ink);
    p.text(d.scale || '2 : 1', 1538, 930, 28, ink, { a: 'right' });
  },
  // everything that comes in the box, laid out
  laid(p, d) {
    const c = colour(d, p);
    p.fill(d.ground || c[3]);
    const flat = (x, y, m = ONE) => all(move(x, y, 0), m);
    const o = {
      list: () => {
        const L = [
          ['palm', 0, flat(-6.4, -1.6)],
          ['palmcore', 2, flat(-0.3, 1.2, size(0.86))],
          ['palmpad', 1, flat(-0.3, -6.2, size(0.86))],
        ];
        for (let i = 0; i < 4; i++) {
          let y = -6;
          segs(i).forEach((n, j) => {
            const x = 4.2 + i * 1.75;
            L.push([n + 'shell', 0, flat(x, y, turnY(Math.PI))]);
            y += [3.6, 2.7, 0][j];
          });
        }
        ['ta', 'tb'].forEach((n, j) => L.push([n + 'shell', 0, flat(11.4, -6 + j * 3.6, turnY(Math.PI))]));
        ['a', 'b', 'c'].forEach((n, j) => {
          for (let i = 0; i < 4; i++) L.push([n + 'core', 2, flat(4 + j * 2.9 + (i % 2) * 1.2, 3.1 + (i >> 1) * 2.6, size(0.8))]);
        });
        lathe('rod', [
          [0, -0.75],
          [0.13, -0.74],
          [0.13, 0.74],
          [0, 0.75],
        ]);
        for (let i = 0; i < 14; i++) L.push(['rod', 3, flat(12.8 + (i % 2) * 0.7, 6.8 - (i >> 1) * 1.9, turnZ(noise(i, 3) * 0.08))]);
        return L;
      },
      inks: inksOf(c),
      view: ONE,
      s: 57,
      x: 720,
      y: 500,
      wall: -0.7,
      dark: 0.3,
    };
    cast(p, `laid ${d.col || p.seed % 5}`, o);
    // the cord, in a coil
    p.line(
      c[2],
      Array.from({ length: 200 }, (_, i) => [
        128 + (56 + 13 * wave(i * 0.05)) * Math.cos(i * 0.16),
        810 + (56 + 13 * wave(i * 0.05 + 2)) * Math.sin(i * 0.16),
      ]),
      6,
      true,
    );
    if (!p.tiny && (d.say || d.title)) p.text(d.say || d.title, 72, 950, 34, INK, { w: 600 });
  },
  // on the printer: what is there, and what is still air
  bed(p, d) {
    const c = COLOURS[d.col === 'Midnight' ? 'Lemon' : d.col] || COLOURS[NAMES[p.seed % 4]],
      v = d.lie ?? p.seed % 2,
      done = d.done ? d.done / 100 : 0.3 + ((p.seed >> 3) % 6) / 9;
    p.fill(p.down(['#22272b', '#12161a']));
    const o = {
      list: () =>
        [0, 1, 2, 3].flatMap((i) =>
          segs(i).map((n, j) => [
            n + 'shell',
            0,
            all(move(-4.6 + j * 3.2 + (i % 2) * 1.5, v ? 0.42 : -0.32, -2.6 + i * 1.75), v ? turnX(Math.PI / 2) : ONE, size(1.15)),
          ]),
        ),
      inks: [c[0], c[1], c[2]],
      view: look(-0.5, 0.52),
      s: 106,
      x: 760,
      y: v ? 600 : 740,
      layers: p.tiny ? 9 : 52,
      cut: (v ? 1 : 3.5) * done,
    };
    // the plate and its lines
    const at = (x, z) => spot(o, [x, v ? -0.2 : 0, z]);
    p.shape('#3a4248', [at(-6.4, -4.2), at(6, -4.2), at(6, 4.4), at(-6.4, 4.4)]);
    if (!p.tiny) {
      for (let i = -6; i <= 6; i++) p.line('#48525a', [at(i, -4.2), at(i, 4.4)], 2);
      for (let i = -4; i <= 4; i++) p.line('#48525a', [at(-6.4, i), at(6, i)], 2);
    }
    cast(p, `bed ${v} ${done.toFixed(2)} ${c[0]}`, o);
    head(p, { ...d, room: 860 }, '#f4efe6');
    if (p.tiny) return;
    const all3 = v ? 74 : 310,
      n = Math.round(all3 * done);
    p.box('#0c0f12', 1452, 180, 14, 640, 7);
    p.box(c[1], 1452, 180 + 640 * (1 - done), 14, 640 * done, 7);
    p.text(`Layer ${n}`, 1430, 190 + 640 * (1 - done), 34, '#f4efe6', { a: 'right', w: 600 });
    p.text(`of ${all3}`, 1430, 230 + 640 * (1 - done), 27, '#9aa5ab', { a: 'right' });
    [
      [v ? 'Lying down' : 'Standing', 'way'],
      [d.time || (v ? '1 h 50' : '3 h 20'), 'time'],
      [d.gram || (v ? '21 g' : '26 g'), 'weight'],
    ].forEach(([a, b], i) => {
      p.text(a, 72 + i * 260, 900, 36, '#f4efe6', { w: 600 });
      p.text(b, 72 + i * 260, 940, 26, '#9aa5ab');
    });
  },
  // where it presses
  touch(p, d) {
    const thing = d.thing || 'pear';
    p.fill('#1d1a22');
    const o = {
      list: () => hand({ thing: null, bend: curled(0.12), bare: true }),
      inks: ['#8d8a92', '#6f6b76', '#7d7984', '#a5a2aa', '#777'],
      view: look(0.02, 0.05, -0.03),
      s: 65,
      x: 620,
      y: 900,
    };
    cast(p, 'touch', o);
    if (!kit) return;
    const a = curled(0.12),
      r = rng(p.seed),
      heat = (q, k) => {
        const [x, y] = spot(o, q);
        p.glow('#2b52ff', x, y, 86 * (0.7 + k * 0.6), 0.55);
        p.glow('#ff3d6e', x, y, 62 * (0.4 + k * 0.8), 0.9 * k);
        p.glow('#ffd23c', x, y, 40 * k, k);
      },
      // which parts a thing touches: fingers' three parts each, then the palm
      USE = { pear: [0.5, 0.7, 0.9], pencil: [0.1, 0.25, 1], ball: [0.65, 0.6, 0.75], mug: [0.9, 0.7, 0.3], key: [0, 0.2, 1], bag: [1, 0.5, 0.1] }[
        thing
      ] || [0.5, 0.6, 0.7];
    let best = [0, null];
    kit.fingers.forEach((f, i) => {
      let at = root(i);
      const n = segs(i).length,
        few = (thing === 'pencil' || thing === 'key') && i > 1 && i < 4 ? 0.15 : 1;
      for (let j = 0; j < n; j++) {
        at = mul(at, turnX(a[i][j]));
        const k = clamp(USE[i === 4 ? j + 1 : j] * few * (0.7 + r() * 0.5), 0, 1),
          q = put(at, [0, f.L[j] * 0.62, 0.5]);
        if (k > 0.04) heat(q, k);
        if (k > best[0]) best = [k, q];
        at = mul(at, move(0, f.L[j], 0));
      }
    });
    if (USE[0] > 0.3) for (const q of [[1.5, 5, 1], [-1.4, 4.8, 1], [2, 2.2, 1.3], [-1.5, 2.4, 1.2]]) heat(q, USE[0] * (0.5 + r() * 0.4)); // prettier-ignore
    if (p.tiny) return;
    const [x, y] = spot(o, best[1]);
    p.line('#fff3e8', [[x + 30, y - 6], [1050, y - 30], [1090, y - 30]], 3); // prettier-ignore
    p.text(d.num || `${(2 + best[0] * 2.4).toFixed(1)} N`, 1106, y - 16, 54, '#fff3e8', { w: 650 });
    p.text(d.mark || 'the most, right here', 1106, y + 28, 28, '#b5aebb');
    const under = p.para(d.say || d.title, 72, 116, 330, 44, 52, '#fff3e8', { w: 620 });
    p.text(d.sub || 'Yellow presses hardest', 72, under + 4, 28, '#b5aebb');
    const g = p.c.createLinearGradient(1106, 0, 1440, 0);
    ['#1d1a22', '#2b52ff', '#ff3d6e', '#ffd23c'].forEach((k, i) => g.addColorStop(i / 3, k));
    p.box(g, 1106, 890, 334, 18, 9);
    p.text('0', 1106, 944, 25, '#b5aebb');
    p.text('4.4 N', 1440, 944, 25, '#b5aebb', { a: 'right' });
  },
  // a wrist in rings, and the sleeve that follows it
  scan(p, d) {
    const c = colour(d, p),
      dark = p.seed % 2;
    p.fill(dark ? '#17252c' : '#f6ece6');
    const ink = dark ? '#e9f1f0' : INK,
      line = dark ? '#7fd0cf' : '#2c7f93',
      sleeve = '#ff7a2b',
      n = p.tiny ? 13 : 30,
      s = (p.seed % 90) / 9;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        y = 850 - u * 640,
        w = 150 + 70 * (1 - u) ** 1.4 + 34 * Math.exp(-(((u - 0.86) / 0.12) ** 2)) + 7 * wave(u * 5 + s),
        ring = (g, col, lw) =>
          p.trace(
            Array.from({ length: 61 }, (_, k) => {
              const a = (k / 60) * TAU,
                q = 1 + 0.045 * Math.cos(2 * a + s) + 0.03 * Math.cos(3 * a + u * 2 + s);
              return [600 + Math.cos(a) * (w * q + g) + 24 * wave(u * 1.4 + s), y + Math.sin(a) * (w * q + g) * 0.3];
            }),
            true,
          ) || ((p.c.strokeStyle = col), (p.c.lineWidth = lw), p.c.stroke());
      ring(0, fade(line, 0.35 + 0.65 * Math.abs(Math.sin(u * 3 + 0.4))), p.tiny ? 9 : 3.5);
      if (u > 0.2 && u < 0.72 && i % 2) ring(d.gap ? 6 + d.gap * 6 : 20, sleeve, p.tiny ? 12 : 6);
    }
    head(p, d, ink);
    if (p.tiny) return;
    p.line(ink, [[838, 580], [1040, 500], [1090, 500]], 2.5); // prettier-ignore
    p.text(`${d.gap || 2} mm of air`, 1106, 512, 46, ink, { w: 620 });
    p.text(d.mark || 'all the way round', 1106, 556, 29, fade(ink, 0.62));
    [
      ['Round the wrist', `${d.round || 128} mm`],
      ['Longest', `${d.long || 142} mm`],
      ['Rings', n],
    ].forEach(([a, b], i) => {
      p.text(a, 1106, 720 + i * 62, 30, fade(ink, 0.62));
      p.text(b, 1500, 720 + i * 62, 34, ink, { a: 'right', w: 600 });
    });
  },
  // a joint cut in half
  section(p, d) {
    const c = colour(d, p),
      bg = '#f8efe6',
      a = (d.still ? 0.35 : 0.26 + 0.2 * Math.sin(p.t * 0.7)) * (d.bolt ? 0 : 1),
      cx = 760,
      cy = 520;
    p.fill(bg);
    const half = (flip) => {
      const x = (v) => (flip ? -v : v);
      // the shell, cut: hatched
      const S = [
        [x(-150), -170],
        [x(330), -176],
        [x(640), -150],
        [x(640), -104],
        [x(330), -128],
        [x(120), -122],
        [x(40), -168 + 60],
        [x(-60), -108],
      ];
      p.shape('#ffffff', S);
      p.c.save();
      p.trace(S, true);
      p.c.clip();
      if (!p.tiny) for (let i = -50; i < 60; i++) p.line('#b9aeb0', [[i * 24, -200], [i * 24 + 120, -80]], 2.5); // prettier-ignore
      p.c.restore();
      p.trace(S, true);
      p.c.strokeStyle = INK;
      p.c.lineWidth = 6;
      p.c.stroke();
      // the soft side and the channel the cord runs in
      const T = [
        [x(130), 60],
        [x(640), 76],
        [x(640), 158],
        [x(420), 190],
        [x(210), 180],
        [x(140), 130],
      ];
      p.shape(c[0], T, true);
      p.line(INK, [...T, T[0]], 5, true);
      p.shape(mix(c[1], '#ffffff', 0.25), [[x(90), -60], [x(640), -84], [x(640), 34], [x(110), 26]]); // prettier-ignore
      p.line(INK, [[x(640), -84], [x(90), -60], [x(110), 26], [x(640), 34]], 5); // prettier-ignore
    };
    p.at(cx, cy, 1, a * 0.25, () => half(true));
    p.at(cx, cy, 1, -a, () => half(false));
    p.dot(c[1], cx, cy, 124);
    p.ring(INK, cx, cy, 124, 6);
    p.dot('#c9ced2', cx, cy, 54);
    p.ring(INK, cx, cy, 54, 6);
    if (!p.tiny) for (let i = -2; i < 3; i++) p.line('#8d9498', [[cx + i * 18 - 26, cy + 34], [cx + i * 18 + 26, cy - 34]], 3); // prettier-ignore
    // the cord goes round below the pin
    const L = (x, y, r) => [cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)];
    p.line(
      c[2],
      [L(-640, 54, a * 0.25), L(-200, 58, a * 0.25), L(-90, 98, a * 0.25), [cx, cy + 142], L(90, 98, -a), L(200, 58, -a), L(640, 54, -a)],
      15,
      true,
    );
    head(p, d);
    if (p.tiny) return;
    point(p, [cx, cy + 142], [cx + 130, 850], d.cord || 'Cord, 0.8 mm', d.mark || 'It never rubs an edge');
    point(p, [cx, cy], [cx - 170, 250], 'Pin, 2 mm', '', INK, false);
  },
  // the bolt that comes out on the other side
  bolt(p, d) {
    const c = colour(d, p),
      over = d.fixed ? 0 : 2,
      u = 64,
      x0 = 380,
      wide = 9 * u;
    p.fill(mix(c[3], '#ffffff', 0.7));
    p.box('#ffffff', x0, 290, wide, 420, 16);
    p.c.save();
    p.c.beginPath();
    p.c.roundRect(x0, 290, wide, 420, 16);
    p.c.clip();
    if (!p.tiny) for (let i = 0; i < 60; i++) p.line('#cfc3c6', [[x0 - 400 + i * 26, 720], [x0 + i * 26, 280]], 2.5); // prettier-ignore
    p.c.restore();
    p.edge(INK, x0, 290, wide, 420, 16, 6);
    p.box(c[1], x0 + 2.2 * u, 270, 4.6 * u, 460, 10);
    p.edge(INK, x0 + 2.2 * u, 270, 4.6 * u, 460, 10, 6);
    const end = x0 + wide + (over - 0.3) * u;
    p.box('#c3c9cd', x0 - 10, 452, end - x0 + 10, 96, 6);
    if (!p.tiny) for (let i = 0; i < 40; i++) if (x0 + 3 * u + i * 17 < end - 12) p.line('#7e878c', [[x0 + 3 * u + i * 17, 454], [x0 + 3 * u + 10 + i * 17, 546]], 4); // prettier-ignore
    if (over) p.box('#e8412c', x0 + wide + 3, 452, end - x0 - wide - 3, 96, 6);
    p.edge(INK, x0 - 10, 452, end - x0 + 10, 96, 6, 6);
    p.box('#aeb5ba', x0 - 100, 400, 100, 200, 26);
    p.edge(INK, x0 - 100, 400, 100, 200, 26, 6);
    p.box(INK, x0 - 100, 484, 34, 32, 4);
    head(p, d);
    if (p.tiny) return;
    const y = 800;
    for (const x of [x0 - 10, end]) p.line(fade(INK, 0.4), [[x, 570], [x, y + 20]], 2); // prettier-ignore
    p.line(INK, [[x0 - 10, y], [end, y]], 3); // prettier-ignore
    p.text(d.fixed ? '10 mm' : '12 mm', (x0 + end) / 2, y - 16, 36, INK, { a: 'center', w: 620 });
    p.text(d.fixed ? 'Flush' : '2 mm too long', end + 40, 470, 40, d.fixed ? INK : '#d5341f', { w: 650 });
    p.text(d.fixed ? 'Nothing to catch on' : 'It would catch on wool', end + 40, 516, 28, fade(INK, 0.62));
  },
  // the same pad after more and more rubbing
  worn(p, d) {
    const c = colour(d, p),
      S = d.steps || ['new', '10,000', '50,000', '200,000'];
    p.fill('#d9dfdc');
    head(p, d);
    S.forEach((s, i) => {
      const x = 230 + i * 380,
        k = i / (S.length - 1),
        y = p.tiny ? 500 : 520,
        w = 150,
        h = 235;
      if (!p.tiny) for (let j = 1; j < 5; j++) p.oval('rgba(30,20,24,.05)', x + 14, y + 22, w + j * 9, h + j * 9);
      const g = p.c.createLinearGradient(x - w, y - h, x + w, y + h);
      g.addColorStop(0, mix(c[1], '#ffffff', 0.35));
      g.addColorStop(0.55, c[0]);
      g.addColorStop(1, mix(c[0], '#3a1020', 0.4));
      p.oval(g, x, y, w, h);
      p.c.save();
      p.c.beginPath();
      p.c.ellipse(x, y, w - 14, h - 14, 0, 0, TAU);
      p.c.clip();
      // ridges, going where it was rubbed
      for (let j = 0; j < 16; j++) {
        const q = [];
        for (let n = 0; n <= 14; n++) q.push([x - w + (n / 14) * w * 2, y - h + j * 32 + 34 * ((n / 7 - 1) ** 2 - 0.4)]);
        p.alpha(clamp(0.55 - k * 0.2), () => p.line(mix(c[0], '#3a1020', 0.55), q, p.tiny ? 12 : 9, true));
      }
      const r = rng(p.seed + i);
      p.alpha(clamp(k * 1.05), () => p.oval(mix(c[1], '#fff4ea', 0.45), x + 8, y + 18, w * 0.86 * k, h * 0.74 * k));
      if (!p.tiny)
        for (let j = 0; j < 46 * k; j++) {
          const a = x + (r() - 0.5) * w * 1.3 * k,
            b = y + (r() - 0.5) * h * 1.2 * k;
          p.alpha(0.4, () => p.line(mix(c[0], '#3a1020', 0.4), [[a, b], [a + 26 * r(), b + 9]], 2.5)); // prettier-ignore
        }
      p.c.restore();
      if (p.tiny) return;
      p.text(s, x, 836, 38, INK, { a: 'center', w: 620 });
      p.text(i ? `${(k * (d.lost || 0.6)).toFixed(1)} mm gone` : 'full ridges', x, 880, 28, fade(INK, 0.62), { a: 'center' });
    });
    if (!p.tiny) p.text(d.note || 'Rubbed on oak, wet and dry', 72, 952, 27, fade(INK, 0.62));
  },
  // five colours, side by side, and who wants which
  chips(p, d) {
    const win = d.win ?? 2,
      V = [9, 7, 15, 6, 4];
    NAMES.forEach((s, i) => {
      const c = COLOURS[s],
        x = i * 320;
      p.fill(c[3], x, 0, 321, H);
      if (p.tiny) return;
      p.text(s, x + 26, 70, 31, INK, { w: 620, max: 270 });
      if (d.votes === false) return;
      for (let j = 0; j < V[i]; j++)
        p.dot(j % 5 === 4 && i !== win ? mix(c[0], '#ffffff', 0.3) : c[0], x + 40 + (j % 8) * 33, 936 - Math.floor(j / 8) * 33, 12);
      p.text(V[i], x + 26, 936 - Math.floor((V[i] - 1) / 8) * 33 - 30, 56, INK, { w: 650 });
    });
    NAMES.forEach((s, i) => {
      const o = {
        list: () => hand({ curl: [0.05, 0.3, 0.12, 0.5, 0.2][i] }).filter(([q]) => q !== 'liner' && q !== 'sleeve'),
        inks: inksOf(COLOURS[s]),
        view: look(0.3 - i * 0.09, 0.08, -0.04),
        s: 40,
        x: 145 + i * 320,
        y: 730,
        box: [Math.max(0, i * 320 - 30), 130, 360, 700],
        wall: -2,
        dark: 0.2,
      };
      cast(p, `chip ${i}`, o);
    });
    if (d.votes !== false && !p.tiny) p.edge(INK, win * 320 + 5, 5, 310, H - 10, 0, 10);
  },
  // it grows with the child
  grow(p, d) {
    const c = colour(d, p);
    p.fill(p.down([mix(c[3], '#ffffff', 0.16), c[3]]));
    const A = [
        [4, 0.85],
        [6, 0.97],
        [9, 1.11],
        [12, 1.25],
      ],
      o = {
        list: () =>
          A.flatMap(([, w], i) => {
            const m = all(move(-8.6 + i * 5.6 + w * 0.2, 0, 0), turnY(0.3), size(w * 0.74));
            return hand({ curl: 0.06 })
              .filter(([q]) => q !== 'sleeve' && q !== 'liner')
              .map(([a, b, q]) => [a, b, mul(m, q)]);
          }),
        inks: inksOf(c),
        view: ONE,
        s: 60,
        x: 745,
        y: 805,
        wall: -2.6,
        dark: 0.2,
      };
    cast(p, `grow ${d.col || p.seed % 5}`, o);
    if (p.tiny) return;
    head(p, { ...d, room: 1300 });
    A.forEach(([a, w], i) => {
      p.text(a, 229 + i * 336, 900, 60, INK, { a: 'center', w: 650 });
      p.text(`${Math.round(58 * w)} mm wide`, 229 + i * 336, 946, 27, fade(INK, 0.7), { a: 'center' });
    });
  },
  // a page from the notebook
  sketch(p, d) {
    const c = colour(d, p),
      way = d.way || ['front', 'thumb', 'back', 'side'][p.seed % 4],
      thing = d.thing || null;
    p.fill('#e4ded4');
    p.sheet('#fdfbf5', 60, 34, 1480, 1000, 6, 1.4);
    if (!p.tiny) for (let y = 90; y < 1000; y += 44) for (let x = 100; x < 1520; x += 44) p.fill('#ddd6ca', x, y, 3, 3);
    const o = {
      list: () => hand({ thing, curl: d.curl ?? 0.18 }),
      inks: [],
      view: look(...VIEWS[way]),
      s: 58,
      x: 540,
      y: 770,
      line: '#3b4668',
      hatch: true,
    };
    // the accent first, a little outside the line, as felt pens go
    p.alpha(0.5, () => p.at(7, 5, 1, 0, () => cast(p, `felt ${way} ${thing} ${d.col || p.seed % 5}`, { ...o, line: c[1], hatch: false })));
    cast(p, `sketch ${way} ${thing} ${d.curl ?? 0.18}`, o);
    if (p.tiny) return;
    const L = d.notes || ['thinner here', 'thumb first, then the rest', 'like a leaf stem'],
      f = { f: F.hand },
      tip = kit ? spot(o, thing ? [1.4, 8, 1.6] : [0.8, 11, 0.4]) : [600, 200],
      palm = kit ? spot(o, [1.4, 3.6, 1]) : [600, 600];
    p.text(d.title, 960, 156, 56, '#3b4668', { ...f, max: 520 });
    p.para(L[0], 1000, 290, 460, 44, 52, '#c2415c', f);
    p.line('#c2415c', [[980, 282], [820, 250], [tip[0] + 40, tip[1] + 30]], 4, true); // prettier-ignore
    p.para(L[1], 1000, 520, 460, 44, 52, '#3b4668', f);
    p.line('#3b4668', [[980, 512], [870, 560], [palm[0] + 40, palm[1]]], 4, true); // prettier-ignore
    p.para(L[2], 1000, 760, 460, 44, 52, '#3b4668', f);
    p.line(c[1], [[1000, 830], [1130, 822], [1290, 834]], 8, true); // prettier-ignore
  },
  // one finger closing, every moment of it at once
  curl(p, d) {
    const c = colour(d, p),
      i = +(d.finger ?? 1);
    p.fill(mix(c[3], '#2a1c22', 0.82));
    [0, 0.25, 0.5, 0.75, 1].forEach((k, j) =>
      p.alpha([0.22, 0.3, 0.42, 0.6, 1][j], () =>
        cast(p, `curl ${i} ${j} ${d.col || p.seed % 5}`, {
          list: () =>
            finger(
              i,
              REST.map((r, q) => lerp(r * 0.4, MOST[q] * 0.86, k)),
            ).out,
          inks: inksOf(c),
          view: all(turnZ(0.1), turnY(-Math.PI / 2 + 0.16)),
          s: 116,
          x: 770,
          y: 830,
          box: [30, 60, 860, 940],
        }),
      ),
    );
    if (p.tiny || !kit) return;
    // the way the fingertip goes
    const tip = Array.from({ length: 30 }, (_, q) => {
      let m = all(turnZ(0.1), turnY(-Math.PI / 2 + 0.16));
      kit.fingers[i].L.forEach((l, j) => (m = all(m, turnX(lerp(REST[j] * 0.4, MOST[j] * 0.86, q / 29)), move(0, l, 0))));
      return [770 + m[9] * 116, 830 - m[10] * 116];
    });
    p.dash('#ffd9c9', tip, 4, [4, 14]);
    head(p, d, '#fdeee6');
    p.text(d.num || '1.5 s', 1150, 800, 120, '#fdeee6', { w: 650 });
    p.text(d.mark || 'open to closed', 1156, 850, 32, '#cdb4b1');
  },
  // four ways to leave plastic out of the palm
  lattice(p, d) {
    const c = colour(d, p),
      best = d.best ?? 2,
      G = d.grams || [31, 24, 17, 14],
      N = ['Solid', 'Bars', 'Leaf veins', 'Honeycomb'];
    p.fill(mix(c[3], '#ffffff', 0.6));
    head(p, d);
    for (let i = 0; i < 4; i++) {
      const x = 72 + i * 372,
        y = p.tiny ? 220 : 220,
        w = 340,
        h = 500,
        out = () => {
          p.c.beginPath();
          p.c.moveTo(x + 60, y + h);
          p.c.bezierCurveTo(x + 10, y + h * 0.7, x - 10, y + h * 0.3, x + 24, y + 60);
          p.c.bezierCurveTo(x + 90, y - 16, x + 240, y - 20, x + w - 24, y + 50);
          p.c.bezierCurveTo(x + w + 14, y + h * 0.4, x + w - 20, y + h * 0.75, x + w - 70, y + h);
          p.c.closePath();
        };
      p.c.save();
      out();
      p.c.clip();
      p.fill(i ? mix(c[0], '#2a1c22', 0.35) : '#ffffff', x - 20, y - 30, w + 40, h + 40);
      const lw = p.tiny ? 30 : 20;
      if (i === 1) for (let j = 0; j < 8; j++) p.fill('#ffffff', x + 8 + j * 46, y - 30, 24, h + 60);
      if (i === 2) {
        const go = (a, b, r, l, n) => {
          const e = [a + Math.sin(r) * l, b - Math.cos(r) * l];
          p.line('#ffffff', [[a, b], e], 7 + n * 5); // prettier-ignore
          if (n) for (const q of [-0.36, 0.34]) go(...e, r + q, l * 0.74, n - 1);
        };
        for (const q of [-0.3, 0, 0.3]) go(x + w / 2 + q * 200, y + h, q * 1.1, 165, 3);
      }
      if (i === 3)
        for (let j = 0; j < 9; j++)
          for (let k = 0; k < 6; k++) {
            const X = x + k * 74 + (j % 2) * 37,
              Y = y + j * 64;
            p.trace(
              Array.from({ length: 6 }, (_, q) => [X + 42 * Math.sin((q * TAU) / 6), Y + 42 * Math.cos((q * TAU) / 6)]),
              true,
            );
            p.c.strokeStyle = '#ffffff';
            p.c.lineWidth = lw * 0.8;
            p.c.stroke();
          }
      p.c.restore();
      out();
      p.c.strokeStyle = '#ffffff';
      p.c.lineWidth = 30;
      p.c.stroke();
      p.c.strokeStyle = i === best ? INK : fade(INK, 0.35);
      p.c.lineWidth = i === best ? 8 : 4;
      out();
      p.c.stroke();
      if (p.tiny) continue;
      p.text(`${G[i]} g`, x + w / 2, 820, 54, i === best ? INK : fade(INK, 0.55), { a: 'center', w: 650 });
      p.text(N[i], x + w / 2, 866, 30, fade(INK, i === best ? 0.9 : 0.55), { a: 'center' });
    }
    if (!p.tiny) p.text(d.note || 'Same pull on each: 60 N', 72, 950, 27, fade(INK, 0.62));
  },
};
