// What every finished piece shares: a shadow root to live in, a clock, fonts, small WebGL shaders and a sound desk.
const FONTS = {
  Alegreya: ['alegreya', '400'],
  'Alegreya ': ['alegreya-bold', '700'],
  Antonio: ['antonio', '100 700'],
  Archivo: ['archivo', '100 900'],
  Bricolage: ['bricolage', '200 800'],
  Dela: ['dela', '400'],
  Funnel: ['funnel', '300 800'],
  Gabarito: ['gabarito', '400 900'],
  Instrument: ['instrument', '400 700'],
  Jost: ['jost', '100 900'],
  Newsreader: ['newsreader', '200 800'],
  'Newsreader i': ['newsreader-italic', '200 800', 'italic'],
  Overpass: ['overpass', '100 900'],
  Rethink: ['rethink', '400 800'],
  Schibsted: ['schibsted', '400 900'],
  Syne: ['syne', '400 800'],
  Urbanist: ['urbanist', '100 900'],
};
const loading = new Map();

// Families are named 'W Jost' and so on, so they never touch the page's own fonts.
export function fonts(...names) {
  return Promise.all(
    names.map((n) => {
      if (!loading.has(n)) {
        const [file, weight, style = 'normal'] = FONTS[n];
        const face = new FontFace('W ' + n.replace(/ .*/, ''), `url(${new URL(`fonts/${file}.woff2`, import.meta.url)})`, { weight, style });
        document.fonts.add(face);
        loading.set(
          n,
          face.load().catch(() => null),
        );
      }
      return loading.get(n);
    }),
  );
}

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = (k) => ((k = clamp(k)), k * k * (3 - 2 * k));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function rng(seed) {
  let s = (seed * 4294967296) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE = `:host{all:initial;display:block;position:relative;width:100%;height:100%;overflow:hidden;contain:strict;container:app/size}
*,*:before,*:after{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
button,input{font:inherit;color:inherit;background:none;border:0;padding:0;letter-spacing:inherit}button{cursor:pointer;
  touch-action:manipulation}
.app{position:absolute;inset:0;overflow:hidden;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}
canvas{display:block}:focus{outline:none}:focus-visible{outline:2px solid currentColor;outline-offset:3px}`;

// A place to live inside `el`. Everything made through it is undone by close().
export function stage(el, css, html) {
  const host = document.createElement('div'),
    root = host.attachShadow({ mode: 'open' }),
    undo = [];
  root.innerHTML = `<style>${BASE}${css}</style><div class="app" tabindex="-1">${html}</div>`;
  el.append(host);
  const app = root.querySelector('.app');
  const st = {
    root,
    app,
    host,
    open: true,
    awake: Promise.resolve(),
    asleep: false,
    // nothing is drawn until what the chip needs for it is there. The page goes on meanwhile
    sleep(get) {
      if (window.__still) return;
      st.asleep = true;
      st.awake = get()
        .catch((e) => st.open && console.error(e))
        .then(() => (st.asleep = false));
    },
    $: (s) => root.querySelector(s),
    $$: (s) => [...root.querySelectorAll(s)],
    undo: (f) => undo.push(f),
    on(target, type, fn, opt) {
      for (const k of type.split(' ')) {
        target.addEventListener(k, fn, opt);
        undo.push(() => target.removeEventListener(k, fn, opt));
      }
    },
    // fn(dt, time) before each frame the piece can be seen in
    loop(fn) {
      let last = performance.now(),
        t = 0,
        id;
      const tick = (now) => {
        id = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!document.hidden && !st.asleep) fn(dt, (t += dt));
      };
      id = requestAnimationFrame(tick);
      undo.push(() => cancelAnimationFrame(id));
    },
    // fn(width, height, dpr) now and whenever the box changes
    size(box, fn, most = 2) {
      const call = () => box.clientWidth && fn(box.clientWidth, box.clientHeight, Math.min(devicePixelRatio || 1, most));
      const ro = new ResizeObserver(call);
      ro.observe(box);
      undo.push(() => ro.disconnect());
      call();
    },
    // one finger or the mouse: start(e) may return false to let it go, move(e, dx, dy), end(e)
    drag(target, { start, move, end }) {
      let from = null;
      st.on(target, 'pointerdown', (e) => {
        if (e.button || start?.(e) === false) return;
        from = { x: e.clientX, y: e.clientY, id: e.pointerId };
        try {
          target.setPointerCapture(e.pointerId);
        } catch {}
      });
      st.on(target, 'pointermove', (e) => from && e.pointerId === from.id && move?.(e, e.clientX - from.x, e.clientY - from.y));
      st.on(target, 'pointerup pointercancel', (e) => {
        if (!from || e.pointerId !== from.id) return;
        from = null;
        end?.(e);
      });
    },
    close() {
      if (!st.open) return;
      st.open = false;
      for (const f of undo.splice(0).reverse()) f();
      host.remove();
    },
  };
  app.focus({ preventScroll: true });
  return st;
}

const VERT = '#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}';
const HEAD = `#version 300 es
precision highp float;precision highp int;in vec2 uv;out vec4 o;uniform vec2 R;uniform float t;uniform sampler2D N;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(N,(i+f+.5)/256.,0.).x;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;

// Resolves when the chip has done all that was asked of it so far.
export async function through(g) {
  const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
  g.flush();
  do await new Promise((r) => setTimeout(r, 16));
  while (g.clientWaitSync(f, 0, 0) === g.TIMEOUT_EXPIRED);
  g.deleteSync(f);
}

// A picture made by one fragment shader. draw({name: number | [2..4 numbers] | canvas}) paints it.
export function shader(canvas, frag) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  if (!g) return null;
  const make = (type, src) => {
    const s = g.createShader(type);
    g.shaderSource(s, src);
    g.compileShader(s);
    return s;
  };
  const build = (src) => {
    const p = g.createProgram();
    g.attachShader(p, make(g.VERTEX_SHADER, VERT));
    g.attachShader(p, make(g.FRAGMENT_SHADER, HEAD + src));
    g.bindAttribLocation(p, 0, 'p');
    g.linkProgram(p);
    return { p, at: {}, ok: false };
  };
  // asking whether it is done never makes the page wait, using it too early does
  const later = g.getExtension('KHR_parallel_shader_compile');
  const done = (q) => {
    if (q.ok) return true;
    if (later && !g.getProgramParameter(q.p, later.COMPLETION_STATUS_KHR)) return false;
    if (!g.getProgramParameter(q.p, g.LINK_STATUS) && !g.isContextLost()) console.error(g.getProgramInfoLog(q.p), ...g.getAttachedShaders(q.p).map((s) => g.getShaderInfoLog(s)));
    return (q.ok = true);
  };
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const r = rng(0.37),
    px = new Uint8Array(65536);
  for (let i = 0; i < 65536; i++) px[i] = r() * 256;
  const sheet = (unit, wrap) => {
    const x = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, x);
    for (const [k, v] of [
      [g.TEXTURE_MIN_FILTER, g.LINEAR],
      [g.TEXTURE_MAG_FILTER, g.LINEAR],
      [g.TEXTURE_WRAP_S, wrap],
      [g.TEXTURE_WRAP_T, wrap],
    ])
      g.texParameteri(g.TEXTURE_2D, k, v);
    return x;
  };
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  sheet(0, g.REPEAT);
  g.texImage2D(g.TEXTURE_2D, 0, g.R8, 256, 256, 0, g.RED, g.UNSIGNED_BYTE, px);
  const main = frag && build(frag),
    more = new Map(),
    pics = new Map();
  return {
    g,
    canvas,
    done,
    use(key, src) {
      if (!more.has(key)) more.set(key, build(src));
      return more.get(key);
    },
    // hand over a picture (canvas, or {data: Float32Array | Uint8Array, w, h, n}) under a name the shader knows
    picture(name, src) {
      if (!pics.has(name)) pics.set(name, { unit: pics.size + 1, x: sheet(pics.size + 1, g.CLAMP_TO_EDGE) });
      const { unit, x } = pics.get(name);
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, x);
      if (src.data) g.texImage2D(g.TEXTURE_2D, 0, src.n === 4 ? g.RGBA16F : g.R16F, src.w, src.h, 0, src.n === 4 ? g.RGBA : g.RED, g.FLOAT, src.data);
      else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
    },
    draw(u = {}, q = main) {
      const w = canvas.width,
        h = canvas.height;
      g.viewport(0, 0, w, h);
      g.useProgram(q.p);
      const all = { R: [w, h], ...u };
      for (const k in all) {
        const at = (q.at[k] ??= g.getUniformLocation(q.p, k)),
          v = all[k];
        if (at) typeof v === 'number' ? g.uniform1f(at, v) : g[`uniform${v.length}fv`](at, v);
      }
      g.uniform1i(g.getUniformLocation(q.p, 'N'), 0);
      for (const [k, v] of pics) g.uniform1i(g.getUniformLocation(q.p, k), v.unit);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
    // the shader, made without the page waiting for it and used once on a few points
    async ready() {
      while (!done(main)) await new Promise((r) => setTimeout(r, 40));
      g.viewport(0, 0, 8, 8);
      g.useProgram(main.p);
      g.drawArrays(g.TRIANGLES, 0, 3);
      await through(g);
    },
    dispose() {
      g.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.width = canvas.height = 1;
    },
  };
}

// Stills made by shaders share one hidden context, are at most `most` pixels wide, and are kept for `every` seconds.
let small = null;
const kept = new Map();
export function stillShader(ctx, w, h, t, key, frag, uniforms, { most = 720, every = 0.1, pictures } = {}) {
  keep(ctx, w, h, t, key, every, most, (cw, ch, put) => {
    small ||= shader(new OffscreenCanvas(8, 8));
    if (!small) return;
    const q = small.use(key, frag);
    if (!small.done(q)) return false;
    small.canvas.width = cw;
    small.canvas.height = ch;
    if (pictures) for (const k in pictures) small.picture(k, pictures[k]);
    small.draw(uniforms(cw, ch), q);
    put(small.canvas);
  });
}
// Resolves when such a still can be painted without the page waiting for its shader: linked, and used once on a few points.
export async function stillReady(key, frag) {
  small ||= shader(new OffscreenCanvas(8, 8));
  if (!small) return;
  const q = small.use(key, frag);
  while (!small.done(q)) await new Promise((r) => setTimeout(r, 40));
  small.canvas.width = small.canvas.height = 8;
  small.draw({}, q);
}
// lets the page go on between two pieces of heavy work
export const breath = () => window.__still || new Promise((r) => setTimeout(r, 34));
// Keeps the last picture of a slow still and paints it again until it is `every` seconds old or too small.
export function keep(ctx, w, h, t, key, every, most, make) {
  const k = Math.min(1, most / Math.max(w, h)),
    cw = Math.max(2, Math.round(w * k)),
    ch = Math.max(2, Math.round(h * k));
  key += Math.round((w / h) * 6); // one for each shape asked for
  let m = kept.get(key);
  if (!m) kept.set(key, (m = { c: document.createElement('canvas'), t: -1e9 }));
  if (Math.abs(t - m.t) >= every || m.c.width < cw || Math.abs(m.c.width / m.c.height - cw / ch) > 0.02) {
    m.t = t;
    const made = make(cw, ch, (src) => {
      m.c.width = cw;
      m.c.height = ch;
      m.c.getContext('2d').drawImage(src, 0, 0, cw, ch);
    });
    if (made === false) m.t = -1e9; // not yet: asked again next time
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(m.c, 0, 0, w, h);
}

// Text on a canvas: size, weight, family without the 'W '
export const type = (ctx, size, weight, family, style = '') => (ctx.font = `${style} ${weight} ${size}px "W ${family}", sans-serif`);

// Sound begins at the first tap. desk.on(true) starts it, desk.out is where to plug in.
export function sound(st) {
  let ac = null,
    out = null;
  const desk = {
    get ac() {
      return ac;
    },
    get out() {
      return out;
    },
    playing: false,
    on(yes) {
      desk.playing = yes;
      if (yes && !ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        ac = new A();
        out = ac.createGain();
        const c = ac.createDynamicsCompressor();
        out.connect(c).connect(ac.destination);
      }
      if (ac && yes) ac.resume();
      if (out) out.gain.setTargetAtTime(yes ? 0.8 : 0, ac.currentTime, 0.06);
      return ac;
    },
    noise(seconds = 2) {
      const b = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate),
        d = b.getChannelData(0),
        r = rng(0.7);
      for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
      return b;
    },
  };
  st.undo(() => ac?.close());
  return desk;
}
