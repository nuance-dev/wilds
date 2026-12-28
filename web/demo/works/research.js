// Do night buses pay? The answer first, and it moves when you change what you trust.
import { stage, fonts, clamp, mix, type } from './kit.js';

// back: what the city gets back for every 1 it spends, with the range the source allows. All invented.
const SOURCES = [
  {
    id: 'gate',
    who: 'Ticket gates, whole city',
    n: '3.1 million rides',
    back: 1.52,
    lo: 1.31,
    hi: 1.75,
    trust: 0.95,
    good: 'Counts everyone, every night, for two years.',
    bad: 'Says nothing about why people ride.',
  },
  {
    id: 'pay',
    who: 'Pay slips of night workers',
    n: '4,210 people',
    back: 1.78,
    lo: 1.37,
    hi: 2.3,
    trust: 0.8,
    good: 'Real wages, before and after line 9 opened.',
    bad: 'Only three trades.',
  },
  {
    id: 'ward',
    who: 'Hospital wards, late arrivals',
    n: '16 wards',
    back: 1.41,
    lo: 1.05,
    hi: 1.88,
    trust: 0.75,
    good: 'Late staff cost money that can be counted.',
    bad: 'One winter only.',
  },
  {
    id: 'door',
    who: 'Door to door survey',
    n: '1,140 homes',
    back: 1.63,
    lo: 0.98,
    hi: 2.7,
    trust: 0.45,
    good: 'Asks people who gave up travelling at night.',
    bad: 'People say more than they do.',
  },
  {
    id: 'taxi',
    who: 'Taxi ledger',
    n: '88,000 trips',
    back: 0.94,
    lo: 0.78,
    hi: 1.13,
    trust: 0.6,
    good: 'Exact, and it disagrees: some riders only moved from taxis.',
    bad: 'Paid for by the taxi owners.',
  },
  {
    id: 'port',
    who: 'The port town that stopped',
    n: '2 years',
    back: 1.36,
    lo: 0.82,
    hi: 2.25,
    trust: 0.5,
    good: 'Shows what happens when the buses go.',
    bad: 'A smaller town, with one big employer.',
  },
  {
    id: 'audit',
    who: 'City audit',
    n: '1 budget',
    back: 0.88,
    lo: 0.7,
    hi: 1.1,
    trust: 0.55,
    good: 'Every cost is in it, even the wash of the buses.',
    bad: 'Leaves out everything that is not a ticket.',
  },
  {
    id: 'bar',
    who: 'Tills of late kitchens',
    n: '61 places',
    back: 1.29,
    lo: 1.02,
    hi: 1.63,
    trust: 0.55,
    good: 'The same tills on nights with and without buses.',
    bad: 'The busy streets are overcounted.',
  },
];
const LO = Math.log(0.6),
  HI = Math.log(2.8),
  at = (v) => clamp((Math.log(v) - LO) / (HI - LO)),
  two = (v) => v.toFixed(2);

// each source counts by how exact it is and how far we trust it; what they disagree about widens the answer
function pool(list) {
  if (!list.length) return null;
  const w = list.map((s) => {
      const se = (Math.log(s.hi) - Math.log(s.lo)) / 3.92;
      return s.trust ** 2 / (se * se + 0.02);
    }),
    W = w.reduce((a, b) => a + b),
    m = list.reduce((a, s, i) => a + Math.log(s.back) * w[i], 0) / W;
  const spread = list.reduce((a, s, i) => a + w[i] * (Math.log(s.back) - m) ** 2, 0) / W,
    eff = W ** 2 / w.reduce((a, b) => a + b * b, 0),
    se = Math.sqrt(spread / Math.max(1, eff - 1) + 0.5 / W);
  return { back: Math.exp(m), lo: Math.exp(m - 1.96 * se), hi: Math.exp(m + 1.96 * se), share: w.map((x) => x / W) };
}
function verdict(p, n) {
  if (!p) return { a: 'With no sources there is no answer.', sure: 'Turn one on.' };
  const b = two(p.back);
  if (p.lo > 1)
    return {
      a: `Yes. Every 1 spent on night buses brings the city ${b} back.`,
      sure: n < 4 ? 'Likely, but it rests on few sources.' : 'We are fairly sure: even the low end of the range is above 1.',
    };
  if (p.hi < 1)
    return {
      a: `No. Of every 1 spent on night buses, ${b} comes back.`,
      sure: n < 4 ? 'Likely, but it rests on few sources.' : 'We are fairly sure: even the high end is below 1.',
    };
  return {
    a: `Perhaps. The best guess is ${b} back for every 1 spent.`,
    sure: 'We are not sure: the range crosses 1, so the city may gain or lose.',
  };
}
const FOR = '#0f3d8c',
  AGAINST = '#d63a1e';

export const ready = () => fonts('Schibsted');
export function still(ctx, w, h, t) {
  const small = w < 300,
    off = Math.floor(t / 3) % (SOURCES.length + 2),
    on = SOURCES.filter((_, i) => i !== off),
    p = pool(on),
    m = Math.min(w, h) * 0.065;
  ctx.fillStyle = '#f7f8fa';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#0c0f14';
  const f = small ? h * 0.17 : Math.min(w * 0.052, h * 0.085);
  type(ctx, f, 800, 'Schibsted');
  ctx.textBaseline = 'alphabetic';
  const words = (small ? `${verdict(p, 8).a.split('.')[0]}: ${two(p.back)} for 1` : verdict(p, 8).a).split(' ');
  let line = '',
    y = m + f * 0.85;
  for (const v of words) {
    if (ctx.measureText(line + v).width > (w - 2 * m) * (small ? 1 : 0.86)) {
      ctx.fillText(line, m, y);
      y += f * 1.06;
      line = '';
    }
    line += v + ' ';
  }
  ctx.fillText(line, m, y);
  const top = y + f * (small ? 0.5 : 0.8),
    rows = SOURCES.length + 1.4,
    rh = (h - top - m * 0.6) / rows,
    x0 = small ? m : m + w * 0.32,
    W = w - m - x0,
    X = (v) => x0 + at(v) * W;
  ctx.fillStyle = '#0c0f14';
  ctx.fillRect(X(1), top, Math.max(1, w * 0.0015), h - top - m * 0.6);
  SOURCES.forEach((s, i) => {
    const y = top + (i + 0.5) * rh;
    ctx.globalAlpha = i === off ? 0.22 : 1;
    ctx.fillStyle = s.back > 1 ? FOR : AGAINST;
    ctx.fillRect(X(s.lo), y - rh * 0.045, X(s.hi) - X(s.lo), Math.max(1, rh * 0.09));
    const r = rh * (0.16 + 0.3 * s.trust);
    ctx.fillRect(X(s.back) - r / 2, y - r / 2, r, r);
    if (!small) {
      ctx.fillStyle = '#0c0f14';
      type(ctx, rh * 0.4, 500, 'Schibsted');
      ctx.fillText(s.who, m, y + rh * 0.14);
    }
    ctx.globalAlpha = 1;
  });
  const cy = top + (SOURCES.length + 0.7) * rh;
  ctx.fillStyle = '#ffd400';
  ctx.beginPath();
  ctx.moveTo(X(p.lo), cy);
  ctx.lineTo(X(p.back), cy - rh * 0.42);
  ctx.lineTo(X(p.hi), cy);
  ctx.lineTo(X(p.back), cy + rh * 0.42);
  ctx.fill();
  ctx.strokeStyle = '#0c0f14';
  ctx.lineWidth = Math.max(1, w * 0.0015);
  ctx.stroke();
}

const CSS = `.app{background:#f7f8fa;color:#0c0f14;font:450 18px/1.45 "W Schibsted",sans-serif;overflow-y:auto;user-select:text;
  -webkit-user-select:text;scroll-behavior:smooth}
main{max-width:1180px;margin:0 auto;padding:clamp(24px,5cqh,60px) clamp(20px,5cqw,64px) 90px}.ask{font-weight:600;
  font-size:clamp(17px,1.5cqw,21px)}
h1{font-weight:800;font-size:clamp(38px,6.3cqw,88px);line-height:1.0;letter-spacing:-.035em;margin:14px 0 20px;min-height:3em;
  text-wrap:balance}h1 mark{background:linear-gradient(#ffd400,#ffd400) 0 92%/100% .17em no-repeat;color:inherit}
.sure{font-size:clamp(19px,1.9cqw,26px);line-height:1.32;max-width:27em;text-wrap:pretty}h2{font-weight:800;
  font-size:clamp(25px,2.7cqw,38px);letter-spacing:-.02em;line-height:1.1;margin:clamp(44px,8cqh,84px) 0 8px}
.plot{margin-top:18px;position:relative}.scale{display:grid;grid-template-columns:minmax(200px,31%) 1fr 92px;height:30px;
  font-size:15px}.scale div{position:relative;grid-column:2}.scale span{position:absolute;transform:translateX(-50%);
  white-space:nowrap}
.src{border-top:1px solid #c9ced8}.src>button{display:grid;grid-template-columns:minmax(200px,31%) 1fr 92px;align-items:center;
  width:100%;min-height:58px;text-align:left}.src .who{font-weight:600;line-height:1.2;padding-right:12px}.src .who small{
  display:block;font-weight:450;font-size:15px;color:#4a5261}
.rail{position:relative;height:58px}.rail:before{content:"";position:absolute;left:var(--one);top:-1px;bottom:0;width:1.5px;
  background:#0c0f14}.rail i{position:absolute;height:3px;top:28px;transition:all .35s cubic-bezier(.2,.8,.2,1)}.rail b{
  position:absolute;top:29.5px;transform:translate(-50%,-50%);transition:all .35s cubic-bezier(.2,.8,.2,1)}
.off .rail i,.off .rail b,.off .who{opacity:.28}.val{text-align:right;font-weight:700;font-size:20px}.off .val{opacity:.28}
.more{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s cubic-bezier(.2,.8,.2,1)}.open .more{
  grid-template-rows:1fr}.more>div{overflow:hidden}.more .in{padding:4px 0 24px;display:grid;grid-template-columns:1fr 1fr 250px;
  gap:10px 34px}.more p b{display:block;font-weight:700}.more p:nth-child(1) b{color:${FOR}}.more p:nth-child(2) b{color:${AGAINST}}
.more label{display:grid;font-size:16px}.more input{appearance:none;-webkit-appearance:none;height:34px;width:100%;touch-action:none}
  input::-webkit-slider-runnable-track{height:3px;background:#0c0f14}input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;
  height:24px;margin-top:-11px;background:#ffd400;border:2px solid #0c0f14}input::-moz-range-track{height:3px;background:#0c0f14}
  input::-moz-range-thumb{width:20px;height:20px;border-radius:0;background:#ffd400;border:2px solid #0c0f14}
.use{justify-self:start;font-weight:700;min-height:44px;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}
.all{display:grid;grid-template-columns:minmax(200px,31%) 1fr 92px;align-items:center;border-top:2px solid #0c0f14;
  border-bottom:2px solid #0c0f14;min-height:76px;font-weight:800;font-size:20px}.all .rail{height:76px}.all svg{position:absolute;
  inset:0;width:100%;height:100%;overflow:visible}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:26px 40px;margin-top:22px}.cols b{display:block;font-weight:700;
  font-size:20px;line-height:1.25;margin-bottom:6px}.say{margin-top:18px;max-width:36em;font-size:19px}
@container app (max-width:760px){.scale,.src>button,.all{grid-template-columns:1fr 60px}
  .scale div,.rail{grid-column:1/-1!important;grid-row:2}.scale{height:44px;font-size:14px}.src>button{padding-top:12px}.rail{
  height:44px}.rail i{top:20px}.rail b{top:21.5px}.all .rail{height:62px}.all{padding-top:12px}.more .in,.cols{
  grid-template-columns:1fr}h1{min-height:4em}}`;

export function open(el) {
  fonts('Schibsted');
  const X = (v) => (at(v) * 100).toFixed(2) + '%';
  const scale = `<div class="scale"><div>${[
    [0.7, '0.70'],
    [1, 'Pays for itself'],
    [1.5, '1.50'],
    [2, '2.00'],
    [2.7, '2.70'],
  ]
    .map(([v, s]) => `<span style="left:${X(v)}${v === 1 ? ';font-weight:700' : ''}">${s}</span>`)
    .join('')}</div></div>`;
  const st = stage(
    el,
    CSS,
    `<main style="--one:${X(1)}"><p class="ask">Should the city keep its night buses?</p><h1 aria-live="polite"></h1><p class="sure"></p>
    <h2>What each source says</h2><p class="say">Money back for every 1 spent. Tap a source to see why we believe it, to trust it less, or to leave it out. The answer above follows.</p>
    <div class="plot">${scale}${SOURCES.map(
      (
        s,
      ) => `<section class="src" data-id="${s.id}"><button aria-expanded="false"><span class="who">${s.who}<small>${s.n}</small></span><span class="rail"><i></i><b></b></span><span class="val">${two(s.back)}</span></button>
      <div class="more"><div><div class="in"><p><b>Why it counts</b>${s.good}</p><p><b>Why to doubt it</b>${s.bad}</p><label>How far do you trust it?<input type="range" min="0.05" max="1" step="0.01" value="${s.trust}"><button class="use">Leave it out</button></label></div></div></div></section>`,
    ).join('')}
      <div class="all"><span>Together</span><span class="rail"><svg preserveAspectRatio="none" viewBox="0 0 1000 76"><path fill="#ffd400" stroke="#0c0f14" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></span><span class="val"></span></div></div>
    <h2>What we still don\u2019t know</h2><div class="cols"><p><b>Who would stay at home?</b>Nobody has asked people who never learned that the buses run. We would start there: 600 calls, two weeks.</p><p><b>Is winter different?</b>The wards were counted in one mild winter. A hard one could change the numbers either way.</p><p><b>What does safety cost?</b>Two sources mention it, none puts a price on it. It is left out, not counted as zero.</p></div>
    <h2>How we did it</h2><p class="say">We read 214 documents and kept these eight, because each one counts something that can be checked. Exact and trusted sources weigh more. Where sources disagree, the range grows. The taxi ledger and the audit speak against the buses, and they stay in.</p></main>`,
  );
  const { $, $$ } = st,
    use = SOURCES.map((s) => ({ ...s, on: true })),
    cur = { back: 1.4, lo: 1.1, hi: 1.7 };
  let goal = null,
    said = '';
  const update = () => {
    const list = use.filter((s) => s.on),
      v = verdict((goal = pool(list)), list.length);
    if (v.a !== said) {
      said = v.a;
      const h = $('h1');
      h.textContent = '';
      const m = v.a.match(/\d\.\d\d/);
      if (m) h.append(v.a.slice(0, m.index), Object.assign(document.createElement('mark'), { textContent: m[0] }), v.a.slice(m.index + 4));
      else h.textContent = v.a;
    }
    $('.sure').textContent = v.sure;
    $$('.src').forEach((o, i) => {
      const s = use[i],
        size = s.on ? 9 + 17 * s.trust : 8,
        c = s.back > 1 ? FOR : AGAINST,
        [line, box] = [o.querySelector('i'), o.querySelector('.rail b')];
      Object.assign(line.style, { left: X(s.lo), width: `calc(${X(s.hi)} - ${X(s.lo)})`, background: c });
      Object.assign(box.style, { left: X(s.back), width: size + 'px', height: size + 'px', background: c });
      o.classList.toggle('off', !s.on);
      o.querySelector('.use').textContent = s.on ? 'Leave it out' : 'Bring it back';
    });
  };
  $$('.src').forEach((o, i) => {
    const b = o.querySelector('button');
    st.on(b, 'click', () => {
      const y = o.classList.toggle('open');
      b.setAttribute('aria-expanded', y);
    });
    st.on(o.querySelector('input'), 'input', (e) => {
      use[i].trust = +e.target.value;
      use[i].on = true;
      update();
    });
    st.on(o.querySelector('.use'), 'click', () => {
      use[i].on = !use[i].on;
      update();
    });
  });
  update();
  st.loop((dt) => {
    const k = 1 - Math.exp(-dt * 9),
      g = goal || { back: 1, lo: 1, hi: 1 };
    if (Math.abs(cur.back - g.back) + Math.abs(cur.lo - g.lo) + Math.abs(cur.hi - g.hi) < 1e-4) return;
    for (const n in cur) cur[n] = mix(cur[n], g[n], k);
    const x = (v) => at(v) * 1000;
    $('.all path').setAttribute('d', `M${x(cur.lo)} 38L${x(cur.back)} 18L${x(cur.hi)} 38L${x(cur.back)} 58Z`);
    $('.all .val').textContent = goal ? two(cur.back) : '';
  });
  return { close: st.close };
}
