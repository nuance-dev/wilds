// Whoever you are looking at: a name at their feet, and the answers to what they ask, which are keys in their stone.
// Everything else you can do is in the ring around your hand (ring.js): click them, or press and hold.
import { mountReply, TALK } from './reply.js';
import { mountRing } from './ring.js';
import { stoneTile } from './work-kinds.js';
import { bare } from '../world/keys.js';

const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more);
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const BACK = icon('M14 5.5 7.5 12l6.5 6.5'),
  GOOD = icon('M7.5 11 11 4.2c1.6 0 2.4 1 2.2 2.4L12.7 10H18c1.2 0 1.9 1 1.6 2.1l-1.7 6c-.2.8-.9 1.3-1.7 1.3H7.5zM4 11h3.5v8.4H4z'),
  AGAIN = icon('M19 12a7 7 0 1 1-2.2-5.1M19.3 3.8v4.2h-4.2'),
  STOP = icon('M7.5 7.5h9v9h-9z'),
  SWAP = icon('M5 9h13l-3.5-3.5M19 15H6l3.5 3.5'),
  FIRE = icon('M12.4 3.6c.5 3.4 4.9 5 4.9 9.9a5.3 5.3 0 0 1-10.6 0c0-2 .9-3.3 2-4.3.2 1.4.8 2.2 1.6 2.6-.2-3.2.3-6 2.1-8.2z'),
  TALE = icon('M5.5 7h13M5.5 12h13M5.5 17h8');
// Where each action lies in the ring, in degrees from the right, clockwise. It never moves, so the hand can learn it. Fire is at the bottom.
const ACTS = {
  say: { word: 'Talk', svg: TALK, at: -90 },
  praise: { word: 'Good job', svg: GOOD, at: -30 },
  story: { word: 'History', svg: TALE, at: 30 },
  fire: { word: 'Fire', svg: FIRE, at: 90, hold: true },
  replace: { word: 'Replace', svg: SWAP, at: 150, hold: true },
  stop: { word: 'Stop', svg: STOP, at: 210 }, // while it works. Once it is done the same place is for doing it again
  scold: { word: 'Redo', svg: AGAIN, at: 210 },
};
// What fits the moment, never more than three. Everything else is there, but small.
const FITS = { work: ['say', 'praise', 'stop'], ask: ['say', 'praise', 'stop'], quiet: ['say', 'replace', 'fire'] },
  DONE = ['say', 'praise', 'scold'];
// Said in so many words, it is the action itself
const SAID = [
  [/^(please )?(stop|halt)( it| now| please)*[.!]*$/i, 'stop'],
  [/^(please )?(redo|do) (it|this)( again| over)?( please)?[.!]*$|^redo[.!]*$/i, 'scold'],
  [/^(you'?re|you are|ur) fired[.!]*$|^fire (it|them)[.!]*$/i, 'fire'],
];
// Which app they live in, and how long this piece of work has been going. An app's own mark stands for its name (web/logos, hud.css),
// only here and only small. An app without one keeps its name.
const APPS = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode' };
const MARKED = new Set(['claude', 'codex', 'opencode']);
const long = (ms) => {
  const m = Math.floor(ms / 60e3);
  return m < 1 ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
    hint = el('p', 'hint'),
    more = el('div', 'more'),
    tag = el('aside', 'tag', { hidden: true }),
    fired = el('p', 'fired', { hidden: true }),
    picks = el('div', 'picks'),
    undo = el('button', 'undo', { type: 'button', textContent: 'Undo' }),
    says = el('span'),
    back = el('button', 'peb back', { type: 'button', innerHTML: BACK, hidden: true });
  more.append(hint);
  says.setAttribute('role', 'status');
  fired.append(says, undo);
  from.append(app, time);
  tag.append(name, from, more);
  hint.setAttribute('role', 'status');
  back.setAttribute('aria-label', 'Back');
  root.append(back, picks, tag, fired);
  let id = null,
    drawn = '',
    note = 0,
    after = null,
    idle = '',
    away = 0,
    gone = null, // whoever was just fired and whose mask still lies there: { key, t }
    last = [], // everybody you fired since you came, for undo
    met = null; // whoever you have just answered

  // ---------- pointing at someone brings out the little there is to read
  const out = (on) => {
    clearTimeout(away);
    if (on) tag.classList.add('out');
    else
      away = setTimeout(() => {
        if (ring.faint && !ring.near) ring.close();
        if (note || tag.matches(':hover')) return;
        tag.classList.remove('out');
      }, 420);
  };
  S.onPoint = (on) => {
    if (on || tag.classList.contains('out')) out(on);
    if (on) hinted();
  };
  const hinted = () => {
    const a = id && w.agent(id);
    if (!a || ring.on || ring.faint || work.on || reply.on || gone || !S.still?.()) return false;
    ring.open(acts(a), { ...middle(), faint: true });
    return true;
  };
  const ring = mountRing({ root, used: () => learnt() });
  let known = true, // whether they have used the ring before; until then it shows itself to them, once they have arrived
    shown = 0;
  try {
    known = !!localStorage.getItem('wilds.ring');
  } catch {}
  const learnt = () => {
    known = true;
    try {
      localStorage.setItem('wilds.ring', 1);
    } catch {}
  };
  // the middle of the ring: below their face, whatever you pressed. Somebody who has lain down has no room there, so it stands over them
  let low = 1e4; // where their name begins
  const middle = (touch) => {
    const f = S.feet() ?? [innerWidth / 2, innerHeight * 0.7],
      c = S.chin?.() ?? [f[0], f[1] - 250],
      y = c[1] + (touch ? 158 : 124),
      top = S.chin?.(true)?.[1] ?? 0;
    if (y + 106 > low && top > 250) return { x: c[0], y: top - 128 };
    return { x: (c[0] + f[0]) / 2, y: Math.max(y, Math.min(f[1] - 130, c[1] * 0.45 + f[1] * 0.55)) };
  };
  const around = (at) => {
    const a = id && w.agent(id);
    if (!a || work.on || reply.on) return false;
    learnt();
    ring.open(acts(a), { ...middle(at.touch), ...at });
    return true;
  };
  S.onSelf = (x, y, touch) => around({ touch });
  S.onHold = (x, y, press, touch) => around({ from: [x, y], press, touch });
  tag.onpointerenter = (e) => e.pointerType === 'mouse' && out(true);
  tag.onpointerleave = (e) => e.pointerType === 'mouse' && out(false);

  // ---------- saying something: the same field as on a piece of work
  const box = el('div', 'wk tag-say');
  box.style.setProperty('--stone', `url(${stoneTile()})`);
  document.body.append(box);
  const reply = mountReply({
    w,
    host: box,
    sent: (to) => to && S.heard?.(to.id),
    // "stop", "redo it", "you're fired": the thing itself. What cannot be taken back is only offered
    means: (text) => {
      const a = id && w.agent(id),
        verb = SAID.find(([is]) => is.test(text.replace(/’/g, "'")))?.[1],
        q = verb && a && acts(a).find((o) => o.verb === verb);
      if (!q) return false;
      reply.close();
      q.hold ? around({ lit: verb }) : q.run();
      return true;
    },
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
      out(false);
    }, secs * 1000);
  };
  // in private mode everything you read is made up, so nothing you press may reach anyone
  const can = (a, v) => !w.world.private && (!a.can || a.can.includes(v) || v === 'accept');
  async function act(verb, more) {
    const a = id;
    let r;
    try {
      r = await w.act(a, verb, more ?? {});
    } catch {
      r = null;
    }
    if (r?.ok && !/fire|stop|replace/.test(verb)) S.heard?.(a);
    // what you can see happen needs no words
    if (id === a && (!r?.ok || r.when === 'next')) tell(r?.say ?? 'Not heard');
    return r;
  }
  function acts(a) {
    const claims = a.state === 'claims',
      fits = FITS[a.state] ?? DONE,
      has = {
        say: can(a, 'say'),
        praise: can(a, claims ? 'accept' : 'praise'),
        scold: !/work|ask/.test(a.state) && can(a, 'scold'),
        story: true,
        stop: /work|ask/.test(a.state) && can(a, 'stop'),
        replace: a.role !== 'chief' && can(a, 'replace'),
        fire: a.role !== 'chief' && can(a, 'fire'),
      },
      run = {
        say: () => reply.open(),
        praise: () => act(claims ? 'accept' : 'praise'),
        story: () => work.show({ agent: a.id }, 'story'),
        fire: async () => {
          const { name } = a;
          tag.classList.add('gone');
          if (!(await act('fire'))?.ok) return tag.classList.remove('gone');
          says.textContent = `${name} got fired`;
          gone = { key: a.id, t: 0 };
          last.push(a.id);
        },
      };
    return Object.entries(ACTS)
      .filter(([verb]) => has[verb])
      .map(([verb, q]) => ({ verb, ...q, full: fits.includes(verb), run: run[verb] ?? (() => act(verb)) }));
  }
  // fired by mistake: press the mask, or Undo, or the keys you undo everything else with
  async function rehire() {
    const key = last.pop();
    if (!key) return;
    const here = S.opened() === key;
    let r;
    try {
      r = await w.act(key, 'rehire');
    } catch {}
    if (!r?.ok) return void (last.push(key), (says.textContent = r?.say ?? 'Not heard'));
    if (gone?.key === key) gone.over = true;
    if (here) return;
    // meet them where they stand, as soon as the news of it is here
    const go = () => w.agent(key) && (off(), S.open(key)),
      off = w.on('change', () => setTimeout(go));
    go();
  }
  S.onMask = () => gone && !gone.over && last.at(-1) === gone.key && rehire();
  undo.onclick = rehire;
  // over the mask, for as long as you stay
  const farewell = (dt) => {
    if (!gone) return;
    gone.t += dt;
    const at = S.mask?.(gone.key);
    if (at) fired.style.transform = `translate(${clamp(at[0], 150, innerWidth - 150).toFixed(1)}px,${clamp(at[1], 90, innerHeight - 40).toFixed(1)}px)`;
    if (gone.over || S.opened() !== gone.key) gone.end = (gone.end ?? 0) + dt;
    fired.hidden = gone.t < 2.8 || !at;
    fired.classList.toggle('in', gone.t > 2.85 && !gone.end);
    if (gone.end > 0.5) ((gone = null), (fired.hidden = true));
  };

  function fill() {
    const a = id && w.agent(id);
    if (!a) return;
    const claims = a.state === 'claims' && !w.world.private,
      left = met === id && !/ask|claims/.test(a.state) ? waiting().length : 0, // you have just answered them, and others wait too
      sig = [id, a.name, a.state, a.ask?.id, a.ask?.q, left].join('|');
    if (sig === drawn) return;
    const fresh = !drawn.startsWith(id + '|');
    drawn = sig;
    if (name.isConnected) name.textContent = a.name;
    const q = a.state === 'ask' && !w.world.private && a.ask;
    idle = (q && q.kind !== 'allow' && q.detail) || '';
    if (fresh || !note) hint.textContent = idle;
    // what is asked is cut into the stone only where the answers do not say it themselves
    const allow = q?.kind === 'allow',
      L = q ? (q.options?.length ? q.options.slice(0, 4) : allow ? ['Allow', 'Refuse'] : ['Answer']) : claims ? ['Good', 'Not yet'] : left ? [left > 1 ? `${left} more need you` : '1 more needs you'] : [],
      run = (i) => {
        if (left) return next();
        if (claims) return act(i ? 'scold' : 'accept');
        if (!allow && !q.options?.length) return reply.open();
        met = id;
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
    if (!w.rename) return;
    edit(name, w.agent(id)?.name ?? '', async (s) => {
      const r = await w.rename(id, s);
      if (r && !r.ok) tell(r.say);
      name.textContent = w.agent(id)?.name ?? '';
    });
  };
  // the name stays at their feet, and what can be pressed stays on its key
  let was = '';
  const put = () => {
    const f = S.feet(),
      R = S.keys.rects(),
      sig = [f, ...R].flat().map((v) => Math.round(v * 2)).join();
    if (sig === was) return;
    was = sig;
    tag.classList.toggle('pale', !!S.pale);
    // where the glass ends close under the name, what can be done opens above it
    const half = 104,
      wide = innerWidth > innerHeight,
      up = wide && !!f && f[1] + 42 > innerHeight - 122,
      last = innerHeight - (wide ? 62 : 122);
    if (f) low = Math.min(last, f[1] + (wide ? 42 : 26));
    tag.classList.toggle('up', up);
    if (f) tag.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, f[0])).toFixed(1)}px,${low.toFixed(1)}px)`;
    picks.hidden = !R.length;
    R.forEach(([x0, y0, x1, y1], i) => {
      const b = picks.children[i],
        more = Math.max(0, 48 - (y1 - y0)) / 2;
      if (b) b.style.cssText = `left:${x0}px;top:${y0 - more}px;width:${x1 - x0}px;height:${y1 - y0 + more * 2}px`;
    });
  };

  // ---------- who needs you, longest wait first
  const waiting = () => w.world.agents.filter((a) => a.state === 'ask').sort((a, b) => (a.ask?.t ?? a.since) - (b.ask?.t ?? b.since)),
    under = (a, top) => {
      for (let p = w.project(a.project); p; p = w.project(p.parent)) if (p.id === top) return true;
      return false;
    };
  // of one island, if you ask from there
  function next(at) {
    let L = waiting();
    if (at != null) L = L.filter((a) => under(a, at));
    if (!L.length) return;
    const i = L.findIndex((a) => a.id === (id ?? after));
    S.open((after = L[(i + 1) % L.length].id));
  }
  let old = true;
  const stop = w.on('change', () => (old = true));
  back.onclick = () => S.back();

  const keys = (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && last.length && !work.on && !reply.on && !typing(e)) {
      e.preventDefault();
      return rehire();
    }
    if (work.on || reply.on || ring.on || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'Escape' || k === 'Backspace') S.back();
    else if (k === ' ' && !e.target.closest?.('button')) next();
    else if (k === 'Enter' && id && !e.target.closest?.('button')) work.show({ agent: id });
    else if (k === '/' && id) reply.open();
    else if (/^(Arrow|ContextMenu$)/.test(k) && id) around({ lit: 'say' });
    else if (/^[1-4]$/.test(k) && id) picks.children[k - 1]?.click();
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', keys);

  return {
    next,
    say: () => id && reply.open(),
    step(dt) {
      ring.step(dt);
      farewell(dt);
      const o = S.opened(),
        now = o && w.agent(o) ? o : null;
      if (now !== id) {
        if (reply.on) reply.close();
        id = now;
        met = null;
        drawn = '';
        ring.close();
        shown = 0;
        was = '';
        picks.replaceChildren();
        tag.classList.remove('out', 'gone');
        clearTimeout(note);
        note = 0;
        tag.hidden = !id;
        tag.classList.remove('in');
        if (id) (fill(), live(), void tag.offsetWidth, tag.classList.add('in'));
      }
      if (id) put();
      else picks.hidden = true;
      if (id && !known && !shown && !picks.children.length && hinted()) shown = 1; // never over an answer they are waiting for
      if (shown && ring.faint && (shown += dt) > 7 && !ring.near) ring.close();
      tag.classList.toggle('dim', ring.filling);
      if (ring.faint) {
        if (work.on || reply.on) ring.close();
        else {
          const m = middle();
          ring.place(m.x, m.y);
        }
      }
      if (id && performance.now() - ticked > 1000) live();
      const deep = !!id || S.at() != null || S.court;
      if (back.hidden === deep) back.hidden = !deep;
      if (!old) return;
      old = false;
      fill();
      live();
    },
    end() {
      stop();
      ring.end();
      reply.end();
      box.remove();
      removeEventListener('keydown', keys);
    },
  };
}
