// House in the pines: a model on a table, with the real sun of its latitude moving round it.
import * as THREE from 'three';
import { stage, fonts, keep, breath, clamp, mix, ease, rng, calm } from './kit.js';
import { Studio, turntable, stillRenderer } from './light.js';

const LAT = (60 * Math.PI) / 180;
const SEASONS = [
  ['Midwinter', -23.4],
  ['Spring', 0],
  ['Midsummer', 23.4],
];
// rooms on the floor, metres: x is east, z is south
const ROOMS = [
  ['Kitchen', 3.1, -1.9, 6.6, 1.9],
  ['Living room', -2.6, -1.9, 2.8, 1.9],
  ['Bedroom', -6.8, 2.3, -3.2, 6.2],
  ['Study', -6.8, -1.9, -3.0, 1.8],
];

// where the sun stands: hour of the day and tilt of the year
function sunAt(hour, tilt, out = new THREE.Vector3()) {
  const d = (tilt * Math.PI) / 180,
    H = ((hour - 12) / 12) * Math.PI;
  return out.set(
    -Math.cos(d) * Math.sin(H),
    Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H),
    Math.sin(LAT) * Math.cos(d) * Math.cos(H) - Math.cos(LAT) * Math.sin(d),
  );
}
const dayLength = (tilt) => (Math.acos(clamp(-Math.tan(LAT) * Math.tan((tilt * Math.PI) / 180), -1, 1)) / Math.PI) * 24;

function grain(a, b, lines, seed) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    r = rng(seed);
  c.width = c.height = 512;
  g.fillStyle = a;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = b;
  for (let i = 0; i < lines; i++) {
    const y = r() * 512,
      h = 4 + r() * 16;
    g.globalAlpha = 0.05 + r() * 0.2;
    g.lineWidth = 0.5 + r() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin((x / 512) * 6.2832 + i) * h * 0.4 + Math.sin((x / 512) * 12.566 + i * 2) * h * 0.2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.22, 0.22);
  t.anisotropy = 4;
  return t;
}

function build(studio) {
  const { scene } = studio,
    solids = [],
    r = rng(0.31);
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const card = M({ color: '#f4f3ee' }),
    site = M({ color: '#e4e8e6', roughness: 1 }),
    ply = M({ map: grain('#dcb37c', '#8a5526', 150, 0.2) }),
    oak = M({ map: grain('#b77f48', '#5c3115', 190, 0.6) });
  const dark = M({ color: '#33383a', roughness: 0.6 }),
    stone = M({ color: '#8d9190' }),
    cloth = M({ color: '#c8452d' }),
    blue = M({ color: '#2f5f7a' });
  const house = new THREE.Group(),
    roof = new THREE.Group();
  scene.add(house, roof);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (m, x0, y0, z0, x1, y1, z1, to = house, solid = true) => {
    const g = unit.clone(),
      uv = g.attributes.uv,
      n = g.attributes.normal,
      w = x1 - x0,
      h = y1 - y0,
      d = z1 - z0;
    // grain runs along the longest side, in metres
    for (let i = 0; i < uv.count; i++) {
      const u = Math.abs(n.getX(i)) > 0.5 ? [d, h] : Math.abs(n.getY(i)) > 0.5 ? [w, d] : [w, h],
        a = uv.getX(i) * u[0] + x0 * 0.7,
        b = uv.getY(i) * u[1] + z0 * 0.9 + y0;
      u[0] >= u[1] ? uv.setXY(i, a, b) : uv.setXY(i, b, a);
    }
    const o = new THREE.Mesh(g, m);
    o.scale.set(w, h, d);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    o.castShadow = o.receiveShadow = true;
    to.add(o);
    if (solid) solids.push([x0, y0, z0, x1, y1, z1]);
    return o;
  };
  // a wall along x or z with holes [from, to, sill, top]
  const T = 0.2,
    H = 2.6;
  const wall = (axis, at, a, b, holes = [], m = card, top = H) => {
    const put = (p, q, y0, y1, k = 0, mat = m) =>
      q > p &&
      y1 > y0 &&
      (axis === 'x' ? box(mat, p, y0, at - T / 2 + k, q, y1, at + T / 2 - k) : box(mat, at - T / 2 + k, y0, p, at + T / 2 - k, y1, q));
    let p = a;
    for (const [u, v, s, t] of holes) {
      put(p, u, 0, top);
      put(u, v, 0, s);
      put(u, v, t, top);
      const n = Math.max(1, Math.round((v - u) / 1.1)),
        f = 0.055;
      for (let i = 0; i <= n; i++) put(mix(u, v - f, i / n), mix(u, v - f, i / n) + f, s, t, 0.05, oak);
      put(u, v, s, s + f, 0.03, oak);
      put(u, v, t - f, t, 0.05, oak);
      p = v;
    }
    put(p, b, 0, top);
  };
  // long house, then the wing
  box(stone, -7.2, -0.35, -2.3, 7, 0, 2.3);
  box(stone, -7.2, -0.35, 2.3, -2.8, 0, 6.6);
  box(oak, -7, 0, -2.1, 6.8, 0.04, 2.1);
  box(oak, -7, 0, 2.1, -3, 0.04, 6.4);
  wall('x', -2.1, -7, 6.8, [
    [-5.8, -4.4, 1, 2.1],
    [-1.2, 0.2, 1.4, 2.1],
    [3.6, 5.4, 1.05, 2.05],
  ]);
  wall('x', 2.1, -3, 6.8, [
    [-2.5, 2.5, 0.06, 2.3],
    [3.5, 6.2, 0.06, 2.3],
  ]);
  wall('z', 6.8, -2.1, 2.1, [[-1.6, 1.5, 0.85, 2.3]]);
  wall('z', -7, -2.1, 6.4, [
    [-0.9, 0.9, 0.9, 2.1],
    [3.4, 5.2, 0.7, 2.1],
  ]);
  wall('x', 6.4, -7, -3, [[-6.2, -3.8, 0.06, 2.3]]);
  wall('z', -3, 2.1, 6.4, [
    [2.7, 3.7, 0.06, 2.1],
    [4.4, 5.8, 0.9, 2.1],
  ]);
  wall('z', 2.95, -2.1, 2.1, [[-0.4, 1.4, 0.04, 2.2]]);
  wall('z', -2.8, -2.1, 2.1, [[-1.5, -0.5, 0.04, 2.1]]);
  wall('x', 2.1, -7, -3, [[-4.6, -3.6, 0.04, 2.1]]);
  // gables and roofs: two slabs, battens, and one ridge
  const slope = 0.62;
  const gable = (axis, at, mid, half) => {
    const s = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, half * slope)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }),
      o = new THREE.Mesh(g, card);
    o.castShadow = o.receiveShadow = true;
    if (axis === 'z') {
      o.rotation.y = Math.PI / 2;
      o.position.set(at - T / 2, H, mid);
    } else o.position.set(mid, H, at - T / 2);
    roof.add(o);
  };
  const pitched = (axis, a, b, mid, half) => {
    const over = 0.42,
      len = (half + over) * Math.hypot(1, slope),
      ang = Math.atan(slope);
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      box(ply, a - over, 0, 0, b + over, 0.1, len, g, false);
      const n = Math.round((b - a) / 0.42);
      for (let i = 0; i <= n; i++) {
        const x = mix(a - over + 0.03, b + over - 0.07, i / n);
        box(ply, x, 0.1, 0.02, x + 0.045, 0.16, len - 0.02, g, false);
      }
      g.position.set(0, H + half * slope + 0.02, 0);
      g.rotation.x = side > 0 ? ang : 0;
      const p = new THREE.Group();
      if (side < 0) {
        g.rotation.x = ang;
        p.rotation.y = Math.PI;
        g.position.x = 0;
        g.children.forEach((c) => (c.position.x = a + b - c.position.x - (a + b)));
      }
      p.add(g);
      const q = new THREE.Group();
      q.add(p);
      if (axis === 'x') q.position.z = mid;
      else {
        q.rotation.y = -Math.PI / 2;
        q.position.x = mid;
      }
      roof.add(q);
    }
  };
  gable('z', -7, 0, 2.1);
  gable('z', 6.8, 0, 2.1);
  gable('x', 6.4, -5, 2);
  pitched('x', -7, 6.8, 0, 2.2);
  pitched('z', 1.2, 6.4, -5, 2.1);
  box(stone, -1.05, 0, -1.95, 0.05, H, -1.45);
  box(stone, -0.85, H, -1.5, -0.15, 5.1, -0.85, roof, false);
  // terrace, steps, and what people live with
  for (let i = 0; i < 12; i++) box(oak, -2.6 + i * 0.75, -0.16, 2.4, -2.6 + i * 0.75 + 0.7, -0.06, 5.2);
  box(stone, 6.5, -0.36, 2.5, 7.6, -0.22, 5.1);
  box(oak, 3.3, 0, -1.95, 5.9, 0.9, -1.35);
  box(card, 4.0, 0, -0.45, 5.9, 0.88, 0.3);
  box(oak, 3.93, 0.88, -0.52, 5.97, 0.95, 0.37);
  for (const x of [4.2, 4.85, 5.5]) box(dark, x, 0, 0.55, x + 0.32, 0.62, 0.87);
  box(cloth, -2.3, 0.12, -0.9, 0.3, 0.48, 0.05);
  box(cloth, -2.3, 0.12, -1.15, 0.3, 0.95, -0.85);
  box(oak, -1.6, 0.05, 0.6, -0.4, 0.36, 1.2);
  box(blue, -2.5, 0.04, -1.2, 0.6, 0.055, 1.6);
  box(oak, 1.1, 0.68, -1.0, 2.1, 0.75, 1.1);
  for (const [x, z] of [
    [1.15, -0.95],
    [1.98, -0.95],
    [1.15, 0.98],
    [1.98, 0.98],
  ])
    box(oak, x, 0, z, x + 0.07, 0.7, z + 0.07);
  for (const z of [-0.75, 0.0, 0.7]) for (const x of [0.65, 2.25]) box(dark, x, 0, z - 0.18, x + 0.34, 0.45, z + 0.18);
  box(oak, -6.7, 0.1, 3.0, -4.6, 0.32, 5.0);
  box(card, -6.68, 0.32, 3.05, -4.65, 0.55, 4.95);
  box(blue, -6.0, 0.36, 3.02, -4.62, 0.6, 4.98);
  box(oak, -6.75, 0.68, -1.4, -6.0, 0.74, 0.6);
  box(dark, -5.8, 0, -0.6, -5.35, 0.46, -0.15);
  for (let i = 0; i < 4; i++) box(oak, -4.6, 0.3 + i * 0.5, -2.0, -3.0, 0.34 + i * 0.5, -1.72);
  for (let i = 0; i < 26; i++) {
    const x = -4.55 + (i % 13) * 0.11,
      y = 0.34 + Math.floor(i / 13) * 0.5;
    box([cloth, blue, card, dark][Math.floor(r() * 4)], x, y, -1.98, x + 0.08, y + 0.26 + r() * 0.12, -1.8, house, false);
  }

  // the hill: sheets of plywood, cut along the contours
  const lines = (x, i) =>
    -3.7 -
    i * 1.02 -
    Math.pow(Math.max(0, x + 2) / 9, 2) * 2.4 +
    Math.sin(x * 0.42 + i * 0.5) * 0.7 +
    Math.sin(x * 0.9 + i) * 0.22 -
    (x < -8 ? 0 : 0);
  const E = 12.5,
    sheet = (pts, y, h) => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false, curveSegments: 4 }),
        o = new THREE.Mesh(g, site);
      o.rotation.x = -Math.PI / 2;
      o.position.y = y;
      o.castShadow = o.receiveShadow = true;
      scene.add(o);
    };
  const V = (x, z) => new THREE.Vector2(x, -z);
  sheet([V(-E, -E), V(E, -E), V(E, E), V(-E, E)].reverse(), -1.0, 0.65);
  for (let i = 0; i < 8; i++) {
    const pts = [];
    for (let k = 0; k <= 60; k++) {
      const x = mix(-E, E, k / 60);
      pts.push(V(x, Math.max(-E + 0.02, lines(x, i))));
    }
    pts.push(V(E, -E), V(-E, -E));
    sheet(pts.reverse(), -0.35 + i * 0.36, 0.36);
  }
  const ground = (x, z) => {
    let y = -0.35;
    for (let i = 0; i < 8; i++) if (z < lines(x, i)) y = 0.01 + i * 0.36;
    return y;
  };
  // pines: turned, combed and dyed
  const prof = [],
    rows = 15;
  for (let i = 0; i < rows; i++) {
    const k = i / rows,
      w = 0.5 * Math.pow(1 - k, 0.85) + 0.02;
    prof.push(new THREE.Vector2(w, 0.2 + k * 0.8), new THREE.Vector2(w * 0.55, 0.2 + (k + 0.75 / rows) * 0.8));
  }
  prof.push(new THREE.Vector2(0, 1.02));
  const cone = new THREE.LatheGeometry(prof, 30),
    cp = cone.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const j = i % prof.length;
    if (j % 2 === 0) {
      const a = Math.sin((Math.floor(i / prof.length) % 30) * 2.4 + j * 1.7) * 0.5 + 0.5;
      cp.setY(i, cp.getY(i) - 0.022 * a);
      cp.setX(i, cp.getX(i) * (0.8 + 0.28 * a));
      cp.setZ(i, cp.getZ(i) * (0.8 + 0.28 * a));
    }
  }
  cone.computeVertexNormals();
  const spots = [];
  for (let tries = 0; spots.length < 58 && tries < 4000; tries++) {
    const x = (r() * 2 - 1) * (E - 0.9),
      z = (r() * 2 - 1) * (E - 0.9),
      back = z < -4.2,
      side = x < -8.6 || (x > 9.4 && z < 3);
    if (!(back || side || (z > 8.2 && x < -1 && r() < 0.35)) || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1.15)) continue;
    spots.push([x, z, 2.9 + r() * 3.6 * (back ? 1 : 0.7)]);
  }
  const trees = new THREE.InstancedMesh(cone, M({ color: '#ffffff', roughness: 1 }), spots.length),
    stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.09, 1, 7), oak, spots.length),
    m4 = new THREE.Matrix4(),
    q4 = new THREE.Quaternion(),
    c3 = new THREE.Color();
  spots.forEach(([x, z, h], i) => {
    const y = ground(x, z);
    q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6);
    trees.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q4, new THREE.Vector3(h * 0.42, h, h * 0.42)));
    trees.setColorAt(i, c3.set(['#33584a', '#3f6a50', '#2a4a44', '#54785a'][Math.floor(r() * 4)]));
    stems.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y + h * 0.13, z), q4, new THREE.Vector3(1, h * 0.28, 1)));
  });
  for (const o of [trees, stems]) {
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  }
  for (let i = 0; i < 7; i++) {
    const g = new THREE.SphereGeometry(0.3 + r() * 0.5, 24, 16),
      o = new THREE.Mesh(g, stone);
    o.position.set(7.5 + r() * 3.6, -0.3, -1 + r() * 9);
    o.scale.set(1 + r() * 0.5, 0.5, 1);
    o.rotation.y = r() * 6;
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  }
  const table = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M({ color: studio.scene.background, roughness: 1 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -1;
  table.receiveShadow = true;
  scene.add(table);
  // the roof as plain slabs, for measuring the sun
  const lid = [];
  for (let i = 0; i < 6; i++) {
    const y = H + 0.25 + i * 0.22,
      w = 2.4 - i * 0.4;
    lid.push([-7.3, y, -w, 7.1, y + 0.2, w], [-5 - w, y, 1, -5 + w, y + 0.2, 6.8]);
  }
  return { roof, solids: solids.concat(lid) };
}

// how many hours of direct sun reach a room, measured on a few spots of its floor
function sunHours(solids, tilt) {
  const d = new THREE.Vector3(),
    step = 0.25,
    out = ROOMS.map(() => 0);
  const blocked = (x, y, z) =>
    solids.some(([a, b, c, e, f, g]) => {
      let lo = 1e-3,
        hi = 60;
      for (const [o, v, p, q] of [
        [x, d.x, a, e],
        [y, d.y, b, f],
        [z, d.z, c, g],
      ]) {
        if (Math.abs(v) < 1e-6) {
          if (o < p || o > q) return false;
          continue;
        }
        const s = (p - o) / v,
          t = (q - o) / v;
        lo = Math.max(lo, Math.min(s, t));
        hi = Math.min(hi, Math.max(s, t));
      }
      return hi > lo;
    });
  for (let h = 0; h < 24; h += step) {
    if (sunAt(h, tilt, d).y < 0.03) continue;
    ROOMS.forEach(([, a, b, c, e], i) => {
      for (let k = 0; k < 12; k++)
        if (!blocked(mix(a, c, ((k % 4) + 0.5) / 4), 0.97, mix(b, e, (Math.floor(k / 4) + 0.5) / 3))) {
          out[i] += step;
          break;
        }
    });
  }
  return out;
}

const BACK = '#9fbccb';
function setup(studio, hour, tilt, view, lift = 0, tall = false) {
  const { sun, sky, camera } = studio,
    y = sunAt(hour, tilt, sun.dir).y,
    k = ease(y / 0.45);
  sun.dir.y = Math.max(y, 0.03);
  sun.color.set('#ff9550').lerp(new THREE.Color('#fff0d6'), k);
  sun.power = 4.6 * ease((y + 0.01) / 0.12);
  sun.wide = 0.035;
  sky.color.set('#b9c4dc').lerp(new THREE.Color('#dcebf3'), k);
  sky.power = mix(0.95, 1.25, k);
  studio.out.uniforms.ex.value = mix(1.05, 0.92, k);
  const far = (tall ? 104 : 58) * view.zoom,
    c = Math.cos(view.tilt);
  camera.position
    .set(Math.sin(view.turn) * c, Math.sin(view.tilt), Math.cos(view.turn) * c)
    .multiplyScalar(far)
    .add(studio.target);
  studio.scene.fog.near = far + 22;
  studio.scene.fog.far = far + 110;
  studio.home.roof.position.y = lift * 5.2;
  studio.home.roof.visible = lift < 0.995;
  studio.moved();
}
const make = (canvas, opts) => {
  const s = new Studio(canvas, { size: 18, map: 2048, back: BACK, ...opts });
  s.scene.fog = new THREE.Fog(s.scene.background, 90, 190);
  s.fill.intensity = 0.25;
  s.home = build(s);
  s.target.set(0, 0.7, 0);
  return s;
};

let small = null;
const first = () => (small ||= make(null, { renderer: stillRenderer(), map: 1024 }));
// its shaders are the longest of all: they are made in the background, once the world is up
export const ready = () => fonts('Urbanist');
export const warm = async () => {
  if (small) return;
  const s = first();
  s.resize(64, 40);
  setup(s, 12, 12, { turn: 0.55, tilt: 0.5, zoom: 0.72 }, 0, false);
  await s.ask();
  await s.rehearse(breath);
  s.draw(1);
};
export function still(ctx, w, h, t) {
  keep(ctx, w, h, t, 'house', 0.5, 640, (cw, ch, put) => {
    first();
    small.resize(cw, ch);
    const hour = 9 + 8.5 * (0.5 - 0.5 * Math.cos(t * 0.05 + 1));
    setup(small, hour, 12, { turn: 0.55 + Math.sin(t * 0.03) * 0.3, tilt: 0.5, zoom: 0.72 }, 0, h > w * 1.2);
    small.draw(14);
    put(small.renderer.domElement);
  });
}

const CSS = `.app{background:${BACK};color:#16282e;font:400 17px/1.35 "W Urbanist",sans-serif}
canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}canvas:active{cursor:grabbing}
h1{position:absolute;left:clamp(20px,3.4cqw,52px);top:clamp(18px,4cqh,44px);font-weight:300;font-size:clamp(32px,4.4cqw,68px);
  line-height:1;letter-spacing:-.025em;max-width:6em;pointer-events:none}
.rooms{position:absolute;left:clamp(20px,3.4cqw,52px);top:calc(clamp(18px,4cqh,44px) + clamp(84px,11cqw,170px));pointer-events:none}
  .rooms div{display:flex;flex-direction:row-reverse;justify-content:flex-end;gap:10px;padding:2px 0}
.rooms b{font-weight:600;font-variant-numeric:tabular-nums;min-width:4.6em}.rooms p{margin-bottom:6px;opacity:.72}
.foot{position:absolute;left:0;right:0;bottom:0;padding:0 clamp(20px,3.4cqw,52px) max(20px,env(safe-area-inset-bottom));display:grid;
  grid-template-columns:auto 1fr auto;align-items:end;gap:clamp(20px,4cqw,64px);pointer-events:none}
.foot>*{pointer-events:auto}.hour{font-weight:200;font-size:clamp(54px,7cqw,108px);line-height:.86;letter-spacing:-.04em;
  font-variant-numeric:tabular-nums;min-width:2.5em}
.arc{height:120px;position:relative;touch-action:none;cursor:ew-resize;max-width:760px;width:100%;justify-self:center}.arc svg{
  position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.acts{display:grid;justify-items:end}.acts button{min-height:44px;font-size:17px;opacity:.62;transition:opacity .15s}
  .acts button:hover,.acts .on{opacity:1}.acts .on{font-weight:700}.acts .lift{opacity:1;font-weight:600;margin-top:8px;
  text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1.5px}
@container app (max-width:700px){.foot{grid-template-columns:1fr auto;gap:6px 16px}.arc{grid-column:1/-1;order:3;height:84px}
  .hour{align-self:end}.acts button{min-height:38px}.rooms{top:104px;display:grid;grid-template-columns:auto auto;gap:0 22px;
  font-size:16px}.rooms p{grid-column:1/-1;margin:0}.rooms b{min-width:3.5em}}
@container app (max-height:460px){.arc{height:64px}.rooms{display:none}}`;

export function open(el) {
  fonts('Urbanist');
  const st = stage(
    el,
    CSS,
    `<canvas tabindex="0" aria-label="Model of the house. Drag to turn it."></canvas><h1>House in the pines</h1><div class="rooms"></div>
    <div class="foot"><div class="hour"></div><div class="arc" role="slider" tabindex="0" aria-label="Hour of the day"><svg preserveAspectRatio="none"><path fill="none" stroke="currentColor" stroke-width="1.5" opacity=".45"/><line stroke="currentColor" stroke-width="1.5"/><circle r="13" fill="#ffd9a0" stroke="#16282e" stroke-width="1.5"/></svg></div>
    <div class="acts">${SEASONS.map(([n], i) => `<button data-s="${i}">${n}</button>`).join('')}<button class="lift">Lift the roof</button></div></div>`,
  );
  const { $, $$ } = st,
    view = { turn: 0.62, tilt: 0.52, zoom: 0.92, dirty: true };
  let hour = 7.2,
    goal = 10.4,
    tilt = SEASONS[1][1],
    tiltGoal = tilt,
    lift = 0,
    liftGoal = 0,
    studio = null,
    W = 1,
    H = 1,
    ms = 40;
  try {
    studio = make($('canvas'), { map: matchMedia('(pointer:coarse)').matches ? 1024 : 2048 });
  } catch {
    $('h1').textContent = 'This model needs WebGL';
    return st;
  }
  st.undo(() => studio.dispose());
  st.sleep(async () => {
    await breath();
    setup(studio, hour, tilt, view, 0, H > W);
    await studio.ask();
    await studio.rehearse();
  });
  st.size(st.app, (w, h, d) => {
    W = w;
    H = h;
    const k = Math.min(1, 1900 / (Math.max(w, h) * d)) * d;
    studio.resize(Math.round(w * k), Math.round(h * k));
    view.dirty = true;
  });
  const spin = turntable(st, studio, view, { low: 0.14, high: 1.5, near: 0.4, far: 1.3 });

  const box = $('.arc'),
    path = $('path'),
    circle = $('circle'),
    line = $('line');
  const span = () => {
    const l = dayLength(tilt) / 2;
    return [12 - l, 12 + l];
  };
  const arc = () => {
      const w = box.clientWidth,
        h = box.clientHeight,
        y = (v) => h - 14 - Math.max(0, sunAt(v, tilt, spare).y) * (h - 30),
        x = (v) => ((v - 2.5) / 19) * w,
        [a, b] = span();
      let d = '';
      for (let i = 0; i <= 40; i++) {
        const v = mix(a, b, i / 40);
        d += (i ? 'L' : 'M') + x(v).toFixed(1) + ' ' + y(v).toFixed(1);
      }
      path.setAttribute('d', d);
      circle.setAttribute('cx', x(hour));
      circle.setAttribute('cy', y(hour));
      for (const [k, v] of [
        ['x1', 0],
        ['x2', w],
        ['y1', h - 14],
        ['y2', h - 14],
      ])
        line.setAttribute(k, v);
      const m = Math.round(hour * 12) * 5;
      $('.hour').textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
      box.setAttribute('aria-valuetext', $('.hour').textContent);
    },
    spare = new THREE.Vector3();
  const rooms = () => {
    const h = sunHours(studio.home.solids, tiltGoal),
      say = (v) => (v ? `${Math.floor(v)}\u2009h${v % 1 ? '\u2009' + (v % 1) * 60 : ''}` : 'none');
    $('.rooms').innerHTML = '<p>Sun indoors</p>' + ROOMS.map(([n], i) => `<div><span>${n}</span><b>${say(h[i])}</b></div>`).join('');
  };
  const drag = (e) => {
    const r = box.getBoundingClientRect();
    hour = goal = clamp(((e.clientX - r.left) / r.width) * 19 + 2.5, ...span());
    view.dirty = true;
  };
  st.drag(box, { start: drag, move: drag });
  st.on(box, 'keydown', (e) => {
    const k = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key];
    if (k) {
      goal = clamp(goal + k, ...span());
      e.preventDefault();
    }
  });
  const pick = (i) => {
    tiltGoal = SEASONS[i][1];
    $$('[data-s]').forEach((b, j) => b.classList.toggle('on', i === j));
    rooms();
  };
  $$('[data-s]').forEach((b, i) => st.on(b, 'click', () => pick(i)));
  st.on($('.lift'), 'click', (e) => {
    liftGoal = liftGoal ? 0 : 1;
    e.currentTarget.textContent = liftGoal ? 'Put the roof back' : 'Lift the roof';
  });
  pick(1);
  if (calm()) hour = goal;

  st.loop((dt) => {
    spin(dt);
    const near = (a, b, s) => (Math.abs(a - b) < 0.002 ? b : a + (b - a) * (1 - Math.exp(-dt * s)));
    const h = near(hour, goal, 2.2),
      l = near(lift, liftGoal, 5),
      q = near(tilt, tiltGoal, 4);
    if (h !== hour || l !== lift || q !== tilt) {
      hour = h;
      lift = l;
      tilt = q;
      hour = clamp(hour, ...span());
      goal = clamp(goal, ...span());
      view.dirty = true;
    }
    ms = mix(ms, dt * 1000, 0.05);
    if (view.dirty) {
      view.dirty = false;
      studio.target.y = W < 700 ? 0.6 : 0.4;
      setup(studio, hour, tilt, view, ease(lift), H > W);
      arc();
      studio.draw(ms > 30 ? 2 : 5);
    } else studio.draw(ms > 30 ? 2 : 4, 220);
  });
  return st;
}
