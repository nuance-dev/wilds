// What three young companies ship today: a product site, a flat search and a slide. Laid out once at 1920 x 1200 and scaled as a whole.
//   Sorrel: tap for night and day.   Lintel: tap a price or a row to see that flat.   Tansy: tap for the wordy slide, and back.
import { fonts, stage } from './kit.js';

const [W, H] = [1920, 1200];
function sheet(el, css, html) {
  const st = stage(el, `.app{background:var(--edge,#fff)}.page{position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;transform-origin:0 0}${css}`, html);
  st.size(st.host, (w, h) => {
    const k = Math.min(w / W, h / H);
    for (const p of st.$$('.page')) p.style.transform = `translate(${(w - W * k) / 2}px,${(h - H * k) / 2}px) scale(${k})`;
  });
  return st;
}
const near = (st, e) => {
  const b = st.$('.page').getBoundingClientRect(),
    keyed = !e.clientX && !e.clientY;
  return keyed ? [W / 2, H / 2] : [((e.clientX - b.x) / b.width) * W, ((e.clientY - b.y) / b.height) * H];
};
const close = (st) => ({ close: () => st.close() });

// ---- Sorrel, the bank account for people who work for themselves
const SORREL = `.page{--bg:#f7f9f5;--ink:#0f1a12;--soft:#5b685e;--in:#dfe6dc;--inink:#0f1a12;--you:#0f6b3c;--youink:#f3fff5;--tax:#f0532d;--taxink:#fff6f0;--pen:#f6bd33;--line:#0f1a1218;
  background:var(--bg);color:var(--ink);font:500 26px/1.4 "W Instrument";cursor:pointer}
.dark{--bg:#0a0f0c;--ink:#eff6ee;--soft:#93a398;--in:#1b241e;--inink:#dbe6dc;--you:#8df0a6;--youink:#08200f;--tax:#ff7a4d;--taxink:#2a0b02;--pen:#ffd563;--line:#eff6ee1c;
  clip-path:circle(0 at var(--x,50%) var(--y,50%));transition:clip-path .7s cubic-bezier(.65,0,.2,1)}
.night .dark{clip-path:circle(2300px at var(--x,50%) var(--y,50%))}
nav{position:absolute;inset:0 0 auto;height:112px;padding:0 88px;display:flex;align-items:center;gap:52px;font-size:25px}
.logo{display:flex;align-items:center;gap:14px;font:700 38px "W Funnel";letter-spacing:-.03em;margin-right:28px}.logo svg{width:38px;height:38px}
nav .r{margin-left:auto;display:flex;align-items:center;gap:40px}
.btn{background:var(--ink);color:var(--bg);border-radius:14px;padding:15px 28px 16px;font-weight:600}
h1{position:absolute;left:82px;top:178px;font:640 156px/.98 "W Funnel";letter-spacing:-.043em}
.sub{position:absolute;left:88px;top:526px;display:flex;align-items:center;gap:36px;font-size:30px;color:var(--soft)}
.sub .btn{font-size:28px;padding:20px 34px 21px;border-radius:16px;background:var(--you);color:var(--youink)}
svg.flow{position:absolute;left:0;top:74px;width:1920px;height:1080px}
.t{font:600 30px "W Instrument";letter-spacing:-.01em}.n{font:640 34px "W Funnel";letter-spacing:-.02em}
.big{font:640 92px "W Funnel";letter-spacing:-.045em}.mid{font:640 50px "W Funnel";letter-spacing:-.035em}
.pill{position:absolute;left:905px;top:876px;transform:translate(-50%,-50%);background:var(--bg);color:var(--ink);border-radius:99px;padding:15px 28px 16px;font:600 27px "W Instrument";white-space:nowrap;
  box-shadow:0 0 0 1px var(--line),0 14px 34px #0002}
@media(prefers-reduced-motion:reduce){.dark{transition:none}}`;
const euro = (n) => '€' + n.toLocaleString('en');
// money comes in on the left, is split where it lands, and leaves in three parts as wide as they are large
function flow() {
  const k = 0.0508,
    [X1, X2, X3, mid] = [770, 905, 1330, 802],
    paid = [['Studio Noor', 3200], ['Field and Co', 1450], ['Maison Ito', 980], ['Print sales', 270]],
    kept = [['Yours', 4012, 'you', 'youink', 'big'], ['Tax', 1416, 'tax', 'taxink', 'mid'], ['Pension', 472, 'pen', 'ink', 'n']],
    all = 5900 * k,
    top = mid - all / 2,
    tall = paid.map((p) => Math.max(p[1] * k, 14));
  const band = (x0, x1, ya, ha, yb, hb, fill, from, to) => {
    const m = (x0 + x1) / 2;
    return `<path fill="var(--${fill})" d="M${from} ${ya}H${x0}C${m} ${ya} ${m} ${yb} ${x1} ${yb}H${to}V${yb + hb}H${x1}C${m} ${yb + hb} ${m} ${ya + ha} ${x0} ${ya + ha}H${from}Z"/>`;
  };
  let s = '',
    a = top,
    y = mid - (tall.reduce((q, v) => q + v) + 78) / 2;
  paid.forEach(([name, v], i) => {
    const h = v * k,
      w = tall[i],
      small = w < 40,
      ink = small ? 'soft' : 'inink';
    s += band(430, X1, y, w, a, h, 'in', 0, X2 + 1);
    s += `<text class="t" x="88" y="${small ? y + w + 34 : y + w / 2 + 11}" fill="var(--${ink})">${name}</text>`;
    s += `<text class="n" x="${small ? 250 : 318}" y="${small ? y + w + 35 : y + w / 2 + 12}" fill="var(--${ink})">${euro(v)}</text>`;
    y += w + 26;
    a += h;
  });
  y = mid - (all + 82) / 2;
  a = top;
  kept.forEach(([name, v, fill, ink, cls], i) => {
    const h = v * k,
      c = y + h / 2;
    s += band(X2 + 90, X3, a, h, y, h, fill, X2, W);
    s +=
      i < 2
        ? `<text class="${i ? 't' : 'mid'}" x="1400" y="${c + (i ? 11 : 17)}" fill="var(--${ink})">${name}</text><text text-anchor="end" class="${cls}" x="1832" y="${c + (i ? 17 : 31)}" fill="var(--${ink})">${euro(v)}</text>`
        : `<text class="t" x="1400" y="${y + h + 40}" fill="var(--ink)">${name}</text><text text-anchor="end" class="n" x="1832" y="${y + h + 41}" fill="var(--ink)">${euro(v)}</text>`;
    y += h + 34;
    a += h;
  });
  return s;
}
const LEAF = 'M20 2C32 8 37 18 32 28c-2 4-6 7-10 8V18h-4v18c-4-1-8-4-10-8C3 18 8 8 20 2Z';
const site = () => `<nav><span class="logo"><svg viewBox="0 0 40 40"><path d="${LEAF}" fill="var(--you)"/></svg>Sorrel</span><span>Account</span><span>Taxes</span><span>Invoices</span><span>Pricing</span>
<span class="r"><span>Log in</span><span class="btn">Open an account</span></span></nav><h1>Paid today.<br>Tax already set aside.</h1>
<div class="sub"><span class="btn">Open an account</span><span>The bank account for people who work for themselves.</span></div>
<svg class="flow" viewBox="0 0 1920 1080">${flow()}</svg><div class="pill">Split the moment it lands</div>`;
export const sorrel = {
  ready: () => fonts('Funnel', 'Instrument'),
  open(el) {
    const st = sheet(el, SORREL, `<div class="page">${site()}</div><div class="page dark" aria-hidden="true">${site()}</div>`);
    st.app.style.setProperty('--edge', '#f7f9f5');
    st.on(st.app, 'click', (e) => {
      const [x, y] = near(st, e),
        dark = st.$('.dark');
      // night spreads from where it was touched, and goes back to there
      dark.style.setProperty('--x', x + 'px');
      dark.style.setProperty('--y', y + 'px');
      dark.getBoundingClientRect();
      st.app.style.setProperty('--edge', st.app.classList.toggle('night') ? '#0a0f0c' : '#f7f9f5');
    });
    return close(st);
  },
};

// ---- Lintel, flats to rent. Every flat is shown by its plan
const LINTEL = `.page{--ink:#0b1230;--soft:#5d6480;--blue:#0068f5;--line:#0b123016;--sun:#ffd21f;background:#fff;color:var(--ink);font:500 27px/1.35 "W Rethink"}
nav{position:absolute;z-index:5;left:0;right:0;top:0;height:116px;padding:0 64px;display:flex;align-items:center;gap:26px;background:#fff;border-bottom:2px solid var(--line)}
.logo{display:flex;align-items:center;gap:15px;font:750 42px "W Rethink";letter-spacing:-.045em;margin-right:36px}.logo svg{width:40px;height:40px}
.f{border:2px solid #0b123026;border-radius:14px;padding:13px 24px 14px;font-weight:600}.f.on{background:var(--ink);border-color:var(--ink);color:#fff}
.save{margin-left:auto;background:var(--blue);color:#fff;border-radius:14px;padding:15px 28px 16px;font-weight:650}
.save,.go,.row{transition:transform .16s,background .2s}.save:active,.go:active{transform:scale(.97)}
.list{position:absolute;left:64px;right:64px;top:150px;transition:opacity .25s}.list h1{font:700 62px/1.1 "W Rethink";letter-spacing:-.045em;margin-bottom:26px}
.row{display:grid;grid-template-columns:300px 1fr 330px 250px;align-items:center;width:100%;height:236px;border-top:2px solid var(--line);text-align:left}
.row .p{height:188px;width:260px}.row h2{font:680 38px/1.2 "W Rethink";letter-spacing:-.03em}.row p,.row .m{color:var(--soft)}.row b{font:720 46px "W Rethink";letter-spacing:-.04em;text-align:right}
@media(hover:hover){.row:hover{background:linear-gradient(90deg,#0000,#e7eaf480 20% 80%,#0000)}.save:hover,.go:hover{background:#0057d0}.tag:hover rect{fill:#26305c}}
svg.map{position:absolute;left:0;top:116px;width:1920px;height:1084px;opacity:0;visibility:hidden;transition:opacity .35s,visibility .35s}
.tag{cursor:pointer}.tag g{transition:transform .28s cubic-bezier(.2,.9,.3,1.2)}.tag rect{fill:var(--ink);transition:fill .2s}.tag path{fill:var(--ink);transition:fill .2s}
.tag text{fill:#fff;font:700 31px "W Rethink";letter-spacing:-.02em;text-anchor:middle}
.tag.s g{transform:scale(1.5)}.tag.s rect,.tag.s path{fill:var(--sun)!important}.tag.s text{fill:var(--ink)}
.wa{font:600 34px "W Rethink";fill:#cfdaff;letter-spacing:.02em}
.card{position:absolute;left:64px;top:186px;width:560px;height:850px;border-radius:26px;background:#fff;padding:36px 38px;box-shadow:0 30px 70px #0b123038;opacity:0;visibility:hidden;
  transform:translateY(40px);transition:opacity .3s,visibility .3s,transform .45s cubic-bezier(.2,.8,.2,1)}
.card .p{width:484px;height:440px}.card b{font:740 88px/1 "W Rethink";letter-spacing:-.055em;display:block;margin-top:34px}.card b i{font:500 30px "W Rethink";letter-spacing:-.01em;color:var(--soft)}
.card h2{font:680 40px "W Rethink";letter-spacing:-.03em;margin-top:16px}.card p{color:var(--soft);font-size:28px}
.card .go{display:block;width:100%;margin-top:28px;background:var(--blue);color:#fff;border-radius:16px;text-align:center;padding:19px;font-weight:650;font-size:30px}
.mapped .list{opacity:0;pointer-events:none}.mapped .map,.mapped .card{opacity:1;visibility:visible;transform:none}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
// rooms in metres [x, y, w, h, name, colour], doors, windows
const [ROOM, COOK, BATH, HALL] = ['#e9efff', '#fff3c4', '#d9f3ea', '#f6f7fb'];
const PLANS = [
  {
    w: 11,
    h: 8,
    rooms: [[0, 0, 5, 5, 'Living', ROOM], [5, 0, 3, 3.4, 'Kitchen', COOK], [8, 0, 3, 5, 'Bed', ROOM], [0, 5, 4, 3, 'Bed', ROOM], [4, 5, 2.6, 3, 'Bath', BATH], [6.6, 5, 4.4, 3, 'Study', ROOM], [5, 3.4, 3, 1.6, '', HALL]],
    doors: [[5, 3.7, 'v'], [8, 3.7, 'v'], [4.1, 5, 'h'], [6.8, 5, 'h'], [6.9, 3.4, 'h']],
    panes: [[1, 0, 3, 'h'], [5.7, 0, 1.6, 'h'], [8.6, 0, 1.8, 'h'], [1, 8, 2, 'h'], [7.6, 8, 2.4, 'h'], [0, 1.4, 2.2, 'v']],
  },
  {
    w: 10,
    h: 7,
    rooms: [[0, 0, 6, 4, 'Living', ROOM], [6, 0, 4, 4, 'Bed', ROOM], [0, 4, 3, 3, 'Kitchen', COOK], [3, 4, 2.6, 3, 'Bath', BATH], [5.6, 4, 4.4, 3, 'Bed', ROOM]],
    doors: [[1, 4, 'h'], [4, 4, 'h'], [6, 2.6, 'v'], [5.7, 4, 'h']],
    panes: [[1, 0, 3, 'h'], [7, 0, 2, 'h'], [7, 7, 2, 'h'], [0.6, 7, 1.6, 'h']],
  },
  {
    w: 12,
    h: 7,
    rooms: [[0, 0, 4, 4, 'Bed', ROOM], [4, 0, 5, 7, 'Living', ROOM], [9, 0, 3, 3.6, 'Kitchen', COOK], [0, 4, 4, 3, 'Bath', BATH], [9, 3.6, 3, 3.4, 'Bed', ROOM]],
    doors: [[4, 2.6, 'v'], [4, 4.6, 'v'], [9, 2.2, 'v'], [9, 4.2, 'v']],
    panes: [[0.8, 0, 2.2, 'h'], [5, 0, 3, 'h'], [5, 7, 3, 'h'], [12, 4.4, 1.8, 'v']],
  },
  {
    w: 9,
    h: 8,
    rooms: [[0, 0, 5, 4.4, 'Living', ROOM], [5, 0, 4, 4.4, 'Bed', ROOM], [0, 4.4, 3, 3.6, 'Kitchen', COOK], [3, 4.4, 2.4, 3.6, 'Bath', BATH], [5.4, 4.4, 3.6, 3.6, 'Bed', ROOM]],
    doors: [[1, 4.4, 'h'], [3.6, 4.4, 'h'], [5, 3, 'v'], [5.6, 4.4, 'h']],
    panes: [[1, 0, 3, 'h'], [6, 0, 2, 'h'], [6.2, 8, 2, 'h']],
  },
];
function plan(P, names) {
  const t = names ? 0.2 : 0.3,
    L = 0.9,
    ink = '#0b1230',
    box = (r, more) => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" ${more}/>`;
  let s = P.rooms.map((r) => box(r, `fill="${r[5]}"`)).join('') + P.rooms.map((r) => box(r, `fill="none" stroke="${ink}" stroke-width="${t}"`)).join('');
  s += box([0, 0, P.w, P.h], `fill="none" stroke="${ink}" stroke-width="${t * 1.7}"`);
  for (const [x, y, o] of P.doors) {
    const swing = o === 'h' ? `M${x} ${y}v${L}A${L} ${L} 0 0 0 ${x + L} ${y}` : `M${x} ${y}h${L}A${L} ${L} 0 0 1 ${x} ${y + L}`;
    s += `<path d="M${x} ${y}${o}${L}" stroke="#fff" stroke-width="${t * 1.15}"/><path d="${swing}" fill="none" stroke="${ink}" stroke-width=".05"/>`;
  }
  for (const [x, y, l, o] of P.panes) s += `<path d="M${x} ${y}${o}${l}" stroke="#0068f5" stroke-width="${t * 1.7}"/><path d="M${x} ${y}${o}${l}" stroke="#fff" stroke-width="${t * 0.5}"/>`;
  if (names)
    for (const [x, y, w, h, n] of P.rooms) if (n) s += `<text x="${x + w / 2}" y="${y + h / 2 + 0.18}" text-anchor="middle" font-family="W Rethink" font-weight="600" font-size=".56" fill="${ink}">${n}</text>`;
  return `<svg class="p" viewBox="-.3 -.3 ${P.w + 0.6} ${P.h + 0.6}" preserveAspectRatio="${names ? 'xMidYMid' : 'xMinYMid'}">${s}</svg>`;
}
// where on the map, a month, street, rooms and size, quarter, plan
const FLATS = [
  [1290, 700, '1,240', 'Canal Street 18', '4 rooms, 88 m², third floor', 'Old Harbour', 0],
  [1000, 470, '980', 'Weaver Lane 5', '3 rooms, 70 m², ground floor', 'Weaver Quarter', 1],
  [1690, 420, '1,560', 'Mill Quay 41', '3 rooms, 84 m², fifth floor', 'Mill Island', 2],
  [820, 300, '1,120', 'Linden Square 7', '3 rooms, 72 m², second floor', 'Linden', 3],
  [1010, 210, '890', 'Weaver Lane 32', '3 rooms, 64 m², first floor', '', 1],
  [1230, 320, '1,310', 'Garden Row 9', '4 rooms, 86 m², second floor', '', 0],
  [1460, 170, '1,090', 'North Quay 3', '3 rooms, 74 m², fourth floor', '', 3],
  [1540, 560, '1,350', 'Harbour Steps 12', '3 rooms, 80 m², third floor', '', 2],
  [1780, 660, '1,190', 'Mill Quay 8', '3 rooms, 71 m², first floor', '', 1],
  [1690, 850, '940', 'Orchard Lane 21', '3 rooms, 68 m², ground floor', '', 3],
  [1330, 880, '1,060', 'Canal Street 60', '3 rooms, 73 m², second floor', '', 1],
  [1010, 900, '1,270', 'Bell Yard 2', '4 rooms, 85 m², first floor', '', 0],
  [760, 830, '870', 'Linden Square 30', '3 rooms, 61 m², fifth floor', '', 3],
  [1840, 300, '1,420', 'Mill Quay 77', '3 rooms, 83 m², sixth floor', '', 2],
];
// the town: rings of streets around a harbour, a little uneven, cut by a river
function town() {
  let seed = 11;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    at = (r, a) => {
      const k = 1 + 0.05 * Math.sin(3 * a + 1) + 0.035 * Math.sin(5 * a + r / 170);
      return [1310 + Math.cos(a) * r * k * 1.12, 520 + Math.sin(a) * r * k * 0.94];
    },
    block = (q, gap, fill) => {
      const mx = q.reduce((s, p) => s + p[0], 0) / q.length,
        my = q.reduce((s, p) => s + p[1], 0) / q.length,
        P = q.map(([x, y]) => {
          const l = Math.hypot(x - mx, y - my) || 1,
            k = Math.max(0.1, (l - gap) / l);
          return (mx + (x - mx) * k).toFixed(1) + ' ' + (my + (y - my) * k).toFixed(1);
        });
      return `<path fill="${fill}" d="M${P.join('L')}Z"/>`;
    },
    along = (P) => {
      let d = `M${P[0]}`;
      for (let i = 0; i < P.length - 1; i++) {
        const [p, a, b] = [P[i - 1] || P[i], P[i], P[i + 1]],
          n = P[i + 2] || b;
        d += `C${a[0] + (b[0] - p[0]) / 6} ${a[1] + (b[1] - p[1]) / 6} ${b[0] - (n[0] - a[0]) / 6} ${b[1] - (n[1] - a[1]) / 6} ${b[0]} ${b[1]}`;
      }
      return d;
    },
    PARKS = new Set(['3 1', '3 2', '5 15', '5 16', '5 17', '6 24', '2 9', '7 18']),
    rings = [70, 150, 235, 330, 440, 560, 700, 860, 1040, 1240, 1460];
  let m = '<rect width="1920" height="1084" fill="#fff"/>';
  for (let i = 0; i < rings.length - 1; i++) {
    const n = 6 + i * 4,
      [r0, r1] = [rings[i], rings[i + 1]];
    for (let j = 0; j < n; j++) {
      const a0 = i * 0.13 + (j / n) * 6.2832,
        a1 = i * 0.13 + ((j + 1) / n) * 6.2832,
        half = (a0 + a1) / 2;
      if (PARKS.has(`${i} ${j}`)) {
        m += block([at(r0, a0), at(r0, half), at(r0, a1), at(r1, a1), at(r1, half), at(r1, a0)], 6, '#a8e6b4');
        continue;
      }
      const deep = r1 - r0 > 130 ? 3 : 2;
      for (let p = 0; p < 2; p++)
        for (let q = 0; q < deep; q++) {
          const [b0, b1] = [a0 + ((a1 - a0) * p) / 2, a0 + ((a1 - a0) * (p + 1)) / 2],
            [q0, q1] = [r0 + ((r1 - r0) * q) / deep, r0 + ((r1 - r0) * (q + 1)) / deep];
          m += block([at(q0, b0), at(q0, b1), at(q1, b1), at(q1, b0)], q && p ? 5.5 : 6.5, ['#e7eaf4', '#eceff7', '#e1e5f1', '#e7eaf4'][Math.floor(R() * 4)]);
        }
    }
  }
  const river = along([[2010, 40], [1720, 190], [1500, 330], [1290, 560], [1010, 690], [760, 640], [430, 760], [-80, 700]]),
    canal = 'M1330 520C1380 700 1500 800 1560 1000L1592 1120',
    line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  m += line(canal, '#fff', 62) + line(river, '#fff', 146) + line(canal, '#0068f5', 42) + line(river, '#0068f5', 122);
  for (const [x, y, a, l] of [[1655, 232, 58, 82], [1392, 440, 52, 82], [1130, 652, 72, 82], [880, 652, 100, 82], [1452, 756, -38, 36]])
    m += `<rect transform="translate(${x} ${y}) rotate(${a})" x="${-l}" y="-10" width="${l * 2}" height="20" fill="#fff"/>`;
  return m + '<path id="up" d="M1690 212C1760 170 1830 140 1910 100" fill="none"/><text class="wa" dy="12"><textPath href="#up" startOffset="24%">Norr</textPath></text>';
}
const tag = ([x, y, price], i) =>
  `<g class="tag" data-i="${i}" transform="translate(${x} ${y})"><g><rect x="-64" y="-66" width="128" height="58" rx="15" style="filter:drop-shadow(0 6px 7px #0b123047)"/><path d="M-13 -9L0 6L13 -9Z"/><text y="-26">€${price}</text></g></g>`;
export const lintel = {
  ready: () => fonts('Rethink'),
  open(el) {
    const st = sheet(
        el,
        LINTEL,
        `<div class="page mapped"><nav><button class="logo"><svg viewBox="0 0 40 40"><path d="M2 4h36v9H2zM6 17h9v19H6zM25 17h9v19h-9z" fill="#0068f5"/></svg>Lintel</button>
<span class="f on">Norrhaven</span><span class="f">Up to €1,600</span><span class="f">3 rooms or more</span><span class="f">From February</span><button class="save">Save search</button></nav>
<div class="list"><h1>38 flats to rent</h1>${FLATS.slice(0, 4).map(([, , a, b, c, d, k], i) => `<button class="row" data-i="${i}">${plan(PLANS[k])}<span><h2>${b}</h2><p>${c}</p></span><span class="m">${d}</span><b>€${a}</b></button>`).join('')}</div>
<svg class="map" viewBox="0 0 1920 1084">${town()}${FLATS.map(tag).join('')}</svg><div class="card"></div></div>`,
      ),
      page = st.$('.page');
    const choose = (i) => {
      const [, , price, street, size, , k] = FLATS[i];
      st.$('.card').innerHTML = `${plan(PLANS[k], true)}<b>€${price} <i>a month</i></b><h2>${street}</h2><p>${size}</p><button class="go">Book a visit</button>`;
      for (const t of st.$$('.tag')) t.classList.toggle('s', +t.dataset.i === i);
      st.$('.map').append(st.$('.tag.s')); // in front of its neighbours
    };
    choose(0);
    st.on(st.app, 'click', (e) => {
      const hit = (s) => e.target.closest(s);
      if (hit('.logo')) page.classList.toggle('mapped');
      else if (hit('.save')) hit('.save').textContent = 'Saved';
      else if (hit('.go')) hit('.go').textContent = 'Thursday, 17:30';
      else if (hit('[data-i]')) {
        choose(+hit('[data-i]').dataset.i);
        page.classList.add('mapped');
      }
    });
    return close(st);
  },
};

// ---- Tansy, which answers the phone for clinics: one slide of its deck, before and after "less text"
const TANSY = `.page{cursor:pointer}.a,.b{position:absolute;inset:0;transition:opacity .3s}
.a{background:#fff;color:#2b2024;font:450 31px/1.42 "W Schibsted";padding:78px 90px;opacity:0}
.a h1{font:700 60px/1.1 "W Schibsted";letter-spacing:-.025em;color:#4a0f2b;max-width:1500px}
.a ul{margin:48px 0 0;padding-left:34px;width:980px}.a li{margin-bottom:28px;padding-left:8px}.a li::marker{color:#c33a6b}
.a table{position:absolute;right:90px;top:276px;width:660px;border-collapse:collapse;font-size:27px}.a td,.a th{border:1.5px solid #dccdd3;padding:18px;text-align:left}.a th{background:#f8e6ec;font-weight:700}
.foot{position:absolute;left:90px;right:90px;bottom:52px;display:flex;justify-content:space-between;font:500 24px "W Schibsted";opacity:.72}
.note{position:absolute;right:90px;top:810px;width:660px;font-size:25px;line-height:1.45;color:#7b646d}
.b{background:#ffb3cd;color:#430a24;font-family:"W Bricolage"}.b .top{position:absolute;left:90px;top:80px;font:650 54px "W Bricolage";letter-spacing:-.03em}
.bar{position:absolute;left:0;height:396px;transform-origin:0 0;transition:transform .8s cubic-bezier(.2,.8,.2,1)}
.v{position:absolute;height:396px;display:flex;align-items:center;font:700 300px/1 "W Bricolage";letter-spacing:-.035em;padding-bottom:26px;transition:opacity .4s .25s}
.with{position:absolute;left:1105px;top:808px;font:650 120px/1 "W Bricolage";letter-spacing:-.045em}.b .foot{font:600 28px "W Bricolage";opacity:1}
.wordy .a{opacity:1}.wordy .b{opacity:0}.wordy .bar{transform:scaleX(0);transition:none}.wordy .v{opacity:0;transition:none}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
const ROWS = [['Pilot, 12 clinics', 'Before', 'After'], ['Average wait', '47 min', '4 min'], ['Calls answered', '61%', '99%'], ['Missed visits', '14%', '8%'], ['Desk hours saved', '', '31 / week']];
const SAYS = [
  'Patients currently wait on hold for an average of 47 minutes before reaching reception',
  'Reception teams handle up to 180 calls per day alongside patients at the desk',
  'Tansy picks up every incoming call straight away, day and night, in 14 languages',
  'Routine requests (bookings, changes, repeat prescriptions) are completed end to end',
  'Urgent calls are recognised and passed to a member of staff with a summary',
  'In our pilot, average waiting time went down from 47 minutes to 4 minutes',
  'Clinics can be set up in one afternoon with no new hardware required',
];
const foot = '<div class="foot"><span>Tansy. Seed round</span><span>6</span></div>';
export const tansy = {
  ready: () => fonts('Bricolage', 'Schibsted'),
  open(el) {
    const st = sheet(
      el,
      TANSY,
      `<div class="page"><div class="b"><div class="top">On hold with the clinic</div>
<div class="bar" style="top:206px;width:1920px;background:#430a24"></div><div class="v" style="top:206px;left:74px;color:#ffb3cd">47 min</div>
<div class="bar" style="top:640px;width:163px;background:#e8175d"></div><div class="v" style="top:640px;left:204px;color:#e8175d">4 min</div><div class="with">with Tansy</div>${foot}</div>
<div class="a"><h1>How Tansy reduces waiting times on the phone for clinics and their patients</h1><ul>${SAYS.map((s) => `<li>${s}</li>`).join('')}</ul>
<table>${ROWS.map((r, i) => `<tr>${r.map((c) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table>
<p class="note">Figures from the pilot between March and August. Waiting time measured from the first ring to the start of the conversation.</p>${foot}</div></div>`,
    );
    st.app.style.setProperty('--edge', '#ffb3cd');
    st.on(st.app, 'click', () => st.app.style.setProperty('--edge', st.app.classList.toggle('wordy') ? '#fff' : '#ffb3cd'));
    return close(st);
  },
};
