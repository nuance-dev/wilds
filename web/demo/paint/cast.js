// Small pictures of real parts: draws the printed hand's own meshes into a canvas, without a graphics card, and keeps them.
// A part is [mesh, ink, matrix]. Matrices are 12 numbers: three columns that turn, one that moves.
const parts = {};
export let kit = null;
export const loaded = (async () => {
  const b = await (await fetch(new URL('../works/hand.bin', import.meta.url))).arrayBuffer(),
    long = new Uint32Array(b, 0, 1)[0],
    meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, long))),
    from = 4 + long;
  for (const [name, [at, verts, corners, big, lo, hi]] of Object.entries(meta.parts)) {
    const q = new Uint16Array(b, from + at, verts * 4),
      side = new Int8Array(b, from + at + verts * 8, verts * 4),
      pos = new Float32Array(verts * 3),
      nor = new Float32Array(verts * 3),
      open = new Float32Array(verts);
    for (let i = 0; i < verts; i++) {
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = lo[k] + (q[i * 4 + k] / 65535) * (hi[k] - lo[k]);
        nor[i * 3 + k] = side[i * 4 + k] / 127;
      }
      open[i] = side[i * 4 + 3] / 254 + 0.5;
    }
    parts[name] = { pos, nor, open, idx: new (big ? Uint32Array : Uint16Array)(b, from + at + verts * 12, corners) };
  }
  kit = { fingers: [...meta.fingers, meta.thumb], cords: meta.cords };
})().catch(() => {});

// ---- matrices
export const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export const mul = (a, b) => {
  const o = new Array(12);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0);
  return o;
};
export const move = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
export const size = (s) => [s, 0, 0, 0, s, 0, 0, 0, s, 0, 0, 0];
export const turnX = (a, c = Math.cos(a), s = Math.sin(a)) => [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0];
export const turnY = (a, c = Math.cos(a), s = Math.sin(a)) => [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0];
export const turnZ = (a, c = Math.cos(a), s = Math.sin(a)) => [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0];
export const all = (...m) => m.reduce(mul);
export const put = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[3 + r] * y + m[6 + r] * z + m[9 + r]);
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

// ---- simple forms: something turned on a lathe, and a cord through points
const made = new Map();
export function lathe(key, pts, n = 28) {
  if (parts[key]) return key;
  const pos = [],
    nor = [],
    idx = [];
  pts.forEach(([r, y], i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      [nx, ny] = unit([b[1] - a[1], a[0] - b[0]]);
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2,
        c = Math.cos(t),
        s = Math.sin(t);
      pos.push(r * c, y, r * s);
      nor.push(nx * c, ny, nx * s);
      if (i && k < n) {
        const q = i * (n + 1) + k,
          p = q - n - 1;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  });
  parts[key] = { pos, nor, idx, open: null };
  return key;
}
export function cord(pts, r = 0.075, n = 7) {
  const P = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 0; j < 4; j++) {
      const u = j / 4;
      P.push(
        [0, 1, 2].map(
          (k) =>
            0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3),
        ),
      );
    }
  }
  P.push(pts.at(-1));
  const pos = [],
    nor = [],
    idx = [];
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(P.length - 1, i + 1)],
      d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
      u = unit([d[1], -d[0], 0]),
      v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2,
        q = [0, 1, 2].map((j) => u[j] * Math.cos(t) + v[j] * Math.sin(t));
      nor.push(...q);
      pos.push(p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r);
      if (i) {
        const l = (k + 1) % n,
          A = (i - 1) * n,
          B = i * n;
        idx.push(A + k, A + l, B + k, B + k, A + l, B + l);
      }
    }
  });
  return { pos, nor, idx, open: null };
}

// ---- the picture
function raster(list, R, s, cx, cy, W, H, deep) {
  const n = W * H,
    z = new Float32Array(n).fill(-1e9),
    N = deep ? null : new Float32Array(n * 4),
    I = deep ? null : new Uint8Array(n);
  for (const [name, ink, M] of list) {
    const g = typeof name === 'string' ? parts[name] : name;
    if (!g) continue;
    const V = mul(R, M),
      c = g.pos.length / 3,
      S = new Float32Array(c * 6),
      grow = Math.hypot(V[0], V[1], V[2]);
    for (let i = 0; i < c; i++) {
      const x = g.pos[i * 3],
        y = g.pos[i * 3 + 1],
        q = g.pos[i * 3 + 2],
        o = i * 6;
      S[o] = cx + s * (V[0] * x + V[3] * y + V[6] * q + V[9]);
      S[o + 1] = cy - s * (V[1] * x + V[4] * y + V[7] * q + V[10]);
      S[o + 2] = V[2] * x + V[5] * y + V[8] * q + V[11];
      if (deep) continue;
      const a = g.nor[i * 3] / grow,
        b = g.nor[i * 3 + 1] / grow,
        e = g.nor[i * 3 + 2] / grow;
      S[o + 3] = V[0] * a + V[3] * b + V[6] * e;
      S[o + 4] = V[1] * a + V[4] * b + V[7] * e;
      S[o + 5] = V[2] * a + V[5] * b + V[8] * e;
    }
    const T = g.idx;
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t] * 6,
        b = T[t + 1] * 6,
        d = T[t + 2] * 6,
        ax = S[a],
        ay = S[a + 1],
        bx = S[b],
        by = S[b + 1],
        dx = S[d],
        dy = S[d + 1],
        area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (area >= -1e-6) continue; // faces away
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))),
        x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx))),
        y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy))),
        y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, dy))),
        k = 1 / area;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const v = ((x - ax) * (dy - ay) - (y - ay) * (dx - ax)) * k,
            w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * k,
            u = 1 - v - w;
          if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
          const q = u * S[a + 2] + v * S[b + 2] + w * S[d + 2],
            i = y * W + x;
          if (q <= z[i]) continue;
          z[i] = q;
          if (deep) continue;
          for (let e = 0; e < 3; e++) N[i * 4 + e] = u * S[a + 3 + e] + v * S[b + 3 + e] + w * S[d + 3 + e];
          N[i * 4 + 3] = g.open ? u * g.open[T[t]] + v * g.open[T[t + 1]] + w * g.open[T[t + 2]] : 1;
          I[i] = ink;
        }
    }
  }
  return { z, N, I };
}
const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const OUT = new Uint8ClampedArray(4097);
for (let i = 0; i <= 4096; i++) OUT[i] = 255 * (i / 4096) ** (1 / 2.2);
const LIGHT = unit([-0.5, 0.72, 0.62]);
const kept = new Map();
let held = 0;
// o: list() → parts, inks, view, s (units each), x, y (where the middle is), floor (how far below, seen from the light),
// box (draw only this part of the picture), line (a colour: drawn, not lit), cut (printed up to here), wall (a plane facing us at this depth that takes the shadow)
export function cast(p, key, o) {
  if (!kit) return;
  const need = Math.min(2000, 1600 * p.k * (p.k < 0.3 ? 1.6 : 1.5)),
    f = [220, 320, 420, 540, 760, 1000, 1500, 2000].find((x) => x >= need - 1) / 1600,
    [bx, by, bw, bh] = o.box || [0, 0, 1600, 1000],
    W = Math.round(bw * f),
    H = Math.round(bh * f),
    id = key + f;
  let c = kept.get(id);
  if (c) kept.delete(id);
  else {
    c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : new OffscreenCanvas(W, H);
    c.getContext('2d').putImageData(shade(o, W, H, f, bx * f, by * f), 0, 0);
    held += W * H;
    for (const [k, v] of kept) {
      if (held < 14e6) break;
      kept.delete(k);
      held -= v.width * v.height;
    }
  }
  kept.set(id, c);
  p.c.imageSmoothingQuality = 'high';
  p.c.drawImage(c, bx, by, bw, bh);
}
function shade(o, W, H, f, bx, by) {
  const list = o.list(),
    R = o.view || ONE,
    s = o.s * f,
    cx = o.x * f - bx,
    cy = o.y * f - by,
    inks = o.inks.map(lin),
    { z, N, I } = raster(list, R, s, cx, cy, W, H),
    img = new ImageData(W, H),
    D = img.data;
  if (o.line) {
    // the edges of things, as a pen would find them
    const col = [1, 3, 5].map((i) => parseInt(o.line.slice(i, i + 2), 16)),
      far = (i, j) => {
        const a = z[i] < -1e8,
          b = z[j] < -1e8;
        if (a || b) return a !== b ? 1 : 0;
        const dz = Math.abs(z[i] - z[j]) * s,
          t = N[i * 4] * N[j * 4] + N[i * 4 + 1] * N[j * 4 + 1] + N[i * 4 + 2] * N[j * 4 + 2];
        return I[i] !== I[j] ? 0.9 : dz > 5 ? 1 : t < 0.72 ? 0.8 : 0;
      };
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x,
          e = Math.max(far(i, i + 1), far(i, i + W), far(i, i - 1) * 0.6, far(i, i - W) * 0.6),
          q = i * 4;
        if (o.hatch && z[i] > -1e8 && !e) {
          const l = N[q] * LIGHT[0] + N[q + 1] * LIGHT[1] + N[q + 2] * LIGHT[2],
            m = (x + y) % Math.max(3, Math.round(11 * f));
          if (m < 1 && l < 0.35) {
            D.set([...col, l < 0 ? 170 : 90], q);
            continue;
          }
        }
        if (o.body && z[i] > -1e8 && !e) D.set([...o.body, 255], q);
        else if (e) D.set([...col, 255 * e], q);
      }
    return img;
  }
  // the same parts seen from the lamp: what it cannot see lies in shadow
  const L = LIGHT,
    A = unit([L[2], 0, -L[0]]),
    B = [L[1] * A[2] - L[2] * A[1], L[2] * A[0] - L[0] * A[2], L[0] * A[1] - L[1] * A[0]],
    from = [A[0], B[0], L[0], A[1], B[1], L[1], A[2], B[2], L[2], 0, 0, 0],
    n = f < 0.35 ? 256 : 512,
    k = (n * s) / W / 1.15;
  const mid = put(from, [(W / 2 - cx) / s, (cy - H / 2) / s, 0]),
    ox = n / 2 - mid[0] * k,
    oy = n / 2 + mid[1] * k,
    lamp = raster(list, mul(from, R), k, ox, oy, n, n, true).z;
  const wide = o.soft || 1.2,
    lit = (X, Y, Z, bias, w) => {
      const a = ox + k * (A[0] * X + A[1] * Y + A[2] * Z),
        b = oy - k * (B[0] * X + B[1] * Y + B[2] * Z),
        d = L[0] * X + L[1] * Y + L[2] * Z + bias;
      let t = 0;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const u = Math.round(a + i * w),
            v = Math.round(b + j * w);
          if (u < 0 || v < 0 || u >= n || v >= n || lamp[v * n + u] < d) t++;
        }
      return t / 9;
    };
  // the shadow on the wall is soft: found on a coarse grid, then smeared
  const gw = 100,
    gh = Math.max(8, Math.round((gw * H) / W)),
    wall = new Float32Array(gw * gh);
  if (o.wall != null) {
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) wall[y * gw + x] = 1 - lit(((x + 0.5) * W) / gw / s - cx / s, cy / s - ((y + 0.5) * H) / gh / s, o.wall, 0.02, 2);
    const row = new Float32Array(gw);
    for (let k = 0; k < 6; k++) {
      const across = k % 2 === 0,
        [a, b, p, q] = across ? [gh, gw, gw, 1] : [gw, gh, 1, gw];
      for (let j = 0; j < a; j++) {
        for (let i = 0; i < b; i++) {
          let t = 0;
          for (let e = -2; e < 3; e++) t += wall[j * p + Math.min(b - 1, Math.max(0, i + e)) * q];
          row[i] = t / 5;
        }
        for (let i = 0; i < b; i++) wall[j * p + i * q] = row[i];
      }
    }
  }
  const [hx, hy, hz] = unit([L[0], L[1], L[2] + 1]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        q = i * 4,
        X = (x - cx) / s,
        Y = (cy - y) / s;
      if (z[i] < -1e8) {
        if (o.wall != null) {
          const u = Math.min(gw - 1.01, Math.max(0, (x / W) * gw - 0.5)),
            v = Math.min(gh - 1.01, Math.max(0, (y / H) * gh - 0.5)),
            g = (v | 0) * gw + (u | 0),
            fu = u % 1,
            fv = v % 1,
            a = (wall[g] * (1 - fu) + wall[g + 1] * fu) * (1 - fv) + (wall[g + gw] * (1 - fu) + wall[g + gw + 1] * fu) * fv;
          if (a > 0.004) {
            D[q] = 40;
            D[q + 1] = 12;
            D[q + 2] = 16;
            D[q + 3] = 255 * a * (o.dark || 0.26);
          }
        }
        continue;
      }
      let nx = N[q],
        ny = N[q + 1],
        nz = N[q + 2];
      const l = 1 / Math.hypot(nx, ny, nz);
      nx *= l;
      ny *= l;
      nz *= l;
      const ink = I[i],
        c = inks[ink],
        ao = 0.3 + 0.7 * N[q + 3] ** 1.3,
        d = nx * L[0] + ny * L[1] + nz * L[2],
        on = d > 0 ? lit(X, Y, z[i], 0.1, wide) : 0,
        key = Math.max(0, d) * on * 0.92,
        sky = (0.27 + 0.14 * ny + 0.07 * nz) * ao,
        rim = Math.max(0, nx * 0.75 - 0.1) * (1 - nz) * 0.42 * ao,
        h = Math.max(0, nx * hx + ny * hy + nz * hz),
        spec = (ink === 3 ? 0.7 : 0.2) * h ** (ink === 3 ? 26 : 48) * on * ao;
      let layer = 1;
      if (o.layers) {
        // printed one thin layer at a time, up along the view's own upright
        const up = R[3] * X + R[4] * Y + R[5] * z[i];
        layer = 0.9 + 0.13 * Math.sin(up * o.layers);
        if (up > o.cut) {
          D[q] = D[q + 1] = D[q + 2] = 255;
          D[q + 3] = 34;
          continue;
        }
        if (up > o.cut - 0.09) layer = 1.7;
      }
      for (let e = 0; e < 3; e++) D[q + e] = OUT[Math.min(4096, ((c[e] * (key + sky + rim) * layer + spec + rim * 0.06) * 4096) | 0)];
      D[q + 3] = 255;
    }
  return img;
}
