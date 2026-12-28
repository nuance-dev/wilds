// Harbour market: a spreadsheet that really calculates, and a chart that is the same numbers seen from above.
import { stage, fonts, clamp, mix, type } from './kit.js';

const HEAD = ['Stall', 'Sells', 'Nights', 'Sold a night', 'Price', 'Takings', 'Costs', 'Left', 'Share'];
const FORM = ['text', 'text', 'n', 'n', 'money', 'big', 'big', 'big', 'pct'],
  WIDE = [148, 130, 74, 104, 76, 98, 92, 96, 78];
const STALLS = [
  ['Smoke & Salt', 'Grilled fish', 22, 118, 9.5],
  ['Bao Bao', 'Steamed buns', 24, 164, 6],
  ['Two Pans', 'Pancakes', 18, 141, 5.5],
  ['The Pickle Man', 'Pickles', 24, 52, 7],
  ['Oyster Row', 'Oysters', 12, 74, 14],
  ['Little Fire', 'Dumplings', 20, 132, 7.5],
  ['Cold Front', 'Ice cream', 16, 156, 4.5],
  ['Green Hour', 'Cut fruit', 21, 66, 5],
  ['Pepper Street', 'Noodles', 23, 151, 8.5],
  ['Lantern Tea', 'Tea', 24, 88, 3.5],
  ['Crust', 'Flatbread', 19, 97, 8],
  ['Sugar Smith', 'Spun sugar', 15, 61, 4],
];
const N = STALLS.length,
  LAST = N + 1,
  SUM = N + 2,
  COLS = 'ABCDEFGHI',
  ROWS = N + 5;
const INK = '#101410',
  GREEN = '#0a6b3d',
  LIME = '#d5f04e',
  REFS = ['#0a6b3d', '#d4491c', '#1b62c4', '#a8287a'];

function fresh() {
  const c = {};
  HEAD.forEach((h, i) => (c[COLS[i] + 1] = h));
  STALLS.forEach((s, i) => {
    const r = i + 2;
    s.forEach((v, k) => (c[COLS[k] + r] = String(v)));
    c['F' + r] = `=C${r}*D${r}*E${r}`;
    c['G' + r] = `=C${r}*$C$${SUM + 1}+F${r}*$C$${SUM + 2}`;
    c['H' + r] = `=F${r}-G${r}`;
    c['I' + r] = `=H${r}/H$${SUM}`;
  });
  c['A' + SUM] = 'Together';
  c['C' + SUM] = `=SUM(C2:C${LAST})`;
  c['D' + SUM] = `=AVERAGE(D2:D${LAST})`;
  c['E' + SUM] = `=AVERAGE(E2:E${LAST})`;
  for (const k of 'FGH') c[k + SUM] = `=SUM(${k}2:${k}${LAST})`;
  c['I' + SUM] = `=SUM(I2:I${LAST})`;
  c['A' + (SUM + 1)] = 'Rent a night';
  c['C' + (SUM + 1)] = '180';
  c['A' + (SUM + 2)] = 'Market fee';
  c['C' + (SUM + 2)] = '0.12';
  c['A' + (SUM + 3)] = 'Best stall leaves';
  c['C' + (SUM + 3)] = `=MAX(H2:H${LAST})`;
  return c;
}

// formulas: + - * / ^ & comparisons, ranges, and the functions people use most
class Oops extends Error {}
const flat = (a) => a.flat(9).filter((v) => typeof v === 'number');
const FN = {
  SUM: (a) => flat(a).reduce((x, y) => x + y, 0),
  AVERAGE: (a) => {
    const f = flat(a);
    if (!f.length) throw new Oops('Nothing to average');
    return FN.SUM(f) / f.length;
  },
  MIN: (a) => Math.min(...flat(a)),
  MAX: (a) => Math.max(...flat(a)),
  COUNT: (a) => flat(a).length,
  ROUND: ([x, n = 0]) => Math.round(x * 10 ** n) / 10 ** n,
  IF: ([c, a, b = 0]) => (c ? a : b),
  ABS: ([x]) => Math.abs(x),
  MEDIAN: (a) => {
    const f = flat(a).sort((x, y) => x - y),
      m = f.length >> 1;
    return f.length % 2 ? f[m] : (f[m - 1] + f[m]) / 2;
  },
};
const TOKEN = /\s*(\$?[A-Z]+\$?\d+|[A-Z]+(?=\()|\d+\.?\d*%?|\.\d+|"[^"]*"|<=|>=|<>|[-+*/^&()=<>,;:])/giy;
export function calculate(cells) {
  const seen = {},
    busy = new Set();
  const value = (id) => {
    if (id in seen) {
      if (seen[id] instanceof Oops) throw new Oops(seen[id].message);
      return seen[id];
    }
    if (busy.has(id)) throw new Oops('Goes in a circle');
    busy.add(id);
    try {
      seen[id] = read(cells[id] ?? '');
    } catch (e) {
      seen[id] = e instanceof Oops ? e : new Oops('Can\u2019t read this');
    }
    busy.delete(id);
    return value(id);
  };
  const read = (s) => {
    if (s[0] !== '=') {
      const n = Number(s.replace(/,/g, '').replace(/%$/, ''));
      return s.trim() === '' ? '' : isNaN(n) ? s : /%$/.test(s) ? n / 100 : n;
    }
    const t = [];
    TOKEN.lastIndex = 1;
    for (let m; TOKEN.lastIndex < s.length; t.push(m[1].toUpperCase())) {
      const at = TOKEN.lastIndex;
      if (!(m = TOKEN.exec(s))) {
        if (!s.slice(at).trim()) break;
        throw new Oops('Can\u2019t read this');
      }
    }
    let i = 0;
    const eat = (x) => t[i] === x && ++i,
      need = (x) => {
        if (!eat(x)) throw new Oops('Missing ' + x);
      };
    const num = (v) => {
      if (v === '') return 0;
      if (typeof v !== 'number') throw new Oops('Not a number');
      return v;
    };
    const atom = () => {
      const k = t[i++];
      if (k === undefined) throw new Oops('Not finished');
      if (k === '-') return -num(atom());
      if (k === '+') return num(atom());
      if (k === '(') {
        const v = cmp();
        need(')');
        return v;
      }
      if (k[0] === '"') return k.slice(1, -1);
      if (/^[\d.]/.test(k)) return k.endsWith('%') ? parseFloat(k) / 100 : parseFloat(k);
      if (t[i] === '(') {
        const f = FN[k],
          a = [];
        if (!f) throw new Oops('No function ' + k);
        i++;
        if (!eat(')')) {
          do a.push(cmp());
          while (eat(',') || eat(';'));
          need(')');
        }
        return f(a);
      }
      const a = k.replace(/\$/g, '');
      if (!/^[A-Z]+\d+$/.test(a)) throw new Oops('Can\u2019t read this');
      if (!eat(':')) return value(a);
      return span(a, (t[i++] || '').replace(/\$/g, '')).map(value);
    };
    const pow = () => {
      const a = atom();
      return eat('^') ? num(a) ** num(pow()) : a;
    };
    const mul = () => {
      let a = pow();
      for (;;) {
        if (eat('*')) a = num(a) * num(pow());
        else if (eat('/')) {
          const b = num(pow());
          if (!b) throw new Oops('Divides by 0');
          a = num(a) / b;
        } else return a;
      }
    };
    const add = () => {
      let a = mul();
      for (;;) {
        if (eat('+')) a = num(a) + num(mul());
        else if (eat('-')) a = num(a) - num(mul());
        else if (eat('&')) a = String(a) + mul();
        else return a;
      }
    };
    const cmp = () => {
      const a = add(),
        o = t[i];
      if (!['=', '<', '>', '<=', '>=', '<>'].includes(o)) return a;
      i++;
      const b = add();
      return { '=': a === b, '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b, '<>': a !== b }[o];
    };
    const v = cmp();
    if (i < t.length) throw new Oops('Can\u2019t read this');
    return Array.isArray(v) ? v[0] : v;
  };
  const out = {};
  for (const id in cells)
    try {
      out[id] = value(id);
    } catch (e) {
      out[id] = e;
    }
  return out;
}
function span(a, b) {
  const c = [COLS.indexOf(a[0]), COLS.indexOf(b[0])].sort((x, y) => x - y),
    r = [+a.slice(1), +b.slice(1)].sort((x, y) => x - y),
    out = [];
  for (let y = r[0]; y <= r[1]; y++) for (let x = c[0]; x <= c[1]; x++) out.push(COLS[x] + y);
  return out;
}
const money = (v, d = 0) => v.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });
const show = (v, form) =>
  v instanceof Error
    ? v.message
    : typeof v === 'boolean'
      ? v
        ? 'Yes'
        : 'No'
      : typeof v !== 'number'
        ? v
        : form === 'pct'
          ? (v * 100).toFixed(v > 0.9995 ? 0 : 1) + '%'
          : form === 'money'
            ? money(v, 2)
            : form === 'big'
              ? money(v)
              : money(v, v % 1 ? (Math.abs(v) < 10 ? 2 : 1) : 0);
const formOf = (id) => (id === 'C' + (SUM + 2) ? 'pct' : id === 'C' + (SUM + 3) ? 'big' : FORM[COLS.indexOf(id[0])]);

// The chart: how wide is what a stall takes, how full is what it keeps. bars: [{name, take, keep, x, w, k}]
function paintChart(g, w, h, bars, hot, big = true) {
  const f = clamp(Math.min(w / 26, h / 9), 9, 17),
    base = h - (big ? f * 1.9 : 0),
    top = big ? f * 2.6 : h * 0.06,
    H = base - top,
    total = bars.reduce((a, b) => a + b.w, 0) || 1,
    gap = Math.max(1, w * 0.004);
  let x = 0;
  const W = w - gap * (bars.length - 1);
  bars.forEach((b, i) => {
    const bw = (b.w / total) * W,
      y = base - H * clamp(b.k, 0, 1),
      on = i === hot;
    g.fillStyle = on ? '#e9efe2' : '#edf0ea';
    g.fillRect(x, top, bw, H);
    g.fillStyle = b.k < 0 ? '#d4491c' : on ? LIME : GREEN;
    if (b.k < 0) g.fillRect(x, base - 4, bw, 4);
    else g.fillRect(x, y, bw, base - y);
    if (on) {
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.strokeRect(x + 0.75, y + 0.75, bw - 1.5, base - y - 1.5);
    }
    if (big && bw > f * 1.5 && H > f * 8) {
      g.save();
      g.beginPath();
      g.rect(x, top, bw, H);
      g.clip();
      g.translate(x + bw / 2 + f * 0.33, base - f * 0.7);
      g.rotate(-Math.PI / 2);
      type(g, f, 600, 'Archivo');
      g.fillStyle = on || base - y < g.measureText(b.name).width + f ? INK : '#ffffff';
      if (base - y < g.measureText(b.name).width + f) g.translate(base - y, 0);
      g.fillText(b.name, 0, 0);
      g.restore();
    }
    b.at = [x, bw];
    x += bw + gap;
  });
  if (!big) return;
  const b = bars[hot];
  g.fillStyle = INK;
  type(g, f, 500, 'Archivo');
  g.textAlign = 'left';
  g.fillText('Wide: what a stall takes in. Tall: the part it keeps.', 0, h - f * 0.35);
  type(g, f * 1.25, 700, 'Archivo');
  if (b) g.fillText(`${b.name} keeps ${money(Math.max(0, b.keep))} of ${money(b.take)}`, 0, f * 1.4);
}
const barsOf = (val) =>
  STALLS.map((_, i) => {
    const n = (k) => (typeof val[k + (i + 2)] === 'number' ? val[k + (i + 2)] : 0),
      take = Math.max(0, n('F'));
    return { name: String(val['A' + (i + 2)]), take, keep: n('H'), w: take, k: take ? n('H') / take : 0 };
  });

export const ready = () => fonts('Archivo');
let once = null;
export function still(ctx, w, h, t) {
  once ||= calculate(fresh());
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const hot = Math.floor(t / 2.2) % N,
    m = Math.min(w, h) * 0.05,
    wide = w > h,
    tiny = w < 300,
    ch = (h - m * 2) * (tiny ? 0.62 : 0.5),
    bars = barsOf(once);
  ctx.save();
  ctx.translate(m, m);
  paintChart(ctx, w - m * 2, ch, bars, hot, !tiny);
  ctx.restore();
  const cols = tiny ? [0, 7] : wide ? [0, 2, 3, 4, 5, 6, 7, 8] : [0, 5, 7],
    y0 = m + ch + (tiny ? h * 0.05 : m * 0.6),
    rh = (h - y0) / (tiny ? 2.6 : 7.4),
    cw = (w - m * 2) / (cols.length + 0.6),
    first = clamp(hot - 2, 0, N - 6);
  ctx.textBaseline = 'middle';
  for (let r = 0; r < 8; r++) {
    const i = tiny ? hot + r - 1 : first + r - 1,
      id = r && (tiny ? (hot + r - 1) % N : i),
      y = y0 + r * rh - (tiny ? rh : 0);
    if (tiny && !r) continue;
    if (r && id === hot) {
      ctx.fillStyle = LIME;
      ctx.fillRect(m * 0.5, y, w - m, rh);
    }
    if (!tiny) {
      ctx.fillStyle = '#d9ded4';
      ctx.fillRect(m, y + rh - 1, w - m * 2, 1);
    }
    cols.forEach((c, k) => {
      const v = r ? once[COLS[c] + (id + 2)] : HEAD[c];
      ctx.fillStyle = r ? INK : '#5f6a5f';
      type(ctx, rh * (tiny ? 0.62 : 0.44), k === 0 && r ? 700 : 450, 'Archivo');
      ctx.textAlign = k ? 'right' : 'left';
      ctx.fillText(r ? show(v, FORM[c]) : v, k ? m + cw * (k + 1.6) : m, y + rh * 0.52);
    });
  }
}

const CSS = `.app{background:#fff;color:${INK};font:450 15px/1.2 "W Archivo",sans-serif;display:grid;
  grid-template:auto auto 1fr/minmax(0,1fr) clamp(320px,34cqw,560px);user-select:none}
header{grid-column:1/-1;display:flex;align-items:baseline;gap:22px;padding:clamp(14px,2.4cqh,24px) 22px 12px}h1{
  font-size:clamp(24px,2.3cqw,34px);font-weight:750;letter-spacing:-.025em}header p{font-size:16px;color:#4d574d}
.bar{grid-column:1/-1;display:flex;align-items:center;border-block:1.5px solid ${INK};height:48px}.bar b{width:74px;
  padding-left:22px;font-weight:700}.bar .in{position:relative;flex:1;height:100%}.bar input,.bar .ghost{position:absolute;inset:0;
  padding:0 8px;font:500 17px/45px "W Archivo",sans-serif;white-space:pre;overflow:hidden}
.bar input{width:100%;height:100%;color:transparent;caret-color:${INK};user-select:text;-webkit-user-select:text;outline:0}
  .bar input::selection{background:${LIME}}.nudge{display:flex;height:100%}.nudge button,.undo{height:100%;min-width:52px;
  border-left:1.5px solid ${INK};font-size:22px;font-weight:500}.undo{font-size:15px;padding:0 20px}
  .nudge button:active,.undo:active{background:${LIME}}
.grid{overflow:auto;overscroll-behavior:contain;outline:0}table{border-collapse:separate;border-spacing:0;table-layout:fixed}
td,th{height:38px;padding:0 12px;border-bottom:1px solid #d9ded4;text-align:right;white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis;font-variant-numeric:tabular-nums;position:relative;cursor:cell}
th{position:sticky;top:0;background:#fff;z-index:2;font-weight:500;color:#4d574d;border-bottom:1.5px solid ${INK};cursor:pointer;
  height:44px}th:hover{color:${INK}}th.by{color:${INK};font-weight:700}th i{font-style:normal;margin-left:3px}
td:first-child,th:first-child{position:sticky;left:0;background:#fff;text-align:left;font-weight:650;padding-left:22px;z-index:1}
  th:first-child{z-index:3}td:nth-child(2),th:nth-child(2){text-align:left}
.row td{background:#f3f7e4}.sum td{font-weight:750;border-top:1.5px solid ${INK};border-bottom:1.5px solid ${INK}}.set td{
  border-color:transparent}.set td:first-child{font-weight:500}
td.sel{box-shadow:inset 0 0 0 2.5px ${INK};background:${LIME}!important}td.bad{color:#c23b12;font-size:13px}td .ref{
  position:absolute;inset:0;border:2px solid;opacity:.9;pointer-events:none}td .new{position:absolute;inset:0;background:${LIME};
  pointer-events:none;animation:go .9s ease-out forwards}@keyframes go{to{opacity:0}}
.pic{position:relative;border-left:1.5px solid ${INK};min-height:0}.pic canvas{position:absolute;inset:0;width:100%;height:100%;
  cursor:pointer}
@container app (max-width:820px){.app{grid-template:auto 32cqh 1fr auto/minmax(0,1fr)}header{padding:16px 16px 8px}
  header p{display:none}.pic{order:1;border:0;border-bottom:1.5px solid ${INK}}.grid{order:2}.bar{order:3;height:auto;
  min-height:54px;border-bottom:0;padding-bottom:env(safe-area-inset-bottom)}.bar .in,.nudge,.undo{height:54px}
  .bar input,.bar .ghost{line-height:52px}.bar b{width:52px;padding-left:16px}.undo{display:none}td,th{height:42px}
  td:first-child,th:first-child{padding-left:16px}}`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function open(el) {
  fonts('Archivo');
  const st = stage(
    el,
    CSS,
    `<header><h1>Harbour market</h1><p>What each stall takes, and what it keeps</p></header>
    <div class="bar"><b></b><div class="in"><div class="ghost" aria-hidden="true"></div><input spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Value or formula"></div><div class="nudge"><button aria-label="Less">\u2212</button><button aria-label="More">+</button></div><button class="undo">Undo</button></div>
    <div class="grid" tabindex="0"><table><colgroup>${WIDE.map((w) => `<col style="width:${w}px">`).join('')}</colgroup></table></div><div class="pic"><canvas></canvas></div>`,
  );
  const { $ } = st,
    table = $('table'),
    input = $('input'),
    ghost = $('.ghost'),
    td = {};
  let cells = fresh(),
    val = calculate(cells),
    at = 'D4',
    past = [],
    sorted = null,
    bars = barsOf(val),
    editing = false;
  for (let r = 1; r <= ROWS; r++) {
    const tr = table.insertRow();
    tr.className = r === SUM ? 'sum' : r > SUM ? 'set' : '';
    for (const c of COLS) {
      const o = r === 1 ? tr.appendChild(document.createElement('th')) : tr.insertCell();
      o.dataset.id = c + r;
      td[c + r] = o;
    }
  }
  table.style.width = WIDE.reduce((a, b) => a + b) + 'px';
  const refs = (s) =>
    [...s.toUpperCase().matchAll(/(\$?[A-Z]\$?\d+)(?::(\$?[A-Z]\$?\d+))?/g)].map((m) => ({
      i: m.index,
      n: m[0].length,
      ids: m[2] ? span(m[1].replace(/\$/g, ''), m[2].replace(/\$/g, '')) : [m[1].replace(/\$/g, '')],
    }));
  const draw = (flash) => {
    for (const id in td) {
      const v = val[id] ?? '',
        s = show(v, formOf(id)),
        o = td[id];
      if (o.firstChild?.data !== s) {
        o.textContent = s;
        if (flash && !id.endsWith('1')) o.append(Object.assign(document.createElement('span'), { className: 'new' }));
      }
      o.classList.toggle('bad', v instanceof Error);
      o.classList.toggle('sel', id === at);
      o.querySelector('.ref')?.remove();
    }
    COLS.split('').forEach((c, i) => {
      const o = td[c + 1],
        by = sorted?.[0] === c;
      o.classList.toggle('by', by);
      o.textContent = HEAD[i];
      if (by) o.append(Object.assign(document.createElement('i'), { textContent: sorted[1] > 0 ? '\u2191' : '\u2193' }));
    });
    [...table.rows].forEach((r, i) => r.classList.toggle('row', i + 1 === +at.slice(1) && i > 0 && i <= N));
    colour();
  };
  const colour = () => {
    const s = input.value;
    for (const o of Object.values(td)) o.querySelector('.ref')?.remove();
    if (s[0] !== '=') return (ghost.textContent = s);
    let html = '',
      p = 0;
    refs(s).forEach((r, k) => {
      const c = REFS[k % 4];
      html += esc(s.slice(p, r.i)) + `<span style="color:${c}">${esc(s.slice(r.i, r.i + r.n))}</span>`;
      p = r.i + r.n;
      for (const id of r.ids)
        if (td[id]) {
          const q = document.createElement('span');
          q.className = 'ref';
          q.style.borderColor = c;
          td[id].append(q);
        }
    });
    ghost.innerHTML = html + esc(s.slice(p));
  };
  const go = (id, look = true) => {
    if (!td[id] || id.slice(1) === '1') return;
    at = id;
    editing = false;
    $('.bar b').textContent = id;
    const s = cells[id] ?? '';
    input.value = s;
    draw();
    if (look) {
      const o = td[id],
        g = $('.grid'),
        stick = td.A2.offsetWidth;
      if (o.offsetTop < g.scrollTop + 46) g.scrollTop = o.offsetTop - 46;
      else if (o.offsetTop + 42 > g.scrollTop + g.clientHeight) g.scrollTop = o.offsetTop + 44 - g.clientHeight;
      if (id[0] !== 'A') {
        if (o.offsetLeft < g.scrollLeft + stick) g.scrollLeft = o.offsetLeft - stick;
        else if (o.offsetLeft + o.offsetWidth > g.scrollLeft + g.clientWidth) g.scrollLeft = o.offsetLeft + o.offsetWidth - g.clientWidth;
      }
    }
  };
  const save = () => {
    past.push([{ ...cells }, sorted]);
    if (past.length > 100) past.shift();
  };
  const put = (id, s, keep) => {
    if ((cells[id] ?? '') === s) return;
    if (!keep) save();
    cells[id] = s;
    val = calculate(cells);
    draw(true);
  };
  const undo = () => {
    const p = past.pop();
    if (!p) return;
    [cells, sorted] = p;
    val = calculate(cells);
    go(at);
    draw(true);
  };
  const move = (x, y) => go(COLS[clamp(COLS.indexOf(at[0]) + x, 0, 8)] + clamp(+at.slice(1) + y, 2, ROWS));
  const sort = (c) => {
    save();
    sorted = [c, sorted?.[0] === c ? -sorted[1] : typeof val[c + 2] === 'string' ? 1 : -1];
    const order = STALLS.map((_, i) => i + 2).sort((a, b) => {
        const p = val[c + a],
          q = val[c + b];
        return (typeof p === 'string' ? p.localeCompare(q) : p - q) * sorted[1];
      }),
      next = { ...cells };
    order.forEach((from, i) => {
      for (const k of COLS)
        next[k + (i + 2)] = (cells[k + from] ?? '').replace(/^=.*/, (f) => f.replace(new RegExp(`(\\$?[A-Z])${from}(?!\\d)`, 'g'), `$1${i + 2}`));
    });
    const name = val['A' + at.slice(1)];
    cells = next;
    val = calculate(cells);
    // the chart's columns walk to their new places
    bars = order.map((from) => bars[from - 2]);
    const to = STALLS.findIndex((_, i) => val['A' + (i + 2)] === name);
    go(to >= 0 && +at.slice(1) <= LAST ? at[0] + (to + 2) : at);
    draw(true);
  };
  st.on(table, 'pointerdown', (e) => {
    const id = e.target.closest('td')?.dataset.id;
    if (!id) return;
    // while a formula is open, a tap on a cell writes its name
    if (editing && input.value[0] === '=' && /[-+*/(,=<>:]\s*$/.test(input.value.slice(0, input.selectionStart))) {
      e.preventDefault();
      input.setRangeText(id, input.selectionStart, input.selectionEnd, 'end');
      return colour();
    }
    if (editing) put(at, input.value);
    go(id, false);
  });
  st.on(table, 'click', (e) => {
    const h = e.target.closest('th');
    if (h) sort(h.dataset.id[0]);
  });
  st.on(table, 'dblclick', (e) => e.target.closest('td') && (input.focus(), input.select()));
  st.on(input, 'focus', () => (editing = true));
  st.on(input, 'input', () => {
    editing = true;
    colour();
  });
  st.on(input, 'blur', () => {
    if (editing) {
      put(at, input.value);
      editing = false;
    }
  });
  st.on(input, 'keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      input.value = cells[at] ?? '';
      editing = false;
      $('.grid').focus();
      draw();
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      put(at, input.value);
      editing = false;
      $('.grid').focus();
      e.key === 'Tab' ? move(1, 0) : move(0, 1);
    }
  });
  st.on($('.grid'), 'keydown', (e) => {
    const k = e.key,
      d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], Enter: [0, 1], Tab: [e.shiftKey ? -1 : 1, 0] }[k];
    if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
    } else if (d) {
      e.preventDefault();
      move(...d);
    } else if (k === 'Backspace' || k === 'Delete') {
      put(at, '');
      go(at);
    } else if (k === 'F2') input.focus();
    else if (k.length === 1 && !e.metaKey && !e.ctrlKey) {
      input.value = '';
      input.focus();
    }
  });
  const nudge = (s) => {
    const v = parseFloat(cells[at]);
    if (isNaN(v) || cells[at][0] === '=') return;
    const by = Math.abs(v) < 1 ? 0.01 : Math.abs(v) < 20 ? 0.5 : Math.abs(v) < 200 ? 5 : 10;
    put(at, String(Math.max(0, Math.round((v + s * by) * 100) / 100)));
    input.value = cells[at];
    colour();
  };
  const [less, more] = $('.nudge').children;
  st.on(less, 'click', () => nudge(-1));
  st.on(more, 'click', () => nudge(1));
  st.on($('.undo'), 'click', undo);
  st.on($('canvas'), 'pointerdown', (e) => {
    const x = e.clientX - $('canvas').getBoundingClientRect().left - pad,
      i = bars.findIndex((b) => x < b.at[0] + b.at[1]);
    if (i >= 0) go('H' + (i + 2));
  });
  const cv = $('canvas'),
    g = cv.getContext('2d');
  let W = 1,
    H = 1,
    pad = 20,
    wake = 1,
    hot = -1;
  st.size($('.pic'), (w, h, d) => {
    W = w;
    H = h;
    cv.width = w * d;
    cv.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    pad = w < 420 ? 16 : 24;
    wake = 1;
  });
  go('D4');
  if (st.app.clientWidth < 820) $('.grid').scrollTo(WIDE[1], 0); // a phone starts at the numbers
  st.loop((dt) => {
    const to = barsOf(val),
      k = 1 - Math.exp(-dt * 10),
      h = +at.slice(1) - 2;
    let gap = 0;
    bars.forEach((b, i) => {
      gap += Math.abs(to[i].w - b.w) / 1000 + Math.abs(to[i].k - b.k);
      b.w = mix(b.w, to[i].w, k);
      b.k = mix(b.k, to[i].k, k);
      b.name = to[i].name;
      b.take = to[i].take;
      b.keep = to[i].keep;
    });
    if (gap > 0.002 || h !== hot || wake > 0) {
      wake -= dt;
      hot = h;
      g.clearRect(0, 0, W, H);
      g.save();
      g.translate(pad, pad * 0.7);
      paintChart(g, W - pad * 2, H - pad * 1.5, bars, h);
      g.restore();
    }
  });
  return { close: st.close };
}
