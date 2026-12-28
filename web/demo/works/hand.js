// A new hand: printed parts, five cords and one dial. Pull, and every finger closes until it touches.
import * as THREE from 'three';
import { stage, fonts, keep, clamp, mix, ease, calm, breath } from './kit.js';
import { Studio, turntable, stillRenderer } from './light.js';

const GROUND = '#ff8089',
  PAGE = '#e48b9c'; // the ground, and how it looks once lit
// soft parts, joints, cords
const COLOURS = [
  ['Tangerine', '#ff6a1f', '#ff8a2b', '#1f3fd0'],
  ['Swimming pool', '#1273e6', '#2b8ff5', '#ff5a1f'],
  ['Frog', '#1e9e55', '#38b768', '#ffd21c'],
  ['Lemon', '#ffc60a', '#ffd53a', '#e2302a'],
  ['Midnight', '#1c2438', '#2c3856', '#ff4f7b'],
];
// how wide and how much longer the hand is at each age
const AGES = [
  [4, 0.85, 0.94],
  [6, 0.97, 1],
  [9, 1.11, 1.05],
  [12, 1.25, 1.11],
];
const THINGS = ['pear', 'pencil', 'ball'];
const MOST = [
    [1.5, 1.66, 0.95],
    [0.95, 1.15],
  ],
  REST = [
    [0.12, 0.2, 0.12],
    [0.02, 0.14],
  ],
  PACE = [
    [1, 1.08, 0.62],
    [0.62, 0.8],
  ];
const STEPS = 160,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

let kit = null;
async function load() {
  const b = await (await fetch(new URL('hand.bin', import.meta.url))).arrayBuffer(),
    long = new Uint32Array(b, 0, 1)[0];
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, long))),
    from = 4 + long,
    parts = {};
  for (const [name, [at, verts, corners, big, lo, hi]] of Object.entries(meta.parts)) {
    const q = new Uint16Array(b, from + at, verts * 4),
      pos = new Float32Array(verts * 3);
    for (let i = 0; i < verts; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = lo[k] + (q[i * 4 + k] / 65535) * (hi[k] - lo[k]);
    parts[name] = {
      pos,
      side: new Int8Array(b, from + at + verts * 8, verts * 4),
      corners: new (big ? Uint32Array : Uint16Array)(b, from + at + verts * 12, corners),
    };
  }
  kit = { parts, fingers: [...meta.fingers, meta.thumb], cords: meta.cords };
}
export const ready = () => Promise.all([fonts('Bricolage'), kit || load()]);
export const warm = async () => {
  if (small) return;
  const s = first();
  dressed(s, 0);
  frame(s, { turn: 0.24, tilt: 0.16, zoom: 0.92 }, 64, 40);
  s.resize(64, 40);
  await s.ask();
  await s.rehearse(breath);
  s.draw(1);
};

// ---- form -------------------------------------------------------------------------------------------------------
// several parts that move together become one mesh; `kind` says what each is made of: 0 shell, 1 soft, 2 joint
function join(list) {
  const verts = list.reduce((a, [n]) => a + kit.parts[n].pos.length / 3, 0),
    corners = list.reduce((a, [n]) => a + kit.parts[n].corners.length, 0);
  const pos = new Float32Array(verts * 3),
    side = new Int8Array(verts * 4),
    kind = new Uint8Array(verts),
    idx = new Uint32Array(corners);
  let v = 0,
    c = 0;
  for (const [n, k] of list) {
    const p = kit.parts[n];
    pos.set(p.pos, v * 3);
    side.set(p.side, v * 4);
    kind.fill(k, v, v + p.pos.length / 3);
    for (let i = 0; i < p.corners.length; i++) idx[c++] = p.corners[i] + v;
    v += p.pos.length / 3;
  }
  const g = new THREE.BufferGeometry(),
    both = new THREE.InterleavedBuffer(side, 4);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(both, 3, 0, true));
  g.setAttribute('open', new THREE.InterleavedBufferAttribute(both, 1, 3, true));
  g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.first = pos.slice();
  return g;
}
// makes a part longer without touching its ends, where the pins are
function stretch(g, from, to) {
  const a = 0.72,
    b = from - 0.72,
    p = g.attributes.position,
    src = g.first,
    more = to - from;
  for (let i = 1; i < src.length; i += 3) p.array[i] = src[i] + more * clamp((src[i] - a) / (b - a));
  p.needsUpdate = true;
}
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// light from the soft boxes only shines; the lamps of the studio do the rest, with real shadows
let kinds = 0;
function shine(m, more = {}, amount = 1) {
  const mine = 'hand' + kinds++;
  m.customProgramCacheKey = () => mine;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, more);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float open,kind;varying float vOpen,vKind;varying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen=open*.5+.5;vKind=kind;vAt=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vOpen,vKind;varying vec3 vAt;uniform vec3 inks[3];${NOISE}`)
      .replace('#include <color_fragment>', more.inks ? 'int k=int(vKind+.5);diffuseColor.rgb=inks[k];' : '')
      .replace('#include <roughnessmap_fragment>', more.inks ? 'float roughnessFactor=k==0?.5:k==1?.42:.24;' : 'float roughnessFactor=roughness;')
      .replace(
        '#include <normal_fragment_maps>',
        more.inks ? 'if(k==0)normal=normalize(normal+(vec3(n3(vAt*46.),n3(vAt*46.+7.),n3(vAt*46.+13.))-.5)*.1);' : '',
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>\niblIrradiance*=0.;radiance*=${more.inks ? 'mix(.12,1.,vOpen*vOpen)' : '1.'}*${amount.toFixed(2)};`,
      );
  };
  return m;
}
const plain = (g) => {
  const n = g.attributes.position.count;
  g.setAttribute('open', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
};
const lathe = (pts, n = 48) =>
  plain(
    new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0), y)),
      n,
    ),
  );

// what there is to hold. `gap` is how far a point is from its skin; the grip is worked out with it
const PEAR = [
  [-1.72, 0],
  [-1.7, 0.42],
  [-1.5, 1.05],
  [-1.1, 1.52],
  [-0.55, 1.8],
  [0, 1.86],
  [0.5, 1.72],
  [1, 1.38],
  [1.45, 1.02],
  [1.9, 0.82],
  [2.35, 0.7],
  [2.68, 0.46],
  [2.78, 0.16],
  [2.72, 0],
];
const bend = (pts, n) => new THREE.SplineCurve(pts.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(n).map((p) => [p.x, p.y]);
function pearAt(h) {
  let i = 0;
  while (i < PEAR.length - 2 && PEAR[i + 1][0] < h) i++;
  const [a, r] = PEAR[i],
    [b, q] = PEAR[i + 1];
  return mix(r, q, ease(clamp((h - a) / (b - a))) * 0.5 + clamp((h - a) / (b - a)) * 0.5);
}
const GAP = {
  pear(p) {
    const h = p.y,
      r = Math.hypot(p.x, p.z);
    return h > 2.7 ? Math.hypot(r, h - 2.7) : h < -1.6 ? Math.hypot(Math.max(0, r - 0.5), h + 1.68) : (r - pearAt(h)) * 0.88;
  },
  pencil: (p) => Math.hypot(p.x, p.z, Math.max(0, Math.abs(p.y) - 7)) - 0.36,
  ball: (p) => p.length() - 1.85,
};
// where a thing rests, for a hand of width w
const PLACE = {
  pear: (w) => [
    V(0.12 * w + 0.1, 3.72 * w + 0.35, 0.3 * w + 2.45),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0.62, 0.74, 0.24).normalize()),
  ],
  pencil: (w) => [V(3.31 * w, 5.28 * w, 0.57 * w), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0.55, 0.27, -0.79).normalize())],
  ball: (w) => [V(0.25 * w, 3.95 * w + 0.2, 0.3 * w + 2.45), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0.2, 0.5))],
};
function things() {
  const mat = (o, k = 1) => shine(new THREE.MeshStandardMaterial({ roughness: 0.42, ...o }), {}, k),
    out = {},
    paint = (g, fn) => {
      const p = g.attributes.position,
        c = new Float32Array(p.count * 3),
        q = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        fn(q, p.getX(i), p.getY(i), p.getZ(i));
        q.toArray(c, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    },
    add = (name, ...list) => {
      const o = (out[name] = new THREE.Group());
      for (const m of list) {
        m.castShadow = m.receiveShadow = true;
        o.add(m);
      }
    };
  const skin = mat({ color: '#ffffff', roughness: 0.36, vertexColors: true });
  // the shader above paints its own colour, so the fruit gets it back here
  const tint = (m, code) => {
    const was = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      was(s);
      s.fragmentShader = s.fragmentShader.replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `vec4 diffuseColor = vec4( diffuse, opacity );${code}`,
      );
    };
    return m;
  };
  tint(
    skin,
    'diffuseColor.rgb*=vColor;float sp=smoothstep(.66,.74,n3(vAt*13.))+.6*smoothstep(.7,.76,n3(vAt*27.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.20,.06),sp*.35);',
  );
  const pg = paint(lathe(bend(PEAR, 90), 72), (q, x, y, z) => {
    const red = ease((x * 0.5 + z * 0.4 + 0.6) / 1.6) * ease((1.9 - y) / 1.6);
    q.set('#c4cf3a')
      .lerp(new THREE.Color('#8fae2c'), ease((y + 1.7) / -2 + 0.6))
      .lerp(new THREE.Color('#e0662c'), red * 0.62);
  });
  const stem = new THREE.Mesh(
    plain(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 2.62, 0), V(0.02, 3.05, 0), V(0.3, 3.42, 0.06)), 14, 0.075, 9)),
    mat({ color: '#4d2f1a', roughness: 0.8 }),
  );
  const lf = new THREE.PlaneGeometry(0.86, 1.75, 10, 18),
    lp = lf.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const u = lp.getX(i) / 0.43,
      k = clamp(lp.getY(i) / 1.75 + 0.5),
      w = Math.sin(Math.PI * k ** 0.8) * 0.45;
    lp.setXYZ(i, u * w, k * 1.75, 0.16 * u * u + 0.32 * k * k);
  }
  lf.computeVertexNormals();
  const leaf = new THREE.Mesh(plain(lf), mat({ color: '#2f7a35', roughness: 0.42, side: THREE.DoubleSide }));
  leaf.position.set(0.12, 3.1, 0.02);
  leaf.rotation.set(0.5, 0.5, -1.25);
  add('pear', new THREE.Mesh(pg, skin), stem, leaf);
  // a pencil, cut by hand
  const hex = [];
  for (let i = 0; i < 6; i++) hex.push(new THREE.Vector2(Math.cos((i * Math.PI) / 3) * 0.37, Math.sin((i * Math.PI) / 3) * 0.37));
  const wood = new THREE.ExtrudeGeometry(new THREE.Shape(hex), {
    depth: 9.4,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 3,
  });
  wood.rotateX(-Math.PI / 2);
  wood.translate(0, -5.2, 0);
  const cone = lathe(
      [
        [0.36, -5.2],
        [0.085, -6.42],
      ].reverse(),
      40,
    ),
    lead = lathe(
      [
        [0, -6.76],
        [0.03, -6.74],
        [0.088, -6.42],
      ],
      24,
    ),
    band = lathe(
      [
        [0.38, 4.22],
        [0.41, 4.24],
        [0.41, 4.4],
        [0.385, 4.44],
        [0.41, 4.48],
        [0.41, 4.62],
        [0.385, 4.66],
        [0.41, 4.7],
        [0.41, 4.86],
        [0.37, 4.9],
      ],
      40,
    ),
    rubber = lathe(
      [
        [0.36, 4.86],
        [0.36, 5.36],
        [0.3, 5.5],
        [0, 5.54],
      ],
      32,
    );
  add(
    'pencil',
    new THREE.Mesh(plain(wood), mat({ color: '#ffd21c', roughness: 0.3 })),
    new THREE.Mesh(cone, mat({ color: '#e3b681', roughness: 0.75 })),
    new THREE.Mesh(lead, mat({ color: '#26262a', roughness: 0.35 })),
    new THREE.Mesh(band, mat({ color: '#d9dde0', roughness: 0.25, metalness: 1 })),
    new THREE.Mesh(rubber, mat({ color: '#e8574a', roughness: 0.8 })),
  );
  const ball = tint(
    mat({ color: '#ffffff', roughness: 0.3 }),
    'float b=smoothstep(.30,.315,abs(vAt.y));diffuseColor.rgb=mix(vec3(.9,.88,.82),vec3(.012,.09,.50),b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.05,.03),step(1.62,vAt.y));',
  );
  add('ball', new THREE.Mesh(plain(new THREE.SphereGeometry(1.85, 72, 48)), ball));
  return out;
}

// ---- the hand ---------------------------------------------------------------------------------------------------
class Hand {
  constructor(studio) {
    const { scene } = studio,
      tint = COLOURS[0];
    this.inks = { value: [new THREE.Color('#f3f1ec'), new THREE.Color(tint[1]), new THREE.Color(tint[2])] };
    this.root = new THREE.Group();
    this.palm = new THREE.Group();
    scene.add(this.root);
    this.root.add(this.palm);
    const mat = shine(new THREE.MeshStandardMaterial({ color: '#ffffff' }), { inks: this.inks }),
      steel = shine(new THREE.MeshStandardMaterial({ color: '#a3a9ae', roughness: 0.24, metalness: 1 }), {}, 1.15);
    this.cordInk = shine(new THREE.MeshStandardMaterial({ color: tint[3], roughness: 0.55 }), {}, 0.6);
    const mesh = (g, m, to) => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      to.add(o);
      return o;
    };
    mesh(
      join([
        ['palm', 0],
        ['palmpad', 1],
        ['palmcore', 2],
      ]),
      mat,
      this.palm,
    );
    this.sleeve = mesh(
      join([
        ['sleeve', 0],
        ['liner', 1],
      ]),
      mat,
      this.palm,
    );
    this.fingers = kit.fingers.map((f, i) => {
      const thumb = i === 4,
        names = thumb ? ['ta', 'tb'] : ['a', 'b', 'c'],
        own = thumb ? kit.fingers[4].L : kit.fingers[1].L,
        base = new THREE.Group(),
        segs = [];
      if (thumb) base.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...f.x), V(...f.y), V(...f.z)));
      else base.rotation.z = (f.lean * Math.PI) / 180;
      this.palm.add(base);
      let to = base;
      names.forEach((n, j) => {
        const o = new THREE.Group(),
          g = join([
            [n + 'shell', 0],
            [n + 'pad', 1],
            [n + 'core', 2],
          ]);
        mesh(g, mat, o);
        to.add(o);
        segs.push({ o, g, own: own[j], L: f.L[j] });
        to = o;
      });
      return { i, thumb, f, base, segs, p: 0, v: 0, want: 0, stop: 1, path: null };
    });
    // steel: a pin through every joint, both sides, and two at the wrist
    this.pins = new THREE.InstancedMesh(
      lathe(
        [
          [0, 0.05],
          [0.055, 0.05],
          [0.06, 0.02],
          [0.115, 0.02],
          [0.125, 0.05],
          [0.15, 0.05],
          [0.172, 0.03],
          [0.178, 0],
          [0.178, -0.12],
        ].reverse(),
        28,
      ),
      steel,
      30,
    );
    this.pins.castShadow = this.pins.receiveShadow = true;
    this.pins.frustumCulled = false;
    this.palm.add(this.pins);
    const bar = (w, h) => {
      const s = new THREE.Shape();
      s.absarc(w / 2, 0, h, -Math.PI / 2, Math.PI / 2);
      s.absarc(-w / 2, 0, h, Math.PI / 2, Math.PI * 1.5);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.07,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 3,
        curveSegments: 12,
      });
      return mesh(plain(g), steel, this.palm);
    };
    this.bars = [bar(0.52, 0.12), bar(0.52, 0.12), bar(1.85, 0.15)];
    // the dial that winds the cords in
    const dial = (this.dial = new THREE.Group()),
      knurl = new THREE.Shape();
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * 6.28318,
        r = 0.6 + 0.028 * Math.cos(a * 20);
      i ? knurl.lineTo(Math.cos(a) * r, Math.sin(a) * r) : knurl.moveTo(r, 0);
    }
    const dg = new THREE.ExtrudeGeometry(knurl, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4 });
    plain(dg).setAttribute('kind', new THREE.BufferAttribute(new Float32Array(dg.attributes.position.count).fill(2), 1));
    mesh(dg, mat, dial);
    const cap = mesh(
        lathe(
          [
            [0, 0.07],
            [0.33, 0.07],
            [0.37, 0.04],
            [0.38, 0],
          ].reverse(),
          44,
        ),
        mat,
        dial,
      ),
      dot = mesh(
        lathe(
          [
            [0, 0.03],
            [0.05, 0.03],
            [0.06, 0],
          ].reverse(),
          20,
        ),
        this.cordInk,
        dial,
      );
    cap.rotation.x = dot.rotation.x = Math.PI / 2;
    cap.position.z = 0.25;
    dot.position.set(0, 0.24, 0.315);
    this.palm.add(dial);
    // five cords and the strap, drawn anew whenever they move
    this.rings = 74;
    this.round = 8;
    const n = 6 * this.rings * this.round,
      cg = plain(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))),
      idx = [];
    cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let c = 0; c < 6; c++)
      for (let r = 0; r < this.rings - 1; r++)
        for (let k = 0; k < this.round; k++) {
          const a = (c * this.rings + r) * this.round,
            b = a + this.round,
            l = (k + 1) % this.round;
          idx.push(a + k, a + l, b + k, b + k, a + l, b + l);
        }
    cg.setIndex(idx);
    this.cords = mesh(cg, this.cordInk, this.palm);
    this.cords.frustumCulled = false;
    this.things = things();
    for (const k in this.things) {
      this.things[k].visible = false;
      this.palm.add(this.things[k]);
    }
    this.away = 0;
    this.thing = 'pear';
    this.size(AGES[1][1], AGES[1][2]);
  }
  size(w, l) {
    if (w === this.w && l === this.l) return;
    this.w = w;
    this.l = l;
    for (const c of this.palm.children) if (!Object.values(this.things).includes(c)) c.scale.setScalar(w);
    this.pins.scale.setScalar(1);
    this.cords.scale.setScalar(1);
    for (const b of this.fingers) {
      b.base.position.set(...b.f.at).multiplyScalar(w);
      b.segs.forEach((s, j) => {
        s.now = s.L * l;
        stretch(s.g, s.own, s.now);
        if (j) s.o.position.y = b.segs[j - 1].now;
      });
    }
    this.grip();
  }
  take(name) {
    this.things[this.thing].visible = false;
    this.thing = name;
    this.things[name].visible = true;
    this.grip();
  }
  // Pull every cord a little at a time. A part that touches stays, and what is beyond it goes on closing.
  grip() {
    const [at, turn] = PLACE[this.thing](this.w),
      back = turn.clone().invert(),
      gap = GAP[this.thing],
      w = this.w,
      p = V(),
      q = V(),
      X = V(1, 0, 0),
      up = V(),
      out = V(),
      one = new THREE.Quaternion();
    for (const b of this.fingers) {
      const rest = REST[+b.thumb],
        most = MOST[+b.thumb],
        pace = PACE[+b.thumb],
        n = b.segs.length,
        a = rest.slice(),
        held = [...rest],
        path = new Float32Array((STEPS + 1) * n);
      let free = 0,
        stop = STEPS;
      // the furthest part that touches, or -1
      const touch = () => {
        p.copy(b.base.position);
        let sum = 0,
          far = -1;
        for (let j = 0; j < n; j++) {
          sum += a[j];
          one.setFromAxisAngle(X, sum).premultiply(b.base.quaternion);
          up.set(0, 1, 0).applyQuaternion(one);
          out.set(0, 0, 1).applyQuaternion(one);
          const L = b.segs[j].now * w,
            end = j === n - 1;
          for (let k = 0; k < 5; k++) {
            const y = end ? mix(0.35, 1, k / 4) * (L - 0.44 * w) : mix(0.3, 0.92, k / 4) * L,
              r = (end ? mix(0.44, 0.38, k / 4) : 0.46) * w;
            q.copy(p)
              .addScaledVector(up, y)
              .addScaledVector(out, 0.05 * w);
            const palm = !b.thumb && q.y < 5.4 * w && j ? q.z - 0.95 * w - r : 9;
            if (Math.min(palm, gap(q.clone().sub(at).applyQuaternion(back)) - r) < 0) far = j;
          }
          p.addScaledVector(up, L);
        }
        return far;
      };
      for (let s = 0; s <= STEPS; s++) {
        path.set(a, s * n);
        if (free >= n) {
          stop = Math.min(stop, s);
          continue;
        }
        let moved = false;
        held.splice(0, n, ...a);
        for (let j = free; j < n; j++)
          if (a[j] < most[j]) {
            a[j] = Math.min(most[j], a[j] + (pace[j] * 2.6) / STEPS);
            moved = true;
          }
        const hit = touch();
        if (hit >= 0 && s > 0) {
          for (let j = 0; j <= hit; j++) a[j] = held[j];
          free = Math.max(free, hit + 1);
        }
        if (!moved) free = n;
      }
      b.path = path;
      b.stop = stop / STEPS;
    }
  }
  bendOf(b, p) {
    const n = b.segs.length,
      x = clamp(Math.min(p, b.stop)) * STEPS,
      i = Math.min(STEPS - 1, Math.floor(x));
    return b.segs.map((_, j) => mix(b.path[i * n + j], b.path[(i + 1) * n + j], x - i));
  }
  // puts everything where the five pulls say
  pose() {
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      side = [new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(1, 0, 0)), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-1, 0, 0))],
      p = V(),
      s = V(),
      w = this.w;
    let k = 0;
    const lines = [],
      used = [];
    const pin = (from, at, half, big = 1) => {
      for (const e of [0, 1]) {
        p.set(e ? -half : half, 0, 0).add(at);
        m.compose(p, side[e], s.setScalar(big));
        m.premultiply(from);
        this.pins.setMatrixAt(k++, m);
      }
    };
    pin(new THREE.Matrix4().makeScale(w, w, w), V(0, 0, 0), 2.135, 1.5);
    for (const b of this.fingers) {
      const a = this.bendOf(b, b.p),
        f = b.f.w,
        line = [];
      b.segs.forEach((g, j) => (g.o.rotation.x = a[j]));
      b.base.updateMatrix();
      const at = b.base.matrix.clone();
      const cord = b.thumb ? 4 : b.i,
        groove = kit.cords[cord];
      for (let i = groove.length - 1; i >= 0; i--) line.push(V(...groove[i]).multiplyScalar(w));
      pin(at, V(), b.thumb ? 0.665 : 0.562, f);
      b.segs.forEach((g, j) => {
        g.o.updateMatrix();
        at.multiply(g.o.matrix);
        const end = j === b.segs.length - 1,
          z = [0.475, 0.45, 0.42][j] * f;
        line.push(V(0, 0.74 * f, z).applyMatrix4(at), V(0, end ? g.now * 0.4 : g.now - 0.62 * f, end ? z * 0.95 : z).applyMatrix4(at));
        if (end) line.push(V(0, g.now * 0.46, 0.1).applyMatrix4(at));
        else pin(at, V(0, g.now, 0), (b.thumb ? 0.625 : [0.565, 0.53][j]) - 0.003, f);
      });
      used.push(a.reduce((x, y, j) => x + y - REST[+b.thumb][j], 0) * 0.3);
      lines.push(line);
    }
    this.pins.instanceMatrix.needsUpdate = true;
    // the bars share one pull between the fingers: whoever has stopped lets the others go on
    const front = (y) => (1.42 + 0.53 * clamp(-y / 7.6)) * 1 - 0.05 + 0.1,
      place = (o, xa, ya, xb, yb) => {
        const y = (ya + yb) / 2;
        o.position.set(((xa + xb) / 2) * w, y * w, front(y) * w);
        o.rotation.set(-0.07, 0, Math.atan2(ya - yb, xa - xb));
        return y;
      };
    const X = [0.76, 0.24, -0.34, -0.86],
      top = -2.35,
      y = used.map((u) => top - u),
      A = place(this.bars[0], X[0], y[0], X[1], y[1]),
      B = place(this.bars[1], X[2], y[2], X[3], y[3]),
      T = y[4] - 0.6,
      C = place(this.bars[2], 1.25, T, -0.6, B - 0.6),
      D = -6.0;
    const mean = (A + B + y[4]) / 3,
      hook = (x, yy, dz = 0.1) => V(x, yy, front(yy) + dz).multiplyScalar(w);
    for (let i = 0; i < 5; i++) {
      const x = i < 4 ? X[i] : 1.25,
        yy = i < 4 ? y[i] : T,
        tight = clamp(this.fingers[i].p * 6),
        first = lines[i][0].clone();
      lines[i].unshift(
        hook(x, yy),
        hook(x, yy + 0.12, 0.08),
        V(mix(x * w, first.x, 0.45), mix(yy * w, first.y, 0.55), mix(front(yy) * w, first.z, 0.5) + (0.22 - 0.2 * tight) * w),
      );
    }
    lines.push([hook(0.33, C, 0.02), hook(0.22, (C + D) / 2, 0.02), hook(0.06, D + 0.3, 0.02), hook(0, D, 0)]);
    lines[5].fat = 1.5;
    this.draw(lines, 0.056 * w);
    this.links ||= [0, 1].map(() => {
      const o = new THREE.Mesh(
        lathe(
          [
            [0.05, -0.32],
            [0.05, 0.32],
          ],
          10,
        ),
        this.cordInk,
      );
      o.castShadow = true;
      this.palm.add(o);
      return o;
    });
    [
      [0.5, A],
      [-0.6, B],
    ].forEach(([x, yy], i) => {
      const l = this.links[i],
        a = hook(x, yy, 0.02),
        b = hook(x, mix(B - 0.6, T, (x + 0.6) / 1.85), 0.02);
      l.position.copy(a).add(b).multiplyScalar(0.5);
      l.quaternion.setFromUnitVectors(V(0, 1, 0), a.sub(b).normalize());
      l.scale.set(w, V().copy(hook(x, yy)).distanceTo(b) / 0.64, w);
    });
    this.dial.position.set(0, D * w, (front(D) - 0.08) * w);
    this.dial.rotation.set(-0.07, 0, (mean - top) * 2.1);
    const [at, turn] = PLACE[this.thing](w),
      o = this.things[this.thing],
      z = this.away;
    o.position.copy(at).add(V(13 * z, 5 * z * z + 1.5 * Math.sin(z * 3.1), 9 * z));
    o.quaternion.copy(turn).premultiply(q.setFromAxisAngle(V(0.3, 0.2, 1).normalize(), -1.7 * z));
    o.visible = z < 0.98;
  }
  draw(lines, thick) {
    const P = this.cords.geometry.attributes.position,
      N = this.cords.geometry.attributes.normal,
      { rings, round } = this,
      t = V(),
      u = V(),
      n = V(),
      p = V();
    lines.forEach((pts, c) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'),
        r = thick * (pts.fat || 1);
      u.set(1, 0, 0);
      for (let i = 0; i < rings; i++) {
        const k = i / (rings - 1);
        curve.getPoint(k, p);
        curve.getTangent(k, t);
        u.addScaledVector(t, -u.dot(t)).normalize();
        n.crossVectors(t, u);
        for (let j = 0; j < round; j++) {
          const a = (j / round) * 6.28318,
            x = Math.cos(a),
            y = Math.sin(a),
            o = (c * rings + i) * round + j;
          N.setXYZ(o, u.x * x + n.x * y, u.y * x + n.y * y, u.z * x + n.z * y);
          P.setXYZ(o, p.x + N.getX(o) * r, p.y + N.getY(o) * r, p.z + N.getZ(o) * r);
        }
      }
    });
    P.needsUpdate = N.needsUpdate = true;
  }
  dress(i, k = 1) {
    const c = COLOURS[i],
      q = new THREE.Color();
    this.inks.value[1].lerp(q.set(c[1]), k);
    this.inks.value[2].lerp(q.set(c[2]), k);
    this.cordInk.color.lerp(q.set(c[3]), k);
  }
}

// ---- the studio -------------------------------------------------------------------------------------------------
function softboxes(renderer) {
  const s = new THREE.Scene(),
    box = (w, h, x, y, z, c, k) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.background = new THREE.Color('#c98d95').multiplyScalar(0.55);
  box(9, 7, -7, 8, 6, '#fff6ea', 5.5);
  box(2.2, 12, 10, 3, -5, '#eaf4ff', 8);
  box(1.6, 10, -10, 2, -5, '#fff', 4);
  box(40, 40, 0, -12, 0, GROUND, 0.75);
  const p = new THREE.PMREMGenerator(renderer),
    t = p.fromScene(s, 0.02).texture;
  p.dispose();
  return t;
}
const make = (canvas, opts) => {
  const s = new Studio(canvas, { size: 13.5, map: 2048, back: GROUND, grade: 'c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.5,.2))),c,1.3));', ...opts });
  Object.assign(s.sun, { power: 2.7, wide: 0.26 });
  s.sun.color.set('#fff3e4');
  s.sky.color.set('#ffeef0');
  s.sky.power = 1.35;
  s.fill.color.set('#fff4f2');
  s.fill.groundColor.set('#ffc2c6');
  s.fill.intensity = 0.42;
  s.out.uniforms.ex.value = 1.8;
  s.room = () => (s.scene.environment ||= softboxes(s.renderer));
  if (!canvas) s.room();
  s.scene.fog = new THREE.Fog(s.scene.background, 90, 190);
  const ground = new THREE.Mesh(
    plain(new THREE.PlaneGeometry(500, 500)),
    shine(new THREE.MeshStandardMaterial({ color: GROUND, roughness: 0.95 }), {}, 0),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -10.2;
  ground.receiveShadow = true;
  s.scene.add(ground);
  s.hand = new Hand(s);
  const foot = new THREE.Mesh(
    lathe(
      [
        [1.55, -9],
        [1.55, -4.2],
        [1.55, 0.34],
        [1.5, 0.4],
        [0, 0.4],
      ],
      64,
    ),
    ground.material,
  );
  foot.castShadow = foot.receiveShadow = true;
  foot.position.y = -7;
  s.hand.root.add(foot);

  s.hand.root.rotation.set(-0.42, -0.42, -0.16);
  s.hand.root.position.set(0.3, -1.4, 1.4);
  return s;
};
function frame(s, view, w, h) {
  const tall = clamp((1.05 - w / h) / 0.5),
    far = 47 * view.zoom * mix(1, 1.22, tall) * mix(1, s.hand.w, 1),
    c = Math.cos(view.tilt);
  s.target.set(mix(-0.6, 0, tall) + (view.x || 0), mix(2.9, 1.8, tall) + (view.y || 0), 0);
  s.camera.position
    .set(Math.sin(view.turn) * c, Math.sin(view.tilt), Math.cos(view.turn) * c)
    .multiplyScalar(far)
    .add(s.target);
  // the key light follows the eye a little, so that no side is ever flat
  s.sun.dir.set(-0.62, 0.86, 0.55).applyAxisAngle(V(0, 1, 0), view.turn * 0.8);
  s.scene.fog.near = far + 20;
  s.scene.fog.far = far + 120;
  s.moved();
}

let small = null;
const first = () => (small ||= make(null, { renderer: stillRenderer(), map: 1024 }));
const dressed = ({ hand }, n) => {
  if (hand.thing !== THINGS[n] || !hand.shown) (hand.take(THINGS[n]), hand.dress(n === 2 ? 3 : n), (hand.shown = true));
};
export function still(ctx, w, h, t) {
  keep(ctx, w, h, t, 'hand', 0.4, w > 900 ? 1600 : 720, (cw, ch, put) => {
    first();
    const { hand } = small,
      x = (t * 0.09) % 3,
      n = Math.floor(x),
      k = x - n;
    small.resize(cw, ch);
    dressed(small, n);
    const pull = ease(k / 0.24) * ease((1 - k) / 0.14);
    hand.fingers.forEach((f, i) => (f.p = clamp(pull * 1.15 - 0.03 * i)));
    hand.away = 1 - ease(k / 0.06) * ease((1 - k) / 0.05);
    hand.pose();
    // close up on the grip, further back for the open hand
    const view = { turn: 0.24 + Math.sin(t * 0.07) * 0.26, tilt: 0.16, zoom: mix(0.92, 0.55, pull), x: 0.5, y: mix(0.2, -0.2, pull) };
    frame(small, view, cw, ch);
    small.draw(16);
    put(small.renderer.domElement);
  });
}

const CSS = `.app{background:${PAGE};color:#33101a;font:500 18px/1.2 "W Bricolage",sans-serif}
canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}canvas:active{cursor:grabbing}canvas.on{cursor:pointer}
h1{position:absolute;left:clamp(20px,3.6cqw,56px);top:clamp(16px,3.6cqh,40px);font-weight:700;font-size:clamp(40px,6.6cqw,104px);line-height:.86;letter-spacing:-.045em;pointer-events:none}
.foot{position:absolute;left:0;right:0;bottom:0;padding:0 clamp(20px,3.6cqw,56px) max(24px,env(safe-area-inset-bottom));display:grid;grid-template-columns:1fr minmax(260px,560px) 1fr;align-items:end;gap:20px 40px;pointer-events:none}.foot>*{pointer-events:auto}
.ages{display:flex;align-items:baseline;gap:4px;margin-left:-12px}.ages button{min-width:44px;height:48px;font-weight:700;font-size:26px;letter-spacing:-.03em;opacity:.62;transition:opacity .2s,font-size .3s cubic-bezier(.2,.9,.2,1)}.ages .on{opacity:1;font-size:44px}.ages .on::after{content:'years';margin-left:.3em;font-size:18px;letter-spacing:-.01em}
.mid{display:grid;gap:6px;justify-items:center}.things{position:absolute;right:clamp(8px,2.6cqw,40px);top:50%;transform:translateY(-54%);display:grid;gap:14px}.things button{width:68px;height:68px;border-radius:50%;opacity:.5;transition:opacity .2s,transform .3s cubic-bezier(.2,.9,.2,1)}.things .on{opacity:1;transform:scale(1.12)}.things svg{width:52px;height:52px;display:block;margin:auto;fill:currentColor}
input{appearance:none;-webkit-appearance:none;width:100%;height:52px;cursor:ew-resize;touch-action:none}input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:#33101a}input::-webkit-slider-thumb{-webkit-appearance:none;width:44px;height:44px;margin-top:-20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #33101a55,0 8px 18px -5px #33101a88}
input::-moz-range-track{height:4px;border-radius:2px;background:#33101a}input::-moz-range-thumb{width:44px;height:44px;border:0;border-radius:50%;background:#fff;box-shadow:0 8px 18px -5px #33101a88}
.inks{display:flex;justify-content:flex-end;gap:2px;margin-right:-9px}.inks button{width:46px;height:48px;display:grid;place-items:center}.inks i{width:28px;height:28px;border-radius:50%;background:var(--c);transition:transform .3s cubic-bezier(.2,.9,.2,1),box-shadow .2s}.inks .on i{transform:scale(1.2);box-shadow:0 0 0 3px ${PAGE},0 0 0 5.5px #33101a}
@container app (max-width:820px){.foot{grid-template-columns:auto minmax(0,1fr);gap:2px 0}.mid{grid-column:1/-1;order:-1}.things{top:auto;bottom:150px;transform:none;gap:4px}.things button{width:58px;height:58px}.things svg{width:42px;height:42px}.inks button{width:37px}.ages{gap:0}.ages button{min-width:35px;font-size:23px}.ages .on{font-size:36px}h1{font-size:15cqw}}
@container app (max-height:480px){.things{gap:0;top:50%;bottom:auto;transform:translateY(-54%)}h1{font-size:40px}}`;
const ICONS = [
  '<path d="M27 6c2 1 3 4 2 8 4 3 5 7 6 11 2 4 5 6 5 11 0 7-7 10-16 10S8 43 8 36c0-5 3-7 5-11 1-5 3-10 9-12 2 0 3 0 4 .400 0-3 0-5 1-7.400z"/>',
  '<path d="M37 5l6 6-26 26-10 4 4-10z"/>',
  '<path fill-rule="evenodd" d="M24 7a17 17 0 1 1 0 34 17 17 0 0 1 0-34zM9.500 21v6h29v-6z"/>',
];

// how the photograph sees it, and how one sees it whole
const PHOTO = { turn: 0.36, tilt: 0.16, zoom: 0.55, x: 0.5, y: -0.2 },
  WHOLE = { turn: 0.3, tilt: 0.17, zoom: 0.96 };
export function open(el) {
  fonts('Bricolage');
  const st = stage(
    el,
    CSS,
    `<canvas tabindex="0" aria-label="The hand. Drag to turn it, drag a finger to bend it."></canvas><h1>A new hand</h1><div class="things" role="group" aria-label="What to hold">${THINGS.map((n, i) => `<button data-t="${i}" aria-label="${n}"><svg viewBox="0 0 48 48">${ICONS[i]}</svg></button>`).join('')}</div><div class="foot">
    <div class="ages" role="group" aria-label="Age">${AGES.map(([a], i) => `<button data-a="${i}">${a}</button>`).join('')}</div>
    <div class="mid"><input type="range" min="0" max="1" step="0.001" value="1" aria-label="Close the hand"></div>
    <div class="inks">${COLOURS.map((c, i) => `<button data-c="${i}" aria-label="${c[0]}" style="--c:${c[1]}"><i></i></button>`).join('')}</div></div>`,
  );
  const { $, $$ } = st,
    cv = $('canvas'),
    pull = $('input'),
    view = { ...PHOTO, dirty: true }; // it begins as the photograph shows it
  let s = null,
    W = 1,
    H = 1,
    ms = 40,
    age = 1,
    ink = 0,
    next = null,
    gone = 0,
    touched = false,
    clock = 0,
    tinting = 0,
    held = null,
    back = 0,
    turned = false;
  try {
    s = make(cv, { map: matchMedia('(pointer:coarse)').matches ? 1024 : 2048 });
  } catch (e) {
    console.error(e);
    $('h1').textContent = 'This model needs WebGL';
    return st;
  }
  st.sleep(async () => {
    await breath();
    s.room();
    await breath();
    frame(s, view, W, H);
    await s.ask();
    await s.rehearse();
  });
  if (!st.asleep) s.room();
  const { hand } = s,
    size = [AGES[1][1], AGES[1][2]];
  st.undo(() => {
    s.scene.environment?.dispose();
    s.dispose();
  });
  st.size(st.app, (w, h, d) => {
    W = w;
    H = h;
    const k = Math.min(1, 1900 / (Math.max(w, h) * d)) * d;
    s.resize(Math.round(w * k), Math.round(h * k));
    view.dirty = true;
  });
  hand.take('pear');
  hand.fingers.forEach((f) => (f.p = f.want = f.stop));
  hand.pose();
  const all = (v) => hand.fingers.forEach((f) => (f.want = v)),
    mark = (q, i) => $$(q).forEach((b, j) => b.classList.toggle('on', i === j));

  // which finger is under a point, by the lines of its parts on the screen
  const spot = V(),
    screen = (o, y) => {
      spot.set(0, y, 0).applyMatrix4(o.matrixWorld).project(s.camera);
      return [(spot.x * 0.5 + 0.5) * W, (0.5 - spot.y * 0.5) * H, spot.z];
    };
  const under = (x, y) => {
    let best = null,
      near = Math.max(20, Math.min(W, H) * 0.028);
    s.camera.clearViewOffset();
    s.camera.updateMatrixWorld();
    for (const f of hand.fingers)
      for (const g of f.segs) {
        const [ax, ay] = screen(g.o, 0),
          [bx, by] = screen(g.o, g.now),
          k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)),
          d = Math.hypot(x - mix(ax, bx, k), y - mix(ay, by, k));
        if (d < near) {
          near = d;
          best = f;
        }
      }
    return best;
  };
  const tipAt = (f, p) => {
    const was = f.p,
      l = f.segs[f.segs.length - 1];
    const a = hand.bendOf(f, p);
    f.segs.forEach((g, j) => {
      g.o.rotation.x = a[j];
    });
    f.base.updateWorldMatrix(true, true);
    const r = screen(l.o, l.now);
    f.p = was;
    return r;
  };
  const where = (e) => {
    const b = cv.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  st.on(cv, 'pointerdown', (e) => {
    const f = !e.button && under(...where(e));
    if (!f) return;
    e.stopImmediatePropagation();
    cv.setPointerCapture(e.pointerId);
    held = { f, at: where(e), id: e.pointerId };
    touched = true;
  });
  st.on(cv, 'pointermove', (e) => {
    const q = where(e);
    if (!held) {
      if (e.pointerType === 'mouse' && !e.buttons) cv.classList.toggle('on', !!under(...q));
      return;
    }
    e.stopImmediatePropagation();
    // pull along the way the tip would go
    const { f } = held,
      p = clamp(f.want, 0, f.stop),
      d = p > f.stop - 0.05 ? -0.05 : 0.05,
      a = tipAt(f, p),
      b = tipAt(f, p + d),
      x = (b[0] - a[0]) / d,
      y = (b[1] - a[1]) / d,
      l = Math.max(x * x + y * y, 9000);
    f.want = clamp(p + ((q[0] - held.at[0]) * x + (q[1] - held.at[1]) * y) / l, 0, f.stop);
    held.at = q;
    view.pose = true;
  });
  st.on(cv, 'pointerup pointercancel', (e) => {
    if (held?.id === e.pointerId) ((held = null), e.stopImmediatePropagation());
  });
  const spin = turntable(st, s, view, { low: -0.12, high: 1.25, near: 0.42, far: 1.25 });

  st.on(pull, 'input', () => {
    touched = true;
    all(+pull.value);
  });
  $$('[data-a]').forEach((b, i) =>
    st.on(b, 'click', () => {
      age = i;
      mark('[data-a]', i);
    }),
  );
  $$('[data-c]').forEach((b, i) =>
    st.on(b, 'click', () => {
      ink = i;
      tinting = 1.2;
      mark('[data-c]', i);
    }),
  );
  $$('[data-t]').forEach((b, i) =>
    st.on(b, 'click', () => {
      if (THINGS[i] === hand.thing && !next) return;
      next = THINGS[i];
      touched = true;
      mark('[data-t]', i);
    }),
  );
  mark('[data-a]', 1);
  mark('[data-c]', 0);
  mark('[data-t]', 0);

  st.loop((dt) => {
    clock += dt;
    spin(dt);
    // one steps back from it, and whoever has turned it already keeps that side
    turned ||= view.held;
    if (back < 1) {
      const k = back;
      back = calm() ? 1 : clamp((clock - 0.35) / 2.6);
      const part = (ease(back) - ease(k)) / (1 - ease(k) || 1);
      for (const n in PHOTO) if (!turned || (n !== 'turn' && n !== 'tilt')) view[n] += ((WHOLE[n] || 0) - view[n]) * part;
      view.dirty = true;
    }
    // it loosens its grip and takes the pear again, once
    if (!touched) {
      const v = clock < 1.9 ? 1 - 0.85 * ease((clock - 0.5) / 1.4) : 0.15 + 0.85 * ease((clock - 2.2) / 1.8);
      if (v !== +pull.value) {
        pull.value = v;
        all(v);
      }
      if (clock > 4) touched = true;
    }
    if (next) {
      gone = Math.min(1, gone + dt * 2.1);
      if (gone === 1) {
        hand.take(next);
        next = null;
      }
    } else if (gone > 0) gone = Math.max(0, gone - dt * 1.7);
    const away = next ? gone * gone : 1 - Math.sqrt(1 - gone * gone);
    if (away !== hand.away) {
      hand.away = away;
      view.pose = true;
    }
    const [, w, l] = AGES[age],
      near = 1 - Math.exp(-dt * 5.5);
    if (Math.abs(size[0] - w) + Math.abs(size[1] - l) > 1e-4) {
      size[0] = mix(size[0], w, near);
      size[1] = mix(size[1], l, near);
      if (Math.abs(size[0] - w) < 1e-3) ((size[0] = w), (size[1] = l));
      hand.size(...size);
      view.pose = true;
    }
    if (tinting > 0) {
      tinting -= dt;
      hand.dress(ink, 1 - Math.exp(-dt * 9));
      view.dirty = true;
    }
    // each finger has some weight, and gives way while things come and go
    hand.fingers.forEach((f, i) => {
      const to = Math.min(gone > 0.02 ? 0.02 : f.want, f.stop),
        mine = held?.f === f,
        k = mine ? 900 : 90 - i * 9,
        c = 2 * Math.sqrt(k);
      if (calm()) return void (f.p !== to && ((f.p = to), (view.pose = true)));
      for (let n = 0; n < 4; n++) {
        f.v += ((to - f.p) * k - f.v * c) * (dt / 4);
        f.p += (f.v * dt) / 4;
      }
      if (Math.abs(to - f.p) + Math.abs(f.v) > 2e-4) view.pose = true;
      else if (f.p !== to) {
        f.p = to;
        f.v = 0;
        view.pose = true;
      }
    });
    ms = mix(ms, dt * 1000, 0.05);
    if (view.pose) hand.pose();
    if (view.pose || view.dirty) {
      view.pose = view.dirty = false;
      frame(s, view, W, H);
      s.draw(ms > 30 ? 2 : ms > 19 ? 4 : 8);
    } else s.draw(ms > 30 ? 2 : 4, 260);
  });
  return st;
}
