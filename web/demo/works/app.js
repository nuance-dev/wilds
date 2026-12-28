// Crumb: tell it when you want to eat, and it tells you when to start. Four screens of a baking app.
import { stage, fonts, clamp, mix, ease, rng, type, calm } from './kit.js';

const TOMATO = '#ea4326',
  BUTTER = '#ffd75e',
  INK = '#2b1410',
  MILK = '#fffaf0',
  BERRY = '#24407c',
  MINT = '#a9dcc0';
// steps in minutes, last one first in time order: name, long, what to do, hands (needs you)
const BREADS = [
  {
    name: 'Country loaf',
    back: TOMATO,
    ink: MILK,
    crust: ['#f0b15e', '#c0702b', '#7c3a16'],
    cuts: 'leaf',
    shape: [1, 1],
    line: 'Sour, dark, keeps five days.',
    steps: [
      ['Mix', 20, 'Flour, water, starter. No kneading yet.', 1],
      ['Fold', 150, 'Pull one side up and over. Four times, half an hour apart.', 1],
      ['Rise', 240, 'Leave it in a warm corner.', 0],
      ['Shape', 15, 'Round, then into the basket.', 1],
      ['Rest', 60, 'A towel on top.', 0],
      ['Bake', 45, 'Very hot, lid on for the first half.', 1],
      ['Cool', 60, 'It is still baking inside. Wait.', 0],
    ],
  },
  {
    name: 'Olive ring',
    back: BERRY,
    ink: MILK,
    crust: ['#f3c374', '#cf8436', '#8a4a1c'],
    cuts: 'ring',
    shape: [1, 0.96],
    line: 'Soft, salty, gone by evening.',
    steps: [
      ['Mix', 25, 'Oil goes in last.', 1],
      ['Rise', 120, 'Until it doubles.', 0],
      ['Shape', 15, 'Push your thumbs through the middle.', 1],
      ['Rest', 40, 'Olives in, towel on.', 0],
      ['Bake', 30, 'Medium heat, no lid.', 1],
      ['Cool', 20, 'Eat it warm.', 0],
    ],
  },
  {
    name: 'Rye brick',
    back: BUTTER,
    ink: INK,
    crust: ['#b9743b', '#7d4420', '#46220f'],
    cuts: 'brick',
    shape: [1.12, 0.66],
    line: 'Dense, sweet, better tomorrow.',
    steps: [
      ['Soak', 480, 'Seeds and water, overnight.', 0],
      ['Mix', 15, 'It should look wrong. It is right.', 1],
      ['Rise', 180, 'In the tin.', 0],
      ['Bake', 70, 'Low and slow.', 1],
      ['Cool', 240, 'Do not cut it. Really.', 0],
    ],
  },
  {
    name: 'Milk buns',
    back: MINT,
    ink: INK,
    crust: ['#ffd68a', '#eda544', '#b8661f'],
    cuts: 'buns',
    shape: [1, 0.94],
    line: 'Nine of them. Nobody eats one.',
    steps: [
      ['Mix', 30, 'Warm milk, soft butter.', 1],
      ['Rise', 90, 'Covered.', 0],
      ['Shape', 20, 'Nine balls, touching.', 1],
      ['Rest', 45, 'Until they lean on each other.', 0],
      ['Bake', 25, 'Golden, not brown.', 1],
      ['Cool', 15, 'If you can.', 0],
    ],
  },
];

// a loaf seen from above, in the hand of one illustrator
function loaf(g, x, y, s, b, turn = 0, heat = 1) {
  const r = rng(b.name.length / 17),
    [lite, mid, dark] = b.crust,
    [sx, sy] = b.shape;
  g.save();
  g.translate(x, y);
  const blob = (px, py, w, h, seed, n = 40) => {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        k = 1 + 0.018 * Math.sin(a * 3 + seed) + 0.013 * Math.sin(a * 5 + seed * 2);
      g.lineTo(px + Math.cos(a) * w * k, py + Math.sin(a) * h * k);
    }
    g.closePath();
  };
  g.fillStyle = 'rgba(43,20,16,.26)';
  blob(s * 0.07, s * 0.13, s * sx, s * sy, 1);
  g.fill();
  g.rotate(turn);
  // light always comes from the upper left, whatever way the loaf is turned
  const lx = -Math.cos(turn) - Math.sin(turn),
    ly = Math.sin(turn) - Math.cos(turn);
  const skin = (px, py, w, h, seed) => {
    const q = g.createRadialGradient(px + lx * w * 0.3, py + ly * h * 0.3, w * 0.08, px, py, Math.max(w, h) * 1.05);
    q.addColorStop(0, lite);
    q.addColorStop(0.48, mid);
    q.addColorStop(1, dark);
    g.fillStyle = q;
    blob(px, py, w, h, seed);
    g.fill();
  };
  const dust = (n, w, h, a) => {
    g.fillStyle = MILK;
    for (let i = 0; i < n; i++) {
      const an = r() * 6.283,
        d = Math.sqrt(r());
      g.globalAlpha = a * r();
      g.beginPath();
      g.arc(Math.cos(an) * d * w, Math.sin(an) * d * h, s * (0.004 + 0.012 * r() * r()), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const slit = (x0, y0, x1, y1, bow, fat) => {
    const mx = (x0 + x1) / 2 - (y1 - y0) * bow,
      my = (y0 + y1) / 2 + (x1 - x0) * bow,
      k = fat / Math.hypot(x1 - x0, y1 - y0),
      ox = -(y1 - y0) * k,
      oy = (x1 - x0) * k;
    g.fillStyle = dark;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(mx + ox * 1.35, my + oy * 1.35, x1, y1);
    g.quadraticCurveTo(mx - ox * 1.35, my - oy * 1.35, x0, y0);
    g.fill();
    g.fillStyle = '#ffe2a6';
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(mx + ox, my + oy, x1, y1);
    g.quadraticCurveTo(mx - ox * 0.45, my - oy * 0.45, x0, y0);
    g.fill();
  };
  if (b.cuts === 'buns') {
    const w = s * 0.335;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        skin(i * w * 1.86, j * w * 1.84, w * 1.03, w * 1.0, i + j * 3);
        g.fillStyle = 'rgba(255,250,240,.55)';
        blob(i * w * 1.86 + lx * w * 0.36, j * w * 1.84 + ly * w * 0.36, w * 0.17, w * 0.1, 2, 16);
        g.fill();
      }
    dust(60, s * 0.9, s * 0.9, 0.7);
  } else if (b.cuts === 'ring') {
    skin(0, 0, s, s * 0.96, 2);
    g.fillStyle = b.back;
    blob(0, 0, s * 0.3, s * 0.28, 5);
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = s * 0.05;
    g.globalAlpha = 0.55;
    g.stroke();
    g.globalAlpha = 1;
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * 6.283 + r() * 0.25,
        d = s * (0.46 + 0.36 * r());
      g.fillStyle = i % 3 ? '#33402a' : '#5b2440';
      blob(Math.cos(a) * d, Math.sin(a) * d, s * 0.075, s * 0.058, i, 18);
      g.fill();
      g.fillStyle = 'rgba(255,250,240,.6)';
      g.beginPath();
      g.arc(Math.cos(a) * d + lx * s * 0.024, Math.sin(a) * d + ly * s * 0.02, s * 0.014, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 26; i++) {
      g.save();
      g.rotate(r() * 6.283);
      g.translate(s * (0.4 + 0.5 * r()), 0);
      g.rotate(r() * 3);
      g.fillStyle = '#54703c';
      g.fillRect(0, 0, s * 0.07, s * 0.011);
      g.restore();
    }
  } else if (b.cuts === 'brick') {
    const w = s * sx,
      h = s * sy,
      q = g.createLinearGradient(lx * w * 0.6, ly * h * 0.8, -lx * w * 0.6, -ly * h * 0.8);
    q.addColorStop(0, lite);
    q.addColorStop(0.5, mid);
    q.addColorStop(1, dark);
    g.fillStyle = q;
    g.beginPath();
    g.roundRect(-w, -h, w * 2, h * 2, s * 0.2);
    g.fill();
    for (let i = 0; i < 210; i++) {
      g.save();
      g.translate((r() * 2 - 1) * w * 0.92, (r() * 2 - 1) * h * 0.88);
      g.rotate(r() * 3.1);
      g.fillStyle = ['#f3dca6', '#d9b36a', '#3b1d0e', '#8fa05a'][Math.floor(r() * 4)];
      g.beginPath();
      g.ellipse(0, 0, s * 0.036, s * 0.016, 0, 0, 7);
      g.fill();
      g.restore();
    }
    slit(-w * 0.82, h * 0.04, w * 0.82, -h * 0.05, 0.02, s * 0.05);
  } else {
    skin(0, 0, s, s * 0.985, 0);
    g.strokeStyle = 'rgba(255,250,240,.42)';
    g.lineWidth = s * 0.02;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.ellipse(0, 0, s * i * 0.165, s * i * 0.162, 0, 0, 7);
      g.stroke();
    }
    slit(-s * 0.05, s * 0.84, s * 0.04, -s * 0.84, 0.045, s * 0.075);
    for (let i = 0; i < 5; i++)
      for (const k of [-1, 1]) {
        const y0 = s * (0.5 - i * 0.24);
        slit(k * s * 0.13, y0, k * s * (0.56 - Math.abs(i - 1.6) * 0.06), y0 - s * 0.27, k * -0.16, s * 0.036);
      }
    dust(240, s * 0.92, s * 0.92, 0.85);
  }
  g.restore();
}
const canvas = (w, h, fn) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'));
  return c;
};
const clock = (m) => {
  m = ((m % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
};
const span = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}`);

export const ready = () => fonts('Gabarito');
// Three phones on a table, one of them being used.
export function still(ctx, w, h, t) {
  const one = w < 300,
    i = Math.floor(t / 4) % 4,
    k = ease(((t % 4) - 3.4) / 0.6),
    b = BREADS[i],
    c = BREADS[(i + 1) % 4],
    f = one ? h : Math.min(h * 0.9, w * 0.56);
  ctx.fillStyle = b.back;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = c.back;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, Math.hypot(w, h) * k * 0.6, 0, 7);
  ctx.fill();
  if (one) return loaf(ctx, w * 0.5, h * 0.5, h * 0.4, k > 0.5 ? c : b, t * 0.12);
  const phone = (x, y, s, draw) => {
    const W = s * 0.49,
      r = s * 0.066;
    ctx.save();
    ctx.translate(x - W / 2, y - s / 2);
    ctx.fillStyle = 'rgba(43,20,16,.25)';
    ctx.beginPath();
    ctx.roundRect(s * 0.02, s * 0.03, W, s, r);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-s * 0.013, -s * 0.013, W + s * 0.026, s * 1.026, r * 1.16);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(0, 0, W, s, r);
    ctx.clip();
    draw(W, s);
    ctx.restore();
  };
  const wide = w > h * 1.15,
    now = k > 0.5 ? c : b,
    other = BREADS[(i + 2) % 4];
  phone(w * 0.5, h * 0.5, f, (W, H) => {
    ctx.fillStyle = other.back;
    ctx.fillRect(0, 0, W, H);
    loaf(ctx, W * 0.5, H * 0.43, W * 0.41, other, t * 0.12);
    ctx.fillStyle = other.ink;
    type(ctx, W * 0.155, 800, 'Gabarito');
    const [p, q] = other.name.split(' ');
    ctx.fillText(p, W * 0.08, H * 0.12);
    ctx.fillText(q, W * 0.08, H * 0.12 + W * 0.145);
    type(ctx, W * 0.058, 500, 'Gabarito');
    ctx.fillText(other.line, W * 0.08, H * 0.76);
    ctx.beginPath();
    ctx.roundRect(W * 0.08, H * 0.81, W * 0.84, H * 0.085, H);
    ctx.fill();
    ctx.fillStyle = other.back;
    type(ctx, W * 0.066, 700, 'Gabarito');
    ctx.textAlign = 'center';
    ctx.fillText('Bake this one', W * 0.5, H * 0.864);
    ctx.textAlign = 'left';
  });
  if (!wide) return;
  phone(w * 0.5 - f * 0.6, h * 0.56, f * 0.9, (W, H) => {
    ctx.fillStyle = MILK;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK;
    type(ctx, W * 0.27, 800, 'Gabarito');
    const eat = 540 + Math.round(6 * Math.sin(t * 0.5)) * 15;
    ctx.fillText(clock(eat), W * 0.07, H * 0.2);
    type(ctx, W * 0.062, 500, 'Gabarito');
    ctx.fillText('Eat on Sunday at', W * 0.08, H * 0.085);
    let y = H * 0.25,
      at = eat - now.steps.reduce((a, s) => a + s[1], 0);
    const sum = now.steps.reduce((a, s) => a + Math.sqrt(s[1]), 0);
    for (const s of now.steps) {
      const q = (Math.sqrt(s[1]) / sum) * H * 0.72;
      ctx.fillStyle = s[3] ? TOMATO : BUTTER;
      ctx.beginPath();
      ctx.roundRect(W * 0.3, y, W * 0.63, q - H * 0.008, H * 0.018);
      ctx.fill();
      ctx.fillStyle = INK;
      type(ctx, W * 0.055, 600, 'Gabarito');
      ctx.fillText(clock(at), W * 0.08, y + W * 0.07);
      ctx.fillStyle = s[3] ? MILK : INK;
      type(ctx, W * 0.066, 700, 'Gabarito');
      ctx.fillText(s[0], W * 0.35, y + W * 0.076);
      y += q;
      at += s[1];
    }
  });
  phone(w * 0.5 + f * 0.6, h * 0.56, f * 0.9, (W, H) => {
    ctx.fillStyle = BUTTER;
    ctx.fillRect(0, 0, W, H);
    dough(ctx, W, H * 0.83, 0.45 + 0.4 * Math.sin(t * 0.25), t, 0, 0);
    ctx.fillStyle = INK;
    type(ctx, W * 0.17, 800, 'Gabarito');
    ctx.fillText('Rise', W * 0.08, H * 0.12);
    type(ctx, W * 0.06, 500, 'Gabarito');
    ctx.fillText('Leave it in a warm corner.', W * 0.08, H * 0.165);
  });
}
// dough in a glass jar, seen from the side: it climbs, breathes, and gives way to a finger
function dough(g, w, h, up, t, px, py) {
  const W = w * 0.36,
    x = w / 2,
    base = h * 0.94,
    top = h * 0.385,
    jar = base - top,
    y = base - jar * mix(0.26, 0.86, clamp(up)) + py * 0.3;
  g.save();
  g.beginPath();
  g.roundRect(x - W, top - jar * 0.12, W * 2, jar * 1.12, [W * 0.14, W * 0.14, W * 0.26, W * 0.26]);
  g.clip();
  g.fillStyle = 'rgba(255,250,240,.5)';
  g.fillRect(x - W, 0, W * 2, h);
  g.fillStyle = '#fff3d8';
  g.beginPath();
  g.moveTo(x - W, base);
  for (let i = 0; i <= 24; i++) {
    const u = (i / 24) * 2 - 1,
      dent = px !== 0 ? Math.exp(-(((x + u * W - px) / (W * 0.3)) ** 2)) * py : 0;
    g.lineTo(x + u * W, y - W * 0.2 * Math.sqrt(Math.max(0, 1 - u * u * 0.94)) - W * 0.02 * Math.sin(u * 5 + t * 0.9) + dent * 0.7);
  }
  g.lineTo(x + W, base);
  g.fill();
  const r = rng(0.3);
  for (let i = 0; i < 46; i++) {
    const u = r() * 2 - 1,
      v = r(),
      s = W * (0.02 + 0.075 * r() * r()) * (0.35 + 0.9 * up),
      by = mix(base - W * 0.08, y + W * 0.06, v);
    g.fillStyle = i % 3 ? '#f3d79c' : '#ffffff';
    g.beginPath();
    g.ellipse(x + u * W * 0.93, by, s * 1.1, s * (0.85 + 0.1 * Math.sin(t + i)), 0, 0, 7);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath();
  g.roundRect(x - W * 0.86, top, W * 0.1, jar * 0.86, W);
  g.fill();
  g.restore();
  g.strokeStyle = INK;
  g.lineWidth = Math.max(2, w * 0.011);
  g.beginPath();
  g.roundRect(x - W, top - jar * 0.12, W * 2, jar * 1.12, [W * 0.14, W * 0.14, W * 0.26, W * 0.26]);
  g.stroke();
  // the rubber band that marks where it began
  g.strokeStyle = TOMATO;
  g.lineWidth = Math.max(3, w * 0.018);
  const b = base - jar * 0.26 - W * 0.14;
  g.beginPath();
  g.moveTo(x - W * 1.02, b);
  g.quadraticCurveTo(x, b + W * 0.07, x + W * 1.02, b);
  g.stroke();
}

const CSS = `.app{background:var(--b,${TOMATO});transition:background .5s;color:${INK};font:500 18px/1.3 "W Gabarito",sans-serif;display:grid;
  place-items:center}
.phone{position:relative;overflow:hidden;width:100cqw;height:100cqh;container:ph/size;background:${MILK}}
@container app (min-width:560px) and (min-height:560px){.phone{height:min(880px,92cqh);width:auto;aspect-ratio:.485;border-radius:46px;
  box-shadow:0 0 0 11px ${INK},0 50px 90px -30px #2b141099}
  }
.pg{position:absolute;inset:0;visibility:hidden;transform:translateX(100%);
  transition:transform .42s cubic-bezier(.25,.9,.2,1),visibility 0s .42s;overflow:hidden}.pg.was{transform:translateX(-30%)}.pg.on{
  visibility:visible;transform:none;transition:transform .42s cubic-bezier(.25,.9,.2,1)}
.pg canvas{position:absolute;inset:0;width:100%;height:100%}h1,h2{font-weight:800;font-size:15.5cqw;line-height:.9;
  letter-spacing:-.035em}.in{padding:max(9cqw,env(safe-area-inset-top)) 7.5cqw 0;position:relative;pointer-events:none}
.pick{touch-action:pan-y;cursor:grab;transition:background .45s,color .3s;background:var(--b);color:var(--i)}.pick h1{
  min-height:1.8em;max-width:5.4em}.low{position:absolute;left:7.5cqw;right:7.5cqw;bottom:calc(94px + env(safe-area-inset-bottom))}
  .low p{font-size:19px;margin-bottom:15px}
.big{display:block;width:100%;height:62px;border-radius:31px;font-weight:700;font-size:21px;background:var(--i,${INK});
  color:var(--b,${MILK});transition:transform .12s}.big:active{transform:scale(.97)}
.tabs{position:absolute;left:0;right:0;bottom:0;height:calc(74px + env(safe-area-inset-bottom));
  padding:0 4cqw env(safe-area-inset-bottom);display:flex;background:${INK};color:${MILK};z-index:4}.tabs button{flex:1;
  font-weight:600;font-size:17px;opacity:.6;position:relative}.tabs .on{opacity:1}.tabs button:after{content:"";position:absolute;
  left:50%;top:0;width:34px;height:5px;margin-left:-17px;border-radius:0 0 5px 5px;background:${BUTTER};transform:scaleX(0);
  transition:transform .3s}.tabs .on:after{transform:none}
.eat{touch-action:none;cursor:ns-resize;pointer-events:auto;display:block;margin-top:2px}.eat b{font-size:28cqw;line-height:.86;
  letter-spacing:-.06em;font-weight:800;font-variant-numeric:tabular-nums}.hint{font-size:17px;opacity:.75;display:flex;
  justify-content:space-between}
.plan{position:absolute;left:7.5cqw;right:7.5cqw;top:calc(max(9cqw,env(safe-area-inset-top)) + 28px + 28cqw + 14px);
  bottom:calc(88px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:5px}
.st{position:relative;min-height:33px;padding:0 0 0 23cqw;flex:var(--f) 1 0;text-align:left;display:block;width:100%}.st time{
  position:absolute;left:0;top:5px;font-weight:600;font-variant-numeric:tabular-nums}.st div{height:100%;border-radius:12px;
  background:${BUTTER};padding:5px 14px;overflow:hidden;font-weight:700;font-size:19px;display:flex;justify-content:space-between;
  gap:10px;transition:background .3s}.st div span{font-weight:500;font-size:17px}.st.hand div{background:${TOMATO};color:${MILK}}
  .st.dark div{background:${BERRY};color:${MILK}}.st.dark time{color:${BERRY}}
.warn{background:${BERRY};color:${MILK};border-radius:16px;padding:12px 15px;font-size:17px;line-height:1.25;display:none}.warn.on{
  display:block}.warn button{font-weight:700;color:${BUTTER};min-height:44px;margin-bottom:-10px;text-align:left}
.now{background:${BUTTER};--i:${INK};--b:${BUTTER};touch-action:none}.now h2 small{display:block;font-size:19px;font-weight:500;
  letter-spacing:0;line-height:1.25;margin-top:12px;max-width:15em}.left{position:absolute;right:7.5cqw;
  top:max(9cqw,env(safe-area-inset-top));font-weight:800;font-size:28px;font-variant-numeric:tabular-nums}.dots{display:flex;gap:6px;
  margin-top:16px}.dots i{height:7px;border-radius:4px;background:${INK};opacity:.2;flex:1;overflow:hidden}.dots .done{opacity:1}
.shelf{overflow-y:auto;padding-bottom:110px}.shelf .in{pointer-events:auto}.it{display:block;width:100%;text-align:left;
  margin-top:24px;position:relative}.it .pic{height:46cqw;border-radius:22px;overflow:hidden;position:relative;
  transition:height .4s cubic-bezier(.25,.9,.2,1)}.it.on .pic{height:74cqw}.it .pic canvas{position:absolute;left:0;top:50%;
  height:auto;aspect-ratio:1;transform:translateY(-50%);inset:auto}.it .pic canvas{top:50%;left:0}.it b{font-size:22px;
  font-weight:700;display:flex;justify-content:space-between;margin-top:9px}.it p{font-size:18px;opacity:.8}`;

export function open(el) {
  fonts('Gabarito');
  const st = stage(
    el,
    CSS,
    `<div class="phone"><div class="pg pick on" data-p="0"><canvas></canvas><div class="in"><h1></h1></div><div class="low"><p></p><button class="big choose">Bake this one</button></div></div>
    <div class="pg" data-p="1"><div class="in"><div class="hint"><span class="day">Eat on Sunday at</span></div><div class="eat" role="slider" tabindex="0" aria-label="When to eat"><b></b></div></div><div class="plan"></div></div>
    <div class="pg now" data-p="2"><canvas></canvas><div class="left"></div><div class="in"><h2></h2><div class="dots"></div></div><div class="low"><button class="big next"></button></div></div>
    <div class="pg shelf" data-p="3"><div class="in"><h2>Shelf</h2></div></div>
    <div class="tabs">${['Breads', 'Plan', 'Now', 'Shelf'].map((n, i) => `<button data-t="${i}">${n}</button>`).join('')}</div></div>`,
  );
  const { $, $$ } = st,
    pages = $$('.pg'),
    eatBox = $('.eat'),
    quiet = calm();
  let page = 0,
    which = 0,
    slide = 0,
    turn = 0,
    eat = 540,
    cold = false,
    step = 0,
    done = 0,
    dent = [0, 0],
    press = null,
    t = 0;
  const steps = () =>
    cold ? BREADS[which].steps.map((s) => (s[0] === 'Rise' ? ['Rise', 720, 'Slowly, in the fridge.', 0] : s)) : BREADS[which].steps;
  const go = (i) => {
    page = i;
    pages.forEach((p, j) => {
      p.classList.toggle('on', j === i);
      p.classList.toggle('was', j < i);
    });
    $$('.tabs button').forEach((b, j) => b.classList.toggle('on', j === i));
    if (i === 1) plan();
    if (i === 2) now();
  };
  const back = () => {
    const b = BREADS[which];
    $('.pick').style.setProperty('--b', b.back);
    $('.pick').style.setProperty('--i', b.ink);
    st.app.style.setProperty('--b', page === 0 ? b.back : BREADS[which].back);
    $('h1').textContent = b.name;
    $('.pick p').textContent = b.line;
  };
  const plan = () => {
    const s = steps(),
      all = s.reduce((a, x) => a + x[1], 0);
    let at = eat - all,
      bad = null;
    $('.eat b').textContent = clock(eat);
    eatBox.setAttribute('aria-valuetext', clock(eat));
    const box = $('.plan');
    if (box.childElementCount !== s.length + 1 || box.dataset.b !== which + '' + cold) {
      box.dataset.b = which + '' + cold;
      box.innerHTML =
        s
          .map(
            (x, i) =>
              `<button class="st${x[3] ? ' hand' : ''}" data-i="${i}" style="--f:${Math.sqrt(x[1])}"><time></time><div>${x[0]}<span>${span(x[1])}</span></div></button>`,
          )
          .join('') + '<div class="warn"><span></span><br><button></button></div>';
    }
    s.forEach((x, i) => {
      const m = ((at % 1440) + 1440) % 1440,
        night = m < 330 || m > 1410,
        o = box.children[i];
      o.querySelector('time').textContent = clock(at);
      o.classList.toggle('dark', !!x[3] && night);
      if (x[3] && night && !bad) bad = [x[0], clock(at)];
      at += x[1];
    });
    const w = $('.warn'),
      can = BREADS[which].steps.some((x) => x[0] === 'Rise');
    w.classList.toggle('on', !!bad || cold);
    w.querySelector('span').textContent = bad
      ? `You would be up at ${bad[1]} to ${bad[0].toLowerCase()}.`
      : 'It rises in the fridge while you sleep.';
    w.querySelector('button').textContent = !can ? '' : cold ? 'Keep it on the table' : 'Let it rise in the fridge overnight';
  };
  const now = () => {
    const s = steps()[step],
      h = $('.now h2');
    h.textContent = s[0];
    h.append(Object.assign(document.createElement('small'), { textContent: s[2] }));
    $('.dots').innerHTML = steps()
      .map((_, i) => `<i class="${i <= step ? 'done' : ''}"></i>`)
      .join('');
    $('.next').textContent = step + 1 < steps().length ? `Done, on to ${steps()[step + 1][0].toLowerCase()}` : 'Put it on the shelf';
  };
  const shelf = () => {
    $('.shelf .in')
      .querySelectorAll('.it')
      .forEach((o) => o.remove());
    for (const [i, d, say] of shelves) {
      const b = BREADS[i],
        o = document.createElement('button'),
        pic = document.createElement('div');
      o.className = 'it';
      pic.className = 'pic';
      pic.style.background = b.back;
      pic.append(canvas(700, 700, (g) => loaf(g, 350, 340, 265, b, i * 0.7)));
      pic.firstChild.style.width = '100%';
      const n = document.createElement('b');
      n.append(b.name, Object.assign(document.createElement('span'), { textContent: d }));
      o.append(pic, n, Object.assign(document.createElement('p'), { textContent: say }));
      o.addEventListener('click', () => o.classList.toggle('on'));
      $('.shelf .in').append(o);
    }
  };
  const shelves = [
    [1, 'Friday', 'Forgot the salt. Olives saved it.'],
    [0, 'Sunday', 'The best one yet. Longer in the oven, five minutes.'],
    [3, '2 May', 'Eight left the table. One left the floor.'],
    [2, '27 April', 'We cut it too early. We always do.'],
  ];
  $$('.tabs button').forEach((b, i) => st.on(b, 'click', () => go(i)));
  st.on($('.choose'), 'click', () => {
    step = 0;
    done = 0;
    cold = false;
    go(1);
  });
  st.on($('.plan'), 'click', (e) => {
    const o = e.target.closest('.st');
    if (e.target.closest('.warn button')) {
      cold = !cold;
      plan();
    } else if (o) {
      step = +o.dataset.i;
      done = 0;
      go(2);
    }
  });
  let was = 540;
  st.drag(eatBox, {
    start: () => {
      was = eat;
    },
    move: (e, dx, dy) => {
      eat = clamp(was - Math.round(dy / 7) * 15, 0, 1425);
      plan();
    },
  });
  st.on(eatBox, 'keydown', (e) => {
    const k = { ArrowUp: 15, ArrowDown: -15 }[e.key];
    if (k) {
      eat = clamp(eat + k, 0, 1425);
      plan();
      e.preventDefault();
      e.stopPropagation();
    }
  });
  st.on(
    eatBox,
    'wheel',
    (e) => {
      e.preventDefault();
      eat = clamp(eat - Math.sign(e.deltaY) * 15, 0, 1425);
      plan();
    },
    { passive: false },
  );
  st.on($('.next'), 'click', () => {
    if (step + 1 < steps().length) {
      step++;
      done = 0;
      now();
    } else {
      shelves.unshift([which, 'Today', 'Still warm.']);
      shelf();
      step = 0;
      done = 0;
      go(3);
    }
  });
  // swipe between breads
  let sx = 0,
    vx = 0;
  st.drag($('.pick'), {
    start: (e) => {
      if (e.target.closest('button')) return false;
      sx = slide;
      vx = 0;
      press = 1;
    },
    move: (e, dx) => {
      const s = sx - dx / $('.phone').clientWidth;
      vx = s - slide;
      slide = s;
    },
    end: () => {
      press = null;
      which = (Math.round(clamp(slide + vx * 6, sx - 1, sx + 1)) + 400) % 4;
      const near = Math.round(clamp(slide + vx * 6, sx - 1, sx + 1));
      aim = near;
      back();
    },
  });
  let aim = 0;
  st.on(st.app, 'keydown', (e) => {
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (k && page === 0) {
      aim += k;
      which = (aim + 400) % 4;
      back();
    }
  });
  st.drag($('.now'), {
    start: (e) => {
      if (e.target.closest('button')) return false;
      press = 2;
      poke(e);
    },
    move: (e) => poke(e),
    end: () => (press = null),
  });
  const poke = (e) => {
    const b = $('.now').getBoundingClientRect();
    dent[0] = e.clientX - b.left;
  };
  const views = [0, 2].map((i) => {
    const c = pages[i].querySelector('canvas'),
      v = { c, g: c.getContext('2d'), w: 1, h: 1 };
    st.size(pages[i], (w, h, d) => {
      v.w = w;
      v.h = h;
      c.width = w * d;
      c.height = h * d;
      v.g.setTransform(d, 0, 0, d, 0, 0);
    });
    return v;
  });
  shelf();
  back();
  go(0);
  st.loop((dt) => {
    t += dt;
    if (page === 0) {
      if (press !== 1) slide = mix(slide, aim, 1 - Math.exp(-dt * 9));
      turn += quiet ? 0 : dt * 0.06;
      const { g, w, h } = views[0],
        s = Math.min(w * 0.385, h * 0.225);
      g.clearRect(0, 0, w, h);
      for (let i = Math.floor(slide) - 1; i <= Math.ceil(slide) + 1; i++) {
        const d = i - slide;
        if (Math.abs(d) < 1.2) loaf(g, w / 2 + d * w * 1.08, h * 0.47, s * (1 - Math.abs(d) * 0.16), BREADS[(i + 400) % 4], turn + d * 1.5);
      }
    }
    if (page === 2) {
      const s = steps()[step],
        { g, w, h } = views[1];
      done = Math.min(1, done + dt / 26); // a demo day is short
      dent[1] = mix(dent[1], press === 2 ? w * 0.13 : 0, 1 - Math.exp(-dt * (press === 2 ? 14 : 3.2)));
      g.clearRect(0, 0, w, h);
      const up = { Mix: 0.02, Soak: 0.02, Fold: 0.05 + done * 0.15, Rise: 0.12 + done * 0.88 }[s[0]];
      if (up !== undefined) dough(g, w, h * 0.82, up, t, dent[1] > 0.3 ? dent[0] : 0, dent[1]);
      else
        loaf(
          g,
          w / 2,
          h * 0.52,
          Math.min(w * 0.4, h * 0.22) * (s[0] === 'Bake' ? 0.92 + 0.1 * done : 1) * (1 - (dent[1] / w) * 0.3),
          s[0] === 'Shape' || s[0] === 'Rest' || (s[0] === 'Bake' && done < 0.3)
            ? { ...BREADS[which], back: BUTTER, crust: ['#fff6e0', '#f6e2b4', '#dcb877'] }
            : { ...BREADS[which], back: BUTTER },
          0.3 + (s[0] === 'Shape' ? t * 0.5 : 0),
        );
      const left = Math.ceil(s[1] * (1 - done));
      $('.left').textContent = left ? span(left) : 'Ready';
    }
  });
  return { close: st.close };
}
