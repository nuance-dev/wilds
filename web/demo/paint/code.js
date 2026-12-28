// Editors, diffs, terminals and what a compiler thinks about.
import { F, H, W, fade, lerp, mix, noise, rng, wave } from './pen.js';
import { SNIPS } from './snips.js';

export const THEMES = [
  { bg: '#1b2024', side: '#15191c', ink: '#e6e3da', dim: '#6d777d', key: '#e8a45c', str: '#9dc48a', num: '#7fc1cf', fn: '#f0d58a', hot: '#262d32' },
  { bg: '#fbf9f3', side: '#f0ece2', ink: '#2f3133', dim: '#a5a298', key: '#b4452f', str: '#4b7f4f', num: '#2f6f94', fn: '#7a5a14', hot: '#f1ebda' },
  { bg: '#10253a', side: '#0c1d2f', ink: '#dfe9ef', dim: '#5c7a92', key: '#ff9e7a', str: '#a5d6a0', num: '#f4cf73', fn: '#7fd0e6', hot: '#17324c' },
  { bg: '#231d1b', side: '#1b1614', ink: '#eadfd2', dim: '#85766b', key: '#e0775a', str: '#b9bf7a', num: '#dca36a', fn: '#e9c78f', hot: '#302825' },
];
const KEYS =
  /(\/\/.*|#(?![0-9a-fA-F]{3}).*|--.*)|("[^"]*"|'[^']*'|`[^`]*`)|\b(const|let|var|function|return|import|export|from|class|if|else|for|while|of|in|await|async|new|def|self|pub|fn|use|struct|match|test|expect|select|where|group|by|order|vec2|vec3|float|uniform|void|None|True|False|true|false|and|or|not|mut|impl|enum|with|as|join|on)\b|(#[0-9a-fA-F]{3,6}|\b\d[\d.]*\b)|([A-Za-z_]\w*)(?=\()/g;
export function ink(p, s, x, y, size, T) {
  if (size * p.k < 3.4) {
    const n = s.length - s.trimStart().length;
    p.text(s.trimStart(), x + n * size * 0.6, y, size, /^\s*(\/\/|#)/.test(s) ? T.dim : T.ink, { f: F.mono });
    return;
  }
  p.set(size, { f: F.mono, w: 450 });
  const c = p.c,
    cw = c.measureText('0').width;
  c.textAlign = 'left';
  const put = (t, col, at) => {
    c.fillStyle = col;
    c.fillText(t, x + at * cw, y);
  };
  let at = 0;
  for (const m of s.matchAll(KEYS)) {
    if (m.index > at) put(s.slice(at, m.index), T.ink, at);
    put(m[0], m[1] ? T.dim : m[2] ? T.str : m[3] ? T.key : m[4] ? T.num : T.fn, m.index);
    at = m.index + m[0].length;
  }
  if (at < s.length) put(s.slice(at), T.ink, at);
}
const snip = (d, p) => SNIPS[d.snip] || Object.values(SNIPS)[p.seed % Object.keys(SNIPS).length];

export const code = {
  code(p, d) {
    const T = THEMES[d.theme ?? p.seed % 4],
      S = snip(d, p),
      L = S.src,
      side = p.tiny ? 0 : 300,
      n = Math.min(L.length, p.tiny ? 13 : 20),
      lh = (H - (p.tiny ? 40 : 96)) / n,
      size = Math.min(34, lh * 0.66),
      hot = (S.hot ?? 4) + 0;
    p.fill(T.bg);
    if (side) {
      p.fill(T.side, 0, 0, side, H);
      p.fill(T.side, 0, 0, W, 64);
      p.fill(T.bg, side, 0, 330, 64);
      p.text(S.file, side + 30, 42, 25, T.ink, { w: 550 });
      p.text((S.more || [])[0] || '', side + 366, 42, 25, T.dim);
      (S.tree || ['src', '  main', '  parts', 'tests', 'notes']).forEach((s, i) => {
        const deep = s.length - s.trimStart().length,
          on = s.trim() === S.file;
        if (on) p.fill(T.hot, 0, 92 + i * 46, side, 44);
        p.text(s.trim(), 30 + deep * 14, 122 + i * 46, 25, on ? T.ink : T.dim);
      });
    }
    const y0 = side ? 122 : 60,
      typed = p.t * 9;
    p.fill(T.hot, side, y0 + hot * lh - lh * 0.68, W, lh);
    L.slice(0, n).forEach((s, i) => {
      if (side) p.text(i + 1 + (S.at || 0), side + 62, y0 + i * lh, size * 0.8, T.dim, { f: F.mono, a: 'right' });
      ink(p, s, side + (side ? 92 : 50), y0 + i * lh, size, T);
    });
    if (side && Math.floor(typed) % 10 < 6) p.fill(T.key, side + 92 + L[hot].length * size * 0.6 + 4, y0 + hot * lh - size * 0.86, 4, size * 1.15);
    if (d.say && side) {
      const w = p.wide(d.say, 27, { w: 550 }) + 56;
      p.box(T.key, 1550 - w, 906, w, 58, 10);
      p.text(d.say, 1578 - w, 944, 27, T.bg, { w: 600 });
    }
  },
  diff(p, d) {
    const dark = p.seed % 2,
      T = THEMES[dark ? 0 : 1],
      S = snip(d, p),
      A = S.diff || S.src.slice(0, 12).map((s, i) => (i === 3 ? '-' : i === 4 ? '+' : ' ') + s),
      top = p.tiny ? 0 : 118,
      lh = Math.min(86, (H - top - 20) / A.length),
      size = Math.min(38, lh * 0.56);
    p.fill(T.bg);
    if (top) {
      p.fill(T.side, 0, 0, W, 96);
      p.text(d.title, 44, 60, 34, T.ink, { w: 650, max: 1000 });
      const plus = A.filter((s) => s[0] === '+').length,
        less = A.filter((s) => s[0] === '-').length;
      p.text(`+${plus}`, 1470, 60, 32, dark ? '#7fc58e' : '#2e7d46', { a: 'right', w: 650, f: F.mono });
      p.text(`−${less}`, 1556, 60, 32, dark ? '#ec8268' : '#c0402a', { a: 'right', w: 650, f: F.mono });
    }
    A.forEach((s, i) => {
      const y = top + i * lh,
        k = s[0];
      if (k !== ' ') {
        p.fill(k === '+' ? (dark ? '#223d2c' : '#dcefdc') : dark ? '#4a2822' : '#f8dcd4', 0, y, W, lh + 1);
        p.fill(k === '+' ? '#58a86b' : '#d9583e', 0, y, 12, lh + 1);
      }
      p.text(i + 12 + (S.at || 0), 96, y + lh * 0.68, size * 0.8, T.dim, { f: F.mono, a: 'right' });
      ink(p, s, 124, y + lh * 0.68, size, T);
    });
  },
  // d.run: the command; d.out: lines. A line that starts with + is good, ! is bad, > is big
  term(p, d) {
    const V = [
        ['#101613', '#cfe0d5', '#7fd39c', '#ee7d5c', '#5f7468'],
        ['#1a1423', '#e5dcea', '#f0b85e', '#f2705f', '#75697f'],
        ['#f6f3ea', '#33352f', '#2f7d4f', '#c4432b', '#a09b8b'],
        ['#0e1a28', '#d3dfea', '#74c7e0', '#ff8c69', '#587089'],
      ][p.seed % 4],
      out = d.out || ['+reads old files', '+keeps the light on', '!opens page 900', '+saves twice', '>41 of 42'],
      n = Math.max(7.5, out.length + 3),
      lh = Math.min(112, 900 / n),
      size = lh * 0.52;
    p.fill(V[0]);
    p.text('›', 56, 92, size, V[2], { f: F.mono, w: 700 });
    p.text(d.run || 'test all', 100, 92, size, V[1], { f: F.mono, w: 700 });
    let y = 92 + lh * 1.2;
    out.forEach((s, i) => {
      const k = s[0],
        t = '+!>'.includes(k) ? s.slice(1).replace(/^\+/, '') : s;
      if (k === '>') {
        y += lh * 0.55;
        p.text(t, 56, y + lh * 0.55, size * 1.9, s[1] !== '+' && out.some((q) => q[0] === '!') ? V[3] : V[2], { f: F.mono, w: 700 });
        y += lh * 1.6;
        return;
      }
      if (k === '+') p.icon('check', 74, y - size * 0.32, size * 1.15, V[2], 3);
      if (k === '!') p.icon('cross', 74, y - size * 0.32, size * 1.05, V[3], 3);
      const [a, b] = t.split(' | ');
      p.text(a, k === '+' || k === '!' ? 116 : 56, y, size, k === '!' ? V[3] : V[1], { f: F.mono });
      p.text(b || (k === '+' ? `${4 + ((p.seed >> (i % 9)) % 90)} ms` : ''), 1544, y, size, V[4], { f: F.mono, a: 'right' });
      y += lh;
    });
    if (Math.sin(p.t * 6) > -0.2) p.fill(V[1], 56, Math.min(y - size * 0.8, 940), size * 0.6, size * 1.1);
  },
  // where the time goes
  flame(p, d) {
    p.fill('#fbf7ee');
    p.text(d.say || 'Half the time is spent copying names', 70, 104, 50, '#2c2420', { w: 650 });
    p.text(d.title, 70, 152, 28, '#94887b');
    const N = d.names || ['main', 'read', 'parse', 'expr', 'name', 'copy', 'check', 'types', 'join', 'emit', 'write', 'hash'],
      r = rng(p.seed);
    const go = (x, w, deep, k) => {
      if (deep > 7 || w < 24) return;
      const y = 880 - deep * 92,
        hot = N[k % N.length] === (d.hot || 'copy');
      p.box(hot ? '#d6402a' : mix('#f3c25a', '#e8864a', noise(k * 1.7, deep)), x + 2, y, w - 4, 86, 5);
      if (w > 90) p.text(N[k % N.length], x + 18, y + 54, 30, hot ? '#fff' : '#4a2c14', { f: F.mono, w: 550, max: w - 30 });
      let q = x;
      const n = w > 300 ? 2 + ((r() * 3) | 0) : 1 + ((r() * 2) | 0);
      q += w * 0.03;
      for (let i = 0; i < n; i++) {
        const v = ((w * 0.95) / n) * (0.7 + r() * 0.3);
        go(q, v, deep + 1, k + 1 + i * 3 + ((r() * 2) | 0));
        q += v;
      }
    };
    go(70, 1460, 0, 0);
  },
  // a line of code as the machine sees it
  tree(p, d) {
    p.fill('#22262b');
    const C = ['#f0b45a', '#7fc1cf', '#e6e3da', '#e27a5c'];
    p.text(d.src || 'let lift = wind * cos(slope) + 2', 800, 116, 46, '#e6e3da', { f: F.mono, a: 'center' });
    const node = (s, x, y, col) => {
        const w = Math.max(96, s.length * 26 + 48);
        p.box(col, x - w / 2, y - 40, w, 80, 14);
        p.text(s, x, y + 14, 38, '#22262b', { f: F.mono, a: 'center', w: 600 });
      },
      B = [
        ['let', 800, 240, 0],
        ['lift', 420, 390, 1],
        ['+', 1000, 390, 0],
        ['*', 760, 545, 0],
        ['2', 1240, 545, 2],
        ['wind', 560, 700, 1],
        ['cos', 960, 700, 3],
        ['slope', 960, 860, 1],
      ],
      E = [
        [0, 1],
        [0, 2],
        [2, 3],
        [2, 4],
        [3, 5],
        [3, 6],
        [6, 7],
      ],
      on = Math.floor(p.t * 1.4 + (p.seed % 8)) % 8;
    E.forEach(([a, b]) =>
      p.line(
        b === on ? '#f0b45a' : '#59626b',
        [
          [B[a][1], B[a][2] + 40],
          [B[a][1], B[a][2] + 76],
          [B[b][1], B[b][2] - 76],
          [B[b][1], B[b][2] - 40],
        ],
        b === on ? 8 : 5,
      ),
    );
    B.forEach(([s, x, y, k], i) => node(s, x, y, i === on ? '#ffffff' : C[k]));
    p.text(d.say || 'number', 1100, 868, 32, '#9aa5ad', { f: F.hand });
    p.text(d.title, 60, 950, 28, '#7f8a93');
  },
};
