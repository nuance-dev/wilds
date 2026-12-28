// The same thing with far fewer triangles, for when it is only a few pixels tall: corners that fall into the same small cube become one.
export function coarse(g, cells) {
  const P = g.attributes.position,
    X = g.index,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9],
    at = (i) => [P.getX(i), P.getY(i), P.getZ(i)];
  for (let i = 0; i < P.count; i++) at(i).forEach((v, k) => ((lo[k] = Math.min(lo[k], v)), (hi[k] = Math.max(hi[k], v))));
  const s = Math.max(...hi.map((v, k) => v - lo[k])) / cells || 1,
    first = new Map(),
    one = new Uint32Array(P.count),
    out = [],
    had = new Set();
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = at(i).map((v, k) => Math.floor((v - lo[k]) / s)),
      key = (x * 4096 + y) * 4096 + z;
    if (!first.has(key)) first.set(key, i);
    one[i] = first.get(key);
  }
  for (let i = 0; i < X.count; i += 3) {
    const t = [one[X.getX(i)], one[X.getX(i + 1)], one[X.getX(i + 2)]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const key = [...t].sort((a, b) => a - b).join();
    if (had.has(key)) continue;
    had.add(key);
    out.push(...t);
  }
  return out;
}
