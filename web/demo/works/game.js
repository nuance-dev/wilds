// Dune Runner: hold to sink into the slope, let go to fly off the crest, stay ahead of the storm.
import { stage, fonts, sound, rng, clamp, mix, ease, type, calm } from './kit.js';

const G = 21,
  HEAVY = 66,
  DAY = 2600; // metres a second squared; metres run from one dawn to the next
// sky top, middle, low; sun; three far ranges; sand in light, sand deep down, sand in shade; edge of light
const TIMES = [
  [0.0, '#24506f #e8866a #ffd28c #fff3cf #d98a78 #b95d5c #8c3f4c #ee8f45 #8a2f35 #7a2a38 #ffe3a6'],
  [0.2, '#1787a3 #79cdc4 #fbe9ac #fffdf0 #8fbfae #df9f62 #cc7440 #f9ab42 #c04e2b #b9492f #fff1bd'],
  [0.5, '#1c7d99 #86ccba #ffe39a #fffbe6 #93b8a2 #dd9355 #c4663a #f59a38 #b04327 #a8402c #ffeeb0'],
  [0.66, '#1b3353 #dd4f3c #ffa445 #ffe594 #a8403d #7b2c3a #521f31 #d94a2d #5a1b2b #481629 #ffc46a'],
  [0.78, '#04131f #0b3547 #23727a #f0f8e2 #17505b #103b49 #0b2937 #2f8685 #0b2d3c #082433 #c4f3dc'],
  [0.93, '#071a2b #1c4b60 #5f9a94 #f0f8e2 #2a6069 #1b4654 #123040 #3f8a86 #10323f #0c2838 #d4f5dc'],
].map(([at, c]) => [at, c.split(' ').map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))]);
TIMES.push([1, TIMES[0][1]]);
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

function light(d) {
  let i = 0;
  while (TIMES[i + 1][0] <= d) i++;
  const k = ease((d - TIMES[i][0]) / (TIMES[i + 1][0] - TIMES[i][0])),
    c = TIMES[i][1].map((a, j) => blend(a, TIMES[i + 1][1][j], k));
  return {
    top: c[0],
    mid: c[1],
    low: c[2],
    sun: c[3],
    far: [c[4], c[5], c[6]],
    sand: c[7],
    deep: c[8],
    shade: c[9],
    rim: c[10],
    night: ease((d - 0.68) / 0.09) * (1 - ease((d - 0.93) / 0.06)),
  };
}
const noise = (x, s) => {
  const f = (n) => {
      const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    i = Math.floor(x);
  return mix(f(i), f(i + 1), ease(x - i));
};

export class Run {
  constructor(seed = 0.4) {
    this.r = rng(seed);
    this.pts = [
      [-160, 9],
      [-70, 3],
      [-22, 13],
      [34, -7],
    ]; // hollows and crests by turns
    this.x = -10;
    this.y = this.h(-10);
    this.vx = 13;
    this.vy = 0;
    this.air = false;
    this.airTime = 0;
    this.streak = 0;
    this.score = 0;
    this.suns = 0;
    this.storm = -95;
    this.t = 0;
    this.crouch = 0;
    this.tilt = 0;
    this.dead = 0;
    this.lens = 1;
    this.shake = 0;
    this.word = null;
    this.dust = [];
    this.discs = [];
    this.events = [];
    this.camY = this.y;
    this.scarf = Array.from({ length: 18 }, (_, i) => ({ x: this.x - i * 0.3, y: this.y + 3, px: this.x - i * 0.3, py: this.y + 3 }));
    this.grow(200);
  }
  grow(to) {
    const { pts, r } = this;
    while (pts[pts.length - 1][0] < to) {
      const [x, y] = pts[pts.length - 1],
        up = pts[pts.length - 2][1] > y,
        far = Math.min(1, x / 3000);
      const nx = x + (up ? 34 : 38) + r() * (24 + far * 18),
        ny = y + (up ? 1 : -1.16) * (11 + r() * (8 + far * 7));
      pts.push([nx, ny]);
      // little suns hang where a good jump would fly
      if (!up && r() < 0.75) {
        const n = 5 + Math.floor(r() * 4),
          v = 25 + r() * 7,
          x0 = x + 5;
        for (let i = 0; i < n; i++)
          this.discs.push({ x: x0 + 13 + i * 4.2, y: y + 3.2 + 0.2 * (i * 4.2 + 11) - (G / 2) * ((i * 4.2 + 11) / v) ** 2, got: 0 });
      }
    }
    while (pts.length > 4 && pts[3][0] < this.x - 150) pts.shift();
  }
  h(x) {
    const p = this.pts;
    let i = 0;
    while (i < p.length - 2 && p[i + 1][0] < x) i++;
    const [a, y] = p[i],
      [b, z] = p[i + 1];
    return mix(y, z, 0.5 - 0.5 * Math.cos(Math.PI * clamp((x - a) / (b - a))));
  }
  slope(x) {
    return (this.h(x + 0.1) - this.h(x - 0.1)) / 0.2;
  }
  // what a decent player would do
  wise() {
    const v = this.vx,
      s = this.slope(this.x + v * 0.1);
    return this.air ? this.vy < 2 && this.slope(this.x + v * 0.35) < -0.12 && this.y - this.h(this.x) > 1 : s < -0.1;
  }
  step(dt, hold) {
    this.t += dt;
    if (this.dead) {
      this.dead += dt;
      this.storm += dt * 34;
      this.puffs(dt);
      return;
    }
    const g = hold ? HEAVY : G;
    this.grow(this.x + 260);
    this.crouch += ((hold ? 1 : 0) - this.crouch) * Math.min(1, dt * 14);
    let s = this.slope(this.x),
      len = Math.hypot(1, s);
    if (!this.air) {
      let v = Math.hypot(this.vx, this.vy);
      v += (-g * (s / len) - 0.0042 * v * v * (hold ? 0.8 : 1)) * dt;
      v = Math.max(v, 10.5);
      this.vx = v / len;
      this.vy = (v * s) / len;
      const nx = this.x + this.vx * dt,
        fly = this.y + this.vy * dt - 0.5 * g * dt * dt;
      if (!hold && fly > this.h(nx) + 0.0002 && s > -0.12) {
        this.air = true;
        this.airTime = 0;
      }
      this.x = nx;
      this.y = this.air ? fly : this.h(nx);
      const want = Math.min(3, v / 14) * (hold ? 1.5 : 0.8);
      if (this.r() < want * dt * 60) this.spray(1, v * 0.35, s);
    } else {
      this.airTime += dt;
      this.vy -= g * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const y = this.h(this.x);
      if (this.y <= y) this.land(y);
    }
    s = this.air ? clamp(this.vy / this.vx, -1.1, 0.8) * 0.75 : this.slope(this.x);
    this.tilt += (Math.atan(s) - this.tilt) * Math.min(1, dt * (this.air ? 5 : 16));
    for (const d of this.discs)
      if (!d.got && Math.hypot(d.x - this.x, d.y - this.y - 1.4) < 2.5) {
        d.got = 1e-3;
        this.suns++;
        this.score += 10;
        this.events.push(['sun', this.suns]);
      }
    for (const d of this.discs) if (d.got) d.got += dt * 3.2;
    this.discs = this.discs.filter((d) => d.got < 1 && d.x > this.x - 90);
    // the storm learns to run
    this.storm = Math.max(this.storm + (16.5 + Math.min(24, this.x / 175)) * dt, this.x - 110);
    if (this.storm > this.x - 1) {
      this.dead = 1e-3;
      this.events.push(['end']);
    }
    this.score = Math.max(this.score, 0) + this.vx * dt * (1 + this.streak * 0.5);
    if (this.word && (this.word.t += dt) > 1.3) this.word = null;
    this.shake *= Math.exp(-dt * 9);
    const v = Math.hypot(this.vx, this.vy),
      up = Math.max(0, this.y - this.h(this.x));
    this.lens += (1 + clamp((v - 20) / 50) * 0.32 + clamp((up - 7) / 30) * 0.8 - this.lens) * Math.min(1, dt * 1.6);
    this.camY += (mix(this.y, this.h(this.x + 12), 0.45) - this.camY) * Math.min(1, dt * 5);
    this.cloth(dt);
    this.puffs(dt);
  }
  land(y) {
    const s = this.slope(this.x),
      len = Math.hypot(1, s),
      v = Math.hypot(this.vx, this.vy),
      along = (this.vx + this.vy * s) / len,
      fit = along / v;
    this.air = false;
    this.y = y;
    let keep = along;
    if (this.airTime > 0.45) {
      const good = fit > 0.965 && s < -0.12;
      if (good) {
        keep = v * 1.05 + 1.2;
        this.streak++;
        this.score += 25 * this.streak;
        this.storm -= 5;
        this.word = { say: ['Clean', 'Clean twice', 'Flowing', 'Weightless', 'Made of wind'][Math.min(4, this.streak - 1)], t: 0 };
      } else {
        this.streak = 0;
        this.shake = clamp((1 - fit) * 3, 0, 0.7);
      }
      this.events.push([good ? 'clean' : 'land', this.streak]);
      this.spray(good ? 26 : 16, v * 0.4, s);
    }
    keep = Math.max(keep, 11);
    this.vx = keep / len;
    this.vy = (keep * s) / len;
  }
  spray(n, v, s) {
    const { r } = this;
    for (let i = 0; i < n; i++)
      this.dust.push({
        x: this.x - 1.2 + r() * 0.8,
        y: this.y + 0.1,
        vx: this.vx * 0.35 - r() * v * 0.6,
        vy: this.vy * 0.3 + r() * v * 0.75 + (s < 0 ? 1.5 : 0),
        a: 1,
        z: 0.12 + r() * 0.34,
      });
    if (this.dust.length > 160) this.dust.splice(0, this.dust.length - 160);
  }
  puffs(dt) {
    for (const p of this.dust) {
      p.vy -= 16 * dt;
      p.vx *= 1 - 1.6 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(this.h(p.x), p.y + p.vy * dt);
      p.a -= dt * 1.5;
      p.z += dt * 0.5;
    }
    this.dust = this.dust.filter((p) => p.a > 0);
  }
  cloth(dt) {
    const c = this.scarf,
      ca = Math.cos(this.tilt),
      sa = Math.sin(this.tilt),
      up = 2.75 - this.crouch * 0.75;
    c[0].x = this.x - 0.25 * ca - up * sa;
    c[0].y = this.y - 0.25 * sa + up * ca;
    const gap = 0.24 + Math.min(this.streak, 6) * 0.055;
    for (let i = 1; i < c.length; i++) {
      const p = c[i],
        vx = (p.x - p.px) * 0.94,
        vy = (p.y - p.py) * 0.94;
      p.px = p.x;
      p.py = p.y;
      p.x += vx - 3 * dt * dt * 60 * 0.1;
      p.y += vy - 7 * dt * dt + Math.sin(this.t * 13 - i * 0.75) * 0.0045 * i * dt * 60 * Math.min(1, this.vx / 24);
    }
    for (let k = 0; k < 5; k++)
      for (let i = 1; i < c.length; i++) {
        const a = c[i - 1],
          b = c[i],
          dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 1,
          f = (d - gap) / d;
        if (i > 1) {
          a.x += dx * f * 0.35;
          a.y += dy * f * 0.35;
          b.x -= dx * f * 0.65;
          b.y -= dy * f * 0.65;
        } else {
          b.x -= dx * f;
          b.y -= dy * f;
        }
        b.y = Math.max(b.y, this.h(b.x) + 0.15);
      }
  }

  draw(g, w, h) {
    const px = Math.max(w / 40, h / 44, Math.min(w / 30, h / 34)) / this.lens,
      L = light(((((this.x + 60) / DAY) % 1) + 1) % 1),
      day = ((((this.x + 60) / DAY) % 1) + 1) % 1;
    const sh = this.shake * px * 0.4,
      ox = w * (w > h ? 0.3 : 0.27) + Math.sin(this.t * 71) * sh,
      oy = h * (w > h ? 0.6 : 0.58) + Math.cos(this.t * 83) * sh;
    const X = (x) => ox + (x - this.x) * px,
      Y = (y) => oy - (y - this.camY) * px,
      m = Math.min(w, h);
    let q = g.createLinearGradient(0, 0, 0, h * 0.8);
    q.addColorStop(0, rgb(L.top));
    q.addColorStop(0.52, rgb(L.mid));
    q.addColorStop(1, rgb(L.low));
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    if (L.night > 0.02) {
      g.fillStyle = '#eafae8';
      for (let i = 0; i < 90; i++) {
        const a = noise(i, 1) * 1.2,
          z = noise(i, 3);
        g.globalAlpha = L.night * (0.25 + 0.75 * z) * (0.7 + 0.3 * Math.sin(this.t * 2 + i)) * (1 - noise(i, 2));
        const s = m * (0.0014 + 0.0026 * z * z);
        g.fillRect((((a * w - this.x * 0.12 * px * 0.05) % w) + w) % w, noise(i, 2) * h * 0.55, s, s);
      }
      g.globalAlpha = 1;
    }
    this.orb(g, w, h, m, L, day);
    for (let i = 0; i < 3; i++) this.range(g, w, h, px, L, i);
    this.sand(g, w, h, px, X, Y, L);
    for (const d of this.discs) {
      const x = X(d.x),
        y = Y(d.y + 0.25 * Math.sin(this.t * 3 + d.x)),
        r = px * (0.62 + d.got * 2.2);
      if (x < -20 || x > w + 20) continue;
      g.globalAlpha = 1 - d.got;
      g.fillStyle = rgb(L.sun);
      g.beginPath();
      g.arc(x, y, r * (d.got ? 0.55 : 1), 0, 7);
      g.fill();
      g.strokeStyle = rgb(L.sun, 0.55);
      g.lineWidth = px * 0.13;
      g.beginPath();
      g.arc(x, y, r * 1.5, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
    this.rider(g, px, X, Y, L);
    for (const p of this.dust) {
      g.globalAlpha = p.a * 0.8;
      g.fillStyle = rgb(blend(L.sand, L.rim, 0.45));
      g.beginPath();
      g.arc(X(p.x), Y(p.y), p.z * px, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    this.wall(g, w, h, px, X, Y, L);
  }
  // the sun by day, the moon by night, both printed in rings
  orb(g, w, h, m, L, day) {
    const moon = day > 0.72 && day < 0.985,
      k = moon ? (day - 0.72) / 0.265 : (day < 0.5 ? day + 0.015 : day) / 0.72;
    const x = w * mix(0.84, 0.6, k),
      y = h * (0.47 - Math.sin(Math.PI * clamp(k)) * 0.29) + (k > 0.93 || k < 0.04 ? h * 0.04 : 0),
      r = m * (moon ? 0.085 : 0.155);
    const q = g.createRadialGradient(x, y, r, x, y, r * 5.5);
    q.addColorStop(0, rgb(L.sun, moon ? 0.16 : 0.5));
    q.addColorStop(1, rgb(L.sun, 0));
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 3; i > 0; i--) {
      g.fillStyle = rgb(L.sun, moon ? 0.035 : 0.09);
      g.beginPath();
      g.arc(x, y, r * (1 + i * 0.38 + 0.02 * Math.sin(this.t + i)), 0, 7);
      g.fill();
    }
    g.fillStyle = rgb(L.sun);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    if (moon) {
      g.fillStyle = rgb(blend(L.mid, L.sun, 0.12));
      g.beginPath();
      g.arc(x - r * 0.42, y - r * 0.16, r * 0.86, 0, 7);
      g.fill();
    }
  }
  range(g, w, h, px, L, i) {
    const speed = [0.02, 0.06, 0.16][i],
      base = h * [0.5, 0.57, 0.66][i] + (this.camY * -0.0 + 0),
      size = Math.min(h, w * 1.3) * [0.17, 0.13, 0.15][i],
      off = this.x * speed * 0.35,
      n = 72;
    const ridge = (u) => {
      if (i === 0) {
        const v = noise(u * 1.7, 5),
          c = clamp((v - 0.42) * 7);
        return c * (0.55 + 0.45 * noise(Math.floor(u * 1.7) + 0.5, 6)) + 0.1 * noise(u * 9, 7) + 0.12 * noise(u * 2, 9);
      }
      const v = noise(u * (i === 1 ? 1.5 : 1.1), 11 + i),
        f = 1 - Math.abs(2 * v - 1);
      return 0.75 * Math.pow(f, 1.3) + 0.22 * noise(u * 3.1, 21 + i);
    };
    const c = L.far[i],
      q = g.createLinearGradient(0, base - size, 0, base + size * 0.9);
    q.addColorStop(0, rgb(c));
    q.addColorStop(1, rgb(blend(c, L.low, i === 2 ? 0.16 : 0.45)));
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(0, h);
    const wide = w / Math.min(h, w * 1.6),
      at = (k) => (k / n) * wide * 1.6 + off;
    for (let k = 0; k <= n; k++) g.lineTo((k / n) * w, base - ridge(at(k)) * size);
    g.lineTo(w, h);
    g.fill();
    if (!i) return;
    // the side away from the sun, from each top down to its hollow
    g.fillStyle = rgb(blend(c, L.shade, 0.4), 0.5);
    for (let k = 0; k < n; k++) {
      if (ridge(at(k)) <= ridge(at(k + 1))) continue;
      const from = k,
        X = (j) => (j / n) * w,
        Y = (j) => base - ridge(at(j)) * size;
      g.beginPath();
      g.moveTo(X(k), Y(k));
      while (k < n && ridge(at(k)) > ridge(at(k + 1))) {
        k++;
        g.lineTo(X(k), Y(k));
      }
      const wd = X(k) - X(from),
        dp = Math.min(size * 0.75, wd * 0.5);
      g.quadraticCurveTo(X(k) - wd * 0.2, Y(k) + dp * 0.6, X(from) + wd * 0.32, Y(k) + dp * 0.35);
      g.quadraticCurveTo(X(from) - wd * 0.06, mix(Y(from), Y(k), 0.6), X(from), Y(from));
      g.fill();
    }
  }
  sand(g, w, h, px, X, Y, L) {
    const x0 = this.x - X(this.x) / px - 1,
      x1 = x0 + w / px + 2,
      st = Math.max(3, w / 260) / px,
      line = (d) => {
        for (let x = x0; x <= x1 + st; x += st) g.lineTo(X(x), Y(this.h(x)) + d);
      };
    const q = g.createLinearGradient(0, Y(this.camY + 12), 0, h);
    q.addColorStop(0, rgb(blend(L.sand, L.rim, 0.14)));
    q.addColorStop(0.35, rgb(L.sand));
    q.addColorStop(1, rgb(L.deep));
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(0, h);
    line(0);
    g.lineTo(w, h);
    g.fill();
    // each crest throws its far side into shade, with an edge that wanders down to the hollow
    for (let i = 1; i < this.pts.length - 1; i++) {
      const [a, y] = this.pts[i],
        [b, z] = this.pts[i + 1];
      if (z > y || b < x0 - 30 || a > x1) continue;
      const s = g.createLinearGradient(0, Y(y), 0, Y(z - 16));
      s.addColorStop(0, rgb(L.shade, 0.95));
      s.addColorStop(0.6, rgb(L.shade, 0.6));
      s.addColorStop(1, rgb(L.shade, 0));
      g.fillStyle = s;
      g.beginPath();
      for (let k = 0; k <= 24; k++) {
        const x = mix(a + 1.2, b, k / 24);
        g.lineTo(X(x), Y(this.h(x)) + 0.5);
      }
      const lo = Y(z - 16);
      g.bezierCurveTo(X(b - 4), lo, X(mix(a, b, 0.55)), lo, X(mix(a, b, 0.16)), Y(mix(y, z, 0.86)));
      g.bezierCurveTo(X(a - 7), Y(mix(y, z, 0.55)), X(a + 6), Y(mix(y, z, 0.26)), X(a + 1.2), Y(this.h(a + 1.2)));
      g.fill();
    }
    // wind lines
    g.lineWidth = Math.max(0.6, px * 0.07);
    for (let k = 1; k < 9; k++) {
      g.strokeStyle = rgb(k % 2 ? L.rim : L.shade, 0.2 - k * 0.018);
      g.beginPath();
      const d = (k * k * 0.32 + k * 0.7) * px;
      let on = false;
      for (let x = x0; x <= x1; x += st) {
        const gap = noise(x * 0.09 + k * 5, 31) > 0.42,
          y = Y(this.h(x)) + d * (1 + 0.16 * Math.sin(x * 0.11 + k)) + Math.sin(x * 1.15 + k * 2) * px * 0.09;
        if (gap) on ? g.lineTo(X(x), y) : g.moveTo(X(x), y);
        on = gap;
      }
      g.stroke();
    }
    g.strokeStyle = rgb(L.rim);
    g.lineWidth = Math.max(1, px * 0.14);
    g.beginPath();
    line(0);
    g.stroke();
    // the track of the board
    g.strokeStyle = rgb(L.shade, 0.75);
    g.lineWidth = Math.max(1, px * 0.2);
    g.beginPath();
    if (!this.air) for (let x = Math.max(x0, this.x - 26); x < this.x; x += st) g.lineTo(X(x), Y(this.h(x)) + px * 0.12);
    g.stroke();
    this.bones(g, px, X, Y, L, x0, x1);
  }
  // things half buried on the way: ribs of something long, poles with flags
  bones(g, px, X, Y, L, x0, x1) {
    for (let i = Math.floor(x0 / 90) - 1; i * 90 < x1 + 20; i++) {
      const v = noise(i + 0.5, 41),
        x = i * 90 + noise(i, 42) * 60;
      if (i < 1 || v < 0.45) continue;
      g.strokeStyle = g.fillStyle = rgb(blend(L.shade, L.top, 0.15));
      g.lineCap = 'round';
      if (v > 0.62)
        for (let k = 0; k < 6; k++) {
          const u = x + k * 2.6,
            y = this.h(u) - 0.5,
            s = 3 + 5.5 * Math.sin(((k + 1) / 7) * Math.PI);
          g.lineWidth = px * 0.36;
          g.beginPath();
          g.moveTo(X(u), Y(y));
          g.bezierCurveTo(X(u - s * 0.55), Y(y + s * 0.6), X(u - s * 0.2), Y(y + s * 1.15), X(u + s * 0.5), Y(y + s * 1.1));
          g.stroke();
        }
      else
        for (let k = 0; k < 3; k++) {
          const u = x + k * 5,
            y = this.h(u) - 0.4,
            s = 5 + k * 1.4,
            f = Math.sin(this.t * 5 + k) * 0.35;
          g.lineWidth = px * 0.16;
          g.beginPath();
          g.moveTo(X(u), Y(y));
          g.lineTo(X(u), Y(y + s));
          g.stroke();
          g.fillStyle = k === 1 ? rgb(L.rim) : '#d8402c';
          g.beginPath();
          g.moveTo(X(u), Y(y + s));
          g.quadraticCurveTo(X(u - 1.6), Y(y + s + 0.4 + f), X(u - 3.6), Y(y + s - 0.6 - f));
          g.lineTo(X(u), Y(y + s - 1.5));
          g.fill();
        }
    }
  }
  rider(g, px, X, Y, L) {
    const c = this.scarf,
      night = L.night,
      body = rgb(blend(L.shade, [18, 12, 22], 0.72)),
      rim = rgb(L.rim);
    // scarf: a ribbon that is widest in the middle
    const side = (i, s) => {
      const a = c[Math.max(0, i - 1)],
        b = c[Math.min(c.length - 1, i + 1)],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy) || 1,
        z = 0.12 + 0.24 * Math.sin((i / (c.length - 1)) * 2.6 + 0.3);
      return [X(c[i].x - (dy / d) * z * s), Y(c[i].y + (dx / d) * z * s)];
    };
    g.fillStyle = rgb(blend([224, 52, 38], [255, 92, 60], night));
    g.beginPath();
    for (let i = 0; i < c.length; i++) g.lineTo(...side(i, 1));
    for (let i = c.length - 1; i >= 0; i--) g.lineTo(...side(i, -1));
    g.fill();
    if (this.dead > 0.5) return;
    g.save();
    g.translate(X(this.x), Y(this.y));
    g.scale(px * 1.12, -px * 1.12);
    g.rotate(this.tilt);
    const k = this.crouch,
      a = this.air ? 1 : 0,
      hip = 1.12 - k * 0.4 + a * 0.05,
      neck = hip + 0.92 - k * 0.2,
      lean = 0.28 + k * 0.42 - a * 0.12;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = body;
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(-1.3, 0.34);
    g.quadraticCurveTo(-0.95, 0.1, -0.5, 0.1);
    g.lineTo(0.75, 0.1);
    g.quadraticCurveTo(1.2, 0.12, 1.5, 0.44);
    g.stroke();
    g.strokeStyle = rim;
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(-0.5, 0.2);
    g.lineTo(0.75, 0.2);
    g.quadraticCurveTo(1.2, 0.22, 1.5, 0.53);
    g.stroke();
    g.strokeStyle = body;
    g.lineWidth = 0.3;
    g.beginPath();
    g.moveTo(-0.5, 0.24);
    g.quadraticCurveTo(-0.62 + k * 0.1, hip * 0.62, -0.12, hip);
    g.stroke();
    g.beginPath();
    g.moveTo(0.52, 0.24);
    g.quadraticCurveTo(0.74 + k * 0.2, hip * 0.66, 0.0, hip);
    g.stroke();
    // cloak, arm, hood
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-0.34, hip - 0.24);
    g.quadraticCurveTo(-0.62, hip + 0.4, lean - 0.3, neck + 0.02);
    g.lineTo(lean + 0.2, neck);
    g.quadraticCurveTo(0.5 + k * 0.2, hip + 0.42, 0.24, hip - 0.16);
    g.fill();
    const flap = Math.sin(this.t * 15) * 0.09;
    g.beginPath();
    g.moveTo(lean - 0.2, neck - 0.05);
    g.quadraticCurveTo(-0.75, hip + 0.45, -1.15 - a * 0.3, hip - 0.02 + a * 0.35 + flap);
    g.quadraticCurveTo(-0.6, hip - 0.1, -0.1, hip - 0.12);
    g.fill();
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(lean, neck - 0.16);
    g.quadraticCurveTo(lean + 0.5, neck - 0.5 + a * 0.3, lean + 0.95, neck - 0.42 + a * 0.62 - k * 0.3);
    g.stroke();
    g.beginPath();
    g.moveTo(lean - 0.36, neck - 0.04);
    g.quadraticCurveTo(lean - 0.42, neck + 0.62, lean + 0.12, neck + 0.62);
    g.quadraticCurveTo(lean + 0.5, neck + 0.58, lean + 0.46, neck + 0.2);
    g.quadraticCurveTo(lean + 0.36, neck - 0.04, lean, neck - 0.08);
    g.fill();
    g.strokeStyle = rim;
    g.lineWidth = 0.055;
    g.beginPath();
    g.moveTo(lean - 0.1, neck + 0.6);
    g.quadraticCurveTo(lean + 0.46, neck + 0.62, lean + 0.48, neck + 0.22);
    g.stroke();
    g.beginPath();
    g.moveTo(lean + 0.22, neck - 0.05);
    g.quadraticCurveTo(0.52 + k * 0.2, hip + 0.42, 0.27, hip - 0.1);
    g.stroke();
    g.restore();
  }
  wall(g, w, h, px, X, Y, L) {
    const edge = X(this.storm);
    if (edge < -w * 0.42) return;
    const c = blend(L.sand, L.deep, 0.35);
    for (let k = 0; k < 3; k++) {
      g.fillStyle = rgb(blend(c, k === 1 ? L.rim : L.shade, k === 1 ? 0.16 : 0.2 * k), [0.45, 0.6, 0.9][k]);
      g.beginPath();
      g.moveTo(-9, h + 9);
      g.lineTo(-9, -9);
      const n = 11,
        back = (2 - k) * px * 4.5;
      for (let i = 0; i <= n; i++) {
        const y = (i / n) * h * 1.06,
          bulge = Math.sin(i * 1.9 + this.t * (2 + k)) * 1.6 + noise(i * 0.7 - this.t * 1.7, 50 + k) * 7 + (1 - i / n) * -9,
          r = (h / n) * 0.85;
        g.lineTo(edge + back + bulge * px * 0.6, y);
        g.arc(edge + back + bulge * px * 0.6 - r * 0.5, y, r, -1.3, 1.3);
      }
      g.lineTo(-9, h + 9);
      g.fill();
    }
    g.strokeStyle = rgb(L.rim, 0.35);
    g.lineWidth = px * 0.06;
    g.beginPath();
    for (let i = 0; i < 26; i++) {
      const y = noise(i, 61) * h,
        x = edge + ((this.t * (30 + 40 * noise(i, 62)) * px * 0.5 + i * 97) % (px * 26)) - px * 6;
      g.moveTo(x, y);
      g.lineTo(x + px * 2.6, y - px * 0.25);
    }
    g.stroke();
  }
}

export const ready = () => fonts('Dela');

let show = null,
  seen = 0;
const drive = (run, dt) => {
  for (let s = Math.min(dt, 0.8); s > 0; s -= 1 / 90) run.step(1 / 90, run.wise());
};
export function still(ctx, w, h, t) {
  if (!show || show.dead) {
    show = new Run(0.4);
    drive(show, 0.8);
    for (let i = 0; i < 9; i++) drive(show, 0.8);
    seen = t;
  }
  if (t > seen) drive(show, t - seen);
  seen = t;
  show.draw(ctx, w, h);
  if (w < 260) return;
  ctx.fillStyle = '#fff8e4';
  type(ctx, Math.min(w, h * 1.6) * 0.062, 400, 'Dela');
  ctx.fillText(Math.floor(show.score).toLocaleString('en'), w * 0.045, h * 0.13);
}

const CSS = `.app{touch-action:none;color:#fff8e4;font:400 16px/1.25 "W Dela",sans-serif;cursor:pointer}canvas{position:absolute;inset:0;
  width:100%;height:100%}
.score{position:absolute;left:clamp(18px,4cqw,48px);top:clamp(14px,3.4cqh,40px);font-size:clamp(34px,6cqmin,64px);line-height:1}
.best{font-size:15px;margin-top:8px;opacity:.85}.word{position:absolute;left:0;right:0;top:23cqh;text-align:center;
  font-size:clamp(26px,6cqmin,60px);opacity:0;pointer-events:none}
.card{position:absolute;left:clamp(18px,4cqw,48px);bottom:clamp(26px,6cqh,64px);right:18px;
  transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.card.off{opacity:0;transform:translateY(16px)}h1{font-weight:400;font-size:clamp(52px,13.5cqmin,150px);line-height:.92;
  letter-spacing:-.02em}.card p{font-size:clamp(17px,2.6cqmin,24px);margin-top:16px;max-width:22em;text-wrap:balance}
.end h1{font-size:clamp(44px,11cqmin,120px)}`;

export function open(el, { seed = 0.4 } = {}) {
  fonts('Dela');
  const st = stage(
    el,
    CSS,
    `<canvas></canvas><div class="score" aria-live="off"><span class="n">0</span><div class="best"></div></div><div class="word"></div>
    <div class="card start"><h1>Dune<br>Runner</h1><p>Hold to sink into the slope. Let go to fly.</p></div><div class="card end off"><h1></h1><p></p></div>`,
  );
  const { $ } = st,
    cv = $('canvas'),
    g = cv.getContext('2d', { alpha: false }),
    desk = sound(st);
  let W = 1,
    H = 1,
    D = 1,
    run = new Run(seed),
    mode = 'start',
    hold = false,
    best = 0,
    games = 0,
    wind,
    tone,
    slow = 0;
  st.size(st.app, (w, h, d) => {
    W = w;
    H = h;
    D = d;
    cv.width = w * d;
    cv.height = h * d;
  });
  const chime = (hz, at = 0, long = 0.5, a = 0.12, kind = 'triangle') => {
    if (!desk.ac) return;
    const t = desk.ac.currentTime + at,
      o = desk.ac.createOscillator(),
      v = desk.ac.createGain();
    o.type = kind;
    o.frequency.value = hz;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(a, t + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(v).connect(desk.out);
    o.start(t);
    o.stop(t + long);
  };
  const SCALE = [294, 349, 392, 440, 523, 587, 698, 784, 880];
  const hear = () => {
    if (!desk.on(true) || wind) return;
    const s = desk.ac.createBufferSource();
    s.buffer = desk.noise(4);
    s.loop = true;
    tone = desk.ac.createBiquadFilter();
    tone.type = 'bandpass';
    tone.Q.value = 0.8;
    wind = desk.ac.createGain();
    wind.gain.value = 0;
    s.connect(tone).connect(wind).connect(desk.out);
    s.start();
  };
  const go = () => {
    mode = 'run';
    $('.start').classList.add('off');
    $('.end').classList.add('off');
    if (games++) {
      run = new Run((seed * 7.3 + games * 0.137) % 1);
    }
  };
  const down = (e) => {
    if (e.button) return;
    hear();
    if (mode === 'start' || (mode === 'end' && run.dead > 0.55)) go();
    hold = true;
  };
  st.on(st.app, 'pointerdown', down);
  st.on(window, 'pointerup pointercancel blur', () => (hold = false));
  st.on(st.app, 'contextmenu', (e) => e.preventDefault());
  st.on(st.app, 'keydown', (e) => {
    if ([' ', 'ArrowDown', 'Enter'].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) down(e);
    }
  });
  st.on(st.app, 'keyup', () => (hold = false));
  let rest = 0;
  st.loop((dt) => {
    // one good landing slows the world for a blink
    const k = run.word && run.word.t < 0.16 && run.streak > 1 && !calm() ? 0.45 : 1;
    rest += dt * k;
    while (rest > 1 / 120) {
      rest -= 1 / 120;
      run.step(1 / 120, mode === 'start' ? run.wise() : hold);
      if (mode === 'start') run.storm = Math.min(run.storm, run.x - 70);
    }
    for (const [what, n] of run.events.splice(0)) {
      if (mode === 'start') continue;
      if (what === 'sun') chime(SCALE[n % 5] * 2, 0, 0.35, 0.07);
      if (what === 'clean') {
        chime(SCALE[Math.min(8, n)], 0, 0.9);
        chime(SCALE[Math.min(8, n)] * 1.5, 0.07, 0.9, 0.08);
      }
      if (what === 'land') chime(70, 0, 0.18, 0.4, 'sine');
      if (what === 'end') {
        mode = 'end';
        hold = false;
        chime(110, 0, 1.2, 0.25);
        chime(82, 0.16, 1.6, 0.25);
        const s = Math.floor(run.score),
          top = s > best;
        best = Math.max(best, s);
        $('.end h1').textContent = s.toLocaleString('en');
        $('.end p').textContent = (top && games > 1 ? 'Your best run. ' : '') + 'The storm caught you. Tap to run again.';
        $('.best').textContent = 'Best ' + best.toLocaleString('en');
        $('.end').classList.remove('off');
      }
    }
    if (wind) {
      const v = Math.hypot(run.vx, run.vy);
      wind.gain.setTargetAtTime(run.dead ? 0.5 : 0.04 + (v / 60) * 0.3, desk.ac.currentTime, 0.1);
      tone.frequency.setTargetAtTime(240 + v * 22, desk.ac.currentTime, 0.1);
    }
    slow = mix(slow, dt, 0.04);
    if (slow > 0.024 && D > 1) {
      D = Math.max(1, D * 0.8);
      slow = 0.016;
      cv.width = W * D;
      cv.height = H * D;
    }
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    run.draw(g, W, H);
    $('.score').style.opacity = mode === 'run' ? 1 : 0;
    $('.n').textContent = Math.floor(run.score).toLocaleString('en');
    const o = $('.word'),
      q = mode === 'run' ? run.word : null;
    o.style.opacity = q ? Math.min(1, q.t * 9) * (1 - ease((q.t - 0.7) / 0.6)) : 0;
    if (q) {
      o.textContent = q.say;
      o.style.transform = `scale(${1 + 0.25 * Math.exp(-q.t * 12)})`;
    }
  });
  return {
    close: st.close,
    get run() {
      return run;
    },
  };
}
