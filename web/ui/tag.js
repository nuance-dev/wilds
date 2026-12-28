// Whoever you are looking at: a name at their feet, and the answers to what they ask, which are keys in their stone.
// Whatever else you can say to them comes out when you point at them or touch them.
import { mountReply, TALK } from './reply.js';
import { stoneTile } from './work-kinds.js';
import { bare } from '../world/keys.js';

const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more);
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const BACK = icon('M14 5.5 7.5 12l6.5 6.5'),
  GOOD = icon('M7.5 11 11 4.2c1.6 0 2.4 1 2.2 2.4L12.7 10H18c1.2 0 1.9 1 1.6 2.1l-1.7 6c-.2.8-.9 1.3-1.7 1.3H7.5zM4 11h3.5v8.4H4z'),
  AGAIN = icon('M19 12a7 7 0 1 1-2.2-5.1M19.3 3.8v4.2h-4.2'),
  STOP = icon('M7.5 7.5h9v9h-9z'),
  SWAP = icon('M5 9h13l-3.5-3.5M19 15H6l3.5 3.5'),
  LEAVE = icon('M13 5H6v14h7M10.5 12H20m-3.5-3.5L20 12l-3.5 3.5'),
  TALE = icon('M5.5 7h13M5.5 12h13M5.5 17h8'),
  OUT = icon('M8 16 17 7M9.5 7H17v7.5'),
  MORE = icon('M6 12h.01M12 12h.01M18 12h.01');
const MEANS = {
  say: 'Say something',
  praise: 'Tells it: great job.',
  scold: 'Tells it: not good enough, fix it.',
  accept: 'You checked it, so it counts as proven.',
  stop: 'It stops. You can wake it again.',
  replace: 'A new agent takes over its job.',
  fire: 'It stops and leaves.',
  story: 'Everything it did',
  open: 'Open where it lives',
};
// Which app they live in, and how long this piece of work has been going. An app's own mark stands for its name (web/logos, hud.css),
// only here and only small. An app without one keeps its name.
const APPS = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode' };
const MARKED = new Set(['claude', 'codex', 'opencode']);
const long = (ms) => {
  const m = Math.floor(ms / 60e3);
  return m < 1 ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`;
};
const typing = (e) => !!(e.composedPath?.()[0] ?? e.target)?.matches?.('input,textarea,select,[contenteditable]');

/** Turns a name into a field, right where it stands. Enter keeps it, Escape does not, and nothing at all brings the old one back. */
export function edit(at, name, keep, done) {
  const f = el('input', at.className + ' edit', { value: name, maxLength: 28, spellcheck: false, enterKeyHint: 'done' });
  f.setAttribute('aria-label', 'Name');
  f.style.cssText = at.style.cssText;
  const x = parseFloat(at.style.left);
  const fit = () => {
    f.style.width = `${Math.max(3, f.value.length + 1.5)}ch`;
    if (Number.isNaN(x)) return;
    const half = f.offsetWidth / 2 + 14; // all of it stays on the screen
    f.style.left = `${Math.max(half, Math.min(innerWidth - half, x))}px`;
  };
  let over = false;
  const end = (ok) => {
    if (over) return;
    over = true;
    f.replaceWith(at);
    const s = f.value.trim();
    done?.();
    if (ok && s !== name) keep(s);
  };
  f.oninput = fit;
  f.onblur = () => end(true);
  f.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) end(true);
    if (e.key === 'Escape') end(false);
  };
  at.replaceWith(f);
  fit();
  f.focus({ preventScroll: true });
  f.select();
}

export function mountTag({ S, w, work, root }) {
  root.style.setProperty('--stone', `url(${stoneTile()})`);
  const name = el('button', 'name', { type: 'button' }),
    from = el('p', 'from'),
    app = el('span', 'app'),
    time = el('span', 'time'),
    row = el('div', 'row'),
    rest = el('div', 'row rest', { hidden: true }),
    hint = el('p', 'hint'),
    more = el('div', 'more'),
    tag = el('aside', 'tag', { hidden: true }),
    picks = el('div', 'picks'),
    back = el('button', 'peb back', { type: 'button', innerHTML: BACK, hidden: true }),
    calls = el('button', 'peb calls', { type: 'button', hidden: true });
  more.append(row, rest, hint);
  from.append(app, time);
  tag.append(name, from, more);
  hint.setAttribute('role', 'status');
  back.setAttribute('aria-label', 'Back');
  root.append(back, calls, picks, tag);
  let id = null,
    drawn = '',
    sure = null,
    note = 0,
    after = null,
    idle = '',
    pinned = false,
    away = 0;

  // ---------- pointing at someone brings out what you can say to them; touching keeps it out
  const out = (on) => {
    clearTimeout(away);
    if (on) tag.classList.add('out');
    else
      away = setTimeout(() => {
        if (pinned || sure || tag.matches(':hover') || more.contains(document.activeElement)) return;
        tag.classList.remove('out');
        rest.hidden = true;
      }, 420);
  };
  S.onPoint = (on) => (on || tag.classList.contains('out')) && out(on);
  S.onSelf = () => ((pinned = !pinned), out(pinned));
  tag.onpointerenter = (e) => e.pointerType === 'mouse' && out(true);
  tag.onpointerleave = (e) => e.pointerType === 'mouse' && out(false);
  tag.onfocusin = (e) => e.target.matches(':focus-visible') && out(true);
  tag.onfocusout = () => out(false);

  // ---------- saying something: the same field as on a piece of work
  const box = el('div', 'wk tag-say');
  box.style.setProperty('--stone', `url(${stoneTile()})`);
  document.body.append(box);
  const reply = mountReply({
    w,
    host: box,
    sent: (to) => to && S.heard?.(to.id),
    now: () => (id && !work.on ? { shot: { id: 'to ' + id, kind: 'story', by: id }, ref: { agent: id }, face: tag, live: null } : null),
    talk: (on) => {
      box.classList.toggle('on', on);
      root.classList.toggle('talking', on);
    },
  });

  const tell = (s, secs = 2.6) => {
    hint.textContent = s;
    tag.classList.add('out');
    clearTimeout(note);
    note = setTimeout(() => {
      note = 0;
      hint.textContent = idle;
      sure = null;
      tag.querySelector('.sure')?.classList.remove('sure');
      out(false);
    }, secs * 1000);
  };
  const can = (a, v) => !a.can || a.can.includes(v) || v === 'accept';
  async function act(verb, more) {
    const a = id;
    let r;
    try {
      r = await w.act(a, verb, more ?? {});
    } catch {
      r = null;
    }
    if (r?.ok && !/fire|stop|replace/.test(verb)) S.heard?.(a);
    if (id === a) tell(r?.say ?? 'Not heard');
    return r;
  }
  // What cannot be taken back asks once more, and says what it does.
  const means = (v) => (['story', 'say', 'open'].includes(v) ? '' : w.means?.(id, v)) || MEANS[v];
  function peb(verb, svg, run, twice) {
    const b = el('button', 'peb', { type: 'button', innerHTML: svg });
    b.dataset.verb = verb;
    b.setAttribute('aria-label', MEANS[verb]);
    b.onpointerenter = (e) => e.pointerType === 'mouse' && !sure && ((hint.textContent = means(verb)), clearTimeout(note));
    b.onpointerleave = (e) => e.pointerType === 'mouse' && !sure && tell(hint.textContent, 0.12);
    b.onclick = () => {
      if (twice && sure !== verb) {
        tag.querySelector('.sure')?.classList.remove('sure');
        tell(means(verb), 5);
        sure = verb;
        b.classList.add('sure');
        return;
      }
      sure = null;
      b.classList.remove('sure');
      run();
    };
    return b;
  }

  function fill() {
    const a = id && w.agent(id);
    if (!a) return;
    const claims = a.state === 'claims',
      sig = [id, a.name, a.state, a.ask?.id, a.ask?.q].join('|');
    if (sig === drawn) return;
    const fresh = !drawn.startsWith(id + '|');
    drawn = sig;
    if (name.isConnected) name.textContent = a.name;
    const q = a.state === 'ask' && a.ask;
    idle = (q && q.kind !== 'allow' && q.detail) || '';
    if (fresh || !note) hint.textContent = idle;
    // what is asked is cut into the stone only where the answers do not say it themselves
    const allow = q?.kind === 'allow',
      L = q ? (q.options?.length ? q.options.slice(0, 4) : allow ? ['Allow', 'Refuse'] : ['Answer']) : claims ? ['Good', 'Not yet'] : [],
      run = (i) => {
        if (claims) return act(i ? 'scold' : 'accept');
        if (!allow && !q.options?.length) return reply.open();
        return act(allow ? (i ? 'deny' : 'allow') : 'answer', { ask: q.id, option: i });
      };
    S.keys.offer(L.length ? { options: L, ask: q && (allow || !q.options?.length || bare(L)) ? q.q : '', detail: allow ? q.detail || '' : '' } : null);
    picks.replaceChildren(
      ...L.map((s, i) => {
        const b = el('button', '', { type: 'button' });
        b.setAttribute('aria-label', q ? `${q.q} ${s}` : s);
        let busy = false;
        b.onpointerenter = (e) => e.pointerType === 'mouse' && S.keys.over(i);
        b.onpointerleave = () => (S.keys.over(-1), busy || S.keys.down(-1));
        b.onfocus = () => b.matches(':focus-visible') && S.keys.over(i);
        b.onblur = () => S.keys.over(-1);
        b.onpointerdown = () => S.keys.down(i);
        b.onpointercancel = () => S.keys.down(-1);
        b.onclick = async () => {
          if (busy) return;
          busy = true;
          S.keys.down(i);
          await new Promise((f) => setTimeout(f, 170)); // stone is heavy: it goes in before anything happens
          await run(i);
          S.keys.down(-1);
          busy = false;
        };
        return b;
      }),
    );
    const P = [];
    if (can(a, 'say')) P.push(peb('say', TALK, () => reply.open()));
    if (!claims && can(a, 'praise')) P.push(peb('praise', GOOD, () => act('praise')));
    if (!claims && can(a, 'scold')) P.push(peb('scold', AGAIN, () => act('scold')));
    const R = [peb('story', TALE, () => work.show({ agent: id }, 'story'))];
    if (w.open && w.world.mode === 'live') R.push(peb('open', OUT, () => w.open(id).then((r) => r?.ok || tell(r?.say ?? 'Not found'))));
    if (a.state === 'work' && can(a, 'stop')) R.push(peb('stop', STOP, () => act('stop')));
    if (a.role !== 'chief' && can(a, 'replace')) R.push(peb('replace', SWAP, () => act('replace'), true));
    if (a.role !== 'chief' && can(a, 'fire')) R.push(peb('fire', LEAVE, () => act('fire'), true));
    const m = el('button', 'peb', { type: 'button', innerHTML: MORE });
    m.setAttribute('aria-label', 'More');
    m.setAttribute('aria-expanded', !rest.hidden);
    m.onclick = () => {
      rest.hidden = !rest.hidden;
      m.setAttribute('aria-expanded', !rest.hidden);
    };
    row.replaceChildren(...P, m);
    rest.replaceChildren(...R);
  }
  let ticked = 0;
  const live = () => {
    const a = id && w.agent(id),
      s = APPS[a?.app] ?? '',
      t = a?.state === 'work' && a.busy ? long(Date.now() - a.busy) : '';
    ticked = performance.now();
    if (time.textContent !== t) time.textContent = t;
    if (app.title === s && app.dataset.app === (a?.app ?? '')) return;
    const mark = MARKED.has(a?.app);
    app.dataset.app = a?.app ?? '';
    app.title = s;
    app.textContent = mark ? '' : s;
    app.classList.toggle('mark', mark);
    mark ? app.setAttribute('role', 'img') : app.removeAttribute('role');
    mark ? app.setAttribute('aria-label', s) : app.removeAttribute('aria-label');
  };
  name.onclick = () => {
    if (!tag.classList.contains('out')) return S.onSelf();
    edit(name, w.agent(id)?.name ?? '', async (s) => {
      const r = await w.rename?.(id, s);
      if (r && !r.ok) tell(r.say);
      name.textContent = w.agent(id)?.name ?? '';
    });
  };
  // the name stays at their feet, and what can be pressed stays on its key
  let was = '';
  const put = () => {
    const f = S.feet(),
      way = S.beyond(),
      R = S.keys.rects(),
      sig = [f, [way ?? 9], ...R].flat().map((v) => Math.round(v * 2)).join();
    if (sig === was) return;
    was = sig;
    tag.classList.toggle('pale', !!S.pale);
    calls.classList.toggle('far', way != null);
    if (way != null) calls.style.setProperty('--way', `${way.toFixed(2)}rad`);
    // where the glass ends close under the name, what can be done opens above it
    const half = 104,
      wide = innerWidth > innerHeight,
      up = wide && !!f && f[1] + 42 > innerHeight - 122,
      low = innerHeight - (wide ? 62 : 122);
    tag.classList.toggle('up', up);
    if (f) tag.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, f[0])).toFixed(1)}px,${Math.min(low, f[1] + (wide ? 42 : 26)).toFixed(1)}px)`;
    picks.hidden = !R.length;
    R.forEach(([x0, y0, x1, y1], i) => {
      const b = picks.children[i],
        more = Math.max(0, 48 - (y1 - y0)) / 2;
      if (b) b.style.cssText = `left:${x0}px;top:${y0 - more}px;width:${x1 - x0}px;height:${y1 - y0 + more * 2}px`;
    });
  };

  // ---------- who needs you, longest wait first
  const waiting = () => w.world.agents.filter((a) => a.state === 'ask').sort((a, b) => b.rank - a.rank || a.since - b.since);
  function next() {
    const L = waiting();
    if (!L.length) return;
    const i = L.findIndex((a) => a.id === (id ?? after));
    S.open((after = L[(i + 1) % L.length].id));
  }
  let old = true,
    count = -1;
  const stop = w.on('change', () => (old = true));
  calls.onclick = next;
  back.onclick = () => S.back();

  const keys = (e) => {
    if (work.on || reply.on || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'Escape' || k === 'Backspace') S.back();
    else if (k === ' ' && !e.target.closest?.('button')) next();
    else if (k === 'Enter' && id && !e.target.closest?.('button')) work.show({ agent: id });
    else if (k === '/' && id) reply.open();
    else if (/^[1-4]$/.test(k) && id) picks.children[k - 1]?.click();
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', keys);

  return {
    next,
    say: () => id && reply.open(),
    step() {
      const o = S.opened(),
        now = o && w.agent(o) ? o : null;
      if (now !== id) {
        if (reply.on) reply.close();
        id = now;
        drawn = '';
        sure = null;
        rest.hidden = true;
        pinned = false;
        was = '';
        picks.replaceChildren();
        tag.classList.remove('out');
        clearTimeout(note);
        note = 0;
        tag.hidden = !id;
        tag.classList.remove('in');
        if (id) (fill(), live(), void tag.offsetWidth, tag.classList.add('in'));
      }
      if (id) put();
      else picks.hidden = true;
      if (id && performance.now() - ticked > 1000) live();
      const deep = !!id || S.at() != null || S.court;
      if (back.hidden === deep) back.hidden = !deep;
      if (!old) return;
      old = false;
      fill();
      live();
      const n = waiting().length;
      if (n !== count) {
        count = n;
        calls.hidden = !n;
        calls.textContent = n;
        calls.setAttribute('aria-label', `${n} need you`);
      }
    },
    end() {
      stop();
      reply.end();
      box.remove();
      removeEventListener('keydown', keys);
    },
  };
}
