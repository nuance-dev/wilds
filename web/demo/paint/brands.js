// Three young companies of the demo: their colours, their marks, and the screens of their apps (each 400 x 860).
import { F, TAU, mix, rng } from './pen.js';

export const BRANDS = {
  sorrel: {
    name: 'Sorrel',
    big: F.funnel,
    face: F.instrument,
    ink: '#0f1a12',
    paper: '#f7f9f5',
    soft: '#dfe6dc',
    main: '#0f6b3c',
    tax: '#f0532d',
    night: { bg: '#0a0f0c', card: '#1b241e', ink: '#eff6ee', main: '#8df0a6', tax: '#ff7a4d', on: '#0a0f0c' },
    // a leaf
    mark(p, x, y, s, col) {
      const c = p.c;
      c.beginPath();
      c.moveTo(x + s * 0.5, y - s * 0.02);
      c.bezierCurveTo(x + s * 1.02, y + s * 0.3, x + s * 0.96, y + s * 0.86, x + s * 0.5, y + s);
      c.bezierCurveTo(x + s * 0.04, y + s * 0.86, x - s * 0.02, y + s * 0.3, x + s * 0.5, y - s * 0.02);
      c.fillStyle = col;
      c.fill();
    },
  },
  lintel: {
    name: 'Lintel',
    big: F.rethink,
    face: F.rethink,
    ink: '#0b1230',
    paper: '#ffffff',
    soft: '#e7eaf4',
    main: '#0068f5',
    tax: '#0068f5',
    pick: '#ffd21f',
    // a beam on two posts
    mark(p, x, y, s, col) {
      p.fill(col, x, y + s * 0.06, s, s * 0.25);
      p.fill(col, x + s * 0.11, y + s * 0.42, s * 0.25, s * 0.53);
      p.fill(col, x + s * 0.64, y + s * 0.42, s * 0.25, s * 0.53);
    },
  },
  tansy: {
    name: 'Tansy',
    big: F.bricolage,
    face: F.schibsted,
    ink: '#430a24',
    paper: '#fff7f9',
    soft: '#ffb3cd',
    main: '#e8175d',
    tax: '#e8175d',
  },
};

// day and night of the same screen
const skin = (B, dark) => {
  const S = dark && B.night ? B.night : { bg: B.paper, card: mix(B.paper, B.soft, 0.45), ink: B.ink, main: B.main, tax: B.tax, on: '#ffffff', pick: B.pick };
  return { ...S, dim: mix(S.ink, S.bg, 0.42), rule: mix(S.card, S.ink, 0.07), good: S.main };
};
const tabs = (p, S, names, on) => {
  p.fill(S.rule, 0, 772, 400, 2);
  names.forEach((n, i) => {
    const x = 400 * ((i + 0.5) / names.length);
    p.box(i === on ? S.main : S.rule, x - 13, 792, 26, 26, 8);
    p.text(n, x, 840, 15, i === on ? S.ink : S.dim, { a: 'center', w: i === on ? 650 : 480 });
  });
};
const button = (p, S, s, y) => {
  p.box(S.main, 28, y, 344, 66, 18);
  p.text(s, 200, y + 42, 23, S.on, { a: 'center', w: 650 });
};

// A flat as its floor plan, drawn into the largest place that fits. Rooms: [x, y, w, h, name], doors: [x, y, along, swing], in tenths.
const PLANS = [
  { w: 14, h: 10, rooms: [[0, 0, 8, 6, 'Living'], [8, 0, 6, 5, 'Bedroom'], [0, 6, 5, 4, 'Kitchen'], [5, 6, 3, 4, 'Bath'], [8, 5, 6, 5, 'Bedroom']], doors: [[8, 3.6, 1, 1], [1.6, 6, 0, 1], [6, 6, 0, 1], [8, 6.6, 1, 1]], bed: [[10.4, 0.6], [10.4, 6.8]], sofa: [1, 0.7] },
  { w: 12, h: 9, rooms: [[0, 0, 7, 9, 'Living'], [7, 0, 5, 5.4, 'Bedroom'], [7, 5.4, 5, 3.6, 'Bath']], doors: [[7, 3.4, 1, 1], [7, 6.4, 1, 1]], bed: [[8.6, 0.6]], sofa: [1, 0.7] },
  { w: 16, h: 10, rooms: [[0, 0, 7, 10, 'Living'], [7, 0, 4.5, 5, 'Bedroom'], [11.5, 0, 4.5, 5, 'Bedroom'], [7, 5, 3.4, 5, 'Bath'], [10.4, 5, 5.6, 5, 'Bedroom']], doors: [[7, 3.4, 1, 1], [12, 5, 0, -1], [7, 6.4, 1, 1], [10.4, 8.2, 1, 1]], bed: [[8, 0.6], [12.5, 0.6], [12.4, 6.4]], sofa: [1, 0.7] },
  { w: 13, h: 10, rooms: [[0, 0, 5, 5, 'Bedroom'], [5, 0, 8, 6, 'Living'], [0, 5, 5, 5, 'Bedroom'], [5, 6, 3.4, 4, 'Bath'], [8.4, 6, 4.6, 4, 'Kitchen']], doors: [[5, 3.4, 1, -1], [5, 5.05, 1, -1], [6, 6, 0, 1], [9.6, 6, 0, 1]], bed: [[1, 0.6], [1, 6.6]], sofa: [6.6, 0.7] },
];
export function plan(p, B, x, y, w, h, n, { bg = '#ffffff', names, r = 0, pad = 0.12 } = {}) {
  const P = PLANS[n % PLANS.length],
    u = Math.min((w * (1 - 2 * pad)) / P.w, (h * (1 - 2 * pad)) / P.h),
    X = (v) => x + (w - P.w * u) / 2 + v * u,
    Y = (v) => y + (h - P.h * u) / 2 + v * u,
    wall = Math.max(2, 0.26 * u);
  p.clip(x, y, w, h, r, () => {
    p.fill(bg, x, y, w, h);
    p.fill('#ffffff', X(0), Y(0), P.w * u, P.h * u);
    P.rooms.forEach(([a, b, c, d, name]) => name === 'Bath' && p.fill(mix(B.soft, '#ffffff', 0.2), X(a), Y(b), c * u, d * u));
    const [sx, sy] = P.sofa;
    p.box(B.soft, X(sx), Y(sy), 4.4 * u, 1.7 * u, 0.3 * u);
    p.box(mix(B.soft, B.ink, 0.12), X(sx), Y(sy), 4.4 * u, 0.6 * u, 0.25 * u);
    P.bed.forEach(([a, b]) => {
      p.box(B.soft, X(a), Y(b), 2.7 * u, 3 * u, 0.25 * u);
      p.box('#ffffff', X(a + 0.25), Y(b + 0.2), 1 * u, 0.7 * u, 0.15 * u);
      p.box('#ffffff', X(a + 1.45), Y(b + 0.2), 1 * u, 0.7 * u, 0.15 * u);
    });
    P.rooms.forEach(([a, b, c, d]) => p.edge(B.ink, X(a), Y(b), c * u, d * u, 0, wall));
    P.doors.forEach(([a, b, down, side]) => {
      const L = 1.3 * u;
      if (down) p.fill('#ffffff', X(a) - wall, Y(b), wall * 2, L);
      else p.fill('#ffffff', X(a), Y(b) - wall, L, wall * 2);
      const [cx, cy] = [X(a), Y(b)],
        [i, j] = down ? [side * L, 0] : [0, side * L];
      p.line(B.ink, [[cx, cy], [cx + i, cy + j]], wall * 0.5);
      p.line(mix(B.ink, '#ffffff', 0.5), Array.from({ length: 9 }, (_, k) => {
        const q = (k / 8) * (TAU / 4);
        return down ? [cx + i * Math.cos(q), cy + L * Math.sin(q)] : [cx + L * Math.sin(q), cy + j * Math.cos(q)];
      }), wall * 0.3);
    });
    if (names) P.rooms.forEach(([a, b, c, d, name]) => p.text(name, X(a + c / 2), Y(b + d - 0.6), 0.62 * u, B.ink, { a: 'center', w: 560, max: c * u * 0.9 }));
  });
}
const FLATS = [
  ['€1,240', 'Canal Street 18', '4 rooms', '88 m²'],
  ['€980', 'Weaver Lane 5', '3 rooms', '70 m²'],
  ['€1,560', 'Mill Quay 41', '3 rooms', '84 m²'],
  ['€1,120', 'Linden Square 7', '3 rooms', '72 m²'],
];
export function city(p, w, h, S, pins, seed = 1) {
  const r = rng(seed + 40);
  p.fill('#e7eaf4', 0, 0, w, h);
  p.shape('#c9d8ff', [[0, h * 0.7], [w * 0.3, h * 0.62], [w * 0.62, h * 0.74], [w, h * 0.6], [w, h * 0.73], [w * 0.6, h * 0.86], [w * 0.3, h * 0.75], [0, h * 0.83]], true);
  p.box('#a8e6b4', w * 0.08, h * 0.12, w * 0.24, h * 0.17, 14);
  p.box('#a8e6b4', w * 0.68, h * 0.36, w * 0.22, h * 0.13, 14);
  for (let i = 1; i < 8; i++) {
    const a = (h * i) / 8 + (r() - 0.5) * 40;
    p.line('#ffffff', [[0, a], [w, a + (r() - 0.5) * 90]], i % 3 ? 7 : 15);
    const b = (w * i) / 8 + (r() - 0.5) * 30;
    p.line('#ffffff', [[b, 0], [b + (r() - 0.5) * 90, h]], i % 3 ? 7 : 15);
  }
  pins.forEach(([x, y, s, on]) => {
    const W0 = p.wide(s, 22, { w: 700 }) + 34;
    p.box('rgba(15,26,44,.18)', x * w - W0 / 2, y * h - 17, W0, 42, 21);
    p.box(on ? S.pick : '#ffffff', x * w - W0 / 2, y * h - 21, W0, 42, 21);
    p.text(s, x * w, y * h + 8, 22, S.ink, { a: 'center', w: 700 });
  });
}
const PINS = [[0.24, 0.3, '€1,240', 1], [0.66, 0.22, '€980'], [0.76, 0.55, '€1,560'], [0.36, 0.52, '€1,120'], [0.2, 0.68, '€870'], [0.58, 0.4, '€1,350']];

const SCREENS = {
  // ---- Sorrel
  home(p, S) {
    p.text('Good morning, Ana', 28, 104, 21, S.dim);
    p.text('€8,214.60', 28, 162, 56, S.ink, { w: 680, track: -0.03 });
    p.box(S.card, 28, 196, 344, 118, 22);
    p.text('Set aside for tax', 50, 238, 19, S.dim);
    p.text('€2,140', 50, 280, 32, S.ink, { w: 660 });
    p.ring(S.rule, 316, 255, 32, 11);
    p.ring(S.tax, 316, 255, 32, 11, -TAU / 4, -TAU / 4 + TAU * 0.72);
    p.text('Today', 28, 366, 19, S.dim);
    [['Studio Noor', 'Invoice 0142', '+€3,200.00', 1], ['Rail', 'Travel', '−€34.20'], ['Paper & Co', 'Materials', '−€61.75'], ['Moss Café', 'With a client', '−€12.40'], ['Bright Print', 'Materials', '−€118.00']].forEach(([a, b, c, up], i) => {
      const y = 392 + i * 74;
      p.box(up ? S.main : S.card, 28, y, 48, 48, 15);
      p.text(a[0], 52, y + 33, 23, up ? S.on : S.ink, { a: 'center', w: 660 });
      p.text(a, 92, y + 21, 20, S.ink, { w: 600 });
      p.text(b, 92, y + 44, 16, S.dim);
      p.text(c, 372, y + 31, 20, up ? S.good : S.ink, { a: 'right', w: 600 });
    });
    tabs(p, S, ['Home', 'Invoices', 'Tax', 'Card'], 0);
  },
  invoice(p, S) {
    p.text('Invoice 0142', 28, 104, 21, S.dim);
    p.text('€3,200.00', 28, 160, 52, S.ink, { w: 680, track: -0.03 });
    p.box(mix(S.good, S.bg, 0.82), 28, 184, 178, 40, 20);
    p.text('Paid this morning', 117, 210, 17, S.good, { a: 'center', w: 620 });
    p.text('Studio Noor', 28, 284, 23, S.ink, { w: 640 });
    p.text('Sent 12 May, due 26 May', 28, 314, 18, S.dim);
    [['Poster series, 3', '€2,100'], ['Lettering', '€800'], ['Print check', '€300']].forEach(([a, b], i) => {
      p.fill(S.rule, 28, 346 + i * 62, 344, 2);
      p.text(a, 28, 386 + i * 62, 20, S.ink);
      p.text(b, 372, 386 + i * 62, 20, S.ink, { a: 'right', w: 600 });
    });
    p.box(S.card, 28, 560, 344, 104, 22);
    p.text('Moved to your tax pot', 50, 602, 19, S.dim);
    p.text('€768.00', 50, 640, 28, S.ink, { w: 660 });
    button(p, S, 'Send a thank you', 688);
    tabs(p, S, ['Home', 'Invoices', 'Tax', 'Card'], 1);
  },
  tax(p, S) {
    p.text('Tax, this year', 28, 104, 21, S.dim);
    p.ring(S.rule, 200, 268, 112, 30);
    p.ring(S.tax, 200, 268, 112, 30, -TAU / 4, -TAU / 4 + TAU * 0.72);
    p.text('72%', 200, 278, 54, S.ink, { a: 'center', w: 680, track: -0.03 });
    p.text('is ready', 200, 310, 19, S.dim, { a: 'center' });
    [['You owe so far', '€2,972'], ['Set aside', '€2,140'], ['Still to come', '€832']].forEach(([a, b], i) => {
      p.text(a, 28, 462 + i * 58, 21, S.dim);
      p.text(b, 372, 462 + i * 58, 23, S.ink, { a: 'right', w: 640 });
      p.fill(S.rule, 28, 484 + i * 58, 344, 2);
    });
    p.text('Due 31 January', 28, 650, 19, S.dim);
    button(p, S, 'Set aside €832', 680);
    tabs(p, S, ['Home', 'Invoices', 'Tax', 'Card'], 2);
  },
  card(p, S) {
    p.text('Your card', 28, 104, 21, S.dim);
    p.box(S.main, 28, 132, 344, 216, 26);
    BRANDS.sorrel.mark(p, 56, 162, 34, S.on);
    p.text('Ana Reyes', 56, 318, 21, S.on, { w: 560 });
    p.text('ends in 0417', 344, 318, 19, S.on, { a: 'right' });
    [['Freeze it', 'Off'], ['Limit a day', '€600'], ['Receipts', 'Ask me'], ['Abroad', 'On, no fee']].forEach(([a, b], i) => {
      p.text(a, 28, 416 + i * 72, 22, S.ink, { w: 560 });
      p.text(b, 372, 416 + i * 72, 20, S.dim, { a: 'right' });
      p.fill(S.rule, 28, 440 + i * 72, 344, 2);
    });
    tabs(p, S, ['Home', 'Invoices', 'Tax', 'Card'], 3);
  },
  // ---- Lintel
  list(p, S) {
    p.box(S.card, 20, 70, 360, 58, 18);
    p.text('3 rooms, up to €1,600', 44, 107, 20, S.ink, { w: 560 });
    FLATS.slice(0, 3).forEach(([a, b, c, d], i) => {
      const y = 148 + i * 210;
      plan(p, BRANDS.lintel, 20, y, 360, 134, i, { bg: i ? S.card : S.pick, r: 18, pad: 0.07 });
      p.text(a, 20, y + 166, 24, S.ink, { w: 700 });
      p.text(`${b}, ${c}, ${d}`, 380, y + 166, 17, S.dim, { a: 'right' });
    });
    tabs(p, S, ['Search', 'Map', 'Saved', 'Viewings'], 0);
  },
  map(p, S) {
    p.clip(0, 0, 400, 772, 0, () => city(p, 400, 772, S, PINS, 3));
    p.box('#ffffff', 20, 70, 360, 58, 18);
    p.text('3 rooms, up to €1,600', 44, 107, 20, S.ink, { w: 560 });
    p.box('#ffffff', 20, 628, 360, 128, 20);
    plan(p, BRANDS.lintel, 32, 640, 138, 104, 0, { bg: S.pick, r: 12, pad: 0.06 });
    p.text('€1,240', 188, 682, 26, S.ink, { w: 700 });
    p.text('Canal Street 18', 188, 712, 17, S.dim);
    tabs(p, S, ['Search', 'Map', 'Saved', 'Viewings'], 1);
  },
  flat(p, S) {
    plan(p, BRANDS.lintel, 0, 0, 400, 330, 0, { bg: S.pick, names: 1, pad: 0.09 });
    p.fill(S.pick, 0, 0, 400, 50);
    p.text('€1,240', 24, 388, 42, S.ink, { w: 700, track: -0.02 });
    p.text('Canal Street 18, third floor', 24, 422, 20, S.dim);
    [['4', 'rooms'], ['88', 'm²'], ['9', 'min to the train']].forEach(([a, b], i) => {
      const x = 24 + [0, 92, 184][i];
      p.text(a, x, 486, 28, S.ink, { w: 660 });
      p.text(b, x, 512, 16, S.dim);
    });
    p.fill(S.rule, 24, 540, 352, 2);
    p.para('South light until six. The bike room has a real lock. Pets are fine, ask about birds.', 24, 580, 350, 20, 31, S.ink);
    button(p, S, 'See it on Thursday', 684);
    tabs(p, S, ['Search', 'Map', 'Saved', 'Viewings'], 0);
  },
  viewing(p, S) {
    p.text('Canal Street 18', 24, 104, 21, S.dim);
    p.text('Pick a time', 24, 150, 40, S.ink, { w: 680, track: -0.02 });
    ['Wed 14', 'Thu 15', 'Fri 16'].forEach((s, i) => {
      p.box(i === 1 ? S.ink : S.card, 24 + i * 120, 184, 110, 62, 18);
      p.text(s, 79 + i * 120, 223, 19, i === 1 ? '#ffffff' : S.ink, { a: 'center', w: 620 });
    });
    ['09:30', '11:00', '12:30', '16:00', '17:30', '18:15'].forEach((s, i) => {
      const x = 24 + (i % 2) * 180,
        y = 282 + Math.floor(i / 2) * 84,
        on = i === 4;
      p.box(on ? S.main : S.bg, x, y, 170, 68, 18);
      if (!on) p.edge(S.rule, x, y, 170, 68, 18, 2);
      p.text(s, x + 85, y + 43, 23, on ? '#ffffff' : i === 1 ? S.dim : S.ink, { a: 'center', w: 620 });
    });
    p.text('Ruth will open the door.', 24, 584, 20, S.ink);
    p.text('Bring nothing. It takes 15 minutes.', 24, 614, 19, S.dim);
    button(p, S, 'Thursday, 17:30', 684);
    tabs(p, S, ['Search', 'Map', 'Saved', 'Viewings'], 3);
  },
  // ---- Tansy
  calls(p, S) {
    p.text('Today', 26, 104, 21, S.dim);
    p.text('41 calls answered', 26, 148, 35, S.ink, { w: 680, track: -0.02 });
    [['09:02', 'New patient, Friday 10:15', 1], ['09:06', 'Moved to Tuesday', 1], ['09:11', 'Chest pain, put through', 2], ['09:14', 'Opening hours', 1], ['09:19', 'Repeat prescription', 1], ['09:21', 'Asked for a person', 0], ['09:27', 'Cancelled, slot offered', 1]].forEach(([a, b, k], i) => {
      const y = 186 + i * 82;
      p.box(k === 2 ? '#e8175d' : S.card, 20, y, 360, 70, 18);
      p.text(a, 40, y + 43, 18, k === 2 ? '#ffd9e5' : S.dim, { w: 560 });
      p.text(b, 104, y + 43, 19, k === 2 ? '#ffffff' : S.ink, { w: 580, max: 226 });
      p.dot(k === 2 ? '#ffffff' : k ? S.good : S.rule, 356, y + 36, 8);
    });
    tabs(p, S, ['Calls', 'Calendar', 'Clinic'], 0);
  },
  talk(p, S) {
    p.text('09:02, 48 seconds', 26, 104, 20, S.dim);
    let y = 134;
    for (const [me, s] of [[1, 'Good morning, Elm Street Clinic. How can I help?'], [0, 'Hi, I need to see someone about my knee.'], [1, 'Friday at 10:15 with Dr Osei is free. Shall I book it?'], [0, 'Yes please.'], [1, 'Done. You will get a text now.']]) {
      const L = p.wrap(s, 250, 20),
        h = L.length * 28 + 30,
        w = Math.max(...L.map((l) => p.wide(l, 20))) + 40,
        x = me ? 20 : 380 - w;
      p.box(me ? S.card : S.main, x, y, w, h, 20);
      L.forEach((l, i) => p.text(l, x + 20, y + 36 + i * 28, 20, me ? S.ink : '#ffffff'));
      y += h + 14;
    }
    p.box(S.bg, 20, 656, 360, 94, 20);
    p.edge(S.good, 20, 656, 360, 94, 20, 2.5);
    p.text('Booked', 42, 694, 18, S.good, { w: 650 });
    p.text('Friday 10:15, Dr Osei', 42, 726, 22, S.ink, { w: 620 });
    tabs(p, S, ['Calls', 'Calendar', 'Clinic'], 0);
  },
  week(p, S) {
    p.text('Dr Osei', 26, 104, 21, S.dim);
    p.text('Friday', 26, 150, 40, S.ink, { w: 680, track: -0.02 });
    [['09:00', 'Ivy Marsh', 'Check-up'], ['09:30', 'Tom Adeyemi', 'Blood test'], ['10:15', 'New patient', 'Knee, by phone', 1], ['11:00', 'Free'], ['11:30', 'Lena Fox', 'Results'], ['12:00', 'Free'], ['14:00', 'Sam Boyle', 'Back pain']].forEach(([a, b, c, on], i) => {
      const y = 184 + i * 82;
      p.text(a, 26, y + 42, 18, S.dim);
      if (c) p.box(on ? S.main : S.card, 96, y, 284, 70, 16);
      else p.edge(S.rule, 96, y, 284, 70, 16, 2);
      p.text(b, 116, y + (c ? 32 : 43), 20, on ? '#ffffff' : c ? S.ink : S.dim, { w: 600 });
      if (c) p.text(c, 116, y + 55, 16, on ? '#ffd9e5' : S.dim);
    });
    tabs(p, S, ['Calls', 'Calendar', 'Clinic'], 1);
  },
};
export function appScreen(p, B, name, dark) {
  const S = skin(B, dark);
  const was = [p.big, p.face, ''];
  [p.big, p.face, p.font] = [B.big, B.face, ''];
  p.fill(S.bg, 0, 0, 400, 860);
  SCREENS[name](p, S);
  [p.big, p.face, p.font] = was;
}
