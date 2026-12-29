// The first thing anyone sees: Wilds' own sea, before a single island is loaded. It runs in a worker, so it keeps moving
// while the page builds the world, and it is the same water, sky and lens as the world's (world/sky.js), so nobody sees it hand over.
import { SUN, SUNCOL, AIR, EXPOSURE, DIM, EDGE, tanAt, wide, air, SKY, CLOUD, HAZE, HEAVEN, SLOPE, WAVES, GATHER, DEEPS, AGX } from './world/sky.js';

const VS = `#version 300 es
void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; uniform vec3 uCam,uSunDir,uSunCol,uAir[3]; uniform vec4 uHaze; uniform vec2 uRes,uLens,uShift; uniform mat3 uEye; uniform float uTime,uStir; uniform vec2 uMid; uniform sampler2D tNoise; out vec4 o;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08; }
${SKY}${CLOUD}
${GATHER}
${HAZE}${HEAVEN}${SLOPE}${WAVES}
${DEEPS}
// something is about to come up: rings go out over the water from there
vec2 stir(vec2 p){ if(uStir<=0.) return vec2(0); vec2 d=p-uMid; float r=length(d),k=exp(-r*r/1400.)*smoothstep(0.,6.,r); return d/max(r,.01)*cos(r*.62-uTime*2.6)*k*uStir*.16; }
// seen from above a slope shows little, so the crests catch some light
float crest(vec2 p){ if(uStir<=0.) return 0.; float r=length(p-uMid); return pow(.5+.5*sin(r*.62-uTime*2.6),3.)*exp(-r*r/1400.)*uStir; }
vec3 see(vec3 d){ if(d.y>-.0004) return heaven(d); vec3 w=uCam-d*(uCam.y/d.y),V=-d; float dist=length(uCam-w); if(max(abs(w.x),abs(w.z))>${EDGE[0]}.||dist*dot(d,-uEye[2])>${EDGE[1]}.) return heaven(d);
  vec2 s=wslope(w.xz,uTime,smoothstep(120.,20.,dist)); s*=smoothstep(170.,50.,dist)*.75+.25; float gust=gusts(w.xz); s+=swell(w.xz,dist,gust)+stir(w.xz); float sh=cloud(w.xz);
  vec3 N=normalize(vec3(-s.x,1.,-s.y)); float nv=clamp(dot(N,V),.02,1.); float F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y);
  vec3 deep=haze(gather(DEEP*1.25,w.xz),w-vec3(0,2.62,0)); vec3 c=sheen(w,V,N,skyCol(R)*.92,F,sh,gust,dist),h0=haze(vec3(0),w); float ff=1.-(haze(vec3(1),w)-h0).g,a=F+(1.-F)*ff; return c*(1.-ff)+h0+deep*(1.-a)+vec3(.05,.10,.10)*crest(w.xz)*V.y; }
${AGX}
void main(){ vec2 v=gl_FragCoord.xy/uRes,q=v-.5; vec3 c=see(normalize(uEye*vec3((v*2.-1.)*uLens+uShift,-1.))); c*=1.-dot(q,q)*${DIM.toFixed(3)}; c*=${EXPOSURE.toFixed(3)}; vec3 a=agx(c); float n=fract(sin(dot(gl_FragCoord.xy+mod(floor(uTime*60.),97.),vec2(12.9898,78.233)))*43758.5453)-.5; a+=n*.016*(1.-a*.6); o=vec4(a,1.); }`;

const SOON = 0.7, // a wait shorter than this shows nothing but the sea
  LATE = 1.2; // and after this one something stirs in it
const PATH = ['x', 'y', 'z', 'd', 'pitch', 'sx', 'sy', 'home'];

/** Draws on canvas until stop(). view: { x, y, z, d, pitch, sx, sy, home } as in world/eye.js. born: when the clock of the page began */
export async function sea(canvas, { w, h, dpr, view, born, still }) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!g) return null;
  const picture = fetch(new URL('./world/noise.webp', import.meta.url))
    .then((r) => r.blob())
    .then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  const p = g.createProgram();
  for (const [kind, text] of [
    [g.VERTEX_SHADER, VS],
    [g.FRAGMENT_SHADER, FS],
  ]) {
    const s = g.createShader(kind);
    g.shaderSource(s, text);
    g.compileShader(s);
    g.attachShader(p, s);
  }
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) return null;
  g.useProgram(p);
  g.bindVertexArray(g.createVertexArray());
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, false);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, await picture);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  const at = (n) => g.getUniformLocation(p, n),
    U = Object.fromEntries(['uCam', 'uHaze', 'uRes', 'uLens', 'uEye', 'uTime', 'uShift', 'uLight', 'uLand', 'uStir', 'uMid'].map((n) => [n, at(n)])),
    l = Math.hypot(...SUN);
  g.uniform3f(at('uSunDir'), ...SUN.map((x) => x / l));
  g.uniform3f(at('uSunCol'), ...SUNCOL);
  g.uniform3fv(at('uAir'), AIR.flat());

  // where the light gathers: a patch for every project that has been found, and in its own place as soon as the world knows it
  g.uniform1i(at('tNoise'), 0);
  g.uniform1i(at('tLight'), 1);
  g.activeTexture(g.TEXTURE1);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  for (const [k, v] of [
    [g.TEXTURE_MIN_FILTER, g.LINEAR],
    [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
    [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  ])
    g.texParameteri(g.TEXTURE_2D, k, v);
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  let goal = null,
    mask = null,
    side = 0,
    box = null,
    n = 1;
  const patches = () => {
    const a = new Uint8Array(side * side),
      [x, z, w1, d1] = box;
    for (let j = 0; j < side; j++)
      for (let i = 0; i < side; i++) {
        let v = 0;
        for (let k = 0; k < n; k++) {
          const r = 13 * Math.sqrt(k),
            px = x + ((i + 0.5) / side) * w1 - view.x - r * 1.5 * Math.cos(k * 2.4),
            pz = z + ((j + 0.5) / side) * d1 - view.z - r * Math.sin(k * 2.4);
          v = Math.max(v, Math.exp(-(px * px + pz * pz) / (k ? 170 : 260)));
        }
        a[j * side + i] = 255 * v;
      }
    return a;
  };
  const land = (to) => {
    ({ n: side, box } = to);
    goal = to.px;
    mask = patches();
    g.uniform4f(U.uLand, box[0], box[1], 1 / box[2], 1 / box[3]);
  };
  const paint = () => g.texImage2D(g.TEXTURE_2D, 0, g.R8, side, side, 0, g.RED, g.UNSIGNED_BYTE, mask);

  const clock = () => (Date.now() - born) / 1000,
    eye = { ...view };
  let live = true,
    want = view,
    last = clock(),
    since = clock(),
    light = 0,
    asked = 0;
  // a chip that is busy with something else gets a smaller sea to draw, and has more left for the world that is being made
  let fine = 1,
    slow = 0;
  const size = (a) => {
    ({ w, h, dpr } = a);
    canvas.width = Math.round(w * dpr * fine);
    canvas.height = Math.round(h * dpr * fine);
  };
  // On a slow chip it also waits: until it has done the last picture, and then three times as long as that took. Whatever makes the world stands in the
  // same queue, and a sea that is always in it doubles the wait
  let sent = null,
    begun = 0,
    next = 0;
  const ease = () => {
    const now = performance.now();
    if (sent) {
      if (g.clientWaitSync(sent, 0, 0) === g.TIMEOUT_EXPIRED) return !slow && now - begun < 34; // two frames: a quick chip never misses one
      g.deleteSync(sent);
      sent = null;
      const took = now - begun;
      slow = took < 34 ? 0 : slow + 1;
      next = slow ? now + Math.min(900, took * 3) : 0;
      if (slow > 2 && fine > 0.5) {
        slow = 1;
        fine *= 0.7;
        size({ w, h, dpr });
      }
    }
    return now >= next;
  };
  const draw = (t) => {
    const gap = Math.max(0, t - last),
      dt = Math.min(0.05, gap),
      k = still ? 1 : 1 - Math.exp(-dt * 2.6);
    last = t;
    if (goal) {
      let left = 0;
      for (let i = 0; i < mask.length; i++) {
        const d = goal[i] - mask[i];
        left += d !== 0;
        mask[i] += Math.sign(d) * Math.min(Math.abs(d), Math.ceil(dt * 300));
      }
      paint();
      if (!left) goal = null;
    }
    if (t - since > SOON) light += (asked - light) * (1 - Math.exp(-Math.min(gap, 1) * 1.5)); // by the clock: few frames are no reason to say less
    g.uniform1f(U.uLight, light);
    g.uniform1f(U.uStir, asked && t - since > LATE ? Math.min(1, (t - since - LATE) / 0.8) : 0);
    g.uniform2f(U.uMid, view.x, view.z);
    for (const q of PATH) eye[q] += ((want[q] || 0) - eye[q]) * k;
    const c = Math.cos(eye.pitch),
      s = Math.sin(eye.pitch),
      far = wide(eye.d, eye.home),
      T = tanAt(far);
    g.viewport(0, 0, canvas.width, canvas.height);
    g.uniform3f(U.uCam, eye.x, eye.y + s * eye.d, eye.z + c * eye.d);
    g.uniform4f(U.uHaze, ...air((eye.d * T) / tanAt()), far, 1 / eye.d);
    g.uniform2f(U.uRes, canvas.width, canvas.height);
    g.uniform2f(U.uLens, (T * w) / h, T);
    g.uniform2f(U.uShift, (2 * eye.sx * T * w) / h, -2 * eye.sy * T);
    g.uniformMatrix3fv(U.uEye, false, [1, 0, 0, 0, c, -s, 0, s, c]);
    g.uniform1f(U.uTime, t);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  const tick = () => {
    if (!live) return;
    const t = clock();
    if (ease()) {
      draw(t);
      if (!sent) {
        begun = performance.now();
        sent = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
        g.flush();
      }
    }
    if (!still) requestAnimationFrame(tick);
  };
  land({ px: null, n: 96, box: [view.x - 130, view.z - 110, 260, 220] });
  paint();
  size({ w, h, dpr });
  tick();
  return {
    size(a) {
      size(a);
      if (still) draw(last);
    },
    to(v) {
      want = v;
      if (still) draw(last);
    },
    land,
    // how much of the loading is done, 0 to 1
    light(p) {
      asked = Math.max(asked, p);
    },
    // so many projects so far
    found(k) {
      k = Math.max(n, Math.min(40, k));
      if (k === n) return;
      n = k;
      goal = patches();
    },
    get lit() {
      return light;
    },
    draw,
    rest() {
      live = false;
    },
    stop() {
      live = false;
      g.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

// inside the worker
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let s = null;
  const early = [];
  self.onmessage = async ({ data: [what, a] }) => {
    if (what === 'lit') return postMessage(s?.lit || 0);
    if (what !== 'sea') return void (s ? s[what](a) : early.push([what, a]));
    s = await sea(a.canvas, a).catch(() => null);
    postMessage(s ? 'ready' : 'none');
    for (const [q, b] of early) s?.[q](b);
  };
}
