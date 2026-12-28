// Sky and wheat: what instruments see.
import { F, H, TAU, W, clamp, fade, fbm, lerp, mix, pixels, rng, smooth, wave } from './pen.js';

function ball(p, x, y, r, col, light = 0.55) {
  const g = p.c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  g.addColorStop(0, mix(col, '#ffffff', light));
  g.addColorStop(0.45, col);
  g.addColorStop(1, mix(col, '#000000', 0.5));
  p.dot(g, x, y, r);
}
export const science = {
  // the night sky with something found in it
  stars(p, d) {
    const S = p.seed % 100;
    p.c.drawImage(
      pixels('sky ' + S, 220, 138, (u, v) => {
        const n = fbm(u * 3 + S, v * 2.4, 5),
          m = fbm(u * 5 + 9, v * 4 + S, 4),
          k = smooth(0.42, 0.85, n),
          q = smooth(0.45, 0.8, m) * k;
        return [6 + 70 * k + 90 * q, 8 + 52 * k + 28 * q, 20 + 92 * k + 10 * q];
      }),
      0,
      0,
      W,
      H,
    );
    const r = rng(p.seed);
    for (let i = 0; i < (p.tiny ? 60 : 420); i++) {
      const s = r() ** 9 * 9 + 1.1,
        x = r() * W,
        y = r() * H,
        col = ['#ffffff', '#ffe0b8', '#c3d6ff'][i % 3];
      if (s > 5) p.glow(col, x, y, s * 8, 0.5);
      p.dot(col, x, y, p.tiny ? s * 1.6 : s);
    }
    const x = 780 + (p.seed % 300) - 150,
      y = 440 + ((p.seed >> 3) % 200) - 100;
    if (d.trail) for (let i = 1; i < 5; i++) p.dot('#fff', x - i * 74, y + i * 26, 5);
    p.dot('#fff', x, y, 7);
    const q = 62;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      p.line(
        '#ffb648',
        [
          [x + a * q, y + b * (q - 30)],
          [x + a * q, y + b * q],
          [x + a * (q - 30), y + b * q],
        ],
        5,
      );
    p.text(d.say || 'moved 4″ in an hour', x + q + 26, y - 12, 36, '#ffb648', { w: 600 });
    p.text(d.num || 'not in any list', x + q + 26, y + 32, 28, '#e6d9c2');
    p.text(d.title, 60, 90, 36, '#fff', { w: 600 });
    p.text(d.when || `Field ${1000 + (p.seed % 8000)}, 60 s`, 60, 940, 27, '#b4b8cc');
  },
  // brightness falling and coming back
  dip(p, d) {
    p.fill('#0e1222');
    p.text(d.say || 'Something passes in front, every 9 days', 80, 116, 50, '#f4f0e4', { w: 600 });
    p.text(d.title, 80, 164, 30, '#8f97b5');
    const r = rng(p.seed),
      f = (u) => {
        const v = ((u * 3 + 0.2) % 1) - 0.5;
        return 1 - 0.3 * smooth(0.1, 0.055, Math.abs(v));
      },
      Y = (v) => lerp(900, 250, (v - 0.6) / 0.46);
    for (let i = 0; i < 4; i++) p.fill('#1d2440', 80, 300 + i * 160, 1440, 2);
    for (let i = 0; i < (p.tiny ? 130 : 520); i++) {
      const u = r();
      p.alpha(0.6, () => p.dot('#8fb0ff', 80 + u * 1440, Y(f(u) + (r() + r() - 1) * 0.05), p.tiny ? 9 : 5));
    }
    p.line(
      '#ffb648',
      Array.from({ length: 200 }, (_, i) => [80 + i * 7.236, Y(f(i / 199))]),
      5,
    );
    p.text('9.1 days', 595, 875, 30, '#ffb648', { a: 'center', w: 600 });
    p.text(d.note || '1.4% dimmer', 1010, 830, 28, '#8f97b5');
  },
  // paths round a sun
  orbit(p, d) {
    p.fill('#0b0d18');
    const cx = 700,
      cy = 520;
    p.glow('#ffcf7a', cx, cy, 240, 0.9);
    p.dot('#fff2cc', cx, cy, 24);
    [150, 230, 330, 450].forEach((R, i) => {
      p.c.beginPath();
      p.c.ellipse(cx, cy, R, R * 0.62, -0.2, 0, TAU);
      p.c.strokeStyle = '#39415f';
      p.c.lineWidth = 3;
      p.c.stroke();
      const a = p.t * (0.5 / (i + 1)) + i * 2 + (p.seed % 9),
        x = Math.cos(a) * R,
        y = Math.sin(a) * R * 0.62;
      ball(p, cx + x * 0.98 + y * 0.2, cy + y * 0.98 - x * 0.2, [9, 15, 16, 12][i], ['#b9a58a', '#e5c389', '#5f9fd8', '#cf6a48'][i]);
    });
    p.c.beginPath();
    p.c.ellipse(cx + 210, cy - 90, 640, 210, -0.42, 0, TAU);
    p.c.strokeStyle = '#ffb648';
    p.c.lineWidth = 5;
    p.c.stroke();
    const a = -0.7 - p.t * 0.05,
      x = Math.cos(a) * 640,
      y = Math.sin(a) * 210,
      X = cx + 210 + x * Math.cos(0.42) + y * Math.sin(0.42),
      Y = cy - 90 + y * Math.cos(0.42) - x * Math.sin(0.42);
    p.dot('#fff', X, Y, 11);
    p.text(d.say || 'Ours, 6.2 years a turn', Math.min(X + 24, 1120), Y + 60, 34, '#ffb648', { w: 600 });
    p.text(d.title, 70, 96, 40, '#f4f0e4', { w: 600 });
    p.text(d.note || 'Misses us by 11 moons', 70, 144, 30, '#8f97b5');
  },
  // light split into its colours, with what is missing
  spectrum(p, d) {
    p.fill('#08090c');
    const g = p.c.createLinearGradient(90, 0, 1510, 0);
    ['#2a1a6b', '#2447c9', '#1ea2c9', '#2fbf5a', '#d8d93a', '#f08a24', '#d8341f', '#4e0a0a'].forEach((k, i) => g.addColorStop(i / 7, k));
    p.fill(g, 90, 190, 1420, 260);
    const r = rng(p.seed),
      gaps = Array.from({ length: 26 }, () => [r(), 2 + r() * r() * 13, 0.35 + r() * 0.65]);
    gaps.forEach(([u, w, k]) => p.alpha(k, () => p.fill('#08090c', 90 + u * 1420, 190, w, 260)));
    const pts = Array.from({ length: p.tiny ? 80 : 360 }, (_, i, L) => {
      const u = i / ((p.tiny ? 80 : 360) - 1);
      let v = 0.75 * Math.sin(Math.PI * (0.15 + u * 0.78)) + 0.05 * wave(i * 0.8);
      gaps.forEach(([q, w, k]) => (v -= k * 0.45 * Math.exp(-(((u - q) / (0.002 + w * 0.0004)) ** 2))));
      return [90 + u * 1420, 900 - clamp(v) * 390];
    });
    p.line('#f4f0e4', pts, 4);
    const u = gaps[3][0];
    p.dash(
      '#ffb648',
      [
        [96 + u * 1420, 190],
        [96 + u * 1420, 900],
      ],
      3,
    );
    p.text(d.mark || 'water', 112 + u * 1420, 500, 36, '#ffb648', { w: 600 });
    p.text(d.say || d.title, 90, 124, 46, '#f4f0e4', { w: 600 });
  },
};
