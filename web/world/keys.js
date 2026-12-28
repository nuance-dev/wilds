// The answers on a stone that asks: keys cut out of its own foot, with the light of the stone in the joints around them.
// The stone comes a little further out of the ground to show them.
import * as THREE from 'three';
import { SANS, wrap } from './shots.js';

const W = 1.54, // as wide as the picture above
  TOP = 0.405,
  GAP = 0.036,
  ROOM = 0.68,
  PX = 1000; // canvas pixels to a unit of stone
const HEAD = { x: -W / 2, y: TOP - ROOM, w: W, h: ROOM };

export const KEYS_U = /* glsl */ `
uniform sampler2D tKeys; uniform vec4 uKey[4],uHit[4]; uniform vec4 uOut;
float box(vec2 p,vec2 h,float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }`;
// Both parts run inside the stone's shader. cut: shape and colour, before the light. light: what glows, after it.
export const KEYS = {
  cut: /* glsl */ `float joint=0.,key=0.,ink=0.,push=0.,over=0.,first=0.,plate=0.; if(int(vP.x+.5)==3&&uOut.x>.0&&front>.2){ vec2 wob=(vec2(r2.x,r2.y)-.5)*.010; float D=9.; int at=0;
    for(int i=0;i<4;i++){ if(uKey[i].z<=0.) continue; float d=box(l.xy+wob-uKey[i].xy,uKey[i].zw,.045); if(d<D){ D=d; at=i; } }
    key=smoothstep(.003,-.003,D)*uOut.x; push=uHit[at].x; over=uHit[at].y; first=uHit[at].z; joint=smoothstep(.0,.004,D)*smoothstep(.024,.010,D)*uOut.x;
    vec2 e1=vec2(.004,0.); vec2 g=vec2(box(l.xy+wob+e1-uKey[at].xy,uKey[at].zw,.045)-box(l.xy+wob-e1-uKey[at].xy,uKey[at].zw,.045),box(l.xy+wob+e1.yx-uKey[at].xy,uKey[at].zw,.045)-box(l.xy+wob-e1.yx-uKey[at].xy,uKey[at].zw,.045))/.008;
    vec2 k=(l.xy-vec2(${HEAD.x},${HEAD.y}))/vec2(${HEAD.w},${HEAD.h}); if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){ vec3 T=texture(tKeys,k).rgb; ink=T.r*uOut.x; plate=T.b*uOut.x*(1.-key); vec2 q=vec2(1.5/${(W * PX).toFixed(1)},1.5/${(ROOM * PX).toFixed(1)});
      vec2 b=vec2(texture(tKeys,k+vec2(q.x,0.)).g-texture(tKeys,k-vec2(q.x,0.)).g,texture(tKeys,k+vec2(0.,q.y)).g-texture(tKeys,k-vec2(0.,q.y)).g); float ca=cos(0.); vec2 slope=g*smoothstep(-.030,-.002,D)*key*(1.-.65*push)*.95+b*1.3*uOut.x;
      vec3 X=normalize(cross(vec3(0.,1.,0.),N)),Y=cross(N,X); N=normalize(N+X*slope.x+Y*slope.y*ca); }
    vec3 pale=mix(vec3(.50,.435,.33),vec3(.62,.55,.43),n1.r)*(.70+.55*r.z); pale=mix(pale,vec3(.20,.022,.008)*(.5+r.z),clamp(max(first*heat,push*heat),0.,1.)); base=mix(base,pale,key*.92); base*=1.-joint*.93; base*=1.-.35*push*key; base*=1.-ink*.88; }`,
  light: /* glsl */ `if(key+joint+ink+plate>.0){ float hot=heat,on=clamp(max(first*hot,push),0.,1.); vec3 E=mix(vec3(1.0,.62,.22),vec3(2.6,.34,.045),hot); float sun=smoothstep(.55,1.3,dot(c,vec3(.3,.5,.2))/(1.-ink*.88)); c*=1.-.6*sun*key*on; c=mix(c,vec3(.034,.018,.013)+min(c,1.)*.07,plate*.94); c=mix(c,c*.16,joint); c+=E*joint*(.50+.75*over+.9*push);
      c+=mix(vec3(1.0,.52,.16),vec3(1.30,.105,.012),hot)*key*on*(.30+.75*r.z*r.z)*(1.-ink)+E*.05*over*key; c=mix(c,mix(c*.55,vec3(1.75,1.36,.95),max(on,plate)),ink); }`,
};

// Words that say nothing without what was asked. Any other answer speaks for itself.
const BARE = /^(yes|no|ok(ay)?|sure|allow|refuse|deny|approve|reject|accept|continue|cancel|stop|go|go ahead|do it|don.t|not now|later|skip|leave it|keep|both|neither|none|either|other|[a-z\d]{1,2})[.!?]?$/i;
export const bare = (options) => options.every((s) => BARE.test(s.trim()));

export class Keys {
  constructor(u) {
    const c = document.createElement('canvas');
    c.width = Math.round(W * PX);
    c.height = Math.round(ROOM * PX);
    this.g = c.getContext('2d', { alpha: false });
    this.map = new THREE.CanvasTexture(c);
    Object.assign(this.map, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    this.rect = Array.from({ length: 4 }, () => new THREE.Vector4());
    this.hit = Array.from({ length: 4 }, () => new THREE.Vector4());
    this.out = new THREE.Vector4();
    Object.assign(u, { tKeys: { value: this.map }, uKey: { value: this.rect }, uHit: { value: this.hit }, uOut: { value: this.out } });
    this.n = 0;
    this.want = null;
    this.on = null;
    this.up = 0;
    this.over = this.down = -1;
  }
  /** what a stone offers: { options, ask, detail } or nothing. scale: how much larger the letters must be to be read on this screen */
  offer(s, what, scale = 1) {
    const sig = what ? JSON.stringify([what, scale]) : '';
    let face = '';
    if (s === this.want?.s && sig === this.want.sig) return;
    if (!what && !this.want) return;
    // more than the foot can hold: the question takes the place of the picture, whole
    if (what && [what.ask, what.detail].some((t, i) => t && this.long(t, scale, i))) {
      face = [what.ask, what.detail].filter(Boolean).join('\n');
      what = { ...what, ask: '', detail: '' };
    }
    for (const [q, t] of [[this.want?.s, ''], [s, face]]) if (q && (q.asks || '') !== t) Object.assign(q, { asks: t, dirty: true });
    this.want = what ? { s, what, sig, scale } : null;
    this.over = this.down = -1;
  }
  lift(s) {
    return s === this.on?.s ? this.up * s.size : 0;
  }
  long(t, scale, small) {
    const f = (small ? 0.066 : 0.088) * Math.min(scale, 1.25) * 0.78;
    this.g.font = `${small ? 500 : 640} ${f * PX}px ${SANS}`;
    return wrap(this.g, t, W * 0.97 * PX, 9).length > 3;
  }
  // where everything goes, largest letters first
  lay({ options, ask, detail }, scale) {
    const g = this.g,
      font = (f, w = 640) => (g.font = `${w} ${f * PX}px ${SANS}`),
      n = Math.min(4, options.length);
    let y = TOP;
    const text = [];
    const line = (s, f, max, w) => {
      // a question is never cut: smaller letters first, then one more line, and only then a sign that it goes on
      const all = (z) => (font(z, w), wrap(g, s, W * 0.97 * PX, 99)),
        big = f;
      while (all(f).length > max && f > big * 0.78) f *= 0.94;
      let L = all(f);
      if (L.length > max + 1) {
        L = L.slice(0, max + 1);
        while (g.measureText(L[max] + '…').width > W * 0.97 * PX) L[max] = L[max].slice(0, -1);
        L[max] = L[max].trimEnd() + '…';
      }
      for (const t of L) {
        text.push({ t, f, w, x: -W / 2 + 0.03, y: y - f * 0.68, left: true });
        y -= f * 1.22;
      }
    };
    if (ask) line(ask, 0.088 * Math.min(scale, 1.25), 2, 640);
    if (detail) line(detail, 0.066 * Math.min(scale, 1.25), 2, 500);
    if (text.length) y -= 0.035;
    const left = ROOM - (TOP - y),
      tries = n === 1 ? [1] : n === 4 ? [4, 2, 1] : [n, 1];
    let best = null;
    for (const cols of tries)
      for (let f = 0.115 * scale; f > 0.056; f *= 0.93) {
        font(f);
        const rows = Math.ceil(n / cols),
          wide = options.slice(0, n).map((s) => Math.max(...wrap(g, s, 9e9, 1).map((t) => g.measureText(t).width / PX)) + 0.17);
        const share = (r) => wide.slice(r * cols, (r + 1) * cols);
        let fits = true,
          deep = 1;
        for (let r = 0; r < rows; r++) if (share(r).reduce((a, b) => a + b, 0) + GAP * (share(r).length - 1) > W) fits = false;
        if (!fits && cols === 1) {
          deep = 2;
          fits = options.slice(0, n).every((s) => wrap(g, s, (W - 0.16) * PX, 9).length <= 2);
        }
        const h = Math.max(0.19, f * 1.95) + (deep - 1) * f * 1.1;
        if (!fits || rows * h + (rows - 1) * GAP > left) continue;
        if (!best || f > best.f * 1.12) best = { cols, f, h, rows, wide, deep };
        break;
      }
    best ||= { cols: 1, f: 0.056, h: (left - (n - 1) * GAP) / n, rows: n, wide: options.map(() => W), deep: 2 };
    const { cols, f, h, rows, wide, deep } = best;
    font(f);
    const keys = [];
    for (let r = 0; r < rows; r++) {
      const L = wide.slice(r * cols, Math.min(n, (r + 1) * cols)),
        spare = W - GAP * (L.length - 1) - L.reduce((a, b) => a + b, 0);
      let x = -W / 2;
      L.forEach((w, i) => {
        const q = Math.max(0.12, w + spare / L.length),
          id = r * cols + i;
        keys.push([x + q / 2, y - h / 2, q / 2, h / 2]);
        const T = wrap(g, options[id], (q - 0.12) * PX, deep);
        T.forEach((t, j) => text.push({ t, f, w: 640, x: x + q / 2, y: y - h / 2 - (j - (T.length - 1) / 2) * f * 1.1 }));
        x += q + GAP;
      });
      y -= h + GAP;
    }
    return { keys, text, low: y + GAP };
  }
  show({ s, what, sig, scale }) {
    const { g } = this,
      c = g.canvas,
      { keys, text, low } = this.lay(what, scale);
    this.on = { s, sig, keys, rise: Math.max(0.05, 0.17 - low) };
    this.n = keys.length;
    this.rect.forEach((v, i) => (keys[i] ? v.set(...keys[i]) : v.set(0, 0, 0, 0)));
    this.hit.forEach((v, i) => v.set(0, 0, i === 0 && keys.length > 1 ? 1 : 0, 0));
    const put = (style, blur) => {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.filter = blur ? `blur(${blur}px)` : 'none';
      g.fillStyle = style;
      g.textBaseline = 'middle';
      for (const { t, f, w, x, y, left } of text) {
        g.font = `${w} ${f * PX}px ${SANS}`;
        g.textAlign = left ? 'left' : 'center';
        g.fillText(t, (x + W / 2) * PX, (TOP - y + f * 0.04) * PX);
      }
      g.restore();
    };
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    // what is asked lies in a dark hollow, so that it reads on any stone, in sun and in shade
    const said = text.filter((t) => t.left);
    if (said.length) {
      const z = said.at(-1);
      g.fillStyle = '#00f';
      g.beginPath();
      g.roundRect(4, 4, c.width - 8, (TOP - z.y + z.f * 0.72) * PX - 4, 26);
      g.fill();
    }
    put('#f00', 0);
    put('#0f0', 3);
    this.map.needsUpdate = true;
  }
  step(dt, held, all) {
    const w = this.want?.s === held && held ? this.want : null,
      same = w && this.on?.sig === w.sig && this.on.s === w.s;
    const o = this.out,
      go = (v, t, r) => (all ? t : v + (t - v) * (1 - Math.exp(-dt * r)));
    if (w && !same && (o.x < 0.04 || all || this.on?.s !== w.s)) {
      if (this.on?.s !== w.s) this.up = o.x = 0;
      this.show(w);
    }
    const up = w && this.on?.sig === w.sig;
    this.up = go(this.up, up ? this.on.rise : 0, up ? 5 : 3.5);
    o.x = go(o.x, up ? 1 : 0, up ? (this.up > this.on.rise * 0.6 ? 6 : 0) : 7);
    o.y = this.up;
    if (!up && o.x < 0.01 && this.up < 0.004) this.on = null;
    if (!this.on) this.up = o.x = o.y = 0;
    this.hit.forEach((v, i) => {
      v.x = go(v.x, i === this.down ? 1 : 0, i === this.down ? 26 : 9);
      v.y = go(v.y, i === this.over ? 1 : 0, 12);
    });
  }
  dispose() {
    this.map.dispose();
  }
}
