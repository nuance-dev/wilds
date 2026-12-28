// What you say to them, burnt into the ground at their feet while you type it.
// Letters are as large on the glass however far away you are, and lie as flat as reading allows.
import * as THREE from 'three';
import { LIGHT } from './gl.js';
import { raw } from './terra.js';

const CSS = { w: 620, size: 31, line: 40, rows: 5, pad: 26 },
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  V3 = THREE.Vector3;

const VS = /* glsl */ `precision highp float; in vec2 position; uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uO,uX,uY,uCam; uniform float uNear; out vec2 v; out vec3 vW;
void main(){ v=position; vec3 p=uO+uX*position.x+uY*position.y; vW=p; vec4 c=projectionMatrix*viewMatrix*vec4(p,1.);
  // grass, props and feet never cover the words, a rock in front of them does
  vec3 d=uCam-p; float l=length(d); vec4 q=projectionMatrix*viewMatrix*vec4(p+d/l*min(uNear,l*.6),1.); c.z=q.z/q.w*c.w; gl_Position=c; }`;
const FS = /* glsl */ `precision highp float; precision highp sampler2D; in vec2 v; in vec3 vW; out vec4 o; uniform sampler2D tInk,tPic,tNoise; uniform vec4 uSay; uniform vec2 uAsp; ${LIGHT}
void main(){ vec2 g=v*uAsp; vec3 n=texture(tNoise,g*.9).rgb,n2=texture(tNoise,g*3.7+.3).rgb; float wet=uSay.w; vec2 rip=wet*(vec2(sin(g.y*21.+uTime*1.5+n.r*6.),sin(g.x*13.-uTime*1.2+n.g*6.))*vec2(.0010,.0040)+(texture(tNoise,g*1.3+uTime*.03).rg-.5)*vec2(.0022,.0065)); vec4 t=texture(tInk,v+(n2.rg-.5)*.0014+rip);
  float on=uSay.x,go=uSay.y; float ink=smoothstep(.30,.62,t.r+(n2.b-.5)*.16),burn=clamp(t.g*1.9,0.,1.);
  // sent: the heat runs through the words once, and leaves ash that the wind takes
  float run=go>0.?exp(-abs(v.x-go*1.5+.15+(n.r-.5)*.25)*9.):0.; float left=go>0.?smoothstep(-.05,.25,v.x+.42-go*1.05+(n.g-.5)*.4):1.;
  float a=max(burn*mix(.62,.34,wet),ink)*on*left; float flick=.86+.22*sin(uTime*1.7+n.b*14.)*n2.r;
  // each letter is struck as an ember and cools to pale light
  float k=clamp(t.b+run,0.,1.); vec3 hot=mix(vec3(2.5,2.2,1.72),vec3(9.,2.6,.35),k*k*(3.-2.*k)); hot=mix(hot,vec3(1.5,1.42,1.25),uSay.z); hot=mix(hot,hot*(.62+.75*n2.g),wet);
  vec3 c=mix(vec3(.018,.012,.009),vec3(.006,.075,.095),wet)*(1.-ink)+hot*flick*ink; vec4 pic=texture(tPic,v); c=mix(c,pic.rgb*pic.rgb*1.1,pic.a); a=max(a,pic.a*on*left); c+=vec3(1.9,.55,.10)*burn*(1.-ink)*(t.b*.6+run*.9);
  if(a<.004) discard; o=vec4(c*a,a); }`;

export class Ink {
  constructor(scene, noise) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.k = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
    const make = () => {
      const c = document.createElement('canvas');
      c.width = Math.round(CSS.w * this.k);
      c.height = Math.round((CSS.rows * CSS.line + 2 * CSS.pad) * this.k);
      return c;
    };
    const tex = (c) => Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, premultiplyAlpha: false });
    this.c = make();
    this.p = make();
    this.g = this.c.getContext('2d');
    this.pg = this.p.getContext('2d');
    this.tInk = tex(this.c);
    this.tPic = tex(this.p);
    this.h = this.c.height / this.k;
    this.u = { tInk: { value: this.tInk }, tPic: { value: this.tPic }, tNoise: { value: noise }, uO: { value: new V3() }, uX: { value: new V3() }, uY: { value: new V3() }, uNear: { value: 3 }, uSay: { value: new THREE.Vector4() }, uAsp: { value: new THREE.Vector2(CSS.w / this.h, 1) } };
    const m = (this.o = new THREE.Mesh(g, raw(VS, FS, this.u, { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })));
    m.frustumCulled = false;
    m.visible = false;
    m.userData = { lit: m.material, noShadow: 1, ord: 7.5 };
    scene.add(m);
    this.at = new V3();
    this.show = this.on = 0;
    this.go = -1;
    this.text = '';
    this.born = [];
    this.pics = [];
    this.time = 0;
  }
  /** where the words begin: under this place, in the middle */
  open(at) {
    this.wet = at.wet ?? this.wet ?? 0;
    this.at.copy(at);
    this.on = 1;
    this.go = -1;
    this.pale = 0;
    this.text = '';
    this.born = [];
    this.pics = [];
    this.dirty = true;
  }
  /** text you typed, or what they said (pale). caret: where the next letter goes, -1 for none */
  write(text, { caret = -1, name = '', pale = false, pics = this.pics } = {}) {
    const old = this.text,
      born = [];
    let i = 0;
    while (i < text.length && text[i] === old[i]) born[i] = this.born[i++];
    let e = 0;
    while (e < text.length - i && e < old.length - i && text[text.length - 1 - e] === old[old.length - 1 - e]) e++;
    for (let k = i; k < text.length; k++) born[k] = k >= text.length - e ? this.born[old.length - (text.length - k)] : this.time;
    Object.assign(this, { text, born, caret, name, pics, pale: pale ? 1 : 0, dirty: true });
  }
  send() {
    this.go = 0;
    this.caret = -1;
    this.dirty = true;
  }
  /** how far down the glass the last line is */
  foot() {
    return this.low ?? 0;
  }
  close() {
    this.on = 0;
  }
  lines(width) {
    // words wrap where they must; the last rows are the ones you see
    const g = this.g,
      out = [];
    let from = 0,
      x = 0,
      cut = -1;
    const w = (i) => (this.text[i] === '\n' ? 0 : g.measureText(this.text[i]).width);
    for (let i = 0; i < this.text.length; i++) {
      if (this.text[i] === '\n') {
        out.push([from, i]);
        from = i + 1;
        x = 0;
        cut = -1;
        continue;
      }
      if (this.text[i] === ' ') cut = i + 1;
      x += w(i);
      if (x > width && this.text[i] !== ' ') {
        const at = cut > from ? cut : i;
        if (at === from) continue;
        out.push([from, at]);
        from = at;
        x = 0;
        for (let k = at; k <= i; k++) x += w(k);
        cut = -1;
      }
    }
    out.push([from, this.text.length]);
    return out;
  }
  draw() {
    const g = this.g,
      k = this.k,
      W = Math.min(CSS.w, this.wide ?? CSS.w),
      empty = !this.text && this.name,
      size = this.size ?? CSS.size;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000';
    g.fillRect(0, 0, CSS.w, this.h);
    g.font = `640 ${size}px Host, "Host Grotesk", system-ui, sans-serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.globalCompositeOperation = 'lighter';
    const L = this.lines(W - 2 * CSS.pad),
      picsH = this.pics.length ? 76 : 0,
      room = Math.max(1, Math.floor((this.h - 2 * CSS.pad - picsH) / CSS.line)),
      V = L.slice(-room);
    this.rows = V.length + picsH / CSS.line;
    let y = CSS.pad + CSS.line / 2 + picsH,
      warm = false;
    const spots = [];
    this.box = null;
    const put = (s, x, yy, heat) => spots.push([s, x, yy, heat]);
    for (const [a, b] of V) {
      const s = this.text.slice(a, b).trimEnd(),
        w = g.measureText(s).width;
      let x = (CSS.w - w) / 2;
      const x0 = x;
      // letters keep their joins (Arabic, Hindi, emoji) when the line is no longer changing
      const fresh = this.born.slice(a, b).some((t) => this.time - t < 0.9);
      if (fresh && /^[\u0000-\u024f\u0370-\u052f\u2010-\u2027]*$/.test(s)) {
        for (let i = a; i < a + s.length; i++) {
          const h = clamp(1 - (this.time - this.born[i]) / 0.9);
          put(this.text[i], x0 + g.measureText(this.text.slice(a, i)).width, y, h);
        }
      } else if (s) put(s, x, y, fresh ? 0.5 : 0);
      warm ||= fresh;
      if (this.caret >= a && this.caret <= b && (this.caret < b || b === this.text.length || this.text[b] === '\n')) this.box = [x0 + g.measureText(this.text.slice(a, this.caret)).width, y];
      y += CSS.line;
    }
    if (empty) {
      const w = g.measureText(this.name).width;
      this.box = [CSS.w / 2 - w / 2 - 7, CSS.pad + CSS.line / 2 + picsH];
      g.globalAlpha = 0.5;
      put(this.name, CSS.w / 2 - w / 2, this.box[1], 0);
    }
    // green: what the heat has blackened round the letters
    g.filter = 'blur(5px)';
    for (const [s, x, yy] of spots) {
      g.fillStyle = g.strokeStyle = '#0f0';
      g.lineWidth = 9;
      g.lineJoin = 'round';
      g.strokeText(s, x, yy);
    }
    g.filter = 'none';
    for (const [s, x, yy, heat] of spots) {
      g.fillStyle = `rgb(255,0,${Math.round(255 * heat)})`;
      g.fillText(s, x, yy);
    }
    g.globalAlpha = 1;
    if (this.box && this.caret >= 0) {
      const [x, yy] = this.box;
      g.fillStyle = '#0f0';
      g.filter = 'blur(4px)';
      g.fillRect(x - 4, yy - size * 0.55, 11, size * 1.1);
      g.filter = 'none';
      if (this.blink) {
        g.fillStyle = '#f0c';
        g.fillRect(x, yy - size * 0.46, 3, size * 0.92);
      }
    }
    this.tInk.needsUpdate = true;
    const p = this.pg;
    if (picsH || this.hadPics) {
      p.setTransform(k, 0, 0, k, 0, 0);
      p.clearRect(0, 0, CSS.w, this.h);
      const D = this.pics.map((q) => Math.min(112, q.img ? (64 * q.img.width) / q.img.height : 64));
      let x = (CSS.w - D.reduce((s, w) => s + w + 8, -8)) / 2;
      this.pics.forEach((q, i) => {
        p.save();
        p.beginPath();
        p.roundRect(x, CSS.pad, D[i], 64, 7);
        p.clip();
        if (q.img) p.drawImage(q.img, x, CSS.pad, D[i], 64);
        else {
          p.fillStyle = '#c9bda4';
          p.fillRect(x, CSS.pad, D[i], 64);
          p.fillStyle = '#2a231b';
          p.font = '650 17px Host, system-ui, sans-serif';
          p.textAlign = 'center';
          p.textBaseline = 'middle';
          p.fillText(q.ext, x + D[i] / 2, CSS.pad + 33, D[i] - 8);
        }
        p.restore();
        x += D[i] + 8;
      });
      this.tPic.needsUpdate = true;
      this.hadPics = !!picsH;
    }
    this.dirty = warm;
  }
  /** eye and view: where you look from. px: how much world one CSS pixel covers one metre away */
  step(dt, { eye, yaw, pitch, px, W, H, cam, bottom = H }) {
    this.time += dt;
    this.show += (this.on - this.show) * (1 - Math.exp(-dt * 9));
    if (this.go >= 0) this.go += dt * 0.95;
    const o = this.o,
      on = this.show > 0.01 && !(this.go > 1.6);
    o.visible = on;
    if (!on) return;
    const wide = Math.min(CSS.w, W - 12),
      size = W < 560 ? 26 : CSS.size,
      blink = this.time % 1.1 < 0.62;
    if (wide !== this.wide || size !== this.size || blink !== this.blink) {
      Object.assign(this, { wide, size, blink });
      this.dirty = true;
    }
    if (this.dirty) this.draw();
    const d = eye.distanceTo(this.at),
      m = px * d,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    // flat on the ground when seen from above, propped up like a tablet when seen from the side
    const lie = clamp(0.72 - pitch, 0, 0.5),
      up = Math.sin(lie),
      back = Math.cos(lie),
      stretch = 0.84 / Math.max(0.5, Math.sin(Math.min(Math.PI / 2, pitch + lie)));
    const X = this.u.uX.value.set(c, 0, -s).multiplyScalar(CSS.w * m),
      Y = this.u.uY.value.set(-s * back, up, -c * back).multiplyScalar(this.h * m * stretch),
      O = this.u.uO.value.copy(this.at).addScaledVector(X, -0.5).addScaledVector(Y, -1);
    // never beyond the edge of the glass
    const q = (this.q ||= new V3()),
      see = (u, v) => q.copy(O).addScaledVector(X, u).addScaledVector(Y, v).project(cam),
      half = wide / CSS.w / 2;
    const l = ((see(0.5 - half, 0.7).x + 1) / 2) * W,
      r = ((see(0.5 + half, 0.7).x + 1) / 2) * W,
      dx = l < 6 ? 6 - l : r > W - 6 ? W - 6 - r : 0,
      foot = 1 - (this.rows * CSS.line + CSS.pad * 1.3) / this.h,
      y0 = ((1 - see(0.5, foot).y) / 2) * H,
      dy = y0 > bottom - 10 ? y0 - bottom + 10 : 0;
    O.addScaledVector(X, dx / CSS.w).addScaledVector(Y, dy / this.h);
    this.low = ((1 - see(0.5, foot).y) / 2) * H;
    this.u.uNear.value = Math.max(1.6, d * 0.12);
    this.u.uSay.value.set(this.show, Math.max(0, this.go), this.pale, this.wet || 0);
  }
}
