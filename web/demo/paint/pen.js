// What every demo picture is drawn with. A picture is always 1600 x 1000 units, whatever its real size.
import { PROSE } from './prose.js';
export const W = 1600;
export const H = 1000;
export const TAU = Math.PI * 2;

const files = { Serif: 'serif', Mono: 'mono', Courier: 'courier', Condensed: 'condensed', Hand: 'hand', Young: 'young' };
export const F = {
  ui: '"Host Grotesk", system-ui, sans-serif',
  serif: '"Demo Serif", Georgia, serif',
  mono: '"Demo Mono", ui-monospace, Menlo, monospace',
  courier: '"Demo Courier", "Courier New", monospace',
  cond: '"Demo Condensed", "Arial Narrow", sans-serif',
  hand: '"Demo Hand", cursive',
  young: '"Demo Young", Georgia, serif',
  funnel: '"Demo Funnel", "Host Grotesk", sans-serif',
  instrument: '"Demo Instrument", "Host Grotesk", sans-serif',
  rethink: '"Demo Rethink", "Host Grotesk", sans-serif',
  bricolage: '"Demo Bricolage", "Host Grotesk", sans-serif',
  schibsted: '"Demo Schibsted", "Host Grotesk", sans-serif',
};
// a picture painted before its letters arrive would keep the wrong ones, so wait for them, but not for ever
export async function loadFonts() {
  if (typeof FontFace === 'undefined') return;
  const at = (f) => `url(${new URL(f, import.meta.url)}) format("woff2")`;
  const list = Object.entries(files).map(([n, f]) => new FontFace('Demo ' + n, at(`../fonts/${f}.woff2`), { weight: '200 800' }));
  list.push(new FontFace('Demo Serif', at('../fonts/serif-italic.woff2'), { style: 'italic', weight: '200 800' }));
  for (const f of ['bricolage', 'schibsted', 'funnel', 'instrument', 'rethink'])
    list.push(new FontFace(`Demo ${f[0].toUpperCase()}${f.slice(1)}`, at(`../works/fonts/${f}.woff2`), { weight: '200 800' }));
  list.push(new FontFace('Host Grotesk', at('../../fonts/host.woff2'), { weight: '300 800' }));
  const all = Promise.allSettled(list.map((f) => f.load().then(() => (globalThis.document || self).fonts.add(f))));
  await Promise.race([all, new Promise((done) => setTimeout(done, 2500))]);
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const wave = (x) => Math.sin(x) * 0.5 + Math.sin(x * 2.3 + 1.7) * 0.3 + Math.sin(x * 5.1 + 0.6) * 0.2;
// value noise and four octaves of it, for land, clouds and grain
const TABLE = new Float32Array(1024),
  MIXED = new Uint16Array(1024);
{
  const r = rng(9);
  for (let i = 0; i < 1024; i++) {
    TABLE[i] = r();
    MIXED[i] = r() * 1024;
  }
}
const cell = (x, y) => TABLE[(MIXED[x & 1023] + y * 7) & 1023];
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j,
    u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b);
  return lerp(lerp(cell(i, j), cell(i + 1, j), u), lerp(cell(i, j + 1), cell(i + 1, j + 1), u), v);
}
export function fbm(x, y, n = 4) {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < n; i++, a *= 0.5) {
    s += a * noise(x, y);
    [x, y] = [x * 1.6 + y * 1.2 + 3.1, y * 1.6 - x * 1.2 + 1.7];
  }
  return s;
}
// '#rrggbb' helpers: mix two, or make one see-through
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => {
  const p = rgb(a),
    q = rgb(b);
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(lerp(v, q[i], k))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export const fade = (h, k) => `rgba(${rgb(h)},${k})`;
export const channels = rgb;

// Slow pixel work (seas, land from above) is done once and kept.
const kept = new Map();
export function once(key, w, h, make) {
  let c = kept.get(key);
  if (c) {
    kept.delete(key);
  } else {
    c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h);
    make(c.getContext('2d'), w, h);
    if (kept.size > 90) kept.delete(kept.keys().next().value);
  }
  kept.set(key, c);
  return c;
}
export function pixels(key, w, h, color) {
  return once(key, w, h, (g) => {
    const img = g.createImageData(w, h);
    for (let y = 0, o = 0; y < h; y++)
      for (let x = 0; x < w; x++, o += 4) {
        const [r, gr, b] = color(x / w, y / h);
        img.data[o] = r;
        img.data[o + 1] = gr;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
}

export class Pen {
  constructor(c, w, h, t, shot) {
    const k = Math.max(w / W, h / H);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    c.translate((w - W * k) / 2, 0);
    c.scale(k, k);
    c.lineJoin = c.lineCap = 'round';
    c.textBaseline = 'alphabetic';
    this.c = c;
    Object.assign(this, { w, h });
    this.k = k;
    this.t = t;
    this.tiny = w < 210; // seen from afar: drop what would only be noise
    this.seed = hash(String(shot.seed ?? shot.id)) >>> 1;
    this.r = rng(this.seed);
    this.font = '';
    this.face = this.big = F.ui;
  }
  pick(list) {
    return list[Math.floor(this.r() * list.length)];
  }
  fill(col, x = 0, y = 0, w = W, h = H) {
    this.c.fillStyle = col;
    this.c.fillRect(x, y, w, h);
  }
  box(col, x, y, w, h, r = 8) {
    const c = this.c;
    c.beginPath();
    c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
    c.fillStyle = col;
    c.fill();
  }
  edge(col, x, y, w, h, r = 8, lw = 2) {
    const c = this.c;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  // a sheet lying on something: its shadow, then itself
  sheet(col, x, y, w, h, r = 4, deep = 1) {
    const c = this.c;
    if (!this.tiny) {
      for (let i = 1; i < 5; i++) this.box(`rgba(20,16,10,${0.045 * deep})`, x - i * 5, y - i * 2 + 6, w + i * 10, h + i * 9, r + i * 6);
    }
    this.box(col, x, y, w, h, r);
    return c;
  }
  dot(col, x, y, r) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    c.fillStyle = col;
    c.fill();
  }
  ring(col, x, y, r, lw = 3, a = 0, b = TAU) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, Math.max(0, r), a, b);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  oval(col, x, y, rx, ry, a = 0) {
    const c = this.c;
    c.beginPath();
    c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU);
    c.fillStyle = col;
    c.fill();
  }
  trace(pts, close, bend) {
    const c = this.c;
    c.beginPath();
    if (bend) {
      c.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i],
          [u, v] = pts[i + 1];
        c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
      }
      c.lineTo(...pts[pts.length - 1]);
    } else for (const p of pts) c.lineTo(p[0], p[1]);
    if (close) c.closePath();
  }
  line(col, pts, lw = 3, bend) {
    this.trace(pts, false, bend);
    this.c.strokeStyle = col;
    this.c.lineWidth = lw;
    this.c.stroke();
  }
  shape(col, pts, bend) {
    this.trace(pts, true, bend);
    this.c.fillStyle = col;
    this.c.fill();
  }
  dash(col, pts, lw = 3, gap = [10, 10]) {
    this.c.setLineDash(gap);
    this.line(col, pts, lw);
    this.c.setLineDash([]);
  }
  // a brand brings its own letters: `face` for words, `big` for what is large and heavy
  set(size, { w = 450, i = false, f = w > 630 && size > 25 ? this.big : this.face } = {}) {
    const font = `${i ? 'italic ' : ''}${w} ${size}px ${f}`;
    if (font !== this.font) this.c.font = this.font = font;
  }
  wide(s, size, o) {
    this.set(size, o);
    return this.c.measureText(s).width;
  }
  // letters too small to be read are drawn as the bars the eye would see
  text(s, x, y, size, col, o = {}) {
    const c = this.c,
      a = o.a || 'left';
    s = String(s);
    if (size * this.k < 3.4) {
      const w = s.length * size * (o.f === F.mono ? 0.6 : o.f === F.cond ? 0.38 : 0.47);
      const alpha = c.globalAlpha;
      c.globalAlpha = alpha * 0.5;
      this.fill(col, a === 'right' ? x - w : a === 'center' ? x - w / 2 : x, y - size * 0.56, w, size * 0.5);
      c.globalAlpha = alpha;
      return w;
    }
    this.set(size, o);
    c.fillStyle = col;
    c.textAlign = a;
    c.letterSpacing = (o.track || 0) * size + 'px';
    c.fillText(s, x, y, o.max);
    c.letterSpacing = '0px';
    return a === 'left' ? c.measureText(s).width : 0;
  }
  wrap(s, w, size, o) {
    this.set(size, o);
    const out = [];
    for (const para of String(s).split('\n')) {
      let l = '';
      for (const word of para.split(' ')) {
        const n = l ? l + ' ' + word : word;
        if (l && this.c.measureText(n).width > w) {
          out.push(l);
          l = word;
        } else l = n;
      }
      out.push(l);
    }
    return out;
  }
  // a paragraph; gives back the y after it
  para(s, x, y, w, size, lead, col, o = {}) {
    let L = this.wrap(s, w, size, o);
    if (o.most) L = L.slice(0, o.most);
    for (const l of L) {
      this.text(l, x, y, size, col, o);
      y += lead;
    }
    return y;
  }
  // body text from prose.js, starting at some sentence
  copy(x, y, w, n, size, lead, col, o = {}) {
    if (n < 1) return y;
    if (size * this.k < 3.4) {
      this.alpha(0.45, () => {
        for (let i = 0; i < n; i++) this.fill(col, x, y + i * lead - size * 0.52, w * (i === n - 1 ? 0.55 : 0.9 + 0.1 * this.r()), size * 0.42);
      });
      return y + n * lead;
    }
    const all = ((o.prose || PROSE.paper) + ' ').match(/[^.]+\.(\d[^.]*\.)*\s*/g),
      from = Math.floor(this.r() * all.length),
      L = this.wrap([...all.slice(from), ...all, ...all].join('').replace(/\s+/g, ' '), w, size, o).slice(0, n);
    for (const l of L) {
      this.text(l, x, y, size, col, o);
      y += lead;
    }
    return y;
  }
  down(stops, y0 = 0, y1 = H, x0 = 0, x1 = 0) {
    const g = this.c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)));
    return g;
  }
  glow(col, x, y, r, k = 1, mode = 'lighter') {
    const c = this.c,
      g = c.createRadialGradient(x, y, 0, x, y, r),
      was = c.globalCompositeOperation;
    g.addColorStop(0, fade(col, k));
    g.addColorStop(0.35, fade(col, k * 0.38));
    g.addColorStop(1, fade(col, 0));
    c.globalCompositeOperation = mode;
    this.fill(g, x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = was;
  }
  clip(x, y, w, h, r, draw) {
    const c = this.c;
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.clip();
    draw();
    c.restore();
    this.font = '';
  }
  // draw at another place and size, in that place's own 1600 x 1000 units when `w` is given
  at(x, y, s, a, draw) {
    const c = this.c,
      k = this.k;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    this.k = k * s;
    draw();
    this.k = k;
    c.restore();
    this.font = '';
  }
  inset(x, y, w, h, r, draw) {
    this.clip(x, y, w, h, r, () => {
      const s = Math.max(w / W, h / H);
      this.at(x + (w - W * s) / 2, y + (h - H * s) / 2, s, 0, draw);
    });
  }
  alpha(k, draw) {
    const c = this.c,
      a = c.globalAlpha;
    c.globalAlpha = a * k;
    draw();
    c.globalAlpha = a;
  }
  grain(k = 0.06) {
    if (this.tiny) return;
    const c = this.c,
      r = rng(5),
      p = c.createPattern(
        pixels('grain', 256, 256, () => Array(3).fill(128 + (r() - 0.5) * 190)),
        'repeat',
      );
    p.setTransform(new DOMMatrix().scale(1 / this.k));
    c.save();
    c.globalAlpha = k;
    c.globalCompositeOperation = 'overlay';
    this.fill(p);
    c.restore();
    this.font = '';
  }
  // a ready picture over all of it
  whole(cv) {
    const c = this.c,
      k = this.k;
    c.drawImage(cv, (W * k - this.w) / 2 / k, 0, this.w / k, this.h / k);
  }
  // small line icons, 24 units wide
  icon(name, x, y, s, col, lw = 2) {
    const c = this.c;
    c.save();
    c.translate(x - s / 2, y - s / 2);
    c.scale(s / 24, s / 24);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke(new Path2D(ICONS[name] || ICONS.dot));
    c.restore();
  }
}
export const ICONS = {
  dot: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L20 20',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  heart: 'M12 20C5 15 3.5 11 5 8s5-3 7 0c2-3 5.500-3 7 0s0 7-7 12z',
  back: 'M15 5l-7 7l7 7',
  next: 'M9 5l7 7l-7 7',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  cross: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5l11 7l-11 7z',
  pause: 'M8 5v14M16 5v14',
  bus: 'M5 5h14v12H5zM5 11h14M8 17v2M16 17v2M8 14h.01M16 14h.01',
  walk: 'M13 4h.01M12 8l-2 6l3 2l1 5M10 14l-2 6M12 8l4 3M12 8l-4 2l-1 3',
  clock: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4l3 2',
  home: 'M4 11l8-7l8 7v9H4zM10 20v-6h4v6',
  bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 1h-15zM10.500 20h3',
  map: 'M4 6l5-2l6 2l5-2v14l-5 2l-6-2l-5 2zM9 4v14M15 6v14',
  person: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.500 20c1-5 14-5 15 0',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4a2 2 0 1 0 0-4M9 15a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.700 1.700M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700',
  leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l8-8',
  drop: 'M12 3.500c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  bolt: 'M13 3L5 14h6l-1 7l8-11h-6z',
  mail: 'M4 6h16v12H4zM4 7l8 6l8-6',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  chart: 'M5 20V10M12 20V4M19 20v-7',
  book: 'M4 5c4-1 6 0 8 2c2-2 4-3 8-2v13c-4-1-6 0-8 2c-2-2-4-3-8-2zM12 7v13',
  key: 'M8 11a4 4 0 1 0 0 8a4 4 0 1 0 0-8M11 12L19 4M16 7l2.500 2.500',
  star: 'M12 4l2.400 5.200l5.600.700l-4.200 3.900l1.100 5.600l-4.900-2.800l-4.900 2.800l1.100-5.600L4 9.900l5.600-.700z',
  cloud: 'M7 18a4 4 0 0 1 0-8a5.500 5.500 0 0 1 10.500 1a3.500 3.500 0 0 1 0 7z',
  wave: 'M3 9c3-3 5-3 9 0s6 3 9 0M3 15c3-3 5-3 9 0s6 3 9 0',
};
