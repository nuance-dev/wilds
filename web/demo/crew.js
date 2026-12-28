// Turns the stories into a World: islands, the people on them, and what each has done so far.
import { rng, hash } from './paint/pen.js';
import { STORIES } from './story/index.js';
import { namer } from './names.js';

const KIND = {
  code: 'code',
  diff: 'diff',
  term: 'text',
  sheet: 'table',
  doc: 'page',
  paper: 'page',
  scan: 'page',
  script: 'page',
  letter: 'page',
  front: 'page',
};
const FILM = new Set(['look', 'still', 'edit', 'frame', 'phone', 'sprites', 'tracks', 'wavef']);
const DOES = { scout: 'read', maker: 'make', painter: 'make', writer: 'make', judge: 'run', keeper: 'run', lead: 'say', chief: 'say' };
const CAN = ['say', 'allow', 'stop', 'fire', 'replace', 'praise', 'scold'];
const LEAD_SAYS = [
  'Split it in {k:3-7}',
  'Sent {k2:2-5} back',
  'Picked the better one',
  'Asked {name} for proof',
  'Two did the same thing',
  'Joined the pieces',
  'Moved one to a harder part',
  '{name} is quick today',
  'Said no to one idea',
];
const PASSED = ['Checked by {name}', '{name} could not fault it', 'Proved twice', '{name} signed it off'];
export const DONE = ['Done, I think', 'Finished', 'Ready to look at', 'That should be it'];

export const cap = (s) => (/^\S+\.\w+$/.test(s) ? s : s.replace(/^([“"']?)([a-zà-ÿ])/, (_, q, l) => q + l.toUpperCase()));
const pick = (r, list) => list[Math.floor(r() * list.length)];

// {name} from the project's words, {n:3-40} a number; the same slot keeps its value within one piece of work
export function filler(words, r, given = {}) {
  const has = { ...given },
    slot = (_, k, lo, hi) => {
      if (has[k] != null) return has[k];
      if (lo) return (has[k] = String(+lo + Math.floor(r() * (hi - lo + 1))));
      return words[k] ? (has[k] = pick(r, words[k])) : k;
    },
    str = (s) => s.replace(/\{(\w+)(?::(\d+)-(\d+))?\}/g, slot);
  const deep = (v, key) => {
    if (typeof v === 'string') return v[0] === '{' && /^(say|title|head|name|sub|where)$/.test(key) ? cap(str(v)) : str(v);
    if (Array.isArray(v)) return v.map((x) => deep(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, k)]));
    return v;
  };
  // things that must match: the item sold and its picture
  if (words.item && words.thing && words.item.length === words.thing.length) {
    const i = Math.floor(r() * words.item.length);
    Object.assign(has, { item: words.item[i], thing: words.thing[i] });
  }
  return deep;
}
// what people of one trade say whatever they work on, slipped in between
const HABITS = {
  scout: [
    'Read it twice',
    'One more place to look',
    'Asked the archive',
    'Wrote down where from',
    'Not there either',
    'Somebody looked before me',
    'Kept {n:3-19}, threw out {m:20-90}',
    'Older than I thought',
  ],
  maker: [
    'Tried it {n:3-14} ways',
    'Broke it',
    'Put it back',
    'Smaller now',
    'Works twice in a row',
    'Started again, cleaner',
    'Took one part out',
    'Holds together',
  ],
  painter: [
    'Drew it again',
    'Too loud',
    'Calmer',
    'Turned it upside down to check',
    'Fewer things',
    'Moved it 4 to the left',
    'Squinted. It works',
    'Kept version {n:3-29}',
  ],
  writer: [
    'Cut {n:40-300} words',
    'Read it aloud',
    'Said it simpler',
    'The second line was the first',
    'Checked one name',
    'Took out “very”',
    'Started over',
    'Shorter still',
  ],
  judge: [
    'Ran it {n:20-900} times',
    'Looked for the hole in it',
    'No hole so far',
    'Same answer twice',
    'One odd case',
    'Sent a note back',
    'Checked my own check',
    'Odd case explained',
  ],
  keeper: [
    'Saved a copy',
    'Restarted {n:2-6}',
    'Kept a spare',
    'Watched it for an hour',
    'Nothing dripped',
    'Wrote down how',
    'Tidied up after',
    'Runs by itself now',
  ],
};
function mingle(log, more, r) {
  const L = [...log],
    fill = filler({}, r),
    n = 1 + Math.floor(r() * 2),
    from = Math.floor(r() * more.length);
  for (let i = 0; i < n; i++) L.splice(1 + Math.floor(r() * (L.length - 1)), 0, fill(more[(from + i * 3) % more.length]));
  return L;
}
// two people measuring the same thing never get quite the same numbers
function own(demo, d, r, exact) {
  if (exact) return d; // everybody works from the same books
  const near = (v) => (v === 0 ? 0 : +(v * (0.95 + r() * 0.1)).toPrecision(v % 1 ? 2 : 3));
  if (demo === 'bars' && d.rows) return { ...d, rows: d.rows.map(([a, v]) => [a, near(v)]) };
  if (demo === 'lines' && d.lines) return { ...d, lines: d.lines.map((l) => ({ ...l, from: near(l.from), to: near(l.to) })) };
  return d;
}
// one piece of work, for one agent: what it is, what is said and shown along the way
export function plan(story, key, r, given) {
  const T = key === 'solo' ? story.solo : story.topics[key],
    fill = filler(story.words, r, given),
    task = cap(fill(T[1]));
  return {
    key,
    role: T[0],
    task,
    log: mingle(
      T[2].map((s) => cap(fill(s))),
      HABITS[T[0]],
      r,
    ),
    shots: T[3].map(([demo, alt, d]) => ({ demo, alt: cap(fill(alt)), d: { tint: story.tint, about: story.id, ...(story.src && { src: story.src }), ...own(demo, fill(d || {}), r, story.exact) } })),
    ask: T[4] && { q: cap(fill(T[4][0])), options: [T[4][1], T[4][2]], detail: fill(T[4][3] || ''), kind: T[4][4] || 'choice' },
  };
}
export const shot = (id, t, s) => ({
  id,
  t,
  kind: KIND[s.demo] || (FILM.has(s.demo) ? 'video' : 'image'),
  demo: s.demo,
  d: s.d,
  alt: s.alt,
  w: 1600,
  h: 1000,
});
export const askOf = (id, a) => ({ id: 'ask-' + id, kind: a.kind, q: a.q, options: a.options, detail: a.detail });

/** Which app a demo agent lives in. Taken from its id, so that nobody else in the cast changes. */
export const appOf = (id) => {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ['claude', 'claude', 'codex', 'claude', 'codex', 'opencode', 'codex'][((h ^ (h >>> 13)) >>> 0) % 7];
};

export function makeCrew({ seed, size, now }) {
  const r = rng(seed),
    name = namer(rng(seed + 1)),
    k = size / 1300,
    projects = [],
    agents = [],
    work = new Map(), // agent id → { story, team, plan, at }
    teams = new Map(); // project id → { story, keys }
  const fit = (n) => Math.max(1, Math.round(n * k));
  const join = (o) => {
    const a = {
      app: 'demo',
      name: name(),
      seed: r(),
      rank: 1,
      state: 'work',
      task: '',
      ask: null,
      log: [],
      shots: [],
      praise: 0,
      scold: 0,
      lessons: [],
      can: CAN,
      since: now,
      updated: now,
      ...o,
    };
    if (a.role !== 'chief') a.app = appOf(a.id);
    agents.push(a);
    return a;
  };
  // the past: a few lines and pictures, the newest a little while ago
  const past = (a, p, x) => {
    const lines = a.state === 'work' ? 2 + Math.floor(r() * p.log.length) : 9;
    let t = now - (a.state === 'quiet' ? 1500e3 + r() * 4e6 : a.state === 'work' ? r() * 70e3 : r() * 900e3);
    a.updated = t;
    a.since = t - (5 + r() * 170) * 60e3;
    const say = p.log.slice(0, lines);
    if (a.state === 'claims') say.push(pick(r, DONE));
    if (a.state === 'proven') say.push('');
    if (a.state === 'ask') say.push(a.ask.q);
    a.log = say.map((s, i) => {
      const last = i === say.length - 1;
      return {
        t: Math.round(t - (say.length - 1 - i) * (60e3 + r() * 20e3)),
        say: s,
        kind: last && a.state === 'ask' ? 'say' : last && a.state === 'proven' ? 'done' : DOES[a.role],
      };
    });
    if (a.state === 'work') a.busy = a.log[0].t - Math.round(a.seed * a.seed * 40 * 60e3);
    const m = p.shots.length,
      n = p.key === 'lead' ? m : 3 + Math.floor(r() * 4),
      done = a.state === 'claims' || a.state === 'proven' || a.state === 'ask',
      at = done ? m - 1 : Math.floor(r() * m);
    a.shots = Array.from({ length: n }, (_, i) => {
      const back = at - (n - 1 - i),
        s = p.shots[((back % m) + m) % m];
      return shot(
        `${a.id}.${i}`,
        Math.round(t - (n - 1 - i) * 340e3 - r() * 60e3),
        back < 0 && !s.alt.includes(',') ? { ...s, alt: `${s.alt}, first try` } : s,
      );
    });
    if (a.praise > 5)
      a.lessons.push(pick(r, ['Show the picture first', 'Shorter is better', 'Say how sure you are', 'Ask before deleting', 'One change at a time']));
    work.set(a.id, { story: x.story, team: x.team, plan: p, at: at + 1, line: say.length, n });
  };

  const chief = join({ id: 'chief', role: 'chief', rank: 4, project: null, boss: null, task: 'Watching over everything', praise: 21 });

  for (const S of STORIES) {
    const taken = new Set();
    const fresh = (key) => {
      let p;
      for (let i = 0; i < 14; i++) {
        p = plan(S, key, r);
        if (!taken.has(p.task)) break;
      }
      taken.add(p.task);
      return p;
    };
    const add = ([label, size0, keys, kids = [], opens], up, boss) => {
      const id = up
          ? `${up.id}.${
              S.seats?.[label] ??
              label
                .toLowerCase()
                .replace(/[^a-z]+/g, '-')
                .replace(/^-|-$/g, '')
            }`
          : (S.seat ?? S.id),
        inside = kids.filter((t) => fit(t[1]) > 2),
        n = fit(size0),
        P = {
          id,
          name: up ? label : S.name,
          parent: up?.id ?? null,
          lead: null,
          size: 0,
          kind: S.kind,
          tint: S.tint,
          seed: (hash(id) % 9973) / 9973,
          preview: null,
          updated: now,
        };
      projects.push(P);
      teams.set(id, { story: S, keys });
      const alone = !!S.solo,
        lead = join({ id: `${id}-1`, role: alone ? 'writer' : 'lead', rank: 3, project: id, boss: boss.id, praise: 2 + Math.floor(r() * 9) });
      P.lead = lead.id;
      const mates = [];
      // work is dealt out in turn, so that a team covers all of its topics
      const own = up ? Math.max(1, n - inside.reduce((s, t) => s + fit(t[1]), 0)) : n;
      for (let i = 1; i < own; i++) {
        const p = fresh(keys[(i - 1) % keys.length]),
          x = r(),
          y = r(),
          a = join({ id: `${id}-${i + 1}`, role: p.role, rank: x < 0.24 ? 0 : x < 0.74 ? 1 : 2, project: id, task: p.task });
        // some were called by a senior, not by the lead
        const senior = mates.filter((m) => m.rank === 2);
        a.boss = a.rank < 2 && senior.length && r() < 0.4 ? pick(r, senior).id : lead.id;
        a.state = y < 0.73 ? 'work' : y < 0.8 ? 'claims' : y < 0.935 ? 'proven' : y < 0.965 ? 'quiet' : 'rest';
        a.praise = Math.floor(r() * r() * 7) + a.rank * 2;
        a.scold = r() < 0.06 ? 1 : 0;
        mates.push(a);
        past(a, p, { story: S, team: id, names: mates.map((m) => m.name) });
      }
      inside.forEach((t) => add(t, P, lead));
      // the lead looks at the best of the others
      const names = mates.length ? mates.map((m) => m.name) : [lead.name];
      const p = alone
        ? plan(S, 'solo', r)
        : {
            key: 'lead',
            task: pick(r, S.lead),
            log: LEAD_SAYS.map((s) => cap(filler({ name: names }, r)(s))),
            shots: keys.slice(0, 4).map((q) => fresh(q).shots.at(-1)),
          };
      lead.task = up && !alone ? cap(p.task) : p.task;
      past(lead, p, { story: S, team: id, names });
      P.preview = {
        ...shot(`${id}.big`, now, S.look && !up ? { demo: 'look', alt: P.name, d: { look: S.look, tint: S.tint } } : p.shots.at(-1)),
        alt: P.name,
      };
      const opened = up ? opens : S.work;
      if (opened) P.preview.work = lead.shots.at(-1).work = opened;
      return P;
    };
    add([S.teams[0], S.teams[1], S.teams[2], S.teams[3]], null, chief);
  }
  // nobody proves their own work: a judge nearby signed it, or the chief did
  for (const a of agents) {
    if (a.state !== 'proven') continue;
    const others = agents.filter((b) => b !== a && b.role === 'judge' && b.project),
      near = others.filter((b) => b.project === a.project),
      home = others.filter((b) => b.project.split('.')[0] === a.project?.split('.')[0]),
      from = near.length ? near : home.length ? home : [chief];
    a.log.at(-1).say = pick(r, PASSED).replace('{name}', pick(r, from).name);
  }
  // sizes count everyone inside
  const byP = new Map(projects.map((p) => [p.id, p]));
  for (const a of agents) for (let p = byP.get(a.project); p; p = byP.get(p.parent)) p.size++;

  // the few who need you, many of them with the same kind of question
  const want =
    'hand.fingers:bolt hand.fingers.printing:bed hand.fingers.printing:bed hand.colours:vote shop:supplier compiler:bug market:permit bus.rider-app.tickets:ticket shop:pay wheat:contract shop:back bakery:site market:offer flood:warn tide:grade letter:solo';
  let open = Math.max(2, Math.round(Math.min(1, 0.35 + k) * 14));
  for (const w of want.split(' ')) {
    if (!open) break;
    const [where, key] = w.split(':'),
      a = agents.find(
        (q) =>
          q.state !== 'ask' &&
          (q.role !== 'lead' || key === 'solo') &&
          work.get(q.id)?.plan.key === key &&
          (work.get(q.id).story.id === where || `${work.get(q.id).team}.`.startsWith(`${where}.`)),
      );
    if (!a) continue;
    const W = work.get(a.id);
    a.state = 'ask';
    a.ask = askOf(a.id, W.plan.ask);
    past(a, W.plan, { story: W.story, team: W.team, names: [a.name] });
    a.since = now - (2 + r() * 34) * 60e3;
    open--;
  }

  // the chief sees the whole
  const top = projects.filter((p) => !p.parent),
    seen = [
      {
        demo: 'bars',
        alt: 'Where everyone is',
        d: {
          tint: '#c9743a',
          say: `${agents.length.toLocaleString('en')} at work on ${top.length} things`,
          sub: 'By project, this morning',
          src: 'Counted a minute ago',
          rows: top.slice(0, 8).map((p) => [p.name, p.size]),
          dp: 0,
          house: 1,
        },
      },
      {
        demo: 'lines',
        alt: 'Finished and proven',
        d: {
          tint: '#c9743a',
          say: 'More gets proven than claimed, since Tuesday',
          house: 1,
          lines: [
            { name: 'proven', from: 40, to: 171 },
            { name: 'claimed', from: 90, to: 122 },
          ],
          x: ['Mon', 'Wed', 'today'],
          src: 'All projects',
        },
      },
      {
        demo: 'sheet',
        alt: 'This morning',
        d: {
          tint: '#c9743a',
          cols: ['Project', 'People', 'Proven', 'Asks you'],
          rows: top.slice(0, 11).map((p) => {
            const own = agents.filter((a) => a.project?.split('.')[0] === p.id);
            return [p.name, p.size, own.filter((a) => a.state === 'proven').length, own.filter((a) => a.state === 'ask').length];
          }),
        },
      },
    ];
  chief.shots = seen.map((s, i) => shot(`chief.${i}`, now - (3 - i) * 500e3, s));
  chief.log = ['Hired four for Night bus', 'Moved two judges to Grip', 'Nothing is on fire', 'A few of them need you'].map((say, i) => ({
    t: now - (4 - i) * 210e3,
    say,
    kind: 'say',
  }));
  work.set('chief', {
    story: null,
    team: null,
    plan: {
      key: 'chief',
      log: [
        'Read every log',
        'Asked three for proof',
        'Moved a judge to where it hurts',
        'All quiet in the flood',
        'Two projects could share a chart',
      ],
      shots: seen,
    },
    at: 3,
    line: 0,
    n: 3,
  });
  return { projects, agents, work, teams, chief, name, r };
}
