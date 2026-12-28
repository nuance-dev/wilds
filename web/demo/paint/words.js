// Documents, letters, newspapers, evidence, sources: pages set with care.
import { F, H, W, fade, lerp, mix, noise, rng, wave } from './pen.js';
import { PROSE } from './prose.js';

const prose = (d) => PROSE[d.about] || PROSE.paper;

const HI = '#ffe36e';
function mark(p, x, y, w, h, col = HI) {
  p.c.globalCompositeOperation = 'multiply';
  p.shape(col, [
    [x - 6, y + 3],
    [x + w + 4, y],
    [x + w + 8, y + h - 3],
    [x - 3, y + h],
  ]);
  p.c.globalCompositeOperation = 'source-over';
}
export const words = {
  // a document with changes to take or refuse, and someone's note in the margin
  doc(p, d) {
    p.fill(mix(d.tint, '#e9e5da', 0.45));
    const x = p.tiny ? 260 : 190,
      w = p.tiny ? 1080 : 900;
    p.sheet('#ffffff', x, 60, w, 1000, 3);
    const o = { f: F.serif, w: 420 };
    let y = p.para(d.head || d.title, x + 90, 180, w - 180, 58, 64, '#1f2020', { f: F.serif, w: 640 }) + 16;
    p.text(d.by || 'Draft 6', x + 90, y, 25, '#8e8c86');
    y += 62;
    const B = d.body || [
      'The boiler was reported on the fourth of March and again on the ninth.',
      '-The Tenant is of the opinion that this was inadequate.',
      '+Nobody came for 61 days.',
      'During that time the flat was never warmer than 14 degrees.',
    ];
    B.forEach((s) => {
      const k = s[0],
        t = '+-*'.includes(k) ? s.slice(1) : s,
        y0 = y;
      const col = k === '+' ? '#1f7a4d' : k === '-' ? '#b9b4aa' : '#2c2d2d',
        L = p.wrap(t, w - 180, 33, o);
      L.forEach((l) => {
        if (k === '*') mark(p, x + 90, y - 30, p.wide(l, 33, o), 40);
        p.text(l, x + 90, y, 33, col, o);
        const q = p.wide(l, 33, o);
        if (k === '-')
          p.line(
            '#d2553c',
            [
              [x + 88, y - 10],
              [x + 92 + q, y - 10],
            ],
            3,
          );
        if (k === '+')
          p.line(
            '#1f7a4d',
            [
              [x + 90, y + 8],
              [x + 90 + q, y + 8],
            ],
            2.5,
          );
        y += 48;
      });
      if (k === '+' || k === '-') p.fill(col === '#1f7a4d' ? col : '#d2553c', x + 56, y0 - 30, 5, y - y0 - 6);
      y += 20;
    });
    p.copy(x + 90, y, w - 180, Math.max(0, Math.floor((1010 - y) / 48)), 33, 48, '#2c2d2d', { ...o, prose: prose(d) });
    if (p.tiny) return;
    const N =
      d.notes ||
      (d.about === 'tenant' ? ['Shorter. And give the date.', 'Page 214 says the same'] : ['Say how sure we are', 'Better. Keep this one']);
    N.slice(0, 2).forEach((s, i) => {
      const Y = 330 + i * 250,
        L = p.wrap(s, 280, 28);
      p.sheet('#ffffff', 1150, Y, 340, 92 + L.length * 38, 14, 0.7);
      p.dot([d.tint, '#d98a3b'][i], 1190, Y + 44, 17);
      p.text(d.who?.[i] || ['Judge', 'Scout'][i], 1220, Y + 53, 26, '#1f2020', { w: 650 });
      p.para(s, 1174, Y + 100, 290, 28, 38, '#4b4c4a');
      p.line(
        '#cfcbc0',
        [
          [1150, Y + 44],
          [x + w - 70, Y + 60],
        ],
        2,
      );
    });
  },
  // a scientific page: two columns and a figure
  paper(p, d) {
    p.fill(mix(d.tint, '#c9cdc8', 0.35));
    p.sheet('#ffffff', 250, 46, 1100, 1100, 2, 1.4);
    let y = p.para(d.head || d.title, 330, 150, 940, 50, 56, '#1c1e1e', { f: F.serif, w: 650 });
    p.text(d.by || 'Read and kept, 2 of 41', 330, y + 6, 24, '#8a8f8b', { f: F.serif, i: true });
    y += 56;
    p.fill('#1c1e1e', 330, y - 20, 940, 2);
    const y1 = p.copy(330, y + 24, 450, 6, 24, 34, '#3a3d3c', { f: F.serif, prose: prose(d) });
    p.fill('#f2f1ea', 330, y1 + 6, 450, 290);
    const r = rng(p.seed),
      f = p.seed % 3;
    if (f === 0) for (let i = 0; i < 6; i++) p.fill(i === 4 ? d.tint : '#a9b0ab', 366 + i * 68, y1 + 270 - 210 * (0.3 + r() * 0.7), 46, 210);
    if (f === 1)
      p.line(
        d.tint,
        Array.from({ length: 30 }, (_, i) => [360 + i * 13.5, y1 + 250 - 190 / (1 + Math.exp(-(i - 15) * 0.4))]),
        6,
      );
    if (f === 2) for (let i = 0; i < 50; i++) p.dot(i % 5 ? '#8f9a94' : d.tint, 370 + r() * 370, y1 + 40 + r() * 220, 7);
    if (f !== 2) p.fill('#fff', 330, y1 + 296, 450, 120);
    p.text(d.fig || 'Fig. 2  After 28 days', 330, y1 + 330, 23, '#5b605d', { f: F.serif, i: true });
    p.copy(330, y1 + 380, 450, 9, 24, 34, '#3a3d3c', { f: F.serif, prose: prose(d) });
    p.copy(820, y + 24, 450, 24, 24, 34, '#3a3d3c', { f: F.serif, prose: prose(d) });
    const Y = y + 24 + 34 * (5 + (p.seed % 5));
    mark(p, 820, Y - 26, 452, 104);
    p.at(1296, Y + 10, 1, 0.05, () => {
      p.box('#ffd84d', 0, -44, 246, 150, 3);
      p.para(d.say || 'same dose, half the fever', 22, 6, 210, 34, 42, '#4a3b06', { f: F.hand });
    });
  },
  // something found in the box of papers
  scan(p, d) {
    p.fill('#3a3f3d');
    p.at(800, 540, 1, ((p.seed % 9) - 4) * 0.008, () => {
      const x = -430,
        y = -490;
      p.sheet('#f3eddd', x, y, 860, 1120, 0, 2);
      p.alpha(0.5, () => p.fill(p.down(['#cbbf9f', '#f3eddd'], y, y + 60), x, y, 860, 60));
      const o = { f: F.courier };
      p.text(d.from || 'Hollis & Brand Lettings', x + 80, y + 120, 34, '#26262b', { f: F.serif, w: 650 });
      p.text(d.date || '14 March 2019', x + 780, y + 170, 26, '#26262b', { ...o, a: 'right' });
      let Y = y + 250;
      const B = d.body || [
        'Dear Tenant,',
        'We confirm that the heating will be repaired',
        '*by the end of the month at our cost.*',
        'Until then please use the heater provided.',
        'We regret any inconvenience.',
      ];
      for (const s of B) {
        const hot = s[0] === '*',
          t = s.replaceAll('*', ''),
          L = p.wrap(t, 700, 28, o);
        for (const l of L) {
          if (hot) mark(p, x + 80, Y - 26, p.wide(l, 28, o), 36);
          p.text(l, x + 80, Y, 28, '#2c2c33', o);
          Y += 42;
        }
        Y += 22;
      }
      p.line(
        '#23408f',
        [
          [x + 90, Y + 60],
          [x + 130, Y + 10],
          [x + 140, Y + 70],
          [x + 180, Y + 30],
          [x + 210, Y + 62],
          [x + 330, Y + 34],
        ],
        4,
        true,
      );
      p.at(x + 640, Y + 60, 1, -0.2, () => {
        p.alpha(0.72, () => {
          p.edge('#b2382c', -130, -44, 260, 88, 8, 6);
          p.text(d.stamp || 'RECEIVED', 0, 16, 46, '#b2382c', { f: F.cond, a: 'center', w: 600, track: 0.06 });
        });
      });
      p.text(`p. ${100 + (p.seed % 2200)}`, x + 780, y + 60, 24, '#8a8470', { ...o, a: 'right' });
    });
    if (d.say && !p.tiny) {
      p.at(1310, 250, 1, 0.04, () => {
        p.box('#ffd84d', 0, 0, 250, 170, 3);
        p.para(d.say, 22, 52, 216, 36, 44, '#4a3b06', { f: F.hand });
      });
    }
  },
  // what happened when. d.events: [[date, words, hot]]
  story(p, d) {
    p.fill(mix(d.tint, '#f7f1e4', 0.84));
    p.text(d.say || d.title, 90, 126, 56, '#24221f', { f: F.serif, w: 620 });
    p.text(d.sub || 'Every date has a page behind it', 90, 176, 29, '#8b8478');
    const E = d.events || [
        ['4 Mar', 'Boiler reported'],
        ['9 Mar', 'Reported again'],
        ['28 Mar', 'Promise in writing', 1],
        ['8 May', 'Someone comes'],
        ['20 May', 'Rent goes up', 1],
      ],
      x0 = 150,
      dx = 1300 / (E.length - 1);
    p.fill('#24221f', 90, 560, 1420, 4);
    E.forEach(([a, b, hot], i) => {
      const x = x0 + i * dx,
        up = i % 2 === 0,
        q = up ? 310 : 660,
        col = hot ? '#c8452c' : '#24221f';
      p.line(
        col,
        [
          [x, 562],
          [x, up ? q + 160 : q],
        ],
        3,
      );
      p.dot(mix(d.tint, '#f7f1e4', 0.84), x, 562, 20);
      p.dot(col, x, 562, 13);
      const X = Math.min(Math.max(x - 40, 90), 1240);
      if (hot) p.box('#fff', X - 18, q - 24, 290, 176, 8);
      p.text(a, X, q + 26, 32, col, { w: 700 });
      p.para(b, X, q + 72, 262, 30, 38, '#4b463e');
      if (!hot && (d.pages || !d.events))
        p.text(`p. ${(noise(i * 5, p.seed % 99) * 2200) | 0}`, X, q + 156 - (b.length < 18 ? 38 : 0), 23, '#a49c8d');
    });
  },
  // tomorrow's front page
  front(p, d) {
    const v = p.seed % 2;
    p.fill('#bfb9ad');
    p.sheet('#faf7ef', 330, 30, 940, 1200, 1, 1.6);
    p.text(d.name || 'The Morning Post Bag', 800, 118, 66, '#171614', { f: v ? F.young : F.serif, w: 700, a: 'center' });
    p.fill('#171614', 370, 142, 860, 3);
    p.text(d.date || 'Tuesday, late edition', 370, 174, 22, '#5c574c', { f: F.serif, i: true });
    p.text('Two coins', 1230, 174, 22, '#5c574c', { f: F.serif, i: true, a: 'right' });
    p.fill('#171614', 370, 188, 860, 2);
    const y = p.para(d.head || 'The river gives back a bicycle', 370, 270, v ? 860 : 560, v ? 84 : 70, v ? 86 : 74, '#171614', {
      f: F.serif,
      w: 720,
    });
    const pic = v ? [370, y - 40, 860, 330] : [370, y - 40, 560, 340];
    if (d.pic) p.inset(...pic, 0, () => d.pic(p));
    p.copy(370, pic[1] + pic[3] + 44, 270, 12, 23, 31, '#33302a', { f: F.serif, prose: prose(d) });
    p.copy(665, pic[1] + pic[3] + 44, 270, 12, 23, 31, '#33302a', { f: F.serif, prose: prose(d) });
    if (v) p.copy(960, pic[1] + pic[3] + 44, 270, 12, 23, 31, '#33302a', { f: F.serif, prose: prose(d) });
    else {
      p.fill('#171614', 950, 210, 1.5, 800);
      const z = p.para(d.second || 'Bakers agree on bread, at last', 975, 250, 255, 38, 42, '#171614', { f: F.serif, w: 680 });
      p.copy(975, z + 14, 255, 9, 23, 31, '#33302a', { f: F.serif, prose: prose(d) });
      p.para(d.third || 'Who painted the bus stop?', 975, z + 350, 255, 34, 38, '#171614', { f: F.serif, i: true, w: 560 });
      p.copy(975, z + 450, 255, 10, 23, 31, '#33302a', { f: F.serif, prose: prose(d) });
    }
    if (d.note && !p.tiny) {
      p.at(60, 420, 1, -0.05, () => p.para(d.note, 0, 0, 250, 42, 50, '#a02c1a', { f: F.hand }));
      p.line(
        '#a02c1a',
        [
          [210, 380],
          [300, 330],
          [356, 300],
        ],
        5,
        true,
      );
    }
  },
  // which sources hold. d.list: [[who, says, 'yes'|'no'|'part']]
  sources(p, d) {
    p.fill(mix(d.tint, '#fcfbf7', 0.86));
    let y = p.para(d.say || d.title, 90, 130, 1240, 58, 66, '#1f2422', { f: F.serif, w: 620, most: 2 });
    const L = d.list || [
        ['Harbour office log', 'Gate opened at 04:10', 'yes'],
        ['Two night fishermen', 'Heard it before five', 'yes'],
        ['Council statement', 'Gate was never opened', 'no'],
        ['Power records', 'Pump ran for 41 minutes', 'yes'],
        ['A photo, no date', 'Shows the gate half up', 'part'],
      ],
      C = { yes: ['#2f7d5b', 'holds', 'check'], no: ['#c8452c', 'does not', 'cross'], part: ['#c08a1e', 'half', 'dot'] },
      step = Math.min(128, (940 - y) / L.length);
    L.forEach(([a, b, k], i) => {
      const Y = y + i * step,
        [col, word, ic] = C[k];
      p.fill(mix(d.tint, '#fcfbf7', 0.66), 90, Y, 1420, 2);
      p.dot(col, 122, Y + step * 0.5, 25);
      p.icon(ic, 122, Y + step * 0.5, 34, '#fff', 3);
      p.text(a, 176, Y + step * 0.46, 34, '#1f2422', { w: 650 });
      p.text(b, 176, Y + step * 0.8, 29, '#6c726e');
      p.text(word, 1510, Y + step * 0.6, 31, col, { a: 'right', w: 600 });
    });
  },
  // six ways to say it; one kept
  heads(p, d) {
    p.fill(mix(d.tint, '#ffffff', 0.74));
    const L = d.list || ['The river gives back a bicycle', 'What the flood left on Mill Lane', 'A bicycle, 40 years late', 'It came up with the mud'],
      keep = d.keep ?? p.seed % L.length;
    p.text(d.title, 90, 90, 28, '#8a8578');
    L.slice(0, 5).forEach((s, i) => {
      const on = i === keep,
        y = 210 + i * 165;
      if (on) p.box('#ffffff', 60, y - 86, 1480, 138, 16);
      p.text(s, 100, y, 66, on ? '#1b1d1c' : '#a7a498', { f: F.serif, w: on ? 680 : 480, max: 1260 });
      if (on) p.icon('check', 1470, y - 18, 58, d.tint, 3);
      else if ((i + p.seed) % 2)
        p.line(
          '#d2553c',
          [
            [96, y - 20],
            [100 + Math.min(1260, p.wide(s, 66, { f: F.serif, w: 480 })), y - 24],
          ],
          5,
        );
    });
  },
  // one page, one person. d.body: paragraphs
  letter(p, d) {
    p.fill('#54664f');
    p.at(800, 520, 1, -0.012, () => {
      p.sheet('#fffdf6', -400, -480, 800, 1130, 2, 2);
      let y = -370;
      const o = { f: F.serif, w: 430 };
      p.text(d.date || '12 November', 310, y, 28, '#6d6a60', { ...o, a: 'right' });
      y += 80;
      (
        d.body || [
          'Dear landlord,',
          'The ceiling in the small room has been dripping since the third.',
          'I have put a pot under it. The pot is full.',
          'You promised a plumber in writing. Please send one by Friday.',
          'Yours, and damp,',
        ]
      ).forEach((s) => {
        y = p.para(s, -310, y, 620, 34, 49, '#23231f', o) + 24;
      });
      p.text(d.sign || 'Flat 3', -310, y + 40, 52, '#2a4a8f', { f: F.hand });
    });
    p.at(1290, 220, 1, 0.05, () => p.box('#e7dcc3', 0, 0, 420, 270, 4));
    p.at(1290, 220, 1, 0.05, () =>
      p.line(
        '#c9bb9b',
        [
          [0, 4],
          [210, 150],
          [420, 4],
        ],
        4,
      ),
    );
  },
};
