// How to bring back a river: a long, set text with changes to accept or refuse, and people talking in the margin.
import { stage, fonts, type, clamp } from './kit.js';

// {+new|who+} added, {-old|who-} taken out, {=words|n=} the words that note n is about
const TEXT = `# How to bring back a river
_A handbook for towns that have one under a road_
## Find it
Most towns that lost a river did not lose it. They put it in a pipe, built a road on top, and forgot. The water still runs. You can hear it on a still night if you know which drain to stand on.
Start with old maps, then with old people. A map will tell you where the river was. {-Elderly residents are able to provide|a-}{+An old neighbour will tell you|a+} where it flooded, where the children swam, and which mill had the eel trap. Write all of it down. {=You will need the stories later|0=}, when the drawings are finished and somebody asks why.
Then walk it. Follow the low ground with a bottle of green dye and two friends with telephones. Pour, wait, and see where the water comes up. In our town it took {-approximately four hours|b-}{+a morning|b+} to find a river that no official paper had mentioned since the bridge came down.
> The water still runs. You can hear it on a still night if you know which drain to stand on.
## Ask before you dig
A river belongs to everyone who lives beside it, and they will all have an opinion. {+Go to them before the engineers do.|a+} Take one large drawing and no slides. Put it on a table in the bakery and stay there for a week.
People will be afraid of three things: water in the cellar, rats, and where to park. Answer the first with numbers, the second with a visit to a town that has done it, and the third {-honestly|b-}{+with the truth|b+}: {=there will be fewer places, and you will walk further|1=}.
Give the river something to do in the first year, even if it is small. A step where you can sit with your feet in the water has won more votes than any report.
## Open a little
Do not open the whole river at once. Choose sixty metres where the pipe is shallow and the ground is yours. Lift the road in spring, when the rain is easy to guess and the evenings are long enough for people to come and look.
Make the bed wider than you think and rougher than you like. {-Straight, smooth channels should be avoided because they increase the velocity of the water.|a-}{+Smooth water is fast water.|a+} Stones slow it down, and roots hold what the stones let go. Leave one bank low. That is where the river will put its flood, instead of {=in the school|2=}.
Plant willow, alder and sedge from the next valley, never from a catalogue. They know the weather. For two summers it will look like a building site with ambitions. {+Tell everybody so in advance.|b+}
## Let it work
In the third year the river takes over. It moves a stone you were proud of. It makes a small beach where the plan shows a bench. {-The project team should intervene only when this is strictly necessary.|b-}{+Leave it.|b+} Keep the money you saved for the bench and spend it on the next sixty metres.
Count what comes back, and tell people. The first is always a wagtail. Then mayfly, then the bats that eat the mayfly, then a boy with a net. When somebody complains about the noise of the frogs, you are finished.
## What it costs
Sixty metres cost us about as much as repairing the road above them would have. That sentence did more for the river than all the others in this book. {+Learn it by heart.|a+}`;
const NOTES = [
  ['Tove', 'This is the heart of it. Could it come first?', 'I tried. It needs the maps before it.'],
  ['Milo', 'Good. Nobody believes us if we hide this.', ''],
  ['Ines', 'The school flooded in 98. Is it all right to say so?', 'They asked us to.'],
];
const WHO = { a: ['Tove', '#a3283a'], b: ['Milo', '#1f5fa8'] };

export const ready = () => fonts('Newsreader', 'Newsreader i');

function lines(ctx, s, w) {
  const out = [''];
  for (const v of s.split(' ')) {
    if (ctx.measureText(out[out.length - 1] + v).width > w) out.push('');
    out[out.length - 1] += v + ' ';
  }
  return out;
}
// A page on a desk; the text drifts slowly upward and one change is being decided.
export function still(ctx, w, h, t) {
  const tiny = w < 300;
  ctx.fillStyle = '#c7d3d2';
  ctx.fillRect(0, 0, w, h);
  const pw = Math.min(w * 0.8, h * 1.12),
    x = (w - pw) / 2,
    f = tiny ? pw * 0.075 : pw * 0.0285,
    m = pw * 0.12,
    W = pw - m * 2;
  ctx.fillStyle = 'rgba(28,46,48,.22)';
  ctx.fillRect(x + pw * 0.012, h * 0.075, pw, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, h * 0.06, pw, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, h * 0.06, pw, h);
  ctx.clip();
  ctx.textBaseline = 'alphabetic';
  let y = h * 0.06 + m * 0.75 - (tiny ? 0 : (t * f * 0.12) % (f * 16));
  const ink = '#14201f';
  ctx.fillStyle = ink;
  type(ctx, f * (tiny ? 2.1 : 3.1), 500, 'Newsreader');
  for (const l of ['How to bring', 'back a river']) {
    y += f * (tiny ? 2 : 3);
    ctx.fillText(l, x + m, y);
  }
  y += f * 1.4;
  const paras = TEXT.split('\n').slice(3);
  let n = 0;
  for (const p of paras) {
    if (y > h + f * 3) break;
    if (p[0] === '#' || p[0] === '>') {
      if (tiny) continue;
      type(ctx, f * 1.5, 600, 'Newsreader');
      ctx.fillStyle = ink;
      y += f * 1.6;
      ctx.fillText(p.slice(3), x + m, y);
      y += f * 0.7;
      continue;
    }
    type(ctx, f, 400, 'Newsreader');
    // words with their marks
    const words = [];
    for (const q of p.split(/(\{.*?[-+=]\})/)) {
      const k = q[0] === '{' ? q[1] : '';
      for (const v of (k ? q.slice(2).replace(/\|.*/, '') : q).split(' ')) if (v) words.push([v, k, k ? n : 0]);
      if (k) n++;
    }
    let cx = x + m;
    y += f * 1.42;
    for (const [v, k, i] of words) {
      const a = ctx.measureText(v + ' ').width;
      if (cx + a > x + m + W) {
        cx = x + m;
        y += f * 1.42;
      }
      const soon = (t * 0.25) % 6 > i + 0.5;
      if (k === '-' && soon) continue;
      ctx.fillStyle = !k || k === '=' || soon ? ink : k === '+' ? '#1f5fa8' : '#a3283a';
      if (k === '=') {
        ctx.fillStyle = '#ffe28a';
        ctx.fillRect(cx - f * 0.1, y - f * 0.82, a, f * 1.15);
        ctx.fillStyle = ink;
      }
      ctx.fillText(v, cx, y);
      if ((k === '-' || k === '+') && !soon) ctx.fillRect(cx, y + (k === '-' ? -f * 0.28 : f * 0.16), a, Math.max(1, f * 0.07));
      cx += a;
    }
    y += f * 0.62;
  }
  ctx.restore();
}

const CSS = `.app{background:#c7d3d2;color:#14201f;font:400 20px/1.55 "W Newsreader",serif;overflow-y:auto;user-select:text;
  -webkit-user-select:text;scroll-behavior:smooth;scroll-padding-top:70px}
.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:6px 26px;height:58px;padding:0 clamp(16px,3cqw,40px);
  background:#c7d3d2;font-size:18px;border-bottom:1px solid #14201f}.top .left{font-style:italic}.top button{height:44px;
  font-weight:600}.top button:hover{text-decoration:underline;text-underline-offset:4px}.top .sp{flex:1}.top .way{font-weight:400}
  .top .way.on{font-weight:700}
.desk{display:grid;grid-template-columns:minmax(150px,1fr) minmax(0,720px) minmax(230px,1fr);gap:0 clamp(18px,3cqw,48px);
  padding:36px clamp(16px,3cqw,40px) 120px;align-items:start}
nav{position:sticky;top:94px;justify-self:end;text-align:right;font-size:18px;line-height:1.25}nav a{display:block;padding:7px 0;
  cursor:pointer;opacity:.62;transition:opacity .2s}nav a.on{opacity:1;font-weight:600}
.page{background:#fff;padding:clamp(34px,9cqw,110px) clamp(24px,8cqw,96px);
  box-shadow:0 1px 1px #1c2e3033,0 18px 40px -18px #1c2e3055;min-height:120cqh}
h1{font-weight:500;font-size:clamp(44px,6.6cqw,82px);line-height:.96;letter-spacing:-.03em;text-wrap:balance}.sub{font-style:italic;
  font-size:clamp(20px,1.9cqw,25px);line-height:1.3;margin:18px 0 0}h2{font-weight:600;font-size:clamp(27px,2.4cqw,33px);
  line-height:1.1;letter-spacing:-.015em;margin:2.1em 0 .5em}
.page p{hyphens:auto;text-wrap:pretty}.page p+p:not(.sub){text-indent:1.5em}blockquote{font-style:italic;
  font-size:clamp(27px,3cqw,38px);line-height:1.16;letter-spacing:-.015em;margin:1.1em 0 1.1em;padding:0;text-wrap:balance;
  color:#0e5a57}
ins,del{cursor:pointer;border-radius:2px;color:var(--c);transition:background .15s}ins{text-decoration:underline;
  text-decoration-thickness:1.5px;text-underline-offset:4px}del{text-decoration-thickness:1.5px}ins:hover,del:hover,.hot{
  background:color-mix(in srgb,var(--c) 14%,#fff)}
.clean del{display:none}.clean ins{color:inherit;text-decoration:none}mark{background:#ffe28a;color:inherit;cursor:pointer;
  padding:1px 0}mark.on{background:#ffc930}mark.done{background:none}
aside{position:relative;font-size:18px;line-height:1.32}.note{position:absolute;left:0;right:0;max-width:290px;padding-left:16px;
  border-left:2px solid #14201f33;transition:top .35s cubic-bezier(.2,.8,.2,1),opacity .2s;cursor:pointer}.note.on{
  border-color:#ffb700}.note b{display:block;font-weight:700}.note p+b{margin-top:8px}.note button{min-height:44px;font-weight:600;
  text-decoration:underline;text-underline-offset:4px}.note:not(.on) button{display:none}
.pop{position:absolute;z-index:6;background:#14201f;color:#fff;display:none;font-size:18px;box-shadow:0 10px 26px -10px #14201f88}
  .pop.on{display:flex}.pop button{height:48px;padding:0 18px}.pop button:hover{background:#2b3d3b}.pop span{line-height:48px;
  padding-left:18px;opacity:.75}
.gone{transition:all .3s;background:#bfe6cf!important}
@container app (max-width:1060px){nav{display:none}.desk{grid-template-columns:minmax(0,1fr) 250px}}
@container app (max-width:800px){.desk{display:block;padding:0 0 90px}.page{box-shadow:none;padding-top:44px}
  aside{position:sticky;bottom:0;z-index:4}.note{display:none;position:static;max-width:none;background:#ffe28a;
  padding:14px 20px 8px;border:0}.note.on{display:block}.top{gap:4px 16px;font-size:17px;padding:0 14px}.top .left{font-size:16px}
  .top .all2{display:none}}`;

export function open(el) {
  fonts('Newsreader', 'Newsreader i');
  const st = stage(
    el,
    CSS,
    `<div class="top"><button class="way on" data-w="0">Changes</button><button class="way" data-w="1">Clean</button><span class="sp"></span><span class="left" aria-live="polite"></span><button class="nxt">Next</button><button class="yes all2">Accept all</button></div>
    <div class="desk"><nav></nav><article class="page" lang="en"></article><aside></aside></div><div class="pop"><span></span><button data-k="1">Accept</button><button data-k="0">Refuse</button></div>`,
  );
  const { $, $$ } = st,
    page = $('.page'),
    pop = $('.pop'),
    aside = $('aside');
  let id = 0,
    hot = null;
  for (const l of TEXT.split('\n')) {
    const kind = l.startsWith('# ') ? 'h1' : l.startsWith('## ') ? 'h2' : l[0] === '>' ? 'blockquote' : 'p',
      o = document.createElement(kind);
    if (l[0] === '_') o.className = 'sub';
    for (const q of l.replace(/^(#+|>) |^_|_$/g, '').split(/(\{.*?[-+=]\})/)) {
      if (q[0] !== '{') {
        o.append(q);
        continue;
      }
      const k = q[1],
        [text, who] = q.slice(2, -2).split('|'),
        m = document.createElement({ '+': 'ins', '-': 'del', '=': 'mark' }[k]);
      m.textContent = text;
      if (k === '=') m.dataset.n = who;
      else {
        // an old and a new next to each other are one decision
        const last = o.lastChild;
        m.dataset.id = k === '+' && last?.nodeName === 'DEL' ? last.dataset.id : ++id;
        m.dataset.who = who;
        m.style.setProperty('--c', WHO[who][1]);
      }
      o.append(m);
    }
    page.append(o);
  }
  NOTES.forEach(([who, say, back], i) => {
    const n = document.createElement('div');
    n.className = 'note';
    n.dataset.n = i;
    for (const [tag, s] of [
      ['b', who],
      ['p', say],
      ...(back
        ? [
            ['b', 'Reply'],
            ['p', back],
          ]
        : []),
      ['button', 'Settled'],
    ])
      n.append(Object.assign(document.createElement(tag), { textContent: s }));
    aside.append(n);
  });
  const heads = $$('h2'),
    links = heads.map((h) => {
      const a = document.createElement('a');
      a.textContent = h.textContent;
      st.on(a, 'click', () => h.scrollIntoView());
      $('nav').append(a);
      return a;
    });
  const open = () => [...new Set($$('ins,del').map((m) => m.dataset.id))],
    left = () => {
      const n = open().length;
      $('.left').textContent = n ? `${n} ${n > 1 ? 'changes' : 'change'} left` : 'All decided';
      $('.nxt').hidden = $('.yes').hidden = !n;
    };
  // notes sit beside their words and make room for each other
  const settle = () => {
    let y = 0;
    const on = $('.note.on');
    for (const n of $$('.note')) {
      const m = page.querySelector(`mark[data-n="${n.dataset.n}"]`),
        at = m.getBoundingClientRect().top - page.getBoundingClientRect().top - 8;
      const top = n === on ? at : Math.max(at, y);
      n.style.top = top + 'px';
      y = top + n.offsetHeight + 16;
    }
  };
  const talk = (n) => {
    $$('mark,.note').forEach((o) => o.classList.toggle('on', o.dataset.n === n));
    settle();
  };
  const shut = () => {
    pop.classList.remove('on');
    $$('.hot').forEach((o) => o.classList.remove('hot'));
    hot = null;
  };
  const ask = (i, move) => {
    shut();
    const both = $$(`[data-id="${i}"]`);
    if (!both.length) return;
    hot = i;
    both.forEach((o) => o.classList.add('hot'));
    if (move) both[0].scrollIntoView({ block: 'center' });
    pop.querySelector('span').textContent = WHO[both[0].dataset.who][0];
    pop.classList.add('on');
    const r = both[both.length - 1].getClientRects(),
      q = r[r.length - 1],
      b = st.app.getBoundingClientRect();
    pop.style.left = clamp(q.right - b.left - 120, 12, st.app.clientWidth - pop.offsetWidth - 12) + 'px';
    pop.style.top = q.bottom - b.top + st.app.scrollTop + 8 + 'px';
  };
  const decide = (i, yes) => {
    for (const o of $$(`[data-id="${i}"]`)) {
      if ((o.nodeName === 'INS') === yes) {
        const s = document.createElement('span');
        s.textContent = o.textContent;
        s.className = 'gone';
        o.replaceWith(s);
        setTimeout(() => {
          s.replaceWith(s.textContent);
        }, 500);
      } else o.remove();
    }
    left();
    settle();
  };
  const next = () => {
    const y = $('.top').getBoundingClientRect().bottom,
      all = open(),
      i = all.indexOf(hot),
      to = i >= 0 ? all[(i + 1) % all.length] : all.find((k) => $(`[data-id="${k}"]`).getBoundingClientRect().top > y) || all[0];
    if (to) ask(to, true);
  };
  st.on(page, 'click', (e) => {
    const m = e.target.closest('ins,del,mark');
    if (!m) return (shut(), talk(null));
    m.dataset.n ? talk(m.dataset.n) : ask(m.dataset.id);
  });
  st.on(aside, 'click', (e) => {
    const n = e.target.closest('.note');
    if (!n) return;
    if (e.target.nodeName === 'BUTTON') {
      const m = $(`mark[data-n="${n.dataset.n}"]`);
      m.replaceWith(m.textContent);
      n.remove();
      settle();
    } else talk(n.dataset.n);
  });
  st.on(pop, 'click', (e) => {
    const k = e.target.dataset.k;
    if (k === undefined) return;
    const all = open(),
      to = all[(all.indexOf(hot) + 1) % all.length],
      now = hot;
    shut();
    decide(now, k === '1');
    if (to && to !== now) setTimeout(() => st.open && ask(to, true), 260);
  });
  st.on($('.nxt'), 'click', next);
  st.on($('.yes'), 'click', () => {
    shut();
    for (const i of open()) decide(i, true);
  });
  $$('.way').forEach((b) =>
    st.on(b, 'click', () => {
      $$('.way').forEach((o) => o.classList.toggle('on', o === b));
      page.classList.toggle('clean', b.dataset.w === '1');
      shut();
      settle();
    }),
  );
  st.on(st.app, 'keydown', (e) => {
    if (e.key === 'Escape') (shut(), talk(null));
    if (e.key === 'n') next();
    if (hot && (e.key === 'y' || e.key === 'x')) pop.querySelector(`[data-k="${e.key === 'y' ? 1 : 0}"]`).click();
  });
  st.on(
    st.app,
    'scroll',
    () => {
      const y = st.app.getBoundingClientRect().top + 160;
      let k = 0;
      heads.forEach((h, i) => h.getBoundingClientRect().top < y && (k = i));
      links.forEach((a, i) => a.classList.toggle('on', i === k));
    },
    { passive: true },
  );
  links[0].classList.add('on');
  st.size(page, settle);
  document.fonts.ready.then(() => st.open && settle());
  left();
  return { close: st.close };
}
