// A made-up World to look at before any real agent is connected. Same shape and same calls as live.js (see docs/world.md).
import { DONE, appOf, askOf, cap, makeCrew, plan, shot } from './crew.js';
import { rng } from './paint/pen.js';
import { obey } from './tell.js';

const YES = /^(ship|merge|print|spend|send|keep|yes|allow|give|start|open)/i;
export function createDemo({ seed = 11, size = 480, run = true } = {}) {
  const now = Date.now(),
    { projects, agents, work, teams, chief, name } = makeCrew({ seed, size, now }),
    r = rng(seed + 77),
    byA = new Map(agents.map((a) => [a.id, a])),
    byP = new Map(projects.map((p) => [p.id, p])),
    world = { v: 1, mode: 'demo', apps: [], projects, agents },
    subs = new Set(),
    soon = [], // things that will happen: { t, id, do }
    any = (list) => list[Math.floor(r() * list.length)];
  // those who finished long ago are out of sight
  for (const p of projects) if (teams.get(p.id)?.keys.length && p.size > 3) p.earlier = 1 + Math.round(p.size * 0.2);
  let clock = 0,
    news = 0,
    A = new Set(),
    P = new Set(),
    focus = null;

  // ---- small changes; everybody who listens hears of them together
  const touch = (a) => {
    A.add(a.id);
    a.updated = Date.now();
  };
  const flush = () => {
    if (!A.size && !P.size) return;
    const what = { agents: A, projects: P };
    [A, P] = [new Set(), new Set()];
    for (const f of subs) f(what);
  };
  const say = (a, text, kind = 'say') => {
    a.log.push({ t: Date.now(), say: text, kind });
    if (a.log.length > 40) a.log.shift();
    touch(a);
  };
  const show = (a, s) => {
    const W = work.get(a.id);
    a.shots.push(shot(`${a.id}.${++W.n}`, Date.now(), s || W.plan.shots[W.at++ % W.plan.shots.length]));
    if (a.shots.length > 12) a.shots.shift();
    touch(a);
  };
  const turn = (a, state) => {
    if (a.state !== state) a.since = Date.now();
    if (state !== 'work') {
      if (state !== 'ask') delete a.busy; // an answer lets it go on, it does not start again
    } else a.busy ??= Date.now();
    a.state = state;
    if (state !== 'ask') a.ask = null;
    touch(a);
  };
  const later = (secs, a, what) => soon.push({ t: clock + secs, id: a.id, do: what });
  const next = (a) => {
    const W = work.get(a.id);
    say(a, W.plan.log[W.line++ % W.plan.log.length], { judge: 'run', keeper: 'run', scout: 'read' }[a.role] || 'make');
  };
  const count = (id, n) => {
    for (let p = byP.get(id); p; p = byP.get(p.parent)) {
      p.size += n;
      P.add(p.id);
    }
  };

  // ---- people come and go
  const arrive = ({ project, role, text, from, boss, woke }) => {
    const p = byP.get(project) || projects[0],
      T = teams.get(p.id),
      keys = T.keys.length ? T.keys : ['solo'],
      W = from && { ...from, n: 0 };
    let pl = W?.plan;
    for (let i = 0; !pl && i < 12; i++) {
      const q = plan(T.story, any(keys), r);
      if (i > 9 || ((!role || q.role === role) && !agents.some((a) => a.task === q.task))) pl = q;
    }
    if (text) pl = { ...pl, task: cap(text) };
    const id = `${p.id}+${++news}`,
      a = {
        ...{
          id,
          app: appOf(id),
          name: name(),
          seed: r(),
          role: role || pl.role,
          rank: 0,
          project: p.id,
          boss: boss || p.lead,
          state: 'work',
          task: pl.task,
          ask: null,
        },
        ...{ log: [], shots: [], praise: 0, scold: 0, lessons: [], can: chief.can, since: Date.now(), busy: Date.now(), updated: Date.now() },
      };
    agents.push(a);
    byA.set(id, a);
    work.set(id, W || { story: T.story, team: p.id, plan: pl, at: 0, line: 0, n: 0 });
    count(p.id, 1);
    if (woke) {
      show(a);
      say(a, any(DONE), 'done');
      turn(a, 'rest');
      a.since = a.updated = Date.now() - woke;
      return a;
    }
    say(a, from ? 'Reading what was left for me' : 'Just arrived');
    later(3 + r() * 3, a, () => (next(a), show(a)));
    return a;
  };
  // returns the way back: everything as it was before
  const leave = (a) => {
    const p = byP.get(a.project),
      at = agents.indexOf(a),
      was = [];
    agents.splice(at, 1);
    byA.delete(a.id);
    A.add(a.id);
    for (const b of agents)
      if (b.boss === a.id) {
        was.push([b, { boss: a.id }]);
        b.boss = a.boss;
        A.add(b.id);
      }
    const led = p?.lead === a.id;
    if (p?.lead === a.id) {
      const heir = agents.filter((b) => b.project === p.id).sort((x, y) => y.rank - x.rank || y.praise - x.praise)[0];
      p.lead = heir?.id ?? null;
      if (heir) {
        was.push([heir, { role: heir.role, rank: heir.rank, boss: a.id }]);
        Object.assign(heir, { role: 'lead', rank: 3, boss: a.boss });
        say(heir, 'I will take it from here');
      }
    }
    if (p) count(p.id, -1);
    return () => {
      agents.splice(Math.min(at, agents.length), 0, a);
      byA.set(a.id, a);
      for (const [b, how] of was) if (byA.has(b.id)) (Object.assign(b, how), A.add(b.id));
      if (led) p.lead = a.id;
      if (p) count(p.id, 1);
      touch(a);
    };
  };

  // ---- what people do when nobody asks them to
  const finish = (a) => {
    turn(a, 'claims');
    show(a, work.get(a.id).plan.shots.at(-1));
    say(a, any(DONE), 'done');
    later(18 + r() * 50, a, () => a.state === 'claims' && prove(a));
  };
  const prove = (a) => {
    const judges = agents.filter((b) => b.role === 'judge' && b.project?.split('.')[0] === a.project?.split('.')[0] && b !== a),
      j = judges.length ? any(judges) : chief;
    if (r() < 0.2) {
      turn(a, 'work');
      say(a, `${j.name} found a hole in it`, 'fail');
      if (j !== chief) say(j, `Sent ${a.name}’s back`, 'run');
      return;
    }
    turn(a, 'proven');
    say(a, `Checked by ${j.name}`, 'done');
    if (j !== chief) say(j, `${a.name}’s work holds`, 'run');
    later(60 + r() * 120, a, () => a.state === 'proven' && fresh(a));
  };
  const fresh = (a) => {
    const T = teams.get(a.project);
    if (!T?.keys.length || a.role === 'lead') return turn(a, 'rest');
    const p = plan(T.story, any(T.keys), r),
      W = work.get(a.id);
    Object.assign(W, { plan: p, at: 0, line: 0 });
    a.task = p.task;
    turn(a, 'work');
    next(a);
  };
  const ask = (a) => {
    const q = work.get(a.id).plan.ask;
    if (!q || a.state !== 'work') return;
    turn(a, 'ask');
    a.ask = askOf(`${a.id}-${++news}`, q);
    say(a, q.q);
  };
  const full = Math.round(agents.length * 1.05),
    asks = agents.filter((a) => a.state === 'ask').length + 2;
  const one = (state, busy) => {
    for (let i = 0; i < 40; i++) {
      const a = any(agents);
      if (a.state !== state || a === chief || (focus && busy && r() < 0.6 && !a.project.startsWith(focus))) continue;
      return a;
    }
  };
  // one second of everybody's life
  const tick = () => {
    clock++;
    for (let i = soon.length - 1; i >= 0; i--)
      if (soon[i].t <= clock) {
        const [e] = soon.splice(i, 1);
        if (byA.has(e.id)) e.do();
      }
    const n = agents.length,
      times = (rate, f) => {
        for (let k = rate + r(); k >= 1; k--) f();
      },
      busy = (f) => {
        const a = one('work', true);
        if (a) f(a);
      };
    times(n / 300, () => busy(next));
    times(n / 900, () => busy((a) => (show(a), r() < 0.5 && next(a))));
    times(Math.min(0.16, n / 5000), () => busy((a) => a.role !== 'lead' && finish(a)));
    if (clock % 24 === 0 && agents.filter((a) => a.state === 'ask').length < asks)
      for (let i = 0; i < 6; i++) busy((a) => i >= 0 && work.get(a.id).plan.ask && r() < 0.4 && ((i = 9), ask(a)));
    if (clock % 70 === 0 && agents.filter((a) => a.state === 'quiet').length < n * 0.04) busy((a) => a.role !== 'lead' && turn(a, 'quiet'));
    if (clock % 40 === 0) {
      const a = one('rest');
      if (n >= full && a && a.role !== 'lead') leave(a);
      else if (n < full && n > 20) split(any(projects.filter((p) => p.lead && p.size > 6)));
      else if (a) fresh(a);
    }
    if (clock % 33 === 0) next(chief);
    flush();
  };
  const split = (p) => {
    const L = byA.get(p.lead),
      n = 1 + Math.floor(r() * 3);
    if (!L) return [];
    say(L, n > 1 ? `Split it, called ${n} more` : 'Called one more');
    return Array.from({ length: n }, () => arrive({ project: p.id }));
  };

  // ---- what you can do
  const sent = new Map(); // whoever you fired: their way back
  const VERBS = {
    praise(a, o) {
      a.praise++;
      say(a, o.text || 'More like this', 'you');
      a.lessons.push(o.text || `Like this: ${a.shots.at(-1)?.alt || a.task}`);
      later(
        2 + r() * 2,
        a,
        () => (say(a, any(['Then I will do more of that', 'Noted. More like this one', 'Good. I liked it too'])), later(5, a, () => show(a))),
      );
      return 'Heard';
    },
    scold(a, o) {
      a.scold++;
      say(a, o.text || 'Not like this', 'you');
      a.lessons.push(o.text || `Not like this: ${a.shots.at(-1)?.alt || a.task}`);
      turn(a, 'work');
      later(2, a, () => say(a, any(['Starting it again', 'Fair. Doing it over', 'I see it now. Again'])));
      later(7 + r() * 4, a, () => (show(a), next(a)));
      return 'Doing it again';
    },
    say(a, o) {
      say(a, o.text || 'Look at this', 'you');
      turn(a, 'work');
      // a piece can carry its next version, `then: { src, say }`: tell its maker something and that version arrives
      const p = byP.get(a.project),
        piece = [...(p?.works || []), p?.preview, ...a.shots].find((s) => s?.then && (!s.by || s.by === a.id));
      if (piece) {
        later(3, a, () => {
          const { say: said, ...more } = piece.then;
          Object.assign(piece, { then: undefined }, more, { t: Date.now() });
          say(a, said || 'Changed it', 'done');
          turn(a, 'claims');
          P.add(a.project);
        });
        return 'Heard';
      }
      later(2, a, () => say(a, o.files?.length ? 'Looking at it now' : any(['On it', 'Yes. Doing that first', 'Understood'])));
      later(8 + r() * 4, a, () => (next(a), show(a)));
      return 'Heard';
    },
    answer(a, o) {
      const opt = o.option == null ? null : typeof o.option === 'number' ? a.ask?.options[o.option] : o.option,
        text = o.text || opt;
      if (!a.ask || !text) return null;
      say(a, text, 'you');
      turn(a, 'work');
      later(1 + r() * 2, a, () =>
        say(a, YES.test(text) ? any(['Good, going ahead', 'Thank you. Doing it now', 'On its way']) : `Then “${text}” it is`),
      );
      later(6 + r() * 5, a, () => (show(a), next(a)));
      return 'Back to work';
    },
    allow: (a, o) => VERBS.answer(a, { text: a.ask?.options[0], ...o, option: null }),
    deny: (a, o) => VERBS.answer(a, { text: o.text || a.ask?.options[1] }),
    accept(a) {
      if (a.state !== 'claims') return null;
      turn(a, 'proven');
      say(a, 'You checked it', 'done');
      later(60 + r() * 120, a, () => a.state === 'proven' && fresh(a));
      return 'It holds';
    },
    stop(a) {
      say(a, 'Stop', 'you');
      turn(a, 'rest');
      later(1, a, () => say(a, 'Stopped. It is all saved'));
      return 'Stopped';
    },
    fire(a) {
      sent.set(a.id, leave(a));
      return `${a.name} got fired`;
    },
    replace(a, o) {
      const W = work.get(a.id),
        lead = byP.get(a.project)?.lead === a.id;
      const b = arrive({ project: a.project, role: a.role, from: W, boss: a.boss });
      if (lead) {
        byP.get(a.project).lead = b.id;
        b.rank = 3;
        for (const c of agents) if (c.boss === a.id && c !== b) c.boss = b.id;
      }
      if (o.text) say(b, o.text, 'you');
      leave(a);
      return `${b.name} takes over from ${a.name}`;
    },
  };
  const w = {
    world,
    agent: (id) => byA.get(id),
    project: (id) => byP.get(id),
    on(_, f) {
      subs.add(f);
      return () => subs.delete(f);
    },
    async act(id, verb, o = {}) {
      if (verb === 'rehire' && sent.has(id)) {
        sent.get(id)();
        sent.delete(id);
        const a = byA.get(id);
        later(5, a, () => (say(a, 'Where was I?'), a.state === 'work' && later(3, a, () => next(a))));
        flush();
        return { ok: true, when: 'now', say: 'Back again' };
      }
      const a = byA.get(id);
      if (!a) return { ok: false, when: 'now', say: 'Already gone' };
      if (!Object.hasOwn(VERBS, verb)) return { ok: false, when: 'now', say: 'Cannot do that' };
      if (a === chief && /fire|replace|stop/.test(verb)) return { ok: false, when: 'now', say: 'The chief stays' };
      const heard = VERBS[verb](a, o);
      flush();
      return heard ? { ok: true, when: 'now', say: heard } : { ok: false, when: 'now', say: 'Nothing to answer' };
    },
    // the last few who finished long ago come back, newest first
    async wake(id, most = 12) {
      const under = (p) => p && (p.id === id || under(byP.get(p.parent))),
        homes = projects.filter((p) => p.earlier && under(p));
      let n = 0;
      for (; n < most && homes.some((p) => p.earlier); )
        for (const p of homes) {
          if (n >= most || !p.earlier) continue;
          arrive({ project: p.id, woke: (4 * 24 + n++ * 5) * 36e5 });
          if (!--p.earlier) delete p.earlier;
          P.add(p.id);
        }
      flush();
      return { ok: n > 0, when: 'now', say: n ? 'Awake' : 'Nobody is asleep here' };
    },
    async rename(id, to) {
      const it = byA.get(id) || byP.get(id);
      if (!it) return { ok: false, when: 'now', say: 'It is gone' };
      it.first ??= it.name;
      it.name =
        String(to ?? '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 28) || it.first;
      (byA.has(id) ? A : P).add(id);
      flush();
      return { ok: true, when: 'now', say: it.name };
    },
    async hire({ project, role, text } = {}) {
      const a = arrive({ project, role, text });
      flush();
      return { ok: true, when: 'now', say: `${a.name} is on the way`, id: a.id };
    },
    async tell(text, files) {
      say(chief, text || 'Look at this', 'you');
      const o = obey(text || '', {
        world,
        w,
        any,
        arrive,
        chief,
        focus: (id) => (focus = id),
        wake: (a) => (turn(a, 'work'), next(a), later(3 + r() * 6, a, () => show(a))),
        act: (a, v, x = {}) => VERBS[v](a, x),
        files,
      });
      say(chief, o.say);
      flush();
      return { ok: true, when: 'now', ...o };
    },
    // for tests and films: let some seconds of work pass at once
    pass(secs = 1) {
      for (let i = 0; i < secs; i++) tick();
    },
  };
  if (run && typeof setInterval !== 'undefined') setInterval(() => globalThis.document?.hidden || tick(), 1000);
  return w;
}
