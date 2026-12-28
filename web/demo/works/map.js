// Flood map: three days of water over a valley. Draw a wall with a finger and the forecast is worked out again.
import { stage, fonts, shader, stillShader, stillReady, rng, clamp, mix, ease, type, calm } from './kit.js';

const N = 288,
  HOURS = 72,
  START = 6;
const PLACES = [
  ['Old bridge', 0.488, 0.455],
  ['School', 0.355, 0.6],
  ['Market', 0.6, 0.545],
  ['Hospital', 0.71, 0.335],
  ['Upper mill', 0.235, 0.235],
  ['Low streets', 0.63, 0.7],
  ['Station', 0.385, 0.375],
];
// height of the river above its bed by hour
const river = (h) => 0.1 + 0.27 * Math.exp(-(((h - 21) / 9.5) ** 2)) + 0.6 * Math.exp(-(((h - 43) / (h < 43 ? 11 : 17)) ** 2));

function noise(seed) {
  const r = rng(seed),
    g = Float32Array.from({ length: 4096 }, () => r()),
    at = (x, y) => g[(x & 63) + (y & 63) * 64];
  const one = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = ease(x - i),
      v = ease(y - j);
    return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
  return (x, y, n = 5) => {
    let s = 0,
      a = 0.5;
    for (let k = 0; k < n; k++) {
      s += a * one(x + k * 17, y + k * 9);
      x *= 2.03;
      y *= 2.03;
      a *= 0.5;
    }
    return s;
  };
}
const bend = (y) => 0.5 + 0.15 * Math.sin(y * 6.4 + 0.7) + 0.05 * Math.sin(y * 14.5 + 2);

function land() {
  const f = noise(0.83),
    h = new Float32Array(N * N),
    run = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i / N,
        y = j / N,
        d = x - bend(y),
        a = Math.abs(d),
        side = d > 0 ? 1 : 0.86,
        n = f(x * 5, y * 5),
        low = f(x * 9 + 4, y * 9, 3);
      let v = 0.2 + 0.62 * ease((a * side - 0.07 - 0.1 * n) / 0.3) + (n - 0.48) * 0.62 + (low - 0.45) * 0.2 - y * 0.07;
      v = mix(-0.02, Math.max(v, 0.13), ease((a - 0.011) / 0.014));
      // the brook from the east
      const b = Math.abs(y - (0.63 - 0.25 * (x - 0.5) + 0.03 * Math.sin(x * 22)));
      if (x > bend(y)) v = mix(Math.min(v, 0.16 + Math.max(0, x - 0.72) * 1.1), v, ease((b - 0.004) / 0.03));
      h[i + j * N] = v;
    }
  return { h, run };
}
// For every spot: how high the river must stand to reach it, and how many hours the water needs to get there.
function reach(h) {
  const need = new Float32Array(N * N).fill(9),
    late = new Float32Array(N * N).fill(99),
    B = 700,
    lists = Array.from({ length: B + 1 }, () => []);
  const push = (i, v, t) => {
    if (v < need[i] - 1e-6) {
      need[i] = v;
      late[i] = t;
      lists[Math.min(B, Math.floor(clamp(v / 1.2) * B))].push(i);
    }
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.abs(i / N - bend(j / N)) < 0.009) push(i + j * N, 0, 0);
  for (let b = 0; b <= B; b++)
    for (let q = 0; q < lists[b].length; q++) {
      const i = lists[b][q],
        x = i % N,
        y = (i / N) | 0,
        v = need[i],
        t = late[i];
      if (Math.floor(clamp(v / 1.2) * B) < b) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const X = x + dx,
          Y = y + dy;
        if (X >= 0 && Y >= 0 && X < N && Y < N) push(X + Y * N, Math.max(v, h[X + Y * N]), t + 0.055);
      }
    }
  return { need, late };
}
const PIX = 1024;
function town(ground) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    r = rng(0.44),
    houses = [],
    hAt = (x, y) => ground.h[clamp(Math.floor(x * N), 0, N - 1) + clamp(Math.floor(y * N), 0, N - 1) * N];
  c.width = c.height = PIX;
  g.fillStyle = '#000';
  g.fillRect(0, 0, PIX, PIX);
  const roads = [];
  const road = (w, ...p) => {
    roads.push([w, p]);
    g.strokeStyle = '#0f0';
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    p.forEach(([x, y], i) => {
      if (!i) return g.moveTo(x * PIX, y * PIX);
      const [a, b] = p[i - 1];
      g.quadraticCurveTo(a * PIX, b * PIX, ((a + x) / 2) * PIX, ((b + y) / 2) * PIX);
    });
    g.lineTo(p[p.length - 1][0] * PIX, p[p.length - 1][1] * PIX);
    g.stroke();
  };
  road(6, [0, 0.5], [0.2, 0.44], [0.36, 0.43], [0.49, 0.45], [0.62, 0.47], [0.78, 0.4], [1, 0.36]);
  road(5, [0.3, 0], [0.24, 0.2], [0.3, 0.36], [0.36, 0.43], [0.34, 0.6], [0.3, 0.8], [0.36, 1]);
  road(5, [0.68, 0], [0.7, 0.2], [0.69, 0.36], [0.62, 0.47], [0.61, 0.6], [0.66, 0.74], [0.78, 0.88], [0.8, 1]);
  const box = (x, y, w, h, a) => {
    g.save();
    g.translate(x * PIX, y * PIX);
    g.rotate(a);
    g.fillStyle = '#f00';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.restore();
  };
  for (const [cx, cy, size, a] of [
    [0.36, 0.44, 0.14, 0.12],
    [0.62, 0.5, 0.16, -0.18],
    [0.66, 0.7, 0.12, 0.5],
    [0.32, 0.63, 0.11, -0.25],
    [0.71, 0.33, 0.09, -0.4],
    [0.24, 0.24, 0.07, 0.3],
    [0.79, 0.88, 0.06, 0.8],
  ]) {
    const st = 0.0215,
      n = Math.ceil(size / st);
    g.lineWidth = 2;
    g.strokeStyle = '#0c0';
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const u = i * st,
          v = j * st * 0.8,
          x = cx + u * Math.cos(a) - v * Math.sin(a),
          y = cy + u * Math.sin(a) + v * Math.cos(a),
          d = Math.hypot(u, v) / size;
        if (d > 0.92 + 0.12 * r() || x < 0.02 || x > 0.98 || Math.abs(x - bend(y)) < 0.026 || r() < d * d * 0.6) continue;
        if (j % 3 === 0) {
          g.beginPath();
          g.moveTo((x - Math.cos(a) * st * 0.5) * PIX, (y - Math.sin(a) * st * 0.5) * PIX);
          g.lineTo((x + Math.cos(a) * st * 0.5) * PIX, (y + Math.sin(a) * st * 0.5) * PIX);
          g.stroke();
          continue;
        }
        const w = 8 + r() * 8,
          h = 6 + r() * 6;
        box(x + (r() - 0.5) * 0.003, y + (r() - 0.5) * 0.003, w, h, a);
        if (r() < 0.45) box(x + Math.cos(a) * 0.003, y + 0.004, w * 0.5, h * 1.5, a);
        houses.push([x, y]);
      }
  }
  for (const [n, x, y] of PLACES)
    if (n === 'School' || n === 'Hospital' || n === 'Station') {
      g.fillStyle = '#000';
      g.fillRect(x * PIX - 19, y * PIX - 15, 38, 30);
      box(x, y, 32, 9, 0.1);
      box(x - 0.011, y + 0.006, 9, 20, 0.1);
      box(x + 0.011, y + 0.004, 9, 16, 0.1);
      houses.push([x, y]);
    }
  for (let i = 0; i < 260; i++) {
    const x = r(),
      y = r();
    if (hAt(x, y) > 0.4 && r() < 0.35) {
      box(x, y, 6 + r() * 6, 6, r() * 3);
      houses.push([x, y]);
    }
  }
  return { c, houses };
}
let valley = null;
const world = () => {
  if (!valley) {
    const g = land();
    valley = { ...g, ...town(g) };
    valley.free = reach(g.h);
  }
  return valley;
};
const pack = (h, { need, late }) => {
  const d = new Float32Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    d[i * 4] = h[i];
    d[i * 4 + 1] = Math.min(need[i], 3);
    d[i * 4 + 2] = Math.min(late[i], 40);
    d[i * 4 + 3] = 1;
  }
  return { data: d, w: N, h: N, n: 4 };
};
const depthAt = (h, r, i, hour) => {
  const l = river(hour - r.late[i]);
  return l > r.need[i] - 0.004 ? Math.max(0, l - h[i]) : 0;
};

const FRAG = /* glsl */ `uniform sampler2D G,T,W;uniform float hour;uniform vec3 view;
float river(float h){float a=(h-21.)/9.5,b=(h-43.)/(h<43.?11.:17.);return .1+.27*exp(-a*a)+.6*exp(-b*b);}
vec4 smp(vec2 p){vec2 q=p*${N}.-.5,i=floor(q),f=q-i;f=f*f*(3.-2.*f);return texture(G,(i+f+.5)/${N}.);}
float dep(vec2 p,out float lvl){vec4 g=smp(p);lvl=river(hour-min(g.z,30.));return g.y<1.4?smoothstep(-.012,.004,lvl-g.y)*max(0.,lvl-g.x):0.;}
void main(){vec2 p=view.xy+(uv-.5)*vec2(R.x/R.y,-1.)*view.z;bool off=p.x<0.||p.y<0.||p.x>1.||p.y>1.;p=clamp(p,.001,.999);vec4 g=smp(p);
  vec2 e=vec2(1./${N}.,0);
  float fine=fbm(p*34.)*.05;float hx=smp(p+e).x-smp(p-e).x,hy=smp(p+e.yx).x-smp(p-e.yx).x;vec2 e2=vec2(.0016,0);
    hx+=(fbm((p+e2)*34.)-fbm((p-e2)*34.))*.035;hy+=(fbm((p+e2.yx)*34.)-fbm((p-e2.yx)*34.))*.035;
  vec3 n=normalize(vec3(-hx*7.,-hy*7.,.42));float li=dot(n,normalize(vec3(-.55,-.62,.62)));
  vec3 c=mix(vec3(.80,.89,.74),vec3(.95,.955,.88),smoothstep(.16,.62,g.x+fine));c=mix(c,vec3(.985,.985,.965),smoothstep(.6,.95,g.x));c*=mix(vec3(.62,
    .70,.72),vec3(1.08,1.06,1.0),smoothstep(.05,1.,li));
  float wd=smoothstep(.5,.62,fbm(p*13.+7.))*smoothstep(.3,.45,g.x);float dots=smoothstep(.75,.35,length(fract(p*210.+vec2(0.,
    floor(p.x*210.)*.5))-.5)*1.7);c=mix(c,vec3(.46,.64,.48)*(.75+.35*li),wd*dots*.8);
  float k=g.x*18.;float w=fwidth(k);c*=1.-.16*smoothstep(w*1.4,0.,abs(fract(k)-.5)-.0);
  vec4 ho=texture(T,p);float lvl;float d=dep(p,lvl);float road=ho.g,house=smoothstep(.4,.6,ho.r);
  vec4 tsh=texture(T,p-vec2(.0016,.0018));c*=1.-.28*smoothstep(.4,.6,tsh.r)*(1.-house);
  c=mix(c,vec3(1.),smoothstep(.25,.6,road)*(1.-house));
  float wet=smoothstep(.0,.012,d);vec3 wa=mix(vec3(.42,.76,.90),vec3(.03,.27,.55),smoothstep(0.,.42,d));float rip=ns(p*vec2(160.,120.)+vec2(t_,
    -t_*1.4))*.5+ns(p*330.-t_*1.3)*.5;wa*=.93+.14*rip;
  float ed=smoothstep(.022,.006,d)*wet;wa=mix(wa,vec3(.97,1.,1.),ed*.75);
  c=mix(c,wa,wet*mix(.93,.62,smoothstep(.25,.6,road)));
  vec3 hs=mix(vec3(.27,.31,.33),vec3(.91,.22,.11),smoothstep(.01,.03,d));c=mix(c,hs,house);
  // the edge the water will reach at its worst
  float mx=.97;float soon=smoothstep(.0,.004,mx-max(g.y,g.x));float ln=fwidth(soon);c=mix(c,vec3(.03,.27,.55),.55*smoothstep(.02,.5,
    ln)*(1.-wet)*step(.5,fract((p.x+p.y)*95.)));
  float wl=texture(W,p).r;c=mix(c,vec3(.07,.09,.10),smoothstep(.35,.6,wl));
  if(off)c=vec3(.86,.90,.89);o=vec4(c,1.);}`.replaceAll('t_', 't*.35');

export const ready = () => fonts('Overpass');
export const warm = () => stillReady('map', FRAG);
const DAYS = ['Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const when = (h) => {
  const a = Math.floor(h) + START;
  return [DAYS[Math.floor(a / 24)], `${String(a % 24).padStart(2, '0')}:${h % 1 >= 0.5 ? '30' : '00'}`];
};
let sent = null;
export function still(ctx, w, h, t) {
  const v = world(),
    hour = 14 + 34 * (0.5 - 0.5 * Math.cos(t * 0.16 + 1.6)),
    z = w > h ? 0.56 : 0.8,
    vx = 0.52 + 0.03 * Math.sin(t * 0.05),
    vy = 0.52;
  sent ||= { G: pack(v.h, v.free), T: v.c, W: Object.assign(document.createElement('canvas'), { width: 2, height: 2 }) };
  stillShader(ctx, w, h, t, 'map', FRAG, () => ({ t, hour, view: [vx, vy, z] }), { most: 900, every: 0.12, pictures: sent });
  if (w < 300) return;
  const f = Math.min(w * 0.024, h * 0.036);
  type(ctx, f, 700, 'Overpass');
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const [n, x, y] of PLACES) {
    const X = ((x - vx) / z) * h + w / 2,
      Y = ((y - vy) / z) * h + h / 2 - f * 1.3;
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = f * 0.32;
    ctx.strokeText(n, X, Y);
    ctx.fillStyle = '#10181c';
    ctx.fillText(n, X, Y);
  }
  ctx.textAlign = 'left';
  const [d, c] = when(hour);
  for (const [size, weight, words, up] of [
    [3.4, 800, c, 1.5],
    [1.3, 700, d, 5],
  ]) {
    type(ctx, f * size, weight, 'Overpass');
    ctx.lineWidth = f * 0.4;
    ctx.strokeText(words, f * 1.4, h - f * up);
    ctx.fillText(words, f * 1.4, h - f * up);
  }
}

const CSS = `.app{--foot:132px;background:#dbe6e3;color:#10181c;font:500 17px/1.3 "W Overpass",sans-serif}.map{position:absolute;inset:0;
  width:100%;height:calc(100% - var(--foot));touch-action:none;cursor:grab}.draw .map{cursor:crosshair}
.lab{position:absolute;left:0;top:0;pointer-events:none;font-weight:700;font-size:16px;white-space:nowrap;text-align:center;
  text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff,0 0 5px #fff;will-change:transform}.lab>div{transform:translate(-50%,-190%)}
  .lab small{display:block;font-size:15px;color:#c22a10;font-weight:600;line-height:1.1}
.say{position:absolute;left:0;top:0;padding:clamp(16px,3.2cqh,34px) clamp(18px,3cqw,44px);pointer-events:none;
  max-width:min(560px,92cqw);text-shadow:0 0 12px #fff,0 0 5px #fff}h1{font-weight:800;font-size:clamp(28px,3.5cqw,52px);
  line-height:1.02;letter-spacing:-.03em;text-wrap:balance}
.foot{position:absolute;left:0;right:0;bottom:0;background:#fff;display:grid;grid-template-columns:auto 1fr auto;align-items:center;
  gap:0 clamp(16px,2.6cqw,40px);padding:10px clamp(18px,3cqw,44px) max(10px,env(safe-area-inset-bottom));height:var(--foot)}
.clock{font-weight:800;font-size:clamp(38px,3.8cqw,56px);line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums;
  min-width:2.65em}.clock small{display:block;font-size:17px;font-weight:600;letter-spacing:0;margin-bottom:6px}
.time{position:relative;height:104px;touch-action:none;cursor:ew-resize}.time canvas{width:100%;height:100%}.acts{display:grid;gap:0}
  .acts button{min-height:46px;font-weight:700;text-align:right}.acts button:hover,.acts .on{color:#0b5a99}
.drop{position:absolute;background:#10181c;color:#fff;padding:9px 14px;pointer-events:none;display:none;
  transform:translate(-50%,calc(-100% - 14px));font-weight:600;white-space:nowrap}.drop.on{display:block}
@container app (max-width:760px){.app{--foot:206px}.foot{grid-template-columns:1fr auto;align-content:center}
  .time{grid-column:1/-1;order:3;height:88px}.acts{display:flex;gap:18px}.clock{font-size:40px}.lab{font-size:15px}}`;

export function open(el) {
  fonts('Overpass');
  const st = stage(
    el,
    CSS,
    `<canvas class="map" tabindex="0" aria-label="Map of the valley"></canvas><div class="labels"></div><div class="say"><h1 aria-live="polite"></h1></div><div class="drop"></div>
    <div class="foot"><div class="clock"></div><div class="time" role="slider" tabindex="0" aria-label="Hour of the forecast"><canvas></canvas></div><div class="acts"><button class="go">Pause</button><button class="wall">Draw a wall</button></div></div>`,
  );
  const { $ } = st,
    cv = $('.map'),
    gl = shader(cv, FRAG),
    tc = $('.time canvas'),
    g = tc.getContext('2d'),
    v = world(),
    h = v.h.slice(),
    wc = document.createElement('canvas'),
    wg = wc.getContext('2d');
  let r = v.free,
    hour = 0,
    playing = !calm(),
    drawing = false,
    W = 1,
    H = 1,
    tw = 1,
    th = 1,
    walls = 0,
    dirty = true,
    view = { x: 0.51, y: 0.48, z: 0.72 },
    spot = null,
    counts = null,
    clock = 0;
  st.undo(() => gl?.dispose());
  if (gl) st.sleep(gl.ready);
  wc.width = wc.height = PIX;
  wg.fillRect(0, 0, PIX, PIX);
  const index = (x, y) => clamp(Math.floor(x * N), 0, N - 1) + clamp(Math.floor(y * N), 0, N - 1) * N;
  // houses under water for each half hour, so that the curve below can show them
  const count = () => {
    counts = Array.from({ length: HOURS * 2 + 1 }, (_, k) => v.houses.reduce((a, [x, y]) => a + (depthAt(h, r, index(x, y), k / 2) > 0.02), 0));
    dirty = true;
  };
  const load = () => {
    gl?.picture('G', pack(h, r));
    gl?.picture('T', v.c);
    gl?.picture('W', wc);
  };
  load();
  count();
  const base = Math.max(...counts),
    labs = PLACES.map(([n, x, y]) => {
      const o = document.createElement('div');
      o.className = 'lab';
      o.innerHTML = `<div>${n}<small></small></div>`;
      $('.labels').append(o);
      return { o, x, y, s: o.querySelector('small') };
    });
  st.size(cv, (w, hh, d) => {
    W = w;
    H = hh;
    const k = Math.min(d, 1700 / Math.max(w, hh));
    cv.width = w * k;
    cv.height = hh * k;
    if (view.z === 0.72) view.z = w < 760 ? 0.94 : clamp((hh / w) * 0.98, 0.45, 0.9); // first look: the valley fills the window
    dirty = true;
  });
  st.size($('.time'), (w, hh, d) => {
    tw = w;
    th = hh;
    tc.width = w * d;
    tc.height = hh * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    dirty = true;
  });
  const toMap = (X, Y) => [view.x + ((X - W / 2) / H) * view.z, view.y + ((Y - H / 2) / H) * view.z],
    toScreen = (x, y) => [((x - view.x) / view.z) * H + W / 2, ((y - view.y) / view.z) * H + H / 2];
  const plot = () => {
    const X = (k) => (k / HOURS) * tw,
      top = 8,
      base2 = th - 24,
      most = Math.max(base, 1);
    g.clearRect(0, 0, tw, th);
    g.fillStyle = '#e3eaeb';
    g.beginPath();
    g.moveTo(0, base2);
    for (let k = 0; k <= HOURS; k += 0.5) g.lineTo(X(k), base2 - ((river(k) - 0.05) / 0.92) * (base2 - top));
    g.lineTo(tw, base2);
    g.fill();
    g.save();
    g.beginPath();
    g.rect(0, 0, X(hour), th);
    g.clip();
    g.fillStyle = '#1b6ca8';
    g.beginPath();
    g.moveTo(0, base2);
    for (let k = 0; k <= HOURS; k += 0.5) g.lineTo(X(k), base2 - ((river(k) - 0.05) / 0.92) * (base2 - top));
    g.lineTo(tw, base2);
    g.fill();
    g.restore();
    g.strokeStyle = '#e8381c';
    g.lineWidth = 2.5;
    g.beginPath();
    counts.forEach((c, k) => g.lineTo(X(k / 2), base2 - (c / most) * (base2 - top) * 0.72));
    g.stroke();
    g.fillStyle = '#10181c';
    g.fillRect(X(hour) - 1, 0, 2, base2);
    g.beginPath();
    g.arc(X(hour), base2, 9, 0, 7);
    g.fill();
    type(g, 15, 600, 'Overpass');
    for (let i = 0; i < 4; i++) {
      const k = i ? i * 24 - START : 0,
        near = Math.abs(X(k) - X(hour));
      if (k < HOURS - 4) g.fillText(tw < 420 ? DAYS[i].slice(0, 3) : DAYS[i], X(k) + (i ? 4 : 0) + (near < 12 && i ? 10 : 0), th - 4);
    }
  };
  const words = () => {
    const [d, c] = when(hour),
      n = counts[Math.round(hour * 2)],
      top = Math.max(...counts),
      saved = base - top;
    $('.clock').innerHTML = `<small>${d}</small>${c}`;
    const s =
      walls && saved > 0
        ? `Your wall keeps ${saved} houses dry.`
        : walls
          ? 'This wall does not help. Try nearer the water.'
          : n
            ? `${n} houses stand in water.`
            : counts.slice(Math.round(hour * 2)).some(Boolean)
              ? 'The streets are still dry.'
              : 'The water is going down.';
    if ($('h1').textContent !== s) $('h1').textContent = s;
    for (const l of labs) {
      const i = index(l.x, l.y);
      let first = -1;
      if (l.x !== PLACES[0][1]) for (let k = 0; k <= HOURS && first < 0; k += 0.5) if (depthAt(h, r, i, k) > 0.02) first = k;
      l.s.textContent =
        first < 0
          ? ''
          : depthAt(h, r, i, hour) > 0.02
            ? `${(depthAt(h, r, i, hour) * 4).toFixed(1)} m deep`
            : hour < first
              ? `from ${when(first)[1]}`
              : '';
    }
  };
  // hands: drag to move, pinch or wheel to come closer, or draw the wall
  const fingers = new Map();
  let line = null,
    moved = 0;
  const pos = (e) => {
    const b = cv.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const hold = () => {
    view.z = clamp(view.z, 0.16, 1.15);
    view.x = clamp(view.x, 0.12, 0.88);
    view.y = clamp(view.y, 0.12, 0.98);
    dirty = true;
  };
  st.on(cv, 'pointerdown', (e) => {
    fingers.set(e.pointerId, pos(e));
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    moved = 0;
    if (drawing) line = [toMap(...pos(e))];
    $('.drop').classList.remove('on');
    spot = null;
  });
  st.on(cv, 'pointermove', (e) => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    const q = pos(e);
    moved += Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (line) {
      const a = line[line.length - 1],
        b = toMap(...q);
      line.push(b);
      wg.strokeStyle = '#fff';
      wg.lineWidth = 7;
      wg.lineCap = 'round';
      wg.beginPath();
      wg.moveTo(a[0] * PIX, a[1] * PIX);
      wg.lineTo(b[0] * PIX, b[1] * PIX);
      wg.stroke();
      gl?.picture('W', wc);
    } else if (fingers.size === 2) {
      const o = [...fingers].find(([k]) => k !== e.pointerId)[1];
      view.z *= Math.hypot(p[0] - o[0], p[1] - o[1]) / Math.max(1, Math.hypot(q[0] - o[0], q[1] - o[1]));
    } else {
      view.x -= ((q[0] - p[0]) / H) * view.z;
      view.y -= ((q[1] - p[1]) / H) * view.z;
    }
    fingers.set(e.pointerId, q);
    hold();
  });
  st.on(cv, 'pointerup pointercancel', (e) => {
    const p = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (line) {
      for (let k = 1; k < line.length; k++) {
        const [a, b] = [line[k - 1], line[k]],
          n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * N * 2) + 1;
        for (let i = 0; i <= n; i++)
          for (const [dx, dy] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ]) {
            const j = clamp(Math.floor(mix(a[0], b[0], i / n) * N) + dx, 0, N - 1) + clamp(Math.floor(mix(a[1], b[1], i / n) * N) + dy, 0, N - 1) * N;
            h[j] = Math.max(h[j], 1.6);
          }
      }
      if (line.length > 1) {
        walls++;
        r = reach(h);
        load();
        count();
        $('.wall').textContent = 'Take it down';
        drawing = false;
        $('.wall').classList.remove('on');
        st.app.classList.remove('draw');
        if (hour < 40) {
          hour = 40;
        }
      }
      line = null;
    } else if (p && moved < 6) spot = toMap(...p);
    dirty = true;
  });
  st.on(
    cv,
    'wheel',
    (e) => {
      e.preventDefault();
      const q = pos(e),
        a = toMap(...q);
      view.z = clamp(view.z * Math.exp(e.deltaY * 0.0015), 0.16, 1.15);
      const b = toMap(...q);
      view.x += a[0] - b[0];
      view.y += a[1] - b[1];
      hold();
    },
    { passive: false },
  );
  const scrub = (e) => {
      const b = $('.time').getBoundingClientRect();
      hour = clamp(((e.clientX - b.left) / b.width) * HOURS, 0, HOURS);
      play(false);
      dirty = true;
    },
    play = (y) => {
      playing = y;
      $('.go').textContent = y ? 'Pause' : 'Play';
    };
  st.drag($('.time'), { start: scrub, move: scrub });
  st.on($('.go'), 'click', () => play(!playing));
  st.on($('.wall'), 'click', (e) => {
    if (walls) {
      walls = 0;
      h.set(v.h);
      r = v.free;
      wg.fillRect(0, 0, PIX, PIX);
      load();
      count();
      e.currentTarget.textContent = 'Draw a wall';
      return;
    }
    drawing = !drawing;
    e.currentTarget.textContent = drawing ? 'Drag on the map' : 'Draw a wall';
    e.currentTarget.classList.toggle('on', drawing);
    st.app.classList.toggle('draw', drawing);
  });
  st.on(st.app, 'keydown', (e) => {
    const k = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key];
    if (k) {
      hour = clamp(hour + k, 0, HOURS);
      play(false);
      dirty = true;
      e.preventDefault();
    }
    if (e.key === ' ' && !e.target.closest('button')) {
      play(!playing);
      e.preventDefault();
    }
  });
  hour = playing ? 14 : 42;
  play(playing);
  st.loop((dt) => {
    clock += dt;
    if (playing) {
      hour += dt * 3.2;
      if (hour > HOURS) hour = 0;
      dirty = true;
    }
    gl?.draw({ t: clock, hour, view: [view.x, view.y, view.z] });
    if (!dirty) return;
    dirty = false;
    plot();
    words();
    for (const l of labs) {
      const [X, Y] = toScreen(l.x, l.y);
      l.o.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
      l.o.style.opacity = X < 44 || X > W - 44 ? 0 : 1;
    }
    if (spot) {
      const [X, Y] = toScreen(...spot),
        i = index(...spot),
        d = depthAt(h, r, i, hour),
        o = $('.drop');
      o.classList.add('on');
      o.style.left = clamp(X, 90, W - 90) + 'px';
      o.style.top = Math.max(70, Y) + 'px';
      let first = -1;
      for (let k = 0; k <= HOURS && first < 0; k += 0.5) if (depthAt(h, r, i, k) > 0.02) first = k;
      o.textContent =
        d > 0.02 ? `${(d * 4).toFixed(1)} m of water` : first < 0 ? 'Stays dry' : hour < first ? `Water from ${when(first).join(' ')}` : 'Dry again';
    }
  });
  return st;
}
