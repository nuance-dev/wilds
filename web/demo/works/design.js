// Lampblack: a kit of parts for a theatre's light desk. Every control works, all of them light the same small stage,
// and four moods and four dials dress the whole kit at once.
import { stage, fonts, clamp, mix, ease, type, rng } from './kit.js';

// ground, ink, face (what controls are made of), accent, ink on accent, soft line; font; corner, depth, space, line
const MOODS = [
  { name: 'Signal', c: ['#ffcf1a', '#141210', '#ffffff', '#e4331b', '#ffffff', '#141210'], font: 'Archivo', set: [0, 0, 0.5, 1] },
  { name: 'Rink', c: ['#dbe8f0', '#0c2440', '#f6fafc', '#0a5cff', '#ffffff', '#9db7c9'], font: 'Gabarito', set: [1, 0.55, 0.55, 0] },
  { name: 'Brick', c: ['#a93f2b', '#fff1df', '#8f3222', '#ffc78f', '#4a140b', '#d47e69'], font: 'Newsreader', set: [0.16, 0.2, 0.7, 0.5] },
  { name: 'Blackout', c: ['#191c1b', '#efeee6', '#2a2f2d', '#c5f04a', '#191c1b', '#4a524e'], font: 'Schibsted', set: [0.42, 1, 0.4, 0] },
];
const CUES = [
  ['House down', 6, 0.12, 0.2, 0],
  ['Moon on the stairs', 8, 0.42, 0.05, 1],
  ['Kitchen, morning', 4, 0.86, 0.72, 2],
  ['She opens the letter', 2, 0.62, 0.5, 0],
  ['Fire', 1, 0.95, 1, 2],
];
const BEAMS = ['Narrow', 'Soft', 'Wide'];

// from moonlight to embers
const heat = (k, a = 1) => {
  const s = [
      [150, 190, 255],
      [235, 242, 255],
      [255, 226, 176],
      [255, 168, 92],
      [255, 96, 40],
    ],
    x = clamp(k) * 3.999,
    i = Math.floor(x);
  return `rgba(${s[i].map((v, j) => Math.round(mix(v, s[i + 1][j], x - i))).join()},${a})`;
};
// the stage: a dark box, a stair, a chair, three lamps. p: { power, warm, beam (0..2), on: [3] }
function theatre(g, w, h, p, t = 0) {
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  const flo = h * 0.76,
    q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#0d0c10');
  q.addColorStop(0.76, '#1d1a20');
  q.addColorStop(0.761, '#2c2523');
  q.addColorStop(1, '#171213');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const xs = [0.2, 0.52, 0.82],
    to = [0.44, 0.5, 0.56],
    wide = mix(0.055, 0.2, p.beam / 2),
    soft = [0.08, 0.32, 0.5][Math.round(clamp(p.beam, 0, 2))];
  g.globalCompositeOperation = 'lighter';
  xs.forEach((x, i) => {
    const a = p.power * p.on[i];
    if (a < 0.005) return;
    const X = x * w,
      Y = h * 0.085,
      tx = to[i] * w,
      r = wide * w * 1.12,
      fl = 1 + 0.02 * Math.sin(t * 9 + i * 4) * p.warm;
    // the pool on the floor
    g.save();
    g.translate(tx, flo + h * 0.1);
    g.scale(1, 0.27);
    let z = g.createRadialGradient(0, 0, r * (1 - soft), 0, 0, r * 1.12);
    z.addColorStop(0, heat(p.warm, 0.62 * a * fl));
    z.addColorStop(1, heat(p.warm, 0));
    g.fillStyle = z;
    g.beginPath();
    g.arc(0, 0, r * 1.2, 0, 7);
    g.fill();
    g.restore();
    // the beam in the dust, in thin sheets so that its edge is soft
    for (let k = 0; k < 16; k++) {
      const s = r * (1.06 - (soft * 1.2 * k) / 16);
      z = g.createLinearGradient(X, Y, tx, flo + h * 0.1);
      z.addColorStop(0, heat(p.warm, 0.066 * a * fl));
      z.addColorStop(1, heat(p.warm, 0.01 * a));
      g.fillStyle = z;
      g.beginPath();
      g.moveTo(X - w * 0.008, Y);
      g.lineTo(X + w * 0.008, Y);
      g.lineTo(tx + s, flo + h * 0.1);
      g.lineTo(tx - s, flo + h * 0.1);
      g.fill();
    }
  });
  g.globalCompositeOperation = 'source-over';
  const all = (p.power * (p.on[0] + p.on[1] + p.on[2])) / 3,
    hit = (a) => heat(p.warm, clamp(a * all * 1.25));
  // stair and chair: dark shapes with lit faces
  for (let i = 0; i < 6; i++) {
    const x = w * (0.6 + i * 0.052),
      y = flo + h * 0.06 - i * h * 0.066,
      sw = w * 0.4 - i * w * 0.052;
    g.fillStyle = '#121013';
    g.fillRect(x, y - h * 0.066, sw, h * 0.07);
    g.fillStyle = hit(0.62 - i * 0.075);
    g.fillRect(x, y - h * 0.066, sw, h * 0.013);
    g.fillStyle = hit(0.26 - i * 0.035);
    g.fillRect(x, y - h * 0.053, w * 0.052, h * 0.055);
  }
  const cx = w * 0.43,
    cy = flo + h * 0.115,
    u = h * 0.13;
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.beginPath();
  g.ellipse(cx + u * 0.2, cy + u * 0.03, u * 0.85, u * 0.13, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#0c0a0b';
  g.lineWidth = u * 0.13;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - u * 0.42, cy);
  g.lineTo(cx - u * 0.46, cy - u * 1.95);
  g.moveTo(cx + u * 0.42, cy + u * 0.03);
  g.lineTo(cx + u * 0.38, cy - u * 0.85);
  g.moveTo(cx - u * 0.42, cy - u * 0.85);
  g.lineTo(cx + u * 0.46, cy - u * 0.85);
  g.moveTo(cx - u * 0.45, cy - u * 1.35);
  g.lineTo(cx - u * 0.1, cy - u * 1.36);
  g.stroke();
  g.strokeStyle = hit(1);
  g.lineWidth = u * 0.045;
  g.beginPath();
  g.moveTo(cx - u * 0.42, cy - u * 0.9);
  g.lineTo(cx + u * 0.46, cy - u * 0.9);
  g.moveTo(cx - u * 0.42, cy - u * 1.0);
  g.lineTo(cx - u * 0.42, cy - u * 1.95);
  g.stroke();
  // lamps on their bar
  g.fillStyle = '#050505';
  g.fillRect(0, h * 0.03, w, h * 0.014);
  xs.forEach((x, i) => {
    const X = x * w,
      Y = h * 0.075,
      a = Math.atan2(flo - Y, to[i] * w - X) - Math.PI / 2;
    g.save();
    g.translate(X, Y);
    g.rotate(a);
    g.fillStyle = '#050505';
    g.fillRect(-h * 0.027, -h * 0.05, h * 0.054, h * 0.075);
    g.fillStyle = heat(p.warm, p.power * p.on[i]);
    g.fillRect(-h * 0.022, h * 0.021, h * 0.044, h * 0.009);
    g.restore();
  });
  const r = rng(0.3);
  g.fillStyle = heat(p.warm, 0.5 * all);
  for (let i = 0; i < 40; i++) {
    const x = (r() + t * 0.004 * (r() - 0.4)) % 1,
      y = (r() * 0.7 + t * 0.003) % 0.72;
    g.globalAlpha = 0.6 * r() * Math.exp(-(((x - 0.5) / 0.2) ** 2));
    g.fillRect(x * w, y * h + h * 0.05, h * 0.004, h * 0.004);
  }
  g.restore();
}

export const ready = () => fonts('Archivo', 'Gabarito', 'Newsreader', 'Schibsted');
export function still(ctx, w, h, t) {
  const n = Math.floor(t / 5) % 4,
    k = ease(((t % 5) - 4.3) / 0.7),
    tiny = w < 300,
    cue = CUES[(Math.floor(t / 5) + 2) % 5],
    next = CUES[(Math.floor(t / 5) + 3) % 5],
    v = [2, 3].map((i) => mix(cue[i], next[i], k));
  const sheet = (m) => {
    const [ground, ink, face, hot, on, line] = m.c,
      u = Math.min(w / 16, h / 10),
      [corner, depth] = m.set,
      rad = corner * u * 0.62,
      X = (w - u * 15) / 2,
      Y = (h - u * 9) / 2;
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    const slab = (x, y, a, b, c, o = 1) => {
      ctx.save();
      if (depth) {
        ctx.shadowColor = 'rgba(8,12,18,.35)';
        ctx.shadowBlur = u * 0.4 * depth;
        ctx.shadowOffsetY = u * 0.13 * depth;
      }
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(x, y, a, b, Math.min(b / 2, rad * o));
      ctx.fill();
      ctx.restore();
      if (m.set[3]) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(1, u * 0.055 * m.set[3]);
        ctx.stroke();
      }
    };
    const st = tiny ? [X, Y, u * 9.2, u * 9] : [X, Y + u * 1.75, u * 8.2, u * 5];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(...st, rad);
    ctx.clip();
    ctx.translate(st[0], st[1]);
    theatre(ctx, st[2], st[3], { power: v[0], warm: v[1], beam: cue[4], on: [1, 1, 1] }, t);
    ctx.restore();
    const R = tiny ? X + u * 9.9 : X + u * 8.9,
      W = X + u * 15 - R;
    ctx.textBaseline = 'middle';
    if (!tiny) {
      ctx.fillStyle = ink;
      type(ctx, u * 1.45, 750, m.font);
      ctx.fillText('Lampblack', X - u * 0.05, Y + u * 0.62);
      type(ctx, u * 0.4, 500, m.font);
      ctx.fillText(cue[0], X, Y + u * 7.45);
    }
    // dial
    const cx = R + W * 0.27,
      cy = Y + u * (tiny ? 2 : 3.3),
      r = Math.min(u * 1.5, W * 0.27);
    ctx.save();
    if (depth) {
      ctx.shadowColor = 'rgba(8,12,18,.4)';
      ctx.shadowBlur = u * 0.5 * depth;
      ctx.shadowOffsetY = u * 0.2 * depth;
    }
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 7);
    ctx.fill();
    ctx.restore();
    if (m.set[3]) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = u * 0.055;
      ctx.stroke();
    }
    const a = 2.36 + v[0] * 4.71;
    ctx.strokeStyle = hot;
    ctx.lineWidth = u * 0.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.22, 2.36, a);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45);
    ctx.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
    ctx.strokeStyle = ink;
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const y = Y + u * (tiny ? 0.8 : 2.1) + i * u * 0.95,
        x = R + W * 0.68,
        y1 = i !== n % 3;
      slab(x, y, u * 1.35, u * 0.68, y1 ? hot : line, 1.4);
      ctx.fillStyle = y1 ? on : face;
      ctx.beginPath();
      const kx = x + (y1 ? u * 0.75 : u * 0.1);
      ctx.roundRect(kx, y + u * 0.1, u * 0.5, u * 0.48, rad);
      ctx.fill();
    }
    const y2 = Y + u * (tiny ? 4.6 : 5.5);
    ctx.fillStyle = line;
    ctx.fillRect(R, y2, W, u * 0.12);
    ctx.fillStyle = hot;
    ctx.fillRect(R, y2, W * v[1], u * 0.12);
    slab(R + W * v[1] - u * 0.3, y2 - u * 0.24, u * 0.6, u * 0.6, face, 1);
    slab(tiny ? R : X + u * 5.4, Y + u * (tiny ? 6.2 : 7.0), tiny ? W : u * 2.8, u * (tiny ? 1.9 : 0.95), hot, 1);
    ctx.fillStyle = on;
    type(ctx, u * (tiny ? 1 : 0.48), 700, m.font);
    ctx.textAlign = 'center';
    ctx.fillText('Go', tiny ? R + W / 2 : X + u * 6.8, Y + u * (tiny ? 7.2 : 7.5));
    ctx.textAlign = 'left';
    if (!tiny)
      CUES.slice(0, 4).forEach((c, i) => {
        const y = Y + u * 6.35 + i * u * 0.72;
        ctx.fillStyle = line;
        ctx.fillRect(R, y + u * 0.36, W, Math.max(1, u * 0.025));
        ctx.fillStyle = ink;
        type(ctx, u * 0.36, c === cue ? 750 : 450, m.font);
        ctx.fillText(c[0], R, y);
      });
  };
  sheet(MOODS[n]);
  if (k > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(w * (1 - k), 0, w, h);
    ctx.clip();
    sheet(MOODS[(n + 1) % 4]);
    ctx.restore();
  }
}

const CSS = `.app{--u:calc(6px + 8px*var(--space));--rad:calc(30px*var(--corner));--bw:calc(2.5px*var(--line));
  --sh:0 calc(7px*var(--depth)) calc(16px*var(--depth)) calc(-3px*var(--depth)) rgba(6,10,16,calc(.5*var(--depth))),
    inset 0 calc(1.5px*var(--depth)) 0 rgba(255,255,255,calc(.28*var(--depth)));
  
background:var(--ground);color:var(--ink);font:500 17px/1.25 var(--font);overflow-y:auto;transition:background .45s,color .45s}
.page{max-width:1500px;margin:0 auto;padding:clamp(18px,3.4cqh,40px) clamp(18px,3cqw,48px) 60px;display:grid;
  grid-template-columns:minmax(0,1.62fr) minmax(300px,1fr);gap:calc(var(--u)*2.6) clamp(26px,3.6cqw,60px)}
header{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px 40px}h1{
  font-size:clamp(46px,7.4cqw,116px);line-height:.84;letter-spacing:-.05em;font-weight:750}
.moods{display:flex;gap:clamp(12px,1.6cqw,26px)}.moods button{min-height:48px;font-size:clamp(17px,1.5cqw,22px);font-weight:600;
  border-bottom:4px solid transparent;opacity:.62;transition:opacity .2s,border-color .3s}.moods .on{border-color:var(--hot);
  opacity:1}
.set{position:relative;height:100%;min-height:320px;border-radius:var(--rad);overflow:hidden;border:var(--bw) solid var(--ink);
  transition:border-radius .4s}.set canvas{position:absolute;inset:0;width:100%;height:100%}.set .cap{position:absolute;
  left:calc(var(--u)*1.7);bottom:calc(var(--u)*1.5);color:#fff;font-size:clamp(20px,2.1cqw,32px);font-weight:650;
  letter-spacing:-.02em;text-shadow:0 1px 12px #000}
.set .go{position:absolute;right:calc(var(--u)*1.6);bottom:calc(var(--u)*1.5);min-width:132px;overflow:hidden}.go i{
  position:absolute;inset:0;background:var(--onhot);opacity:.35;transform-origin:left;transform:scaleX(0)}
.btn{position:relative;height:calc(38px + var(--u)*1.2);min-height:44px;padding:0 calc(12px + var(--u)*1.2);border-radius:var(--rad);
  background:var(--face);color:var(--ink);border:var(--bw) solid var(--ink);box-shadow:var(--sh);font-weight:650;font-size:18px;
  transition:transform .12s,background .3s,color .3s,border-radius .4s,box-shadow .12s,filter .15s}.btn:hover{
  filter:brightness(1.06)}.btn:active{transform:translateY(calc(1px + 3px*var(--depth)));box-shadow:none}.btn.hot{
  background:var(--hot);color:var(--onhot)}.btn[disabled]{opacity:.45;pointer-events:none}
.side{display:grid;gap:calc(var(--u)*2.4)}.duo{display:grid;grid-template-columns:auto 1fr;gap:calc(var(--u)*2.6);align-items:center}
.dial{position:relative;width:168px;height:168px;touch-action:none;cursor:ns-resize;border-radius:50%}.dial svg{position:absolute;
  inset:0;width:100%;height:100%;overflow:visible}.dial .knob{position:absolute;inset:27px;border-radius:50%;background:var(--face);
  border:var(--bw) solid var(--ink);box-shadow:var(--sh);display:grid;place-items:center;font-size:34px;font-weight:700;
  letter-spacing:-.04em;transition:background .4s}.dial .tick{position:absolute;inset:27px;pointer-events:none}.dial .tick:after{
  content:"";position:absolute;left:50%;top:7px;width:5px;height:15px;margin-left:-2.5px;border-radius:calc(3px*var(--corner));
  background:var(--hot)}
.sw{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:calc(42px + var(--u)*.8);font-weight:600}
  .sw i{position:relative;width:64px;height:34px;border-radius:min(17px,var(--rad));background:var(--soft);
  border:var(--bw) solid var(--ink);transition:background .25s,border-radius .4s}.sw i:after{content:"";position:absolute;left:3px;
  top:50%;width:26px;height:26px;margin-top:-13px;border-radius:min(13px,calc(var(--rad)*.8));background:var(--face);
  box-shadow:0 calc(2px*var(--depth)) calc(4px*var(--depth)) #0006;
  transition:transform .28s cubic-bezier(.25,.9,.2,1),border-radius .4s}.sw[aria-checked=true] i{background:var(--hot)}
  .sw[aria-checked=true] i:after{transform:translateX(calc(32px - var(--bw)*2));background:var(--onhot)}
.sl{display:block}.sl span{display:flex;justify-content:space-between;font-weight:600;margin-bottom:2px}.rail{position:relative;
  height:44px;touch-action:none;cursor:ew-resize}.rail:before{content:"";position:absolute;left:0;right:0;top:16px;height:12px;
  border-radius:min(6px,var(--rad));background:var(--bg,var(--soft));border:var(--bw) solid var(--ink)}.rail i{position:absolute;
  top:50%;left:calc((100% - 32px)*var(--k,0));width:32px;height:32px;margin-top:-16px;border-radius:min(16px,var(--rad));
  background:var(--face);border:max(var(--bw),1px) solid var(--ink);box-shadow:var(--sh);transition:border-radius .4s,background .4s}
  
.seg{position:relative;display:grid;grid-template-columns:repeat(3,1fr);border:max(var(--bw),1.5px) solid var(--ink);
  border-radius:var(--rad);height:calc(38px + var(--u)*1.2);min-height:46px;overflow:hidden;transition:border-radius .4s}.seg button{
  position:relative;font-weight:650;transition:color .2s}.seg .on{color:var(--onhot)}.seg:before{content:"";position:absolute;left:0;
  top:0;bottom:0;width:33.334%;background:var(--hot);transform:translateX(calc(100%*var(--at)));
  transition:transform .32s cubic-bezier(.25,.9,.2,1),background .4s}
.cues{list-style:none;padding:0}.cues li{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:8px;
  border-bottom:max(1px,var(--bw)) solid var(--soft);min-height:calc(42px + var(--u));cursor:pointer;position:relative;
  font-size:18px;transition:padding .25s}.cues li.on{font-weight:750;padding-left:20px}.cues li:before{content:"";position:absolute;
  left:0;top:50%;width:10px;height:10px;margin-top:-5px;background:var(--hot);border-radius:min(5px,var(--rad));transform:scale(0);
  transition:transform .25s}.cues li.on:before{transform:none}.step{display:flex;align-items:center}.step button{width:44px;
  height:44px;font-size:22px}.step b{min-width:3.1em;text-align:center;font-weight:600}
.low{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--u)*2) clamp(22px,3cqw,48px);
  border-top:max(1.5px,var(--bw)) solid var(--ink);padding-top:calc(var(--u)*2)}.low .rail i{background:var(--hot)}
.field{display:block;font-weight:600}.field input{display:block;width:100%;margin-top:7px;height:calc(40px + var(--u)*1.2);
  padding:0 calc(10px + var(--u)*.6);background:var(--face);border:max(var(--bw),1.5px) solid var(--ink);
  border-radius:min(24px,var(--rad));font-weight:500;user-select:text;-webkit-user-select:text;
  transition:border-radius .4s,background .4s}.field input:focus{outline:3px solid var(--hot);outline-offset:2px}.field small{
  display:block;min-height:1.4em;font-size:16px;font-weight:500;margin-top:6px}.field.bad small{font-weight:700}.field.bad input{
  border-color:var(--hot)}
.row{display:flex;flex-wrap:wrap;gap:14px;align-items:center}.aa{grid-column:span 2;font-size:clamp(30px,3.6cqw,56px);line-height:1;
  letter-spacing:-.035em;font-weight:650;text-wrap:balance}
.toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,120px);background:var(--ink);color:var(--ground);
  border-radius:var(--rad);padding:0 10px 0 24px;height:58px;display:flex;align-items:center;gap:14px;font-weight:600;
  transition:transform .45s cubic-bezier(.2,.9,.2,1);z-index:9;white-space:nowrap}.toast.on{transform:translate(-50%,0)}
  .toast button{height:44px;padding:0 14px;font-weight:750;text-decoration:underline;text-underline-offset:4px}
@container app (max-width:860px){.set .cap{bottom:auto;top:calc(var(--u)*2.4)}.set{height:auto;min-height:0;aspect-ratio:1.5}.page{
  grid-template-columns:minmax(0,1fr)}
  .low{grid-template-columns:1fr 1fr}.aa{grid-column:1/-1}.moods{justify-content:space-between;width:100%}.wide{grid-column:1/-1}}`;

export function open(el) {
  fonts('Archivo', 'Gabarito', 'Newsreader', 'Schibsted');
  const rail = (n, k, extra = '') =>
    `<div class="sl" ${extra}><span>${n}</span><div class="rail" role="slider" tabindex="0" aria-label="${n}" data-k="${k}"><i></i></div></div>`;
  const st = stage(
    el,
    CSS,
    `<div class="page"><header><h1>Lampblack</h1><div class="moods">${MOODS.map((m, i) => `<button data-m="${i}">${m.name}</button>`).join('')}</div></header>
    <div><div class="set"><canvas></canvas><div class="cap"></div><button class="btn hot go"><i></i>Go</button></div></div>
    <div class="side"><div class="duo"><div class="dial" role="slider" tabindex="0" aria-label="Brightness"><svg viewBox="0 0 168 168"><path class="a" fill="none" stroke="var(--soft)" stroke-width="9"/><path class="b" fill="none" stroke="var(--hot)" stroke-width="9"/></svg><div class="knob"></div><div class="tick"></div></div><div>${['Left', 'Top', 'Right'].map((n, i) => `<button class="sw" role="switch" aria-checked="true" data-l="${i}">${n}<i></i></button>`).join('')}</div></div>
      ${rail('From moon to ember', 'warm', 'style="--bg:linear-gradient(90deg,#96beff,#ebf2ff,#ffe2b0,#ffa85c,#ff6028)"')}<div class="seg" role="radiogroup">${BEAMS.map((b, i) => `<button role="radio" data-b="${i}">${b}</button>`).join('')}</div>
      <ul class="cues"></ul></div>
    <div class="low">${['Corner', 'Depth', 'Space', 'Line'].map((n, i) => rail(n, i)).join('')}<p class="aa">One kit. It keeps its manners in every mood.</p><label class="field wide">Name of this cue<input maxlength="40"><small></small></label><div class="row wide" style="align-self:center"><button class="btn hot keep">Keep cue</button><button class="btn del">Remove</button></div></div></div>
    <div class="toast" role="status"><span></span><button>Undo</button></div>`,
  );
  const { $, $$ } = st,
    app = st.app,
    cv = $('canvas'),
    g = cv.getContext('2d');
  let cues = CUES.map((c) => c.slice()),
    cue = 2,
    mood = 0,
    goal = { power: cues[2][2], warm: cues[2][3], beam: cues[2][4], on: [1, 1, 1] },
    live = { power: 0, warm: 0.5, beam: 1, on: [1, 1, 1] },
    set = MOODS[0].set.slice(),
    setGoal = set.slice(),
    run = null,
    back = null,
    timer = 0,
    W = 1,
    H = 1;
  st.size($('.set'), (w, h, d) => {
    W = w;
    H = h;
    cv.width = w * d;
    cv.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  });
  const arc = (k) => {
    const p = (a) => `${84 + 74 * Math.cos(a)} ${84 + 74 * Math.sin(a)}`,
      a = 2.356 + 4.712 * Math.max(0.001, k);
    return `M${p(2.356)}A74 74 0 ${k > 0.667 ? 1 : 0} 1 ${p(a)}`;
  };
  $('.a').setAttribute('d', arc(1));
  const dress = (i) => {
    mood = i;
    const m = MOODS[i],
      s = app.style;
    ['ground', 'ink', 'face', 'hot', 'onhot', 'soft'].forEach((n, j) => s.setProperty('--' + n, m.c[j]));
    s.setProperty('--font', `"W ${m.font}",sans-serif`);
    setGoal = m.set.slice();
    $$('.moods button').forEach((b, j) => b.classList.toggle('on', i === j));
  };
  const list = () => {
    const ul = $('.cues');
    ul.textContent = '';
    cues.forEach((c, i) => {
      const li = document.createElement('li'),
        n = document.createElement('span'),
        s = document.createElement('div');
      li.className = i === cue ? 'on' : '';
      li.tabIndex = 0;
      n.textContent = c[0];
      s.className = 'step';
      s.innerHTML = '<button aria-label="Faster">\u2212</button><b></b><button aria-label="Slower">+</button>';
      s.children[1].textContent = c[1] + ' s';
      s.children[0].onclick = (e) => {
        e.stopPropagation();
        c[1] = Math.max(1, c[1] - 1);
        s.children[1].textContent = c[1] + ' s';
      };
      s.children[2].onclick = (e) => {
        e.stopPropagation();
        c[1] = Math.min(60, c[1] + 1);
        s.children[1].textContent = c[1] + ' s';
      };
      li.append(n, s);
      li.onclick = () => take(i, 0.6);
      li.onkeydown = (e) => {
        if (e.key === 'Enter' && e.target === li) take(i, 0.6);
      };
      ul.append(li);
    });
  };
  const take = (i, secs) => {
    cue = i;
    const c = cues[i];
    run = { from: { ...live, on: live.on.slice() }, t: 0, long: secs };
    goal = { power: c[2], warm: c[3], beam: c[4], on: goal.on };
    $('.cap').textContent = c[0];
    $('.field input').value = c[0];
    check();
    list();
    beam();
  };
  const beam = () => {
    $('.seg').style.setProperty('--at', goal.beam);
    $$('.seg button').forEach((b, i) => {
      b.classList.toggle('on', i === goal.beam);
      b.setAttribute('aria-checked', i === goal.beam);
    });
  };
  const check = () => {
    const v = $('.field input').value.trim(),
      twin = cues.some((c, i) => i !== cue && c[0].toLowerCase() === v.toLowerCase()),
      bad = !v || twin;
    $('.field').classList.toggle('bad', bad);
    $('.field small').textContent = !v
      ? 'It needs a name to be called by.'
      : twin
        ? 'Another cue answers to that.'
        : 'The stage manager will call this out.';
    $('.keep').disabled = bad;
    return !bad;
  };
  const tell = (s, undo) => {
    $('.toast span').textContent = s;
    back = undo;
    $('.toast button').hidden = !undo;
    $('.toast').classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => $('.toast').classList.remove('on'), 4200);
  };
  st.undo(() => clearTimeout(timer));
  $$('.moods button').forEach((b, i) => st.on(b, 'click', () => dress(i)));
  $$('.sw').forEach((b, i) =>
    st.on(b, 'click', () => {
      goal.on[i] = goal.on[i] ? 0 : 1;
      b.setAttribute('aria-checked', !!goal.on[i]);
    }),
  );
  $$('.seg button').forEach((b, i) =>
    st.on(b, 'click', () => {
      goal.beam = i;
      beam();
    }),
  );
  st.on($('.go'), 'click', () => {
    const i = (cue + 1) % cues.length;
    take(i, cues[i][1]);
  });
  st.on($('.field input'), 'input', check);
  st.on(app, 'keydown', (e) => {
    if (e.target.matches('input')) return void (e.key === 'Enter' && check() && $('.keep').click());
    if (/^[1-4]$/.test(e.key)) dress(e.key - 1);
  });
  st.on($('.keep'), 'click', () => {
    const was = cues.map((c) => c.slice());
    cues[cue] = [$('.field input').value.trim(), cues[cue][1], goal.power, goal.warm, goal.beam];
    $('.cap').textContent = cues[cue][0];
    list();
    tell('Kept', () => {
      cues = was;
      take(cue, 0.4);
    });
  });
  st.on($('.del'), 'click', () => {
    if (cues.length < 2) return tell('A show needs one cue');
    const was = cues.slice(),
      at = cue;
    const [gone] = cues.splice(cue, 1);
    take(Math.min(cue, cues.length - 1), 0.6);
    tell(`${gone[0]} is gone`, () => {
      cues = was;
      take(at, 0.4);
    });
  });
  st.on($('.toast button'), 'click', () => {
    back?.();
    $('.toast').classList.remove('on');
  });
  // one way to hold every slider and the dial
  const slide = (o, get, put, dial) => {
    let a = 0;
    const at = (e) => {
      const b = o.getBoundingClientRect();
      return clamp((e.clientX - b.left - 16) / (b.width - 32));
    };
    st.drag(o, {
      start: (e) => {
        a = get();
        run = null;
        if (!dial) put(at(e));
      },
      move: (e, dx, dy) => put(dial ? clamp(a + (dx - dy) / 220) : at(e)),
    });
    st.on(o, 'keydown', (e) => {
      const k = { ArrowRight: 0.04, ArrowUp: 0.04, ArrowLeft: -0.04, ArrowDown: -0.04 }[e.key];
      if (k) {
        run = null;
        put(clamp(get() + k));
        e.preventDefault();
      }
    });
  };
  slide(
    $('.dial'),
    () => goal.power,
    (v) => (goal.power = v),
    true,
  );
  $$('.rail').forEach((o) => {
    const k = o.dataset.k;
    k === 'warm'
      ? slide(
          o,
          () => goal.warm,
          (v) => (goal.warm = v),
        )
      : slide(
          o,
          () => setGoal[k],
          (v) => (setGoal[k] = v),
        );
  });
  dress(0);
  take(2, 2.2);
  let clock = 0;
  st.loop((dt) => {
    clock += dt;
    if (run) {
      run.t += dt;
      const k = ease(run.t / run.long);
      for (const n of ['power', 'warm', 'beam']) live[n] = mix(run.from[n], goal[n], k);
      $('.go i').style.transform = `scaleX(${run.t < run.long ? run.t / run.long : 0})`;
      if (run.t >= run.long) run = null;
    } else for (const n of ['power', 'warm', 'beam']) live[n] = mix(live[n], goal[n], 1 - Math.exp(-dt * 14));
    live.on = live.on.map((v, i) => mix(v, goal.on[i], 1 - Math.exp(-dt * 12)));
    set = set.map((v, i) => mix(v, setGoal[i], 1 - Math.exp(-dt * 9)));
    ['corner', 'depth', 'space', 'line'].forEach((n, i) => app.style.setProperty('--' + n, set[i].toFixed(3)));
    theatre(g, W, H, live, clock);
    $('.b').setAttribute('d', arc(live.power));
    $('.knob').textContent = Math.round(live.power * 100);
    $('.tick').style.transform = `rotate(${-135 + live.power * 270}deg)`;
    $$('.rail').forEach((o) => {
      const k = o.dataset.k;
      o.style.setProperty('--k', k === 'warm' ? live.warm : set[k]);
    });
  });
  return { close: st.close };
}
