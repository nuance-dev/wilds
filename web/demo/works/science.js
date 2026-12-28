// Candidate seven: a vaccine particle built atom by atom. Turn it, cut it open, let the antibodies land.
import * as THREE from 'three';
import { stage, fonts, keep, clamp, mix, ease, rng } from './kit.js';
import { Studio, turntable, stillRenderer } from './light.js';

const BACK = '#11564f';
const INK = {
  shell: ['#e9e4d2', '#d6d8c6', '#f3eede', '#c3cfc0'],
  antigen: ['#e2553a', '#ee7a52', '#cc4230', '#f19a6c'],
  tip: ['#f6c445', '#fbd873'],
  cargo: ['#2fa39a', '#57bfae', '#1f8a86'],
  body: ['#f3a9a0', '#f7c0b4', '#e98f8a'],
};
// strength of the answer after each dose, micrograms, made up with the candidates themselves
const TRIALS = [
  { name: 'Candidate 3', spikes: 0.45, seed: 0.21, grip: [4, 9, 17, 26, 31, 33], say: 'Safe, but the body hardly notices it.' },
  { name: 'Candidate 7', spikes: 1, seed: 0.77, grip: [11, 31, 62, 84, 92, 94], say: 'Holds on longest. Five micrograms are enough.' },
  { name: 'Candidate 12', spikes: 0.75, seed: 0.52, grip: [14, 38, 66, 71, 64, 51], say: 'Quick at first, then it wears off.' },
];
const DOSES = [0.5, 1, 2.5, 5, 10, 20];
const PARTS = {
  shell: ['Shell', 'Sixty copies of one protein. They find each other and close by themselves.'],
  antigen: ['Antigen', 'The piece of the parasite that the body must learn to know.'],
  tip: ['Site 4', 'The same in every strain we looked at. The best antibodies hold here.'],
  cargo: ['Message', 'A strand that wakes the first cells that meet the particle.'],
  body: ['Antibody', 'Lands in two steps: one arm, then the other.'],
};

// sixty places on a sphere, all alike: the turns of an icosahedron
function turns() {
  const p = (1 + Math.sqrt(5)) / 2,
    out = [],
    a = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, p).normalize(), (Math.PI * 2) / 5),
    b = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 1, 1).normalize(), (Math.PI * 2) / 3);
  const add = (q) => {
    if (out.some((o) => Math.abs(o.dot(q)) > 0.9999)) return;
    out.push(q);
    add(q.clone().multiply(a));
    add(q.clone().multiply(b));
  };
  add(new THREE.Quaternion());
  return out;
}
// a folded chain: a walk that stays in its shape and never runs through itself
function fold(r, n, inside, step, from) {
  const pts = [from.clone()],
    d = new THREE.Vector3(),
    q = new THREE.Vector3();
  let tries = 0;
  while (pts.length < n && tries++ < n * 400) {
    const o = pts[pts.length - 1 - (tries % 7 === 0 ? Math.floor(r() * pts.length) : 0)] || pts[0];
    d.set(r() - 0.5, r() - 0.5, r() - 0.5)
      .normalize()
      .multiplyScalar(step);
    q.copy(o).add(d);
    if (inside(q) && !pts.some((p) => p.distanceTo(q) < step * 0.86)) pts.push(q.clone());
  }
  return pts;
}

function build(studio, fine) {
  const Q = turns(),
    dot = new THREE.IcosahedronGeometry(1, fine ? 2 : 1),
    all = {},
    c = new THREE.Color(),
    m = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    one = new THREE.Quaternion(),
    s3 = new THREE.Vector3();
  const nrm = dot.attributes.position.clone();
  dot.setAttribute('normal', nrm);
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 9);
  const balls = (name, n) => {
    const o = new THREE.InstancedMesh(dot, new THREE.MeshStandardMaterial({ roughness: 0.55, color: '#ffffff' }), n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.name = name;
    o.at = [];
    studio.scene.add(o);
    return (all[name] = o);
  };
  const place = (o, list) => {
    o.at = list;
    o.count = list.length;
    list.forEach((b, i) => o.setColorAt(i, c.set(b.c)));
    o.instanceColor.needsUpdate = true;
  };
  const pick = (r, k) => INK[k][Math.floor(r() * INK[k].length)];
  const shell = balls('shell', 60 * 40),
    antigen = balls('antigen', 60 * 34),
    tip = balls('tip', 60 * 8),
    cargo = balls('cargo', 520),
    body = balls('body', 5 * 190);
  const model = { all, cut, spin: 0 };

  model.dress = (trial) => {
    const r = rng(trial.seed),
      up = new THREE.Vector3(0.34, 0.86, 1.02).normalize(),
      base = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    const L = { shell: [], antigen: [], tip: [] },
      put = (k, pts, size, on) =>
        pts.forEach((p, i) => {
          const col = pick(r, k),
            z = size * (0.88 + r() * 0.26);
          Q.forEach((q, j) => on(j) && L[k].push({ p: p.clone().applyQuaternion(base).applyQuaternion(q), z, c: col, j, i }));
        });
    put(
      'shell',
      fold(rng(0.4), 38, (p) => Math.hypot(p.x * 0.92, (p.y - 1.62) * 2.5, p.z) < 0.6, 0.2, new THREE.Vector3(0, 1.62, 0)),
      0.155,
      () => true,
    );
    const on = (j) => (j * 0.618) % 1 < trial.spikes;
    put(
      'antigen',
      fold(
        r,
        30,
        (p) => {
          const y = (p.y - 1.86) / 0.9;
          return y > 0 && y < 1 && Math.hypot(p.x, p.z) < 0.09 + 0.2 * Math.sin(Math.min(1, y * 1.15) * 2.6);
        },
        0.17,
        new THREE.Vector3(0, 1.9, 0),
      ),
      0.122,
      on,
    );
    put(
      'tip',
      fold(r, 7, (p) => Math.hypot(p.x, p.y - 2.72, p.z) < 0.17, 0.15, new THREE.Vector3(0, 2.7, 0)),
      0.108,
      on,
    );
    for (const k in L) place(all[k], L[k]);
    model.up = up;
    model.base = base;
    model.on = on;
  };
  // the message: one long strand, wound loosely
  const r = rng(0.9),
    strand = [],
    p = new THREE.Vector3(0.2, 0, 0),
    dir = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < 520; i++) {
    dir
      .add(v.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.62))
      .addScaledVector(p, -0.22 * Math.max(0, p.length() - 0.55) * 2)
      .normalize();
    p.addScaledVector(dir, 0.095);
    if (p.length() > 1.12) p.setLength(1.12);
    strand.push({ p: p.clone(), z: 0.085, c: INK.cargo[Math.floor(i / 6) % 3], j: 0 });
  }
  place(cargo, strand);
  // antibodies: a Y of three lobes with a waist
  const lobe = (seed, a, b, w) => {
    const d = b.clone().sub(a),
      l = d.length();
    d.normalize();
    return fold(
      rng(seed),
      60,
      (q) => {
        const t = v.copy(q).sub(a).dot(d);
        if (t < 0 || t > l) return false;
        return v.addScaledVector(d, -t).length() < w * (0.8 + 0.3 * Math.abs(Math.sin((t / l) * 6.28)));
      },
      0.15,
      a.clone().lerp(b, 0.12),
    );
  };
  const N = (x, y, z) => new THREE.Vector3(x, y, z),
    y3 = [
      ...lobe(0.1, N(0, 0, 0), N(0, 0.95, 0), 0.2),
      ...lobe(0.2, N(0.1, 1.0, 0), N(0.62, 1.72, 0), 0.19),
      ...lobe(0.3, N(-0.1, 1.0, 0), N(-0.62, 1.72, 0), 0.19),
    ];
  const rb = rng(0.6),
    ab = [];
  for (let k = 0; k < 5; k++) for (const q of y3) ab.push({ p: q, z: 0.106, c: pick(rb, 'body'), j: k });
  place(body, ab);

  const e = new THREE.Euler(),
    sp = new THREE.Quaternion(),
    w = new THREE.Vector3(),
    dockQ = [0, 7, 13, 22, 31].map((j) => Q[j]);
  // land: 0 far away .. 1 all five in place. open: how far the knife went. breath: time
  model.pose = (land, open, breath) => {
    sp.setFromEuler(e.set(0, 0, 0));
    const edge = mix(4, 0.02, open);
    for (const k of ['shell', 'antigen', 'tip', 'cargo']) {
      const o = all[k];
      o.at.forEach((b, i) => {
        const sway = k === 'antigen' || k === 'tip' ? 0.035 * Math.max(0, b.p.length() - 1.9) : 0;
        w.copy(b.p);
        if (sway) ((w.x += Math.sin(breath * 1.3 + b.j) * sway), (w.y += Math.cos(breath * 1.1 + b.j * 2) * sway));
        // the knife takes whole atoms, a quarter of the ball from the front right
        const hid = k !== 'cargo' && open > 0.001 && w.x > edge - 0.5 && w.z > edge - 0.5 && w.y > -0.25 + edge * 0.6;
        o.setMatrixAt(i, m.compose(w, one, s3.setScalar(hid ? 0 : b.z)));
      });
      o.instanceMatrix.needsUpdate = true;
    }
    const slots = [];
    for (let j = 0; j < 60 && slots.length < 5; j++) {
      const d = model.up.clone().applyQuaternion(Q[(j * 23) % 60]);
      if (model.on((j * 23) % 60) && !slots.some((o) => o.dot(d) > 0.55) && !(open > 0.1 && d.x > -0.1 && d.z > -0.1 && d.y > -0.2)) slots.push(d);
    }
    const from = new THREE.Vector3(0, 1, 0),
      qs = slots.map((d) => new THREE.Quaternion().setFromUnitVectors(from, d.clone().negate()));
    body.at.forEach((b, i) => {
      const k = b.j,
        t = ease(clamp(land * 1.9 - k * 0.2)),
        d = slots[k];
      if (!d || t <= 0) return body.setMatrixAt(i, m.compose(w.set(0, 0, 0), one, s3.setScalar(0)));
      const far = mix(2.6, 0, t),
        rock = (1 - t) * 0.9 + 0.03 * Math.sin(breath + k);
      w.copy(b.p);
      w.y -= 1.62;
      w.x += 0.52; // one arm on the tip, the other free
      w.applyAxisAngle(from, k * 1.7 + rock)
        .applyQuaternion(qs[k])
        .addScaledVector(d, 2.86 + far);
      body.setMatrixAt(i, m.compose(w, one, s3.setScalar(b.z * clamp(t * 6))));
    });
    body.instanceMatrix.needsUpdate = true;
    studio.moved();
  };
  model.dress(TRIALS[1]);
  return model;
}
const make = (canvas, fine, opts) => {
  const s = new Studio(canvas, { size: 4.6, map: 1024, back: BACK, ...opts });
  Object.assign(s.sun, { power: 3.1, wide: 0.16 });
  s.sun.dir.set(-0.55, 0.75, 0.62);
  s.sun.color.set('#fff2dd');
  s.sky.color.set('#d5efe6');
  s.sky.power = 1.75;
  s.fill.intensity = 0.32;
  s.fill.groundColor.set('#2f8f80');
  s.out.uniforms.ex.value = 1.3;
  s.model = build(s, fine);
  return s;
};
const aim = (s, view, w, h, x = 0, y = 0) => {
    const far = 20 * view.zoom * Math.max(1, 0.98 / Math.min(1, w / h) ** 0.92),
      c = Math.cos(view.tilt);
    s.camera.position.set(Math.sin(view.turn) * c, Math.sin(view.tilt), Math.cos(view.turn) * c).multiplyScalar(far);
    // light follows the eye, so that the picture keeps its shape while it turns
    s.sun.dir.set(-0.55, 0.75, 0.62).applyAxisAngle(U, view.turn);
    s.target.set(-x * Math.cos(view.turn), y, x * Math.sin(view.turn));
    s.moved();
  },
  U = new THREE.Vector3(0, 1, 0);

export const ready = () => fonts('Alegreya', 'Alegreya ');
let small = null;
export function still(ctx, w, h, t) {
  keep(ctx, w, h, t, 'science', 0.4, 560, (cw, ch, put) => {
    small ||= make(null, false, { renderer: stillRenderer() });
    small.resize(cw, ch);
    small.model.pose(1, 0, t);
    aim(small, { turn: t * 0.06 + 0.4, tilt: 0.35, zoom: 0.8 }, cw, ch);
    small.draw(10);
    put(small.renderer.domElement);
  });
}

const CSS = `.app{background:${BACK};color:#f6efdc;font:400 19px/1.32 "W Alegreya",sans-serif}
canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}canvas:active{cursor:grabbing}
.head{position:absolute;left:clamp(20px,3.6cqw,56px);top:clamp(18px,4cqh,46px);width:min(400px,78cqw);pointer-events:none}h1{
  font-weight:700;font-size:clamp(36px,4.6cqw,68px);line-height:.95;letter-spacing:-.015em}.head p{margin-top:12px;
  font-size:clamp(18px,1.6cqw,22px)}
.pick{position:absolute;left:clamp(20px,3.6cqw,56px);bottom:max(22px,env(safe-area-inset-bottom));
  width:min(430px,calc(100cqw - 40px))}.pick svg{display:block;width:100%;height:172px;overflow:visible}
.names{display:flex;gap:18px;margin-top:4px}.names button{min-height:44px;font-size:18px;opacity:.68;white-space:nowrap}.names .on{
  opacity:1;font-weight:700;box-shadow:inset 0 -2px #f6c445}
.acts{position:absolute;right:clamp(20px,3.6cqw,56px);bottom:max(22px,env(safe-area-inset-bottom));width:250px;display:grid;gap:14px}
  .acts label{display:grid;gap:4px}
input{appearance:none;-webkit-appearance:none;height:32px;width:100%;cursor:ew-resize;touch-action:none}
  input::-webkit-slider-runnable-track{height:2px;background:#f6efdc}input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;
  height:26px;border-radius:50%;background:#f6c445;margin-top:-12px}
input::-moz-range-track{height:2px;background:#f6efdc}input::-moz-range-thumb{width:26px;height:26px;border:0;border-radius:50%;
  background:#f6c445}
.go{background:#f6c445;color:#143f3a;font-weight:700;height:50px;border-radius:25px;font-size:19px}.go:active{background:#ffdb7a}
.tag{position:absolute;max-width:270px;pointer-events:none;opacity:0;transition:opacity .2s;padding-left:14px;
  border-left:2px solid #f6c445}.tag b{display:block;font-size:22px}.tag.on{opacity:1}
@container app (max-width:760px){.acts{bottom:auto;top:auto;right:20px;left:20px;width:auto;grid-template-columns:1fr auto;align-items:end;
  bottom:calc(max(18px,env(safe-area-inset-bottom)) + 196px);gap:20px}
  .go{padding:0 22px}.pick{bottom:max(14px,env(safe-area-inset-bottom))}.pick svg{height:122px}.names{justify-content:space-between;
  gap:8px}.names button{font-size:17px}}
@container app (max-height:560px){.pick svg{display:none}.acts{bottom:20px}.pick{bottom:12px}}`;

export function open(el) {
  fonts('Alegreya', 'Alegreya ');
  const st = stage(
    el,
    CSS,
    `<canvas tabindex="0" aria-label="The particle. Drag to turn it, tap a part to learn its name."></canvas><div class="head"><h1></h1><p></p></div><div class="tag"><b></b><span></span></div>
    <div class="pick"><svg viewBox="0 0 430 172" preserveAspectRatio="none" aria-hidden="true"></svg><div class="names">${TRIALS.map((t, i) => `<button data-i="${i}">${t.name}</button>`).join('')}</div></div>
    <div class="acts"><label>Cut it open<input type="range" min="0" max="1" step="0.001" value="0"></label><button class="go">Send antibodies</button></div>`,
  );
  const { $, $$ } = st,
    view = { turn: 0.4, tilt: 0.3, zoom: 1.12, dirty: true };
  let studio,
    W = 1,
    H = 1,
    land = 0,
    landGoal = 0,
    open = 0,
    which = 1,
    curve = TRIALS[1].grip.slice(),
    ms = 16,
    clock = 0,
    idle = 0;
  try {
    studio = make($('canvas'), !matchMedia('(pointer:coarse)').matches);
  } catch {
    $('h1').textContent = 'This model needs WebGL';
    return st;
  }
  st.undo(() => studio.dispose());
  st.size(st.app, (w, h, d) => {
    W = w;
    H = h;
    const k = Math.min(1, 1700 / (Math.max(w, h) * d)) * d;
    studio.resize(Math.round(w * k), Math.round(h * k));
    view.dirty = true;
  });
  const ray = new THREE.Raycaster(),
    tag = $('.tag');
  const spin = turntable(st, studio, view, {
    low: -1.2,
    high: 1.2,
    near: 0.4,
    far: 1.4,
    onTap(e) {
      const b = st.app.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top,
        p = new THREE.Vector2((x / b.width) * 2 - 1, 1 - (y / b.height) * 2),
        inv = new THREE.Matrix4(),
        c = new THREE.Vector3(),
        s = new THREE.Sphere(),
        hit = new THREE.Vector3();
      studio.camera.clearViewOffset();
      studio.camera.updateMatrixWorld();
      ray.setFromCamera(p, studio.camera);
      let best = null,
        near = 1e9;
      for (const k in studio.model.all) {
        const o = studio.model.all[k];
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, inv);
          s.radius = inv.elements[0];
          if (!s.radius) continue;
          s.center.copy(c.setFromMatrixPosition(inv));
          if (ray.ray.intersectSphere(s, hit)) {
            const d = hit.distanceTo(ray.ray.origin);
            if (d < near) {
              near = d;
              best = k;
            }
          }
        }
      }
      tag.classList.toggle('on', !!best);
      if (!best) return;
      $('.tag b').textContent = PARTS[best][0];
      $('.tag span').textContent = PARTS[best][1];
      tag.style.left = clamp(x + 18, 16, W - 286) + 'px';
      tag.style.top = clamp(y - 20, 16, H - 160) + 'px';
    },
  });
  const chart = () => {
    const X = (i) => 8 + (i / 5) * 396,
      Y = (v) => 138 - v * 1.24,
      path = (a) =>
        a
          .map((v, i) => {
            if (!i) return `M${X(0)} ${Y(v)}`;
            const x = (X(i - 1) + X(i)) / 2;
            return `C${x} ${Y(a[i - 1])} ${x} ${Y(v)} ${X(i)} ${Y(v)}`;
          })
          .join('');
    const small = W < 760,
      t = (x, y, s, a = 'middle', o = 1) =>
        `<text x="${x}" y="${y}" text-anchor="${a}" fill="#f6efdc" opacity="${o}" font-size="${small ? 17 : 16}">${s}</text>`;
    $('svg').innerHTML =
      `<path d="M8 138H404" stroke="#f6efdc" stroke-width="1"/>` +
      TRIALS.map((c, i) => (i === which ? '' : `<path d="${path(c.grip)}" fill="none" stroke="#f6efdc" opacity=".34" stroke-width="1.6"/>`)).join(
        '',
      ) +
      `<path d="${path(curve)}" fill="none" stroke="#f6c445" stroke-width="3.4" stroke-linecap="round"/><circle cx="${X(3)}" cy="${Y(curve[3])}" r="6" fill="#f6c445"/>` +
      DOSES.map((d, i) => t(X(i), 160, i ? d : d + ' µg', i ? 'middle' : 'start', 0.8)).join('') +
      t(X(3) - 12, Y(curve[3]) - 12, Math.round(curve[3]) + ' % held', 'end');
  };
  const pick = (i) => {
    which = i;
    $('h1').textContent = TRIALS[i].name;
    $('.head p').textContent = TRIALS[i].say;
    $$('.names button').forEach((b, j) => b.classList.toggle('on', i === j));
    studio.model.dress(TRIALS[i]);
    view.pose = true;
    tag.classList.remove('on');
  };
  $$('.names button').forEach((b, i) => st.on(b, 'click', () => pick(i)));
  st.on($('input'), 'input', (e) => {
    open = +e.target.value;
    view.pose = true;
    tag.classList.remove('on');
  });
  st.on($('.go'), 'click', (e) => {
    landGoal = landGoal ? 0 : 1;
    e.currentTarget.textContent = landGoal ? 'Wash them off' : 'Send antibodies';
  });
  pick(1);
  st.loop((dt) => {
    clock += dt;
    spin(dt);
    const last = curve[3];
    curve = curve.map((v, i) => mix(v, TRIALS[which].grip[i], 1 - Math.exp(-dt * 9)));
    if (Math.abs(last - curve[3]) > 0.02 || !$('svg').firstChild) chart();
    if (land !== landGoal) {
      land = clamp(land + Math.sign(landGoal - land) * dt * 0.55);
      view.pose = true;
    }
    ms = mix(ms, dt * 1000, 0.05);
    idle = view.dirty || view.held || view.pose ? 0 : idle + dt;
    if (view.pose) studio.model.pose(land, open, clock * 0);
    if (view.dirty || view.pose) {
      view.pose = view.dirty = false;
      const wide = W > 900;
      aim(studio, view, W, H, wide ? 0.35 : 0, wide ? 0 : -0.55);
      studio.draw(ms > 30 ? 1 : 3);
    } else studio.draw(ms > 30 ? 2 : 3, 200);
  });
  return { close: st.close };
}
