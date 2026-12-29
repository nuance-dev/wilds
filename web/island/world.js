// Turns what was read into a World (docs/world.md): a repository is an island, whoever worked on it a spirit.
// A spirit's looks come from its account alone, so somebody is the same spirit on every island.
import { hash } from '../world/util.js';
import { MOST } from './read.js';

const DAY = 864e5,
  ROLES = ['scout', 'maker', 'painter', 'writer', 'judge', 'keeper'];
// the colours GitHub gives languages
const HUES = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Rust: '#dea584', Go: '#00ADD8', C: '#8a8a8a', 'C++': '#f34b7d', 'C#': '#178600', Java: '#b07219', Ruby: '#b3261e', PHP: '#4F5D95', Swift: '#F05138', Kotlin: '#A97BFF', HTML: '#e34c26', CSS: '#663399', Shell: '#89e051', Vue: '#41b883', Svelte: '#ff3e00', Zig: '#ec915c', Lua: '#3a4ea8', Dart: '#00B4AB', Elixir: '#6e4a7e', Haskell: '#5e5086', 'Jupyter Notebook': '#DA5B0B', Scala: '#c22d40', Nix: '#7e7eff', Clojure: '#db5855', OCaml: '#ef7a08', Julia: '#a270ba', R: '#198CE7' };
// what kind of land a language grows on. Two of the same language are seldom the same place
const LANDS = { JavaScript: 'chalk mesa', TypeScript: 'highland granite lagoon', Python: 'lagoon highland', Rust: 'mesa basalt', Go: 'granite lagoon', C: 'basalt granite', 'C++': 'basalt highland', Zig: 'mesa', Java: 'mesa highland', Kotlin: 'granite', Swift: 'mesa chalk', Ruby: 'mesa', PHP: 'granite chalk', HTML: 'mesa chalk', CSS: 'chalk lagoon', Shell: 'basalt', Lua: 'basalt lagoon', 'Jupyter Notebook': 'lagoon chalk', Vue: 'lagoon', Svelte: 'mesa', Dart: 'lagoon', 'C#': 'granite highland', Haskell: 'basalt', Nix: 'granite', Elixir: 'granite' };
const land = (language, h) => {
  const L = (LANDS[language] || 'highland mesa lagoon basalt chalk granite').split(' ');
  return L[h % L.length];
};
export const hue = (language) => HUES[language] || '#c9743a';
// agents that sign their own commits
const APPS = { claude: 'claude', codex: 'codex', 'openai-codex': 'codex', opencode: 'opencode' };

const ago = (ms) => {
  const d = Math.floor(ms / DAY);
  return d < 1 ? 'Today' : d < 2 ? 'Yesterday' : d < 60 ? `${d} days ago` : d < 730 ? `${Math.round(d / 30.4)} months ago` : `${Math.round(d / 365)} years ago`;
};

export function toWorld(repos, { owner, pictures = [], posters = [] } = {}) {
  const now = Date.now(),
    projects = [],
    agents = [],
    many = repos.length > 1;
  repos.forEach((R, k) => {
    const { repo } = R,
      id = repo.full.toLowerCase(),
      tint = hue(repo.language),
      by = new Map();
    const one = (login) => {
      if (!by.has(login)) by.set(login, { login, n: 0, did: [] });
      return by.get(login);
    };
    for (const p of R.people) one(p.login).n = p.n;
    const had = new Set();
    for (const p of R.pulls) {
      one(p.by).did.push({ ...p, pull: true });
      one(p.by).new ||= p.new;
      had.add(p.n);
    }
    // a pull request that was squashed is a commit too, with its number behind the title
    for (const c of R.commits) if (!had.has(+/\(#(\d+)\)$/.exec(c.title)?.[1])) one(c.by).did.push({ ...c, title: c.title.replace(/ \(#\d+\)$/, ''), state: 'commit' });
    for (const p of by.values()) p.did.sort((a, b) => a.t - b.t);
    const last = (p) => p.did.at(-1)?.t || 0,
      all = [...by.values()].sort((a, b) => last(b) - last(a) || b.n - a.n),
      room = many ? Math.max(6, Math.round(60 / (1 + k * 0.6))) : MOST,
      home = repo.full.split('/')[0].toLowerCase(),
      isHome = (p) => p.login.toLowerCase() === (owner || home).toLowerCase(),
      crew = [...all.filter(isHome), ...all.filter((p) => !isHome(p))].slice(0, room);
    // who was here lately stands around the stone. The others have a shore of their own, once there are enough of them
    const recent = crew.filter((p) => isHome(p) || (now - last(p) < 45 * DAY && !p.new)),
      fresh = crew.filter((p) => !recent.includes(p) && p.new && now - last(p) < 90 * DAY),
      before = crew.filter((p) => !recent.includes(p) && !fresh.includes(p)),
      apart = !many && crew.length > 26 && recent.length > 5;
    const P = { id, name: many ? repo.full.split('/')[1] : repo.full, parent: null, lead: null, size: crew.length, kind: 'code', tint, climate: land(repo.language, hash(id) >>> 5), seed: (hash(id) % 9973) / 9973, preview: null, works: [], updated: repo.pushed, url: 'https://github.com/' + repo.full };
    projects.push(P);
    const part = (key, name, list) => {
      if (!apart || list.length < 4) return id;
      const q = { ...P, id: `${id}/${key}`, name, parent: id, size: list.length, works: [], url: P.url };
      projects.push(q);
      return q.id;
    };
    const where = [
      [recent, id],
      [fresh, part('new', 'First time here', fresh)],
      [before, part('before', 'Before', before)],
    ];
    const card = (d, p) => ({
      id: `${id}:${d.n || d.url || d.t}`,
      t: d.t,
      kind: 'image',
      demo: 'change',
      alt: d.title,
      by: `${id}@${p.login}`,
      url: d.url,
      w: 1600,
      h: 1000,
      d: { title: d.title, state: d.state, n: d.n, who: p.login, tint },
    });
    for (const [list, project] of where)
      for (const p of list) {
        const age = now - last(p),
          newest = p.did.at(-1),
          waits = p.did.findLast((d) => d.state === 'open' && now - d.t < 21 * DAY),
          // busy these days, done, or simply here. Nobody is red: an open pull request is work, not anybody's fault
          state = waits || age < 10 * DAY ? 'work' : /merged|commit/.test(newest?.state) && age < 60 * DAY ? 'proven' : 'rest',
          shots = p.did.slice(-8).map((d) => card(d, p)),
          h = hash(p.login.toLowerCase());
        if (waits) shots.push(shots.splice(shots.findIndex((s) => s.id === card(waits, p).id), 1)[0]);
        agents.push({
          ...{ id: `${id}@${p.login}`, app: APPS[p.login.toLowerCase()] || 'person', name: p.login, login: p.login, commits: p.n, seed: (h % 100003) / 100003, role: ROLES[(h >>> 9) % 6], rank: 1 + ((h >>> 13) % 2) },
          ...{ project, boss: null, state, why: '', task: newest?.title || (p.n ? `${p.n.toLocaleString('en')} commit${p.n > 1 ? 's' : ''}` : repo.full), line: newest ? ago(now - last(p)) : '' },
          ...{ ask: null, waits: waits && { n: waits.n, url: waits.url, t: waits.t }, log: p.did.slice(-40).map((d) => ({ t: d.t, say: d.title, kind: d.state === 'merged' ? 'done' : 'make' })), shots: shots.filter(Boolean) },
          ...{ praise: 0, scold: 0, can: ['none'], since: last(p) || repo.pushed, updated: last(p) || repo.pushed },
        });
      }
    const lead = agents.find((a) => a.project === id);
    P.lead = lead?.id ?? null;
    // the great stone: what its front page shows, then what went in last
    const front = { id: id + ':front', t: repo.pushed, kind: 'image', demo: 'repo', alt: repo.full, url: P.url, w: 1600, h: 1000, d: { full: repo.full, about: repo.about, language: repo.language, people: R.lately ? 0 : R.total, tint } },
      pics = (pictures[k] || []).map((s, i) => ({ id: `${id}:pic${i}`, t: repo.pushed, kind: 'image', src: s.src, alt: s.alt || repo.full, w: s.w, h: s.h, url: P.url })),
      done = agents
        .filter((a) => a.project.startsWith(id))
        .flatMap((a) => a.shots)
        .filter((s) => s.demo === 'change' && /merged|commit/.test(s.d.state))
        .sort((a, b) => b.t - a.t);
    // its own sign first. Without one, its first picture, then its name
    const sign = posters[k] && { id: id + ':sign', t: repo.pushed, kind: 'image', src: posters[k], alt: repo.full, w: 1600, h: 1000, url: P.url };
    P.works = [...(sign ? [sign, ...pics, front] : [...pics, front]), ...done].slice(0, 20);
    P.preview = P.works[0];
  });
  return { v: 1, mode: 'island', apps: [], projects, agents };
}

/** The same calls live.js has, for a place where nobody takes orders. */
export function still(world) {
  const A = new Map(world.agents.map((a) => [a.id, a])),
    P = new Map(world.projects.map((p) => [p.id, p])),
    no = async () => ({ ok: false, when: 'now', say: '' });
  return { world, agent: (id) => A.get(id), project: (id) => P.get(id), on: () => () => {}, means: () => '', act: no, hire: no, tell: no, history: async (id) => A.get(id)?.log ?? [] };
}
