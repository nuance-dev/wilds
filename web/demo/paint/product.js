// What a young company makes all day: pull requests, dashboards, slides and phone screens. d.brand says whose (see brands.js).
import { BRANDS, appScreen, plan } from './brands.js';
import { THEMES, ink } from './code.js';
import { F, H, W, lerp, mix, wave } from './pen.js';
import { phone } from './ui.js';

const brand = (d) => BRANDS[d.brand || d.about] || BRANDS.sorrel;
const logo = (p, B, x, y, s, col = B.main, word = B.ink) => {
  B.mark?.(p, x, y, s, col);
  p.text(B.name, x + (B.mark ? s * 1.4 : 0), y + s * 0.84, s * 0.98, word, { w: 680, track: -0.02 });
};
const LOOKS = { sorrel: ['home', 'invoice', 'tax', 'card'], lintel: ['list', 'map', 'flat', 'viewing'], tansy: ['calls', 'talk', 'week'] };
// from here on in the letters of the brand
const dress = (p, d) => {
  const B = brand(d);
  [p.big, p.face, p.font] = [B.big, B.face, ''];
  return B;
};
const screenOf = (p, d, B, i = 0) => {
  const L = LOOKS[Object.keys(BRANDS).find((k) => BRANDS[k] === B)],
    at = Math.max(0, L.indexOf(d.screen));
  return L[(at + i) % L.length];
};

export const product = {
  // a pull request: what changes, how it looks, what was checked. d.lines as in a diff
  pr(p, d) {
    const B = brand(d),
      T = { ...THEMES[1], bg: '#ffffff', side: '#f6f7f6', dim: '#a3aaa7' },
      L = d.lines || [];
    p.fill('#ffffff');
    p.box(d.merged ? '#7a4fd0' : '#1f8a4c', 60, 48, d.merged ? 150 : 118, 52, 26);
    p.text(d.merged ? 'Merged' : 'Open', d.merged ? 135 : 119, 83, 27, '#ffffff', { a: 'center', w: 650 });
    p.text(d.title, d.merged ? 234 : 202, 90, 46, '#16191a', { w: 660, max: 1080, track: -0.015 });
    p.text(`#${d.n || 482}`, 1540, 88, 36, '#a3aaa7', { a: 'right' });
    p.text(d.file || 'app.tsx', 60, 168, 27, '#5c6562', { f: F.mono, w: 560 });
    const plus = L.filter((s) => s[0] === '+').length,
      less = L.filter((s) => s[0] === '-').length;
    p.text(`+${plus}`, 862, 168, 27, '#2e7d46', { a: 'right', f: F.mono, w: 650 });
    p.text(`−${less}`, 940, 168, 27, '#c0402a', { a: 'right', f: F.mono, w: 650 });
    const lh = Math.min(66, 650 / L.length);
    p.clip(60, 196, 880, 660, 18, () => {
      p.fill('#f6f7f6', 60, 196, 880, 660);
      L.forEach((s, i) => {
        const y = 200 + i * lh,
          k = s[0];
        if (k !== ' ') {
          p.fill(k === '+' ? '#dcf1e1' : '#fbe0da', 60, y, 880, lh + 1);
          p.fill(k === '+' ? '#4fa868' : '#d9583e', 60, y, 8, lh + 1);
        }
        ink(p, s.slice(1), 92, y + lh * 0.66, 28, T);
      });
    });
    p.clip(980, 128, 560, 728, 26, () => {
      p.fill(B.soft, 980, 128, 560, 728);
      phone(p, 1056, 184, 1.02, (q) => appScreen(q, B, screenOf(p, d, B), d.dark), d.dark);
    });
    p.dot('#1f8a4c', 82, 928, 22);
    p.icon('check', 82, 928, 27, '#ffffff', 3.2);
    p.text(d.checks || 'All 14 checks passed', 120, 939, 31, '#2a302e', { w: 560 });
    if (!d.merged) {
      p.box('#1f8a4c', 1330, 888, 210, 78, 18);
      p.text('Merge', 1435, 938, 32, '#ffffff', { a: 'center', w: 650 });
    }
  },
  // a product's numbers. d.kpi: [[what, value, change]]; d.from, d.to: the curve; d.rows: [[name, value, share 0-1]]
  dash(p, d) {
    const B = dress(p, d),
      K = d.kpi || [],
      card = (x, y, w, h) => p.box('#ffffff', x, y, w, h, 22),
      dim = mix(B.ink, '#ffffff', 0.46);
    p.fill(mix(B.soft, '#ffffff', 0.35));
    const x0 = p.tiny ? 40 : 250;
    if (!p.tiny) {
      logo(p, B, 44, 50, 34);
      ['Overview', 'Customers', 'Money', 'Product', 'Settings'].forEach((s, i) => {
        if (!i) p.box('#ffffff', 28, 122, 194, 54, 14);
        p.text(s, 48, 158 + i * 60, 25, i ? dim : B.ink, { w: i ? 480 : 640 });
      });
    }
    p.text(d.title, x0, 84, 44, B.ink, { w: 670, track: -0.02 });
    p.text(d.when || 'Last 30 days', 1556, 80, 25, dim, { a: 'right' });
    const kw = (1556 - x0 - 24 * (K.length - 1)) / K.length;
    K.forEach(([a, b, c], i) => {
      const x = x0 + i * (kw + 24);
      card(x, 122, kw, 186);
      p.text(a, x + 28, 168, 26, dim, { max: kw - 50 });
      p.text(b, x + 28, 238, 62, B.ink, { w: 680, track: -0.03 });
      p.text(c, x + 28, 284, 26, /^[−-]/.test(c) === !!d.lower?.includes(i) ? '#1f8a4c' : '#c4472b', { w: 620 });
    });
    const w = d.rows ? (1556 - x0) * 0.6 : 1556 - x0,
      y0 = 332,
      top = 446,
      base = 890,
      xa = x0 + 34,
      xb = x0 + w - 34,
      hi = Math.max(d.from, d.to) * 1.16,
      Y = (v) => lerp(base, top, v / hi);
    card(x0, y0, w, 632);
    p.text(d.chart, x0 + 34, y0 + 58, 31, B.ink, { w: 640 });
    for (let i = 0; i < 4; i++) p.fill('#edf0ee', xa, Y((hi * i) / 3.5), xb - xa, 2);
    const curve = (from, to, wob, s) => Array.from({ length: 61 }, (_, i) => [lerp(xa, xb, i / 60), Y(lerp(from, to, (i / 60) ** 1.25) + wob * hi * wave(i * 0.32 + s) * (i < 60 ? 1 : 0))]);
    const now = curve(d.from, d.to, 0.035, p.seed % 9);
    p.alpha(0.13, () => p.shape(B.main, [[xa, base], ...now, [xb, base]]));
    p.line(mix(B.ink, '#ffffff', 0.72), curve(d.from * 0.94, d.before ?? d.from * 1.08, 0.025, 4), 5);
    p.line(B.main, now, 9);
    p.dot('#ffffff', ...now[60], 17);
    p.dot(B.main, ...now[60], 11);
    p.text(d.end || d.to, xb - 6, now[60][1] - 34, 32, B.ink, { a: 'right', w: 680 });
    (d.x || ['1 May', '15 May', '30 May']).forEach((s, i, L) => p.text(s, lerp(xa, xb, i / (L.length - 1)), 934, 24, dim, { a: ['left', 'center', 'right'][i] }));
    if (d.rows) {
      const X = x0 + w + 24,
        wr = 1556 - X;
      card(X, y0, wr, 632);
      p.text(d.list, X + 34, y0 + 58, 31, B.ink, { w: 640, max: wr - 60 });
      const lh = 520 / d.rows.length;
      d.rows.forEach(([a, b, k], i) => {
        const y = y0 + 96 + i * lh;
        p.text(a, X + 34, y + lh * 0.38, 27, B.ink, { w: 520, max: wr - 170 });
        p.text(b, X + wr - 34, y + lh * 0.38, 27, B.ink, { a: 'right', w: 640 });
        p.box('#edf0ee', X + 34, y + lh * 0.56, wr - 68, 14, 7);
        p.box(i ? mix(B.main, '#ffffff', 0.45) : B.main, X + 34, y + lh * 0.56, (wr - 68) * k, 14, 7);
      });
    }
  },
  // one slide of a pitch. d.slide: 'number' | 'compare' | 'steps' | 'title'
  deck(p, d) {
    const B = dress(p, d),
      k = d.slide || 'number',
      dark = k === 'number' || k === 'title',
      bg = k === 'number' ? B.main : k === 'title' ? B.ink : B.paper,
      col = dark ? '#ffffff' : B.ink,
      dim = mix(col, bg, 0.36);
    p.fill(bg);
    logo(p, B, 80, 70, 38, dark ? '#ffffff' : B.main, col);
    p.text(d.page || '4', 1520, 102, 27, dim, { a: 'right', w: 560 });
    if (k === 'title') {
      p.para(d.say, 80, 440, 820, 104, 108, col, { w: 680, track: -0.035 });
      p.text(d.sub, 80, 900, 36, dim);
      phone(p, 1060, 140, 1.02, (q) => appScreen(q, B, screenOf(p, d, B)));
    } else if (k === 'number') {
      const s = Math.min(430, (1440 / p.wide(d.big, 100, { w: 700 })) * 100 * 0.97);
      p.text(d.big, 72, 610, s, col, { w: 700, track: -0.045, max: 1460 });
      p.para(d.say, 84, 770, 1250, 62, 74, col, { w: 560, track: -0.015 });
    } else if (k === 'compare') {
      p.para(d.say, 80, 254, 1380, 76, 84, col, { w: 680, track: -0.025 });
      const hi = Math.max(...d.rows.map((r) => r[1])),
        lh = 480 / d.rows.length;
      d.rows.forEach(([a, v, s], i) => {
        const y = 440 + i * lh,
          us = i === d.rows.length - 1;
        p.text(a, 80, y + lh * 0.44, 38, us ? B.ink : dim, { w: us ? 660 : 500 });
        p.box(us ? B.main : mix(B.ink, bg, 0.8), 470, y + lh * 0.08, Math.max(24, (700 * v) / hi), lh * 0.6, 14);
        p.text(s, 496 + Math.max(24, (700 * v) / hi), y + lh * 0.46, 42, us ? B.main : B.ink, { w: 680 });
      });
    } else {
      p.para(d.say, 80, 254, 1380, 76, 84, col, { w: 680, track: -0.025 });
      d.steps.forEach(([a, b], i) => {
        const x = 80 + i * 490;
        p.box(i === d.steps.length - 1 ? B.main : B.soft, x, 420, 460, 470, 32);
        const c = i === d.steps.length - 1 ? '#ffffff' : B.ink;
        p.text(i + 1, x + 40, 506, 54, c, { w: 680 });
        p.para(a, x + 40, 650, 390, 50, 56, c, { w: 660, track: -0.015 });
        p.para(b, x + 40, 790, 390, 30, 40, mix(c, i === d.steps.length - 1 ? B.main : B.soft, 0.25));
      });
    }
  },
  // the app itself, three screens of it. d.dark: at night; d.both: day beside night
  mobile(p, d) {
    const B = dress(p, d),
      night = d.dark && !d.both;
    p.fill(night ? mix(B.ink, '#000000', 0.2) : B.soft);
    if (d.both) p.fill(mix(B.ink, '#000000', 0.2), 800, 0, 800, H);
    const one = (i, x, y, s, dark) => phone(p, x, y, s, (q) => appScreen(q, B, screenOf(p, d, B, i), dark), dark);
    if (d.both) {
      one(0, 200, 72, 1, false);
      one(0, 1000, 72, 1, true);
    } else if (p.tiny) one(0, 560, 50, 1.2, night);
    else {
      one(1, 110, 150, 0.88, night);
      one(2, 1138, 150, 0.88, night);
      one(0, 590, 46, 1.05, night);
    }
  },
  // flats beside each other, by their plans. d.say: why the first one is first
  plans(p, d) {
    const B = dress(p, d),
      n = p.seed % 4;
    p.fill(B.soft);
    p.text(d.say || d.title, 60, 104, 54, B.ink, { w: 680, track: -0.02 });
    plan(p, B, 60, 160, 900, 780, n, { bg: B.pick || B.soft, names: 1, r: 34, pad: 0.08 });
    [1, 2].forEach((i) => plan(p, B, 990, 160 + (i - 1) * 400, 550, 380, n + i, { r: 34, pad: 0.1 }));
  },
};
