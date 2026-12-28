// Charts that say what they found, and spreadsheets with real numbers in them.
import { F, H, W, clamp, fade, lerp, mix, noise, rng, smooth, wave } from './pen.js';

// a few chart houses, so that forty charts do not look like one
const house = (p, d) => {
  const t = d.tint;
  return [
    { bg: mix(t, '#ffffff', 0.82), ink: mix(t, '#10140f', 0.86), dim: mix(t, '#5d6664', 0.7), rule: mix(t, '#ffffff', 0.66), face: F.ui, w: 650 },
    { bg: '#f7edda', ink: '#2b2520', dim: '#8d8273', rule: '#e6d9c0', face: F.serif, w: 600 },
    { bg: '#14202a', ink: '#f3f1e9', dim: '#8fa0aa', rule: '#263541', face: F.ui, w: 600, dark: true },
    { bg: mix(t, '#14181a', 0.62), ink: '#fbf6ea', dim: mix(t, '#e6e2d6', 0.72), rule: mix(t, '#14181a', 0.42), face: F.cond, w: 600, dark: true },
  ][d.house ?? p.seed % 4];
};
function head(p, d, S) {
  p.fill(S.bg);
  const size = S.face === F.cond ? 72 : 58,
    L = p.wrap(d.say || d.title || '', 1360, size, { f: S.face, w: S.w }).slice(0, 2);
  L.forEach((l, i) => p.text(l, 90, 122 + i * size * 1.1, size, S.ink, { f: S.face, w: S.w }));
  const y = 122 + (L.length - 1) * size * 1.1;
  if (d.sub) p.text(d.sub, 90, y + 50, 30, S.dim);
  if (d.src !== '') p.text(d.src || 'Own runs, last night', 90, 956, 24, S.dim);
  return y + (d.sub ? 110 : 70);
}
const COLOR = ['#e2603a', '#2f7f9e', '#e0a52e', '#5c8f5a', '#a2415c'];
const label = (v, d) => (d.pre || '') + (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en') : +v.toFixed(d.dp ?? 1)) + (d.unit || '');

export const data = {
  // lines. d.lines: [{ name, from, to, bend, wob }]
  lines(p, d) {
    const S = house(p, d),
      top = head(p, d, S),
      base = 860,
      x0 = 90,
      x1 = 1300,
      A = d.lines || [
        { name: d.a || 'now', from: 30, to: 82 },
        { name: d.b || 'before', from: 34, to: 52 },
      ],
      hi = d.max || Math.max(...A.flatMap((l) => [l.from, l.to, l.peak || 0])) * 1.12,
      lo = d.min || 0,
      Y = (v) => lerp(base, top, (v - lo) / (hi - lo));
    for (let i = 0; i <= 4; i++) {
      const v = lerp(lo, hi, i / 4);
      p.fill(S.rule, x0, Y(v) - 1, x1 - x0, 2);
      if (i) p.text(label(v, { ...d, dp: hi < 4 ? 1 : 0 }), x0, Y(v) - 10, 22, S.dim);
    }
    if (d.limit) {
      p.dash(
        '#e2603a',
        [
          [x0, Y(d.limit)],
          [x1, Y(d.limit)],
        ],
        3,
        [12, 10],
      );
      p.text(d.limitSay || 'limit', x0 + 120, Y(d.limit) - 14, 24, '#e2603a', { w: 600 });
    }
    const ends = [];
    [...A].reverse().forEach((l, j) => {
      const i = A.length - 1 - j,
        col = i === 0 ? (S.dark ? mix(d.tint, '#ffffff', 0.45) : d.tint) : A.length > 2 ? COLOR[i % 5] : S.dim,
        pts = [],
        n = 90;
      for (let k = 0; k <= n; k++) {
        const u = k / n,
          e = l.bend ? u ** l.bend : u,
          v = l.peak
            ? lerp(l.from, l.to, u) + (l.peak - lerp(l.from, l.to, l.when ?? 0.5)) * Math.exp(-(((u - (l.when ?? 0.5)) / (l.wide || 0.14)) ** 2))
            : lerp(l.from, l.to, e);
        pts.push([lerp(x0, x1, u), Y(v + (l.wob ?? 0.04) * (hi - lo) * wave(u * 14 + i * 5 + (p.seed % 50)))]);
      }
      if (i === 0) {
        p.alpha(0.14, () => p.shape(col, [[x0, base], ...pts, [x1, base]]));
        if (d.band)
          p.alpha(0.16, () =>
            p.shape(col, [...pts.map(([x, y], k) => [x, y - 8 - k * 0.7]), ...pts.map(([x, y], k) => [x, y + 8 + k * 0.7]).reverse()]),
          );
      }
      p.line(col, pts, i === 0 ? 8 : 5);
      p.dot(col, ...pts[n], i === 0 ? 13 : 8);
      ends.push({ y: pts[n][1], col, l, i });
    });
    ends
      .sort((a, b) => a.y - b.y)
      .forEach((e, i, L) => {
        if (i) e.y = Math.max(e.y, L[i - 1].y + 74);
        p.text(e.l.name, x1 + 34, e.y + 2, 32, e.col, { w: 650, max: 230 });
        p.text(label(e.l.to, d), x1 + 34, e.y + 36, 27, S.dim);
      });
    (d.x || ['start', 'end']).forEach((s, i, L) =>
      p.text(s, lerp(x0, x1, i / (L.length - 1)), 904, 25, S.dim, { a: i === 0 ? 'left' : i === L.length - 1 ? 'right' : 'center' }),
    );
  },
  // ranked bars. d.rows: [[name, value, mark]]
  bars(p, d) {
    const S = house(p, d),
      top = head(p, d, S),
      R = d.rows || [
        ['One', 9],
        ['Two', 7],
        ['Three', 4],
      ],
      hi = Math.max(...R.map((r) => r[1])),
      step = Math.min(136, (910 - top) / R.length),
      best = d.best ?? 0,
      col = S.dark ? mix(d.tint, '#ffffff', 0.35) : d.tint;
    R.forEach((r, i) => {
      const y = top + i * step,
        w = 860 * (r[1] / hi);
      p.text(r[0], 470, y + step * 0.5, Math.min(38, step * 0.42), i === best ? S.ink : S.dim, { a: 'right', w: i === best ? 650 : 450 });
      p.box(i === best ? col : S.dark ? '#3d4f5c' : mix(S.bg, S.ink, 0.2), 500, y + step * 0.1, w, step * 0.62, 6);
      p.text(label(r[1], d), 516 + w, y + step * 0.52, Math.min(32, step * 0.4), S.ink, { w: 600 });
    });
  },
  // dots with a fitted curve: dose and answer
  dose(p, d) {
    const S = house(p, d),
      top = head(p, d, S),
      base = 850,
      mid = d.mid ?? 0.42,
      f = (u) => 1 / (1 + Math.exp(-(u - mid) * 11)),
      X = (u) => 150 + u * 1180,
      Y = (v) => lerp(base, top + 20, v),
      r = rng(p.seed);
    p.fill(S.rule, X(0), base, 1180, 3);
    for (let i = 1; i <= 4; i++) {
      p.fill(S.rule, X(0), Y(i / 4), 1180, 2);
      p.text(i * 25 + '%', 130, Y(i / 4) + 9, 25, S.dim, { a: 'right' });
    }
    (d.x || ['1', '3', '10', '30', '100 µg']).forEach((s, i) => p.text(s, X(0.08 + i * 0.21), 900, 27, S.dim, { a: 'center' }));
    const col = S.dark ? mix(d.tint, '#ffffff', 0.4) : d.tint,
      pts = Array.from({ length: 60 }, (_, i) => [X(i / 59), Y(f(i / 59) * 0.93)]);
    if (d.b)
      p.dash(
        S.dim,
        pts.map(([x, y], i) => [x, lerp(base, y, 0.62 + i * 0.002)]),
        5,
        [14, 12],
      );
    p.line(col, pts, 8);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 6; j++) {
        const u = 0.08 + i * 0.21;
        p.alpha(0.62, () => p.dot(col, X(u) + (r() - 0.5) * 34, Y(clamp(f(u) * 0.93 + (r() - 0.5) * 0.2, 0.01, 1.02)), 12));
      }
    const pick = d.pick ?? 2,
      px = X(0.08 + pick * 0.21),
      py = Y(f(0.08 + pick * 0.21) * 0.93);
    p.dash(
      S.ink,
      [
        [px, base],
        [px, py],
      ],
      3,
    );
    p.ring(S.ink, px, py, 24, 5);
    p.text(d.mark || 'enough, and no more', px + 42, py + 54, 31, S.ink, { w: 600 });
  },
  // each study a square and its doubt
  forest(p, d) {
    const S = house(p, { ...d, house: d.house ?? p.seed % 2 }),
      top = head(p, d, S),
      R = d.rows || ['Coast', 'Hills', 'City', 'Lake', 'North', 'Camp'],
      step = (870 - top) / (R.length + 1),
      X = (v) => 620 + v * 720;
    p.line(
      S.dim,
      [
        [X(0.62), top - 10],
        [X(0.62), 890],
      ],
      3,
    );
    p.text(d.left || 'helps', X(0.6), 926, 27, S.dim, { a: 'right' });
    p.text(d.right || 'does not', X(0.64), 926, 27, S.dim);
    let sum = 0;
    R.forEach((s, i) => {
      const v = 0.16 + 0.5 * noise(i * 2.3, p.seed % 77),
        e = 0.06 + 0.16 * noise(i * 1.7 + 9, p.seed % 77),
        y = top + (i + 0.5) * step,
        q = 40 - e * 130;
      sum += v;
      p.text(s, 90, y + 11, 32, S.ink, { w: 500 });
      p.text(`${(200 + noise(i, 3 + (p.seed % 9)) * 2400) | 0} people`, 560, y + 10, 25, S.dim, { a: 'right' });
      p.line(
        S.ink,
        [
          [X(v - e), y],
          [X(v + e), y],
        ],
        4,
      );
      p.fill(d.tint, X(v) - q / 2, y - q / 2, q, q);
      p.text(`${Math.round(60 + 30 * (0.7 - v))}%`, 1510, y + 11, 30, S.ink, { a: 'right' });
    });
    const v = sum / R.length,
      y = top + (R.length + 0.45) * step;
    p.fill(S.rule, 90, y - step * 0.5, 1420, 3);
    p.text(d.all || 'All together', 90, y + 12, 34, S.ink, { w: 700 });
    p.shape(d.tint, [
      [X(v - 0.05), y],
      [X(v), y - 24],
      [X(v + 0.05), y],
      [X(v), y + 24],
    ]);
  },
  // a grid of colour, warm where it matters. d.cols, d.rows: names
  heat(p, d) {
    const S = house(p, d),
      top = head(p, d, S) + 34,
      C = d.cols || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      R = d.rows || ['06', '08', '10', '12', '14', '16', '18', '20'],
      w = 1290 / C.length,
      h = (900 - top) / R.length,
      ramp = S.dark ? ['#1c2d39', d.tint, '#ffd98a'] : [mix(S.bg, S.ink, 0.06), mix(d.tint, S.bg, 0.35), mix(d.tint, '#2a0f14', 0.35)];
    C.forEach((s, i) => p.text(s, 220 + (i + 0.5) * w, top - 14, 25, S.dim, { a: 'center', max: w }));
    let hot = [0, 0, 0];
    R.forEach((s, j) => {
      p.text(s, 200, top + (j + 0.5) * h + 9, 26, S.dim, { a: 'right', max: 130 });
      C.forEach((_, i) => {
        const near = d.at ? Math.exp(-(((i - d.at[0]) / (d.at[2] || 1.6)) ** 2) - ((j - d.at[1]) / (d.at[3] || 1.6)) ** 2) : 0,
          v = clamp(
            d.at ? noise(i * 0.9 + (p.seed % 31), j * 1.1) * 0.5 - 0.06 + near * 0.75 : noise(i * 0.62 + (p.seed % 31), j * 0.7) * 1.5 - 0.25,
          );
        if (v > hot[0]) hot = [v, i, j];
        p.box(v < 0.5 ? mix(ramp[0], ramp[1], v * 2) : mix(ramp[1], ramp[2], v * 2 - 1), 220 + i * w + 3, top + j * h + 3, w - 6, h - 6, 5);
      });
    });
    p.edge(S.ink, 220 + hot[1] * w, top + hot[2] * h, w, h, 8, 6);
  },
  // how often: one hump, a line where it should be
  hump(p, d) {
    const S = house(p, d),
      top = head(p, d, S),
      n = 34,
      m = d.mid ?? 0.35 + 0.3 * noise(p.seed % 99, 1),
      col = S.dark ? mix(d.tint, '#ffffff', 0.35) : d.tint;
    for (let i = 0; i < n; i++) {
      const u = i / n,
        h =
          (840 - top) *
          (0.92 * Math.exp(-(((u - m) / 0.14) ** 2)) + (d.tail ? 0.2 * Math.exp(-(((u - 0.86) / 0.06) ** 2)) : 0) + 0.05 * noise(i, p.seed % 7));
      p.fill(u > (d.cut ?? 0.72) ? '#e2603a' : col, 90 + i * 41.5, 850 - h, 37, h);
    }
    p.fill(S.ink, 90, 850, 1411, 3);
    (d.x || ['0', '50', '100']).forEach((s, i, L) =>
      p.text(s, lerp(90, 1500, i / (L.length - 1)), 898, 26, S.dim, { a: i === 0 ? 'left' : i === L.length - 1 ? 'right' : 'center' }),
    );
    const X = 90 + 1411 * (d.cut ?? 0.72);
    p.dash(
      S.ink,
      [
        [X, top + 40],
        [X, 850],
      ],
      3,
    );
    p.text(d.mark || 'too late', X + 18, top + 66, 32, S.ink, { w: 600 });
  },
  // a spreadsheet. d.cols: names, d.rows: [[…]], d.sum: row, d.chart
  sheet(p, d) {
    const C = d.cols || ['Item', 'Need', 'Have', 'Cost'],
      R = d.rows || [],
      g = mix(d.tint, '#1e6b45', 0.35),
      bar = p.tiny ? 0 : 128;
    p.fill('#ffffff');
    if (bar) {
      p.fill('#f4f5f3', 0, 0, W, bar);
      p.fill(g, 0, 0, 12, bar);
      p.text(d.title, 44, 50, 32, '#202422', { w: 650 });
      p.text(d.when || 'Saved a moment ago', 1556, 50, 24, '#8b918d', { a: 'right' });
      p.box('#ffffff', 44, 74, 1512, 42, 6);
      p.text(d.fx || `=SUM(${'BCDEF'[Math.min(4, C.length - 2)]}2:${'BCDEF'[Math.min(4, C.length - 2)]}${R.length + 1})`, 104, 104, 25, '#3b413e', {
        f: F.mono,
      });
      p.text('fx', 60, 104, 26, '#9aa09c', { f: F.serif, i: true });
    }
    const chart = d.chart && !p.tiny ? 560 : 0,
      wide = W - 64 - chart,
      first = Math.max(270, wide * (C.length > 4 ? 0.26 : 0.34)),
      cw = (wide - first) / (C.length - 1),
      n = Math.max(R.length + (d.sum ? 3 : 2), p.tiny ? 6 : 9),
      rh = Math.min(p.tiny ? 150 : 92, (H - bar) / (n + 1)),
      X = (i) => (i ? 64 + first + (i - 1) * cw : 64);
    p.fill('#eceeeb', 0, bar, W, rh * 0.62);
    C.forEach((_, i) => p.text('ABCDEFGH'[i], X(i) + (i ? cw : first) / 2, bar + rh * 0.45, 20, '#8b918d', { a: 'center' }));
    let y = bar + rh * 0.62;
    p.fill(g, 0, y, W - chart, rh);
    const live = [1 + (p.seed % (C.length - 1)), Math.floor(p.seed / 7) % Math.max(1, R.length)];
    const row = (r, j, o = {}) => {
      if (j > 0 && j % 2 && j < 99) p.fill(mix(g, '#ffffff', 0.93), 64, y, W - chart - 64, rh);
      r.forEach((v, i) => {
        const num = i > 0 && (typeof v === 'number' || /^[-+£€$]?[\d.,]+\s?[a-z%°]*$/i.test(v)),
          s = typeof v === 'number' ? v.toLocaleString('en') : v;
        if (d.warn && i === r.length - 1 && d.warn.includes(s)) p.box(mix('#e2603a', '#ffffff', 0.78), X(i) + 6, y + 6, cw - 12, rh - 12, 6);
        p.text(s, num ? X(i) + cw - 20 : X(i) + 18, y + rh * 0.66, Math.min(34, rh * 0.46), o.col || (i ? '#2b302d' : '#111513'), {
          a: num ? 'right' : 'left',
          w: o.w || (i ? 450 : 550),
          max: (i ? cw : first) - 30,
        });
      });
      p.fill('#e7eae7', 0, y + rh - 1, W - chart, 2);
      y += rh;
    };
    row(C, -1, { w: 650, col: '#ffffff' });
    const y0 = y;
    R.forEach((r, j) => row(r, j));
    if (d.sum) {
      p.fill('#f4f5f3', 0, y, W - chart, rh);
      row(d.sum, 99, { w: 700 });
    }
    for (let i = 0; i <= C.length; i++) p.fill('#e7eae7', i === C.length ? W - chart : X(i), bar, 2, H);
    for (; y < H; y += rh) p.fill('#e7eae7', 0, y + rh - 1, W - chart, 2);
    p.fill('#eceeeb', 0, bar + rh * 0.62, 64, H);
    if (!p.tiny) for (let j = 0; bar + rh * (0.62 + j) < H; j++) p.text(j + 1, 32, bar + rh * (1.27 + j), 20, '#8b918d', { a: 'center' });
    if (R.length) {
      const [i, j] = live;
      p.edge(g, X(i), y0 + j * rh, cw, rh, 2, 5);
      p.fill(g, X(i) + cw - 7, y0 + (j + 1) * rh - 7, 14, 14);
    }
    if (chart) {
      p.fill('#f8f9f7', W - chart, bar, chart, H);
      p.text(d.chart, W - chart + 40, bar + 70, 32, '#202422', { w: 650 });
      const V = R.map((r) => parseFloat(String(r[d.by || r.length - 1]).replace(/[^\d.-]/g, '')) || 0),
        hi = Math.max(...V, 1);
      V.forEach((v, j) => {
        p.box(v === hi ? '#e2603a' : g, W - chart + 40 + j * (480 / V.length), 880 - (560 * v) / hi, 480 / V.length - 8, (560 * v) / hi, 5);
        if (V.length < 9) p.text(R[j][0], W - chart + 40 + (j + 0.45) * (480 / V.length), 914, 18, '#8b918d', { a: 'center', max: 470 / V.length });
      });
    }
  },
};
