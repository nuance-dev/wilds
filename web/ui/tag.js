// A small stone beside whoever you are looking at: their name, what they ask, and what you can say to them.
// The world already shows how they are doing and what they made, so none of that is repeated here.
import { mountReply, TALK } from './reply.js';
import { stoneTile } from './work-kinds.js';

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
  TICK = icon('M6 12.5l4 4 8-9'),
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
const ROLE = { chief: 'Chief', lead: 'Lead', maker: 'Maker', painter: 'Painter', writer: 'Writer', scout: 'Scout', judge: 'Judge', keeper: 'Keeper' };
const typing = (e) => !!(e.composedPath?.()[0] ?? e.target)?.matches?.('input,textarea,select,[contenteditable]');

/** Turns a name into a field, right where it stands. Enter keeps it, Escape does not, and nothing at all brings the old one back. */
export function edit(at, name, keep) {
  const f = el('input', at.className + ' edit', { value: name, maxLength: 28, spellcheck: false, enterKeyHint: 'done' });
  f.setAttribute('aria-label', 'Name');
  f.style.cssText = at.style.cssText;
  const fit = () => (f.style.width = `${Math.max(3, f.value.length + 1.5)}ch`);
  let over = false;
  const end = (ok) => {
    if (over) return;
    over = true;
    f.replaceWith(at);
    if (ok && f.value.trim() !== name) keep(f.value.trim());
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
    role = el('p', 'role'),
    ask = el('p', 'q'),
    detail = el('p', 'why'),
    picks = el('div', 'picks'),
    row = el('div', 'row'),
    rest = el('div', 'row rest', { hidden: true }),
    tag = el('aside', 'tag', { hidden: true }),
    back = el('button', 'peb back', { type: 'button', innerHTML: BACK, hidden: true }),
    calls = el('button', 'peb calls', { type: 'button', hidden: true });
  tag.append(name, role, ask, detail, picks, row, rest);
  back.setAttribute('aria-label', 'Back');
  root.append(back, calls, tag);
  let id = null,
    drawn = '',
    sure = null,
    note = 0,
    after = null;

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
    role.textContent = s;
    clearTimeout(note);
    note = setTimeout(() => ((role.textContent = who()), (sure = null), tag.querySelector('.sure')?.classList.remove('sure')), secs * 1000);
  };
  const who = () => {
    const a = w.agent(id);
    return a ? (ROLE[a.role] ?? '') : '';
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
    b.onpointerenter = (e) => e.pointerType === 'mouse' && !sure && ((role.textContent = means(verb)), clearTimeout(note));
    b.onpointerleave = (e) => e.pointerType === 'mouse' && !sure && tell(role.textContent, 0.12);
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
    if (fresh || !note) role.textContent = who();
    const q = a.state === 'ask' && a.ask;
    ask.hidden = !q;
    ask.textContent = q ? q.q : '';
    detail.hidden = !(q && q.detail);
    detail.textContent = (q && q.detail) || '';
    detail.classList.toggle('code', q?.kind === 'allow');
    const L = !q ? [] : q.options?.length ? q.options : q.kind === 'allow' ? ['Allow', 'Refuse'] : [];
    picks.replaceChildren(
      ...L.slice(0, 4).map((s, i) => {
        const b = el('button', i ? '' : 'yes', { type: 'button', textContent: s });
        b.onclick = () => act(q.kind === 'allow' ? (i ? 'deny' : 'allow') : 'answer', { ask: q.id, option: i });
        return b;
      }),
    );
    picks.hidden = !L.length;
    const P = [];
    if (claims) P.push(peb('accept', TICK, () => act('accept')));
    if (can(a, 'say')) P.push(peb('say', TALK, () => reply.open()));
    if (!claims && can(a, 'praise')) P.push(peb('praise', GOOD, () => act('praise')));
    if (can(a, 'scold')) P.push(peb('scold', AGAIN, () => act('scold')));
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
  name.onclick = () =>
    edit(name, w.agent(id)?.name ?? '', async (s) => {
      const r = await w.rename?.(id, s);
      if (r && !r.ok) tell(r.say);
      name.textContent = w.agent(id)?.name ?? '';
    });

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
        clearTimeout(note);
        note = 0;
        tag.hidden = !id;
        tag.classList.remove('in');
        if (id) (fill(), void tag.offsetWidth, tag.classList.add('in'));
      }
      const deep = !!id || S.at() != null;
      if (back.hidden === deep) back.hidden = !deep;
      if (!old) return;
      old = false;
      fill();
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
