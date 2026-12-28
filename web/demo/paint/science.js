// Vaccine, sky and wheat: what instruments see.
import { F, H, TAU, W, clamp, fade, fbm, lerp, mix, noise, pixels, rng, smooth, wave, channels } from './pen.js';

function ball(p, x, y, r, col, light = 0.55) {
  const g = p.c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  g.addColorStop(0, mix(col, '#ffffff', light));
  g.addColorStop(0.45, col);
  g.addColorStop(1, mix(col, '#000000', 0.5));
  p.dot(g, x, y, r);
}
export const science = {
  // a folded chain: ribbons of a protein, turning, with something sitting in its pocket
  protein(p, d) {
    const dark = p.seed % 3 !== 0,
      a = p.t * 0.12 + (p.seed % 60) / 10;
    p.fill(dark ? p.down(['#0c1f22', '#173638']) : '#eef1ec');
    const chain = [],
      s = (p.seed % 97) / 9,
      n = p.tiny ? 120 : p.k > 0.4 ? 560 : 260;
    for (let i = 0; i < n; i++) {
      const u = i / n,
        seg = Math.floor(u * 9),
        helix = (seg + p.seed) % 3 !== 1,
        cx = 1.05 * Math.sin(u * 9 + s) + 0.35 * Math.sin(u * 23 + s),
        cy = 0.95 * Math.cos(u * 7.3 + s * 1.7) + 0.25 * Math.sin(u * 19),
        cz = Math.sin(u * 11 + s * 0.6) * 0.95,
        h = helix ? 0.2 : 0.02,
        q = u * 175;
      const x = cx + h * Math.cos(q),
        y = cy + h * Math.sin(q),
        z = cz + h * 0.6 * Math.sin(q + 1);
      chain.push([x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a), helix, u]);
    }
    const cols = [d.tint, '#e9a23b', '#e8e0cc', '#d9573b'];
    const seg = [];
    for (let i = 1; i < n; i++) seg.push(i);
    seg.sort((i, j) => chain[i][2] - chain[j][2]);
    const P = ([x, y, z]) => {
      const k = 330 / (1 - z * 0.16);
      return [d.say ? 720 + x * k : 800 + x * k, 500 + y * k * 0.92];
    };
    for (const i of seg) {
      const A = chain[i - 1],
        B = chain[i],
        near = (B[2] + 1.4) / 2.8,
        base = cols[Math.floor(B[4] * 4) % 4],
        col = mix(dark ? '#0f2628' : '#dfe4de', base, clamp(0.25 + near * 0.95)),
        w = (B[3] ? 30 : 13) * (0.7 + near * 0.6);
      p.c.lineCap = 'butt';
      p.line(mix(col, '#000000', 0.35), [P(A), P(B)], w + 5);
      p.c.lineCap = 'round';
      p.line(col, [P(A), P(B)], w);
      if (!p.tiny && B[3])
        p.line(
          mix(col, '#ffffff', 0.35),
          [P(A), P(B)].map(([x, y]) => [x - w * 0.18, y - w * 0.2]),
          w * 0.2,
        );
    }
    if (d.guest !== false)
      for (let i = 0; i < 6; i++) ball(p, 860 + 52 * Math.cos(i * 1.05 + a), 470 + 46 * Math.sin(i * 1.05 + a), 30, i % 3 ? '#f4efe0' : '#e8452c');
    const ink = dark ? '#eaf2ec' : '#1d2b28';
    p.text(d.title, 70, 96, 44, ink, { w: 600 });
    if (d.say) {
      p.line(
        ink,
        [
          [900, 440],
          [1130, 300],
          [1190, 300],
        ],
        3,
      );
      p.text(d.say, 1204, 312, 36, ink, { w: 550 });
      if (d.num) p.text(d.num, 1204, 356, 30, fade(ink, 0.6));
    }
    p.text(d.note || `Fold ${1 + (p.seed % 880)}`, 70, 940, 28, fade(ink, 0.6));
  },
  plate(p, d) {
    p.fill('#cfd8d5');
    p.sheet('#f6f9f7', 120, 70, 1180, 830, 38, 1.4);
    for (let y = 0; y < 8; y++) {
      p.text('ABCDEFGH'[y], 158, 152 + y * 96, 26, '#93a19c', { a: 'center' });
      for (let x = 0; x < 12; x++) {
        const X = 226 + x * 90,
          Y = 142 + y * 96,
          v = clamp(noise(x * 0.5 + (p.seed % 40), y * 0.8) * 1.4 - 0.25 - x * 0.02),
          col = v > 0.62 ? '#e2573a' : mix('#f2dfb2', d.tint, v * 1.5 > 1 ? 1 : v * 1.5);
        p.dot('#dfe7e4', X, Y, 38);
        p.dot(col, X, Y + 2, 32);
        if (!p.tiny) p.alpha(0.5, () => p.ring('#ffffff', X, Y, 24, 4, 3.6, 4.9));
      }
    }
    const x = 226 + (p.seed % 12) * 90,
      y = 142 + (p.seed % 8) * 96;
    p.ring('#1d2b28', x, y, 44, 7);
    p.text(d.title, 1345, 140, 34, '#1d2b28', { w: 650, max: 230 });
    p.text(`Well ${'ABCDEFGH'[p.seed % 8]}${1 + (p.seed % 12)}`, 1345, 190, 30, '#54645e');
    p.para(d.say || 'Clears in 40 minutes. Do it again.', 1345, 250, 215, 29, 38, '#54645e');
  },
  // bands on a gel
  gel(p, d) {
    p.fill('#0b0f12');
    p.box('#1a2024', 130, 120, 1120, 790, 10);
    const r = rng(p.seed);
    for (let i = 0; i < 11; i++) {
      const x = 170 + i * 98;
      p.text(i ? i : 'size', x + 34, 98, 26, '#8b979c', { a: 'center' });
      const B = i ? [0.3 + 0.1 * noise(i, 1), 0.56, 0.78 - 0.02 * (i % 3)] : [0.1, 0.2, 0.31, 0.43, 0.56, 0.7, 0.86];
      B.forEach((v, j) => {
        const k = i ? (j === 1 ? (i > 5 ? 0.95 : 0.25) : 0.25 + r() * 0.4) : 0.55,
          y = 150 + v * 720;
        p.alpha(k * 0.4, () => p.box('#cfe8e4', x - 6, y - 14, 80, 36, 18));
        p.alpha(k, () => p.box('#f2fffb', x, y - 6, 68, i ? 18 : 8, 9));
      });
    }
    p.edge('#e9a23b', 160 + 6 * 98 - 8, 150 + 0.56 * 720 - 42, 5 * 98 + 8, 86, 10, 5);
    p.text(d.say || 'There it is', 1290, 560, 38, '#f0ede4', { w: 600, max: 280 });
    p.text(d.num || '61 kDa', 1290, 606, 30, '#8b979c');
    p.text(d.title, 1290, 160, 30, '#8b979c', { max: 280 });
  },
  // letters of a sequence, the changed ones lit
  align(p, d) {
    p.fill('#fbfaf5');
    p.text(d.title, 70, 100, 44, '#22302b', { w: 650 });
    p.text(d.sub || 'Darker where all agree', 70, 146, 28, '#84908a');
    const A = 'ARNDCQEGHILKMFPSTWYV',
      N = d.names || ['Falci', 'Vivax', 'Ovale', 'Knowl', 'Malar', 'Lab 3', 'Ours'],
      r = rng(p.seed),
      base = Array.from({ length: 30 }, () => A[(r() * 20) | 0]),
      odd = 8 + (p.seed % 12);
    N.forEach((name, j) => {
      const y = 250 + j * 92;
      p.text(name, 70, y + 42, 30, j === N.length - 1 ? d.tint : '#5c6762', { w: j === N.length - 1 ? 700 : 500 });
      base.forEach((l, i) => {
        const same = noise(i * 3.1, 1) > 0.34 || r() > 0.45,
          col = i >= odd && i < odd + 5 && j === N.length - 1 ? '#e2573a' : same ? mix('#fbfaf5', d.tint, 0.2 + 0.5 * noise(i * 0.7, 3)) : '#f0ede2';
        p.fill(col, 200 + i * 44, y, 42, 62);
        p.text(same ? l : A[(r() * 20) | 0], 221 + i * 44, y + 43, 30, i >= odd && i < odd + 5 && j === N.length - 1 ? '#fff' : '#26332e', {
          f: F.mono,
          a: 'center',
          w: 500,
        });
      });
    });
    p.line(
      '#e2573a',
      [
        [202 + odd * 44, 910],
        [202 + odd * 44 + 216, 910],
      ],
      6,
    );
    p.text(d.say || 'five letters nobody else has', 202 + odd * 44, 960, 32, '#e2573a', { w: 600 });
  },
  // under the microscope
  cells(p, d) {
    const red = p.seed % 2;
    p.fill('#0a0b0d');
    p.clip(180, 0, 1000, 1000, 500, () => {
      p.fill(red ? '#f3e3d8' : '#071512', 180, 0, 1000, 1000);
      const r = rng(p.seed);
      for (let i = 0; i < 74; i++) {
        const x = 200 + (i % 9) * 122 + r() * 70,
          y = 20 + Math.floor(i / 9) * 122 + r() * 70 + Math.sin(p.t * 0.4 + i) * 3,
          R = 48 + r() * 18;
        if (red) {
          p.oval('#d98d80', x, y, R, R * (0.86 + r() * 0.14), r() * 3);
          p.oval('#e9b3a6', x, y, R * 0.5, R * 0.46);
          if (i % 9 === p.seed % 9) {
            p.ring('#5b2a72', x + 6, y - 4, R * 0.36, 7, 0, 5.2);
            p.dot('#4a1f66', x + R * 0.34, y - 10, 8);
          }
        } else {
          p.glow('#2fbf8f', x, y, R * 1.3, 0.5);
          p.glow(i % 4 ? '#3a6fe0' : '#ff5a4a', x + 8, y, R * 0.6, 0.95);
        }
      }
    });
    p.line(
      '#fff',
      [
        [1230, 920],
        [1400, 920],
      ],
      8,
    );
    p.text('10 µm', 1230, 890, 30, '#fff');
    p.text(d.title, 1230, 130, 36, '#fff', { w: 600, max: 340 });
    p.para(d.say || (red ? '8 of 74 cells carry it' : 'Green: it got in'), 1230, 184, 310, 31, 40, '#a9b3b1');
  },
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
