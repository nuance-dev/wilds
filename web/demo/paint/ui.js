// Apps, sites, shops and the parts they are made of.
import { F, H, TAU, W, clamp, fade, lerp, mix, noise, rng, smooth, wave } from './pen.js';
import { maps } from './maps.js';

// ---- things to sell, drawn as if photographed
const lit = (p, a, b, x0, x1) => p.down([a, a, b], 0, 0, x0, x1);
export const THINGS = {
  lamp(p, x, y, s, col) {
    p.oval('rgba(0,0,0,.2)', x + 30 * s, y + 6 * s, 150 * s, 22 * s);
    p.oval('#2b2b2d', x, y, 78 * s, 15 * s);
    p.oval('#3d3d40', x, y - 5 * s, 78 * s, 13 * s);
    p.fill(lit(p, '#6a6a6e', '#1f1f21', x - 5 * s, x + 6 * s), x - 5 * s, y - 330 * s, 10 * s, 326 * s);
    p.shape(lit(p, mix(col, '#ffffff', 0.18), mix(col, '#000000', 0.32), x - 120 * s, x + 140 * s), [
      [x - 62 * s, y - 470 * s],
      [x + 62 * s, y - 470 * s],
      [x + 140 * s, y - 300 * s],
      [x - 140 * s, y - 300 * s],
    ]);
    p.oval('#fff1c9', x, y - 300 * s, 140 * s, 20 * s);
    p.oval(mix(col, '#ffffff', 0.1), x, y - 470 * s, 62 * s, 9 * s);
    p.glow('#ffd98f', x, y - 250 * s, 260 * s, 0.5);
  },
  kettle(p, x, y, s, col) {
    p.oval('rgba(0,0,0,.2)', x + 30 * s, y + 4 * s, 190 * s, 22 * s);
    p.shape(
      lit(p, mix(col, '#ffffff', 0.25), mix(col, '#000000', 0.4), x - 140 * s, x + 160 * s),
      [
        [x - 150 * s, y - 4 * s],
        [x - 160 * s, y - 90 * s],
        [x - 100 * s, y - 230 * s],
        [x, y - 260 * s],
        [x + 100 * s, y - 230 * s],
        [x + 160 * s, y - 90 * s],
        [x + 150 * s, y - 4 * s],
      ],
      true,
    );
    p.shape(mix(col, '#000000', 0.2), [
      [x + 126 * s, y - 150 * s],
      [x + 236 * s, y - 226 * s],
      [x + 252 * s, y - 206 * s],
      [x + 150 * s, y - 80 * s],
    ]);
    p.ring('#2b2320', x - 6 * s, y - 250 * s, 118 * s, 19 * s, Math.PI * 1.04, Math.PI * 1.96);
    p.oval(mix(col, '#ffffff', 0.12), x, y - 250 * s, 66 * s, 16 * s);
    p.dot('#2b2320', x, y - 276 * s, 17 * s);
    p.alpha(0.5, () =>
      p.line(
        '#ffffff',
        [
          [x - 108 * s, y - 60 * s],
          [x - 110 * s, y - 130 * s],
          [x - 70 * s, y - 204 * s],
        ],
        11 * s,
        true,
      ),
    );
  },
  cup(p, x, y, s, col) {
    p.oval('rgba(0,0,0,.2)', x + 24 * s, y + 3 * s, 130 * s, 18 * s);
    p.ring(mix(col, '#000000', 0.12), x + 112 * s, y - 104 * s, 48 * s, 20 * s, -1.6, 1.8);
    p.shape(lit(p, mix(col, '#ffffff', 0.25), mix(col, '#000000', 0.3), x - 90 * s, x + 110 * s), [
      [x - 112 * s, y - 190 * s],
      [x + 112 * s, y - 190 * s],
      [x + 92 * s, y - 6 * s],
      [x + 70 * s, y],
      [x - 70 * s, y],
      [x - 92 * s, y - 6 * s],
    ]);
    p.oval(mix(col, '#ffffff', 0.3), x, y - 190 * s, 112 * s, 24 * s);
    p.oval('#4a2a17', x, y - 186 * s, 98 * s, 18 * s);
    p.fill(mix(col, '#000000', 0.18), x - 106 * s, y - 80 * s, 204 * s, 12 * s);
  },
  chair(p, x, y, s, col) {
    p.oval('rgba(0,0,0,.18)', x + 20 * s, y + 4 * s, 190 * s, 22 * s);
    const wood = '#8a5a34';
    for (const [a, b, h] of [
      [-120, -96, 200],
      [120, 98, 200],
      [-86, -74, 176],
      [92, 80, 176],
    ])
      p.line(
        mix(wood, '#000000', h < 190 ? 0.35 : 0),
        [
          [x + a * s, y - (200 - h) * s],
          [x + b * s, y - 210 * s],
        ],
        16 * s,
      );
    p.shape(
      lit(p, mix(col, '#ffffff', 0.15), mix(col, '#000000', 0.25), x - 130 * s, x + 140 * s),
      [
        [x - 130 * s, y - 190 * s],
        [x - 124 * s, y - 236 * s],
        [x + 124 * s, y - 236 * s],
        [x + 130 * s, y - 190 * s],
      ],
      true,
    );
    p.line(
      wood,
      [
        [x - 98 * s, y - 226 * s],
        [x - 116 * s, y - 460 * s],
      ],
      15 * s,
    );
    p.line(
      wood,
      [
        [x + 98 * s, y - 226 * s],
        [x + 116 * s, y - 460 * s],
      ],
      15 * s,
    );
    p.shape(
      lit(p, mix(col, '#ffffff', 0.15), mix(col, '#000000', 0.25), x - 130 * s, x + 140 * s),
      [
        [x - 122 * s, y - 336 * s],
        [x - 128 * s, y - 470 * s],
        [x, y - 490 * s],
        [x + 128 * s, y - 470 * s],
        [x + 122 * s, y - 336 * s],
        [x, y - 350 * s],
      ],
      true,
    );
  },
  vase(p, x, y, s, col) {
    p.oval('rgba(0,0,0,.2)', x + 26 * s, y + 3 * s, 110 * s, 17 * s);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.24,
        X = x + Math.sin(a) * 330 * s,
        Y = y - 250 * s - Math.cos(a) * (210 + 60 * noise(i, 4)) * s;
      p.line(
        '#5b6f45',
        [
          [x, y - 230 * s],
          [x + Math.sin(a) * 120 * s, y - 380 * s],
          [X, Y],
        ],
        6 * s,
        true,
      );
      p.dot(['#e8b23a', '#e2603a', '#f3e6cf'][i % 3], X, Y, 32 * s);
      p.dot('#7a4a1e', X, Y, 11 * s);
    }
    p.shape(
      lit(p, mix(col, '#ffffff', 0.25), mix(col, '#000000', 0.35), x - 90 * s, x + 110 * s),
      [
        [x - 40 * s, y - 250 * s],
        [x - 34 * s, y - 210 * s],
        [x - 116 * s, y - 120 * s],
        [x - 78 * s, y],
        [x + 78 * s, y],
        [x + 116 * s, y - 120 * s],
        [x + 34 * s, y - 210 * s],
        [x + 40 * s, y - 250 * s],
      ],
      true,
    );
  },
};
const NAMES = { lamp: 'Hat lamp', kettle: 'Slow kettle', cup: 'Rim cup', chair: 'Kitchen chair', vase: 'Belly vase' };
const thing = (p, d) => d.thing || Object.keys(THINGS)[p.seed % 5];
const BACK = ['#e9d6c8', '#d3ded6', '#ecdcae', '#cfd8e0', '#e3c1b1'];
function studio(p, col, floor = 660) {
  p.fill(p.down([mix(col, '#ffffff', 0.3), col], 0, floor));
  p.fill(p.down([mix(col, '#000000', 0.07), mix(col, '#ffffff', 0.12)], floor, H), 0, floor, W, H);
}

// ---- a phone, and what may be on it (each screen is 400 x 860)
export function phone(p, x, y, s, screen, dark) {
  p.at(x, y, s, 0, () => {
    p.sheet('#1a1b1e', -13, -13, 426, 886, 66, 1.6);
    p.clip(0, 0, 400, 860, 54, () => {
      screen(p);
      const ink = dark ? '#fff' : '#111';
      p.text('9:41', 40, 38, 21, ink, { w: 650 });
      p.box(ink, 332, 23, 30, 15, 4);
    });
  });
}
const bus = ['#e8452c', '#f0ac2b', '#2f8fc4', '#3f9a68'];
export const SCREENS = {
  next(p, d) {
    p.fill('#f7f5ef', 0, 0, 400, 860);
    p.text(d.stop || 'Fairground', 28, 112, 40, '#16202c', { w: 700 });
    p.text('2 minutes on foot', 28, 146, 21, '#7b8288');
    [
      [4, 'North Pier', 'now'],
      [12, 'Hospital', '3'],
      [9, 'Quarry', '7'],
      [17, 'Old Baths', '12'],
    ].forEach(([n, to, m], i) => {
      const y = 176 + i * 112;
      p.box(i ? '#fff' : '#16202c', 20, y, 360, 98, 22);
      p.box(bus[i], 38, y + 24, 62, 50, 13);
      p.text(n, 69, y + 60, 31, '#fff', { a: 'center', w: 700 });
      p.text(to, 116, y + 59, 25, i ? '#16202c' : '#fff', { w: 600 });
      p.text(m, m === 'now' ? 358 : 330, y + 62, 34, i ? '#16202c' : '#f7c55c', { a: 'right', w: 700 });
      if (m !== 'now') p.text('min', 362, y + 60, 17, '#7b8288', { a: 'right' });
    });
    p.box(d.tint, 20, 760, 360, 68, 34);
    p.text('Take me home', 200, 802, 25, '#fff', { a: 'center', w: 650 });
  },
  way(p, d) {
    p.inset(0, 0, 400, 560, 0, () => maps.reach(p, { tint: d.tint, bare: true }));
    p.line(
      '#fff',
      [
        [60, 480],
        [130, 380],
        [120, 250],
        [300, 190],
      ],
      18,
      true,
    );
    p.line(
      d.tint,
      [
        [60, 480],
        [130, 380],
        [120, 250],
        [300, 190],
      ],
      10,
      true,
    );
    p.box('#fff', 0, 500, 400, 400, 34);
    p.text('Home in 24 min', 28, 562, 34, '#16202c', { w: 700 });
    [
      ['walk', 'Walk to Linden Sq', '4'],
      ['bus', '12 to Hospital', '15'],
      ['walk', 'Then left, 300 m', '5'],
    ].forEach(([ic, s, m], i) => {
      p.icon(ic, 46, 612 + i * 60, 32, i === 1 ? d.tint : '#7b8288');
      p.text(s, 80, 620 + i * 60, 24, '#16202c', { w: 500 });
      p.text(m, 370, 620 + i * 60, 24, '#7b8288', { a: 'right' });
    });
    p.box('#16202c', 20, 782, 360, 58, 29);
    p.text('Go', 200, 820, 25, '#fff', { a: 'center', w: 650 });
  },
  ticket(p, d) {
    p.fill(d.tint, 0, 0, 400, 860);
    p.box('#fffaf0', 30, 110, 340, 600, 28);
    p.text('Day ticket', 60, 176, 36, '#16202c', { w: 700 });
    p.text('Zones 1 to 3, until 03:00', 60, 210, 20, '#7b8288');
    const r = rng(p.seed);
    for (let y = 0; y < 17; y++)
      for (let x = 0; x < 17; x++)
        if (r() > 0.5 || ((x < 5 || x > 11) && y < 5) || (x < 5 && y > 11)) p.fill('#16202c', 64 + x * 16, 250 + y * 16, 16, 16);
    for (const [x, y] of [
      [0, 0],
      [12, 0],
      [0, 12],
    ]) {
      p.fill('#fffaf0', 64 + x * 16 + 12, 250 + y * 16 + 12, 56, 56);
      p.fill('#16202c', 64 + x * 16 + 26, 250 + y * 16 + 26, 28, 28);
    }
    p.dash(
      '#d8d0bf',
      [
        [40, 560],
        [360, 560],
      ],
      3,
      [9, 9],
    );
    p.dot(d.tint, 30, 560, 18);
    p.dot(d.tint, 370, 560, 18);
    p.text('5 h 12 min left', 200, 636, 32, '#16202c', { a: 'center', w: 650 });
    p.text('Hold it to the reader', 200, 780, 24, '#fff', { a: 'center' });
  },
  late(p) {
    p.fill('#16202c', 0, 0, 400, 860);
    p.text('The 9 is stuck', 28, 126, 40, '#fff', { w: 700 });
    p.para('A swan is sitting on the tram lines at Mill Lane.', 28, 176, 340, 25, 34, '#a9b4bf');
    p.box('#22303f', 20, 280, 360, 230, 24);
    p.line(
      '#9fb3c4',
      [
        [60, 430],
        [180, 430],
        [330, 430],
      ],
      10,
    );
    p.oval('#fff', 196, 396, 44, 24);
    p.line(
      '#fff',
      [
        [230, 394],
        [252, 372],
        [240, 338],
        [256, 330],
      ],
      10,
      true,
    );
    p.shape('#f0ac2b', [
      [256, 324],
      [276, 332],
      [256, 338],
    ]);
    ['Walk, 18 min', 'Take the 12, 9 min', 'Wait with the swan'].forEach((s, i) => {
      p.box(i === 1 ? '#f0ac2b' : '#22303f', 20, 548 + i * 88, 360, 74, 22);
      p.text(s, 44, 594 + i * 88, 25, i === 1 ? '#16202c' : '#fff', { w: 600 });
    });
  },
  shop(p, d) {
    const k = thing(p, d);
    p.fill('#fff', 0, 0, 400, 860);
    p.clip(0, 0, 400, 470, 0, () => {
      p.fill(BACK[p.seed % 5], 0, 0, 400, 470);
      THINGS[k](p, 200, 400, 0.62, d.tint);
    });
    p.text(NAMES[k], 28, 530, 36, '#1d1c1a', { w: 700 });
    p.text('48', 372, 530, 36, '#1d1c1a', { a: 'right', w: 600 });
    p.para('Made in one piece. Lasts longer than the table.', 28, 572, 330, 22, 30, '#77736b');
    [d.tint, '#4d6b5c', '#e3b04b', '#2f3033'].forEach((c, i) => {
      p.dot(c, 50 + i * 60, 676, 20);
      if (!i) p.ring('#1d1c1a', 50, 676, 28, 3);
    });
    p.box('#1d1c1a', 20, 762, 360, 66, 33);
    p.text('Buy with one tap', 200, 803, 24, '#fff', { a: 'center', w: 650 });
  },
};
const PRICE = { lamp: '48', kettle: '64', cup: '12', chair: '129', vase: '55' };
const WHY = {
  lamp: 'One sheet of steel, bent twice. It has no screws to lose.',
  kettle: 'Boils a litre in four minutes, and the handle stays cool.',
  cup: 'Thick at the bottom, thin at the rim. Survives the dishwasher.',
  chair: 'Bent beech and four bolts. You can sit in it all evening.',
  vase: 'Heavy enough for tall flowers. Thrown and glazed by hand.',
};
export const ui = {
  app(p, d) {
    const c = d.back || [mix(d.tint, '#ffffff', 0.72), '#16202c', '#f1e9d8'][p.seed % 3],
      K = Object.keys(SCREENS),
      first = Math.max(0, K.indexOf(d.screen || K[p.seed % 4])),
      dark = c === '#16202c';
    p.fill(c);
    if (p.tiny) return phone(p, 610, 40, 1.3, (q) => SCREENS[K[first]](q, d));
    phone(p, 140, 130, 0.86, (q) => SCREENS[K[(first + 1) % 4]](q, d), K[(first + 1) % 4] === 'late');
    phone(p, 1110, 130, 0.86, (q) => SCREENS[K[(first + 2) % 4]](q, d), K[(first + 2) % 4] === 'late');
    phone(p, 596, 46, 1.03, (q) => SCREENS[K[first]](q, d), K[first] === 'late');
    p.text(d.title, 60, 78, 32, dark ? '#fff' : '#16202c', { w: 600, max: 480 });
  },
  // one screen, looked at hard
  screen(p, d) {
    const K = Object.keys(SCREENS),
      k = d.screen || K[p.seed % 4];
    p.fill('#eceae4');
    phone(p, 200, 60, 1.02, (q) => SCREENS[k](q, d), k === 'late');
    if (p.tiny) return;
    p.para(d.say || d.title, 780, 240, 700, 66, 74, '#1d2126', { w: 650 });
    (d.points || ['Bigger numbers', 'One thumb is enough', 'Reads well in the rain']).forEach((s, i) => {
      p.dot(d.tint, 798, 520 + i * 84, 20);
      p.icon('check', 798, 520 + i * 84, 26, '#fff', 3);
      p.text(s, 840, 531 + i * 84, 34, '#4d545b');
    });
    p.line(
      d.tint,
      [
        [640, 300],
        [700, 240],
        [750, 226],
      ],
      4,
      true,
    );
    p.ring(d.tint, 600, 336, 48, 6);
  },
  // a shop's page for one thing
  product(p, d) {
    const k = thing(p, d),
      bg = BACK[(p.seed >> 3) % 5];
    p.fill('#fffdf9');
    p.text('Corner', 60, 66, 36, '#1d1c1a', { f: F.young });
    ['Light', 'Kitchen', 'Sit', 'Sale'].forEach((s, i) => p.text(s, 1090 + i * 110, 64, 24, '#77736b'));
    p.icon('bag', 1540, 54, 34, '#1d1c1a');
    p.clip(0, 100, 960, 900, 0, () => {
      p.fill(p.down([mix(bg, '#ffffff', 0.25), bg], 100, 780), 0, 100, 960, 900);
      p.fill(mix(bg, '#000000', 0.06), 0, 780, 960, 220);
      THINGS[k](p, 480, 850, 1.22, d.tint);
    });
    p.text(d.name || NAMES[k], 1030, 300, 74, '#1d1c1a', { f: F.young, max: 520 });
    p.text(d.price || PRICE[k], 1030, 376, 48, '#1d1c1a', { w: 500 });
    p.para(d.words || WHY[k], 1030, 450, 460, 31, 44, '#6b675f');
    [d.tint, '#4d6b5c', '#e3b04b', '#2f3033'].forEach((c, i) => {
      p.dot(c, 1054 + i * 74, 650, 24);
      if (!i) p.ring('#1d1c1a', 1054, 650, 34, 3);
    });
    p.box('#1d1c1a', 1030, 740, 460, 88, 44);
    p.text('Add to bag', 1260, 795, 32, '#fff', { a: 'center', w: 600 });
    p.text('With you on Thursday', 1260, 880, 26, '#6b675f', { a: 'center' });
  },
  packshot(p, d) {
    const k = thing(p, d);
    studio(p, d.back || BACK[p.seed % 5], 640);
    const r = p.seed >> 2;
    p.alpha(0.16, () =>
      p.shape('#fff', [
        [200 + (r % 5) * 70, 0],
        [620 + (r % 5) * 70, 0],
        [1040 + (r % 5) * 70, 640],
        [560 + (r % 5) * 70, 640],
      ]),
    );
    THINGS[k](p, 800, 850, 1.45, d.tint);
    if (r % 2) THINGS[Object.keys(THINGS)[(p.seed + 2) % 5]](p, 1270, 800, 0.72, ['#4d6b5c', '#e3b04b', '#2f4a5c'][r % 3]);
    if (d.say) p.text(d.say, 70, 940, 34, fade('#1d1c1a', 0.7), { w: 550 });
  },
  sale(p, d) {
    const k = thing(p, d),
      v = p.seed % 3,
      bg = [d.tint, '#f2c94c', '#1f3d36'][v],
      ink = v === 1 ? '#1d1c1a' : '#fff7e6';
    p.fill(bg);
    const s = d.say || ['Light, half off', 'Sit down for less', 'The last forty'][p.seed % 3];
    p.dot(mix(bg, v === 2 ? '#ffffff' : '#000000', 0.12), 1180, 500, 430);
    THINGS[k](p, 1180, 830, 1.35, v === 0 ? '#f2c94c' : d.tint);
    p.para(s, 90, 340, 760, 170, 164, ink, { f: F.young });
    p.text(d.sub || 'Until Sunday, or until they are gone', 96, 880, 38, ink, { w: 500 });
  },
  // people asking things. d.chat: ['?…' them, '!…' us]
  inbox(p, d) {
    p.fill('#f6f4ee');
    p.fill('#ebe7dd', 0, 0, 470, H);
    const N = d.who || ['Order 1204', 'Order 1187', 'Order 1190', 'Order 1211', 'Order 1165', 'Order 1213'],
      Q = d.asks || [
        'Is the switch on the left?',
        'It arrived in two pieces',
        'Can I bring it back?',
        'Does it come in green?',
        'Thank you, it is lovely',
        'Where is my parcel?',
      ];
    p.text(d.title, 34, 72, 32, '#1d1c1a', { w: 700, max: 410 });
    for (let i = 0; i < 6; i++) {
      const y = 110 + i * 144,
        on = (i + p.seed) % 6 === 1; // the one whose words stand on the right
      if (on) p.box('#fff', 16, y, 440, 132, 16);
      p.dot([d.tint, '#4d6b5c', '#e3b04b', '#7f95a3'][(i + p.seed) % 4], 66, y + 64, 30);
      p.text(N[(i + p.seed) % 6], 114, y + 54, 27, '#1d1c1a', { w: 650 });
      p.text(Q[(i + p.seed) % 6], 114, y + 90, 24, '#7a766c', { max: 330 });
    }
    let y = 90;
    const C = d.chat || [
      '?It arrived in two pieces. It should be one, I think.',
      '!It should. I am sorry. A new one left the shop ten minutes ago.',
      '?That was quick',
      '!Keep the pieces, they make a good plant pot.',
    ];
    for (const s of C) {
      const me = s[0] === '!',
        L = p.wrap(s.slice(1), 620, 33),
        w = Math.max(...L.map((l) => p.wide(l, 33))) + 64,
        h = L.length * 46 + 44,
        x = me ? 1540 - w : 530;
      p.box(me ? d.tint : '#fff', x, y, w, h, 28);
      L.forEach((l, i) => p.text(l, x + 32, y + 52 + i * 46, 33, me ? '#fff' : '#1d1c1a'));
      y += h + 26;
    }
    p.box('#fff', 530, 890, 1010, 74, 37);
    p.text(d.draft || 'Write back', 566, 937, 29, '#a9a497');
  },
  // a whole page of a site. d.site: which house style
  site(p, d) {
    const v = d.site ?? p.seed % 4;
    if (v === 0) {
      p.fill('#f4efe4');
      p.fill(p.down(['#e6b184', '#f0d6b0'], 0, 640), 0, 0, W, 640);
      for (let i = 0; i < 5; i++)
        p.shape(
          mix('#c0714a', '#54402f', i / 5),
          [[0, 1000], ...Array.from({ length: 18 }, (_, j) => [j * 100, 420 + i * 62 - 130 * noise(j * 0.4 + i * 3, i)]), [1700, 1000]],
          true,
        );
      p.text(d.brand || 'Fjell & Fog', 70, 80, 34, '#2b1c12', { f: F.young });
      ['Huts', 'Paths', 'Bread'].forEach((s, i) => p.text(s, 1230 + i * 110, 78, 26, '#2b1c12'));
      p.para(d.head || 'Sleep where the road ends', 70, 230, 1000, 128, 124, '#2b1c12', { f: F.young });
      p.box('#2b1c12', 70, 850, 300, 84, 42);
      p.text('Find a hut', 220, 903, 31, '#f4efe4', { a: 'center', w: 600 });
    } else if (v === 1) {
      p.fill('#101417');
      p.text(d.brand || 'Evenlight', 70, 82, 34, '#f1f4ee', { w: 700 });
      p.text('Story', 1330, 80, 25, '#8c979b');
      p.box('#f1f4ee', 1420, 44, 120, 54, 27);
      p.text('Buy', 1480, 80, 25, '#101417', { a: 'center', w: 650 });
      p.glow('#f2b56a', 800, 640, 760, 0.55);
      THINGS.lamp(p, 800, 960, 1.18, '#c9824a');
      p.text(d.head || 'Evening, on purpose', 800, 268, 116, '#f1f4ee', { a: 'center', w: 600 });
      p.text(d.sub || 'A lamp that dims itself as the sun goes', 800, 330, 34, '#a9b1ad', { a: 'center' });
    } else if (v === 2) {
      p.fill('#d94f30');
      p.para(d.head || 'Bread that takes three days', 60, 250, 1100, 190, 172, '#ffeecf', { f: F.cond, w: 600 });
      p.text(d.brand || 'Slow Oven', 1540, 90, 40, '#ffeecf', { f: F.cond, w: 600, a: 'right' });
      for (let i = 0; i < 3; i++) {
        p.oval('rgba(60,10,0,.25)', 1240 + (i - 1) * 60, 880 - i * 118, 260, 60);
        p.oval('#8a4a1f', 1230 + (i - 1) * 60, 840 - i * 118, 250, 92);
        p.oval('#c98444', 1224 + (i - 1) * 60, 824 - i * 118, 236, 76);
        for (let j = 0; j < 4; j++)
          p.line(
            '#f3d39c',
            [
              [1080 + j * 80 + (i - 1) * 60, 800 - i * 118],
              [1140 + j * 80 + (i - 1) * 60, 850 - i * 118],
            ],
            9,
          );
      }
      p.text(d.sub || 'Collect at seven. Gone by nine.', 66, 930, 38, '#ffeecf', { w: 550 });
    } else {
      p.fill('#e4ebe6');
      p.box('#ffffff', 60, 60, 1480, 880, 26);
      p.text(d.brand || 'Ferry', 110, 142, 38, '#12362f', { w: 700 });
      p.para(d.head || 'Send big files without thinking about it', 110, 300, 700, 88, 92, '#12362f', { w: 620 });
      p.para(d.sub || 'Drop it. Share one word. It is gone after a week.', 110, 700, 560, 34, 46, '#5e7871');
      p.box('#12362f', 110, 820, 250, 76, 38);
      p.text('Drop a file', 235, 868, 28, '#fff', { a: 'center', w: 600 });
      p.box('#cfe0d8', 880, 130, 600, 740, 26);
      for (let i = 0; i < 5; i++)
        p.shape(
          i % 2 ? '#12362f' : '#2f7a68',
          [
            [880, 600 + i * 58],
            ...Array.from({ length: 13 }, (_, j) => [880 + j * 50, 590 + i * 58 + 16 * Math.sin(j * 0.9 + i * 1.6 + p.t)]),
            [1480, 870],
            [880, 870],
          ],
          true,
        );
      p.box('#f2b53a', 1080, 380, 220, 170, 14);
      p.shape('#e29b1c', [
        [1080, 394],
        [1190, 480],
        [1300, 394],
        [1300, 380],
        [1080, 380],
      ]);
    }
  },
  // buttons, fields, switches: alive on one board
  parts(p, d) {
    const night = p.seed % 3 === 0,
      paper = night ? '#17201d' : '#f4efe4',
      card = night ? '#212d29' : '#fffcf5',
      ink = night ? '#f1ebdd' : '#1f2a26',
      dim = night ? '#8fa39b' : '#847d6e',
      leaf = night ? '#7fc4a3' : d.tint,
      on = night ? '#17201d' : '#fff';
    p.fill(paper);
    const B = (x, y, w, h) => p.box(card, x, y, w, h, 28);
    B(50, 50, 480, 420);
    p.box(leaf, 90, 96, 400, 88, 24);
    p.text(d.verb || 'Save it', 290, 152, 34, on, { a: 'center', w: 650 });
    p.edge(leaf, 90, 208, 400, 88, 24, 4);
    p.text('Not now', 290, 264, 34, leaf, { a: 'center', w: 650 });
    p.text('Delete for good', 290, 380, 34, '#d5633d', { a: 'center', w: 650 });
    B(560, 50, 490, 420);
    p.text('Where to?', 600, 120, 28, dim);
    p.edge(leaf, 600, 144, 410, 88, 20, 5);
    p.text('Glassw', 630, 200, 34, ink);
    if (Math.sin(p.t * 5) > 0) p.fill(leaf, 632 + p.wide('Glassw', 34), 166, 4, 44);
    ['Glassworks', 'Glass Lane'].forEach((s, i) => p.text(s, 630, 298 + i * 66, 34, i ? dim : ink));
    B(1080, 50, 470, 420);
    [
      ['Quiet at night', 1],
      ['Big letters', 0],
      ['Say it aloud', 1],
    ].forEach(([s, v], i) => {
      const y = 116 + i * 118;
      p.text(s, 1116, y + 34, 32, ink);
      p.box(v ? leaf : mix(card, dim, 0.4), 1410, y - 4, 104, 56, 28);
      p.dot('#fff', v ? 1484 : 1440, y + 24, 22);
    });
    B(50, 500, 730, 450);
    const day = 3 + (p.seed % 20);
    'MTWTFSS'.split('').forEach((s, i) => p.text(s, 120 + i * 98, 570, 26, dim, { a: 'center' }));
    for (let i = 0; i < 28; i++) {
      const x = 120 + (i % 7) * 98,
        y = 640 + Math.floor(i / 7) * 82;
      if (i >= day && i < day + 4) p.box(mix(card, leaf, 0.25), x - 49, y - 42, 98, 62, 0);
      if (i === day || i === day + 3) p.dot(leaf, x, y - 11, 37);
      p.text(i + 1, x, y, 31, i === day || i === day + 3 ? on : ink, { a: 'center' });
    }
    B(810, 500, 740, 450);
    p.box(mix(card, leaf, 0.2), 850, 540, 180, 180, 26);
    p.icon(['leaf', 'sun', 'drop'][p.seed % 3], 940, 630, 96, leaf, 1.6);
    p.text('Water the ferns', 1066, 606, 38, ink, { w: 650 });
    p.text('Every four days', 1066, 654, 30, dim);
    p.box(mix(card, dim, 0.35), 850, 790, 660, 12, 6);
    const k = 0.5 + 0.3 * Math.sin(p.t * 0.6 + p.seed);
    p.box(leaf, 850, 790, 660 * k, 12, 6);
    p.dot('#fff', 850 + 660 * k, 796, 27);
    p.dot(leaf, 850 + 660 * k, 796, 17);
    p.text('Dry', 850, 880, 28, dim);
    p.text('Soaked', 1510, 880, 28, dim, { a: 'right' });
  },
  ramps(p, d) {
    const B = [d.tint, '#d5633d', '#e0a52e', '#3d6d8f', '#8c4a5e', '#6d7468'];
    p.fill('#ffffff');
    B.forEach((b, j) => {
      for (let i = 0; i < 10; i++) {
        const k = i / 9,
          col = k < 0.55 ? mix('#fdfaf3', b, k / 0.55) : mix(b, '#10140f', (k - 0.55) / 0.62),
          x = p.tiny ? i * 160 : 220 + i * 138,
          y = j * 167;
        p.fill(col, x, y, p.tiny ? 161 : 139, 168);
        if (!p.tiny) p.text(i === 5 ? 'Aa' : '', x + 69, y + 98, 40, '#fff', { a: 'center', w: 650 });
      }
      if (!p.tiny) p.text(['Leaf', 'Clay', 'Straw', 'Sea', 'Plum', 'Stone'][j], 40, j * 167 + 94, 34, '#1f2a26', { w: 600 });
    });
    if (!p.tiny && d.say) {
      p.box('#1f2a26', 220 + 138 * 4 - 4, 167 * (p.seed % 6) + 4, 560, 74, 12);
      p.text(d.say, 220 + 138 * 4 + 26, 167 * (p.seed % 6) + 52, 31, '#fff', { w: 550, max: 510 });
    }
  },
  type(p, d) {
    const v = p.seed % 4,
      f = [F.ui, F.serif, F.young, F.cond][v],
      [bg, ink] = [
        ['#f4efe4', '#1f2a26'],
        ['#1f2a26', '#f4efe4'],
        [d.tint, '#fff8ea'],
        ['#e0a52e', '#23180a'],
      ][(p.seed >> 2) % 4];
    p.fill(bg);
    p.text('Rag', 60, 620, 720, ink, { f, w: 600, max: 1480 });
    p.fill(fade(ink, 0.4), 60, 620, 1480, 3);
    p.fill(fade(ink, 0.4), 60, 260, 1480, 3);
    p.text(d.title, 60, 90, 34, ink, { w: 550 });
    p.text(d.say || 'Open enough to read on a moving bus', 60, 850, 58, ink, { f, w: 450 });
    p.text('0123456789  &?!,.', 60, 930, 50, fade(ink, 0.7), { f, w: 450 });
  },
  icons(p, d) {
    const K = 'home bell map person gear sun leaf drop bolt mail lock chart book key star cloud wave heart bag bus walk clock search play'.split(' '),
      dark = p.seed % 2;
    p.fill(dark ? '#1f2a26' : '#f4efe4');
    const on = p.seed % 24;
    K.forEach((k, i) => {
      const x = 130 + (i % 6) * 268,
        y = 128 + Math.floor(i / 6) * 248,
        hot = i === on;
      p.box(hot ? d.tint : dark ? '#2a3833' : '#fffcf5', x - 112, y - 104, 224, 208, 30);
      p.icon(k, x, y, 108, hot ? '#fff' : dark ? '#f4efe4' : '#1f2a26', p.tiny ? 2.6 : 1.7);
    });
  },
  // what it was, what it is
  before(p, d) {
    p.fill('#c9cbc8');
    p.fill(mix(d.tint, '#ffffff', 0.8), 800, 0, 800, H);
    p.text('Before', 60, 84, 32, '#6e716e', { w: 600 });
    p.text('After', 860, 84, 32, '#1f2a26', { w: 600 });
    p.box('#ffffff', 120, 170, 560, 660, 4);
    p.fill('#5b74b8', 120, 170, 560, 70);
    p.text('PAYMENT INFORMATION FORM', 140, 216, 27, '#fff', { w: 500 });
    for (let i = 0; i < 7; i++) {
      p.text(['Title *', 'First name *', 'Last name *', 'Address 1 *', 'Address 2', 'Card no. *', 'Fax'][i], 150, 292 + i * 62, 22, '#8a8d8a');
      p.edge('#b5b8b5', 340, 264 + i * 62, 300, 42, 2, 2);
    }
    p.box('#9da09d', 250, 760, 130, 44, 3);
    p.box('#9da09d', 400, 760, 130, 44, 3);
    p.sheet('#ffffff', 910, 170, 580, 660, 40, 1);
    p.text(d.a || 'Pay 48', 970, 290, 76, '#1f2a26', { w: 700 });
    p.text(d.b || 'Hat lamp, with you Thursday', 970, 344, 29, '#7b847f');
    p.box('#f1f3ef', 950, 410, 500, 110, 24);
    p.box(d.tint, 976, 438, 82, 54, 9);
    p.text('ends in 0417', 1084, 476, 31, '#1f2a26', { w: 550 });
    p.box('#1f2a26', 950, 680, 500, 104, 52);
    p.text('Pay', 1200, 745, 38, '#fff', { a: 'center', w: 650 });
    p.text(d.say || '7 fields fewer, 31% more finish', 860, 930, 38, '#1f2a26', { w: 650 });
  },
};
