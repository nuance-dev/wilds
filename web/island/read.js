// Reads a public repository, or everything public of one person, and says who is there and what they made last.
// GitHub is asked first. It lets a visitor who is not signed in ask 60 times an hour, so a repository costs three questions and
// what came back is kept. When GitHub has had enough, or does not answer, the open index at ecosyste.ms does.
// Only what is public on GitHub is used, and only accounts: people who are known by an email address alone are left out.
const GH = 'https://api.github.com/',
  ECO = (part, name) => `https://${part}.ecosyste.ms/api/v1/hosts/GitHub/${name}`,
  RAW = 'https://raw.githubusercontent.com/';
const BOT = /\[bot\]$|(^|[-_])(bot|ci|automation|actions)([-_]|$)|^(dependabot|renovate|greenkeeper|web-flow|github-actions|imgbot|codecov|snyk|mergify|invalid-email-address|gitter-badger)|bot$/i;
const DAY = 864e5,
  KEEP = 3 * 36e5;
export const MOST = 240; // people on one island

export class Missing extends Error {}
export class Empty extends Error {}
export class Tired extends Error {
  constructor(until) {
    super('tired');
    this.until = until;
  }
}

/** 'mrdoob/three.js', 'mrdoob', a whole address or 'owner/name@somebody' → { owner, name?, who? } */
export function parse(text) {
  const s = decodeURIComponent(String(text || ''))
      .trim()
      .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
      .replace(/^[/?#@]+|[/?#]+$/g, ''),
    m = /^([a-z\d](?:[a-z\d-]{0,38}))(?:\/([\w.-]{1,100}))?(?:[^@\s]*?)(?:@([a-z\d][a-z\d-]{0,38}))?$/i.exec(s);
  return m && !/^\.+$/.test(m[2] || '') ? { owner: m[1], name: m[2]?.replace(/\.git$/, ''), who: m[3] } : null;
}

const store = {
  get(k) {
    try {
      const v = JSON.parse(localStorage.getItem('island:' + k));
      return v && Date.now() - v.t < KEEP ? v.v : null;
    } catch {
      return null;
    }
  },
  put(k, v) {
    const s = JSON.stringify({ t: Date.now(), v });
    try {
      localStorage.setItem('island:' + k, s);
    } catch {
      try {
        for (const key of Object.keys(localStorage)) if (key.startsWith('island:')) localStorage.removeItem(key);
        localStorage.setItem('island:' + k, s);
      } catch {}
    }
  },
};

let left = 60, // how many questions GitHub still answers this hour
  until = 0;
async function ask(url, wait = 9000, again = 3) {
  const r = await fetch(url, { signal: AbortSignal.timeout(wait), headers: url.startsWith(GH) ? { accept: 'application/vnd.github+json' } : {} });
  if (url.startsWith(GH) && r.headers.has('x-ratelimit-remaining')) {
    left = +r.headers.get('x-ratelimit-remaining');
    until = +r.headers.get('x-ratelimit-reset') * 1000;
  }
  if (r.status === 404) throw new Missing(url);
  if (r.status === 403 || r.status === 429) throw new Tired(until);
  // the index has not looked at this one yet, and does so now
  if (r.status === 202 && again) return new Promise((f) => setTimeout(f, 3500)).then(() => ask(url, wait, again - 1));
  if (!r.ok || r.status === 202) throw new Error(r.status);
  return r.status === 204 ? [] : r.json();
}
const gh = (path) => (left < 1 && Date.now() < until ? Promise.reject(new Tired(until)) : ask(GH + path));
const none = () => null;
const first = (s) => String(s || '').split('\n')[0].replace(/`/g, '').trim();
const person = (login) => !!login && !BOT.test(login);

// ---------- one repository
async function fromGitHub(full, told, more) {
  const crew = (L) => L && L.filter((p) => p.type !== 'Bot' && person(p.login)),
    [people, pulls, commits] = await Promise.all([
      gh(`repos/${full}/contributors?per_page=100`).then((L) => (told(crew(L).map((p) => p.login)), L.length === 100 && more(), L), () => void more()), // the very largest have too many for GitHub to list
      gh(`repos/${full}/pulls?state=all&sort=updated&direction=desc&per_page=100`).catch(none),
      gh(`repos/${full}/commits?per_page=100`).catch(none),
    ]),
    // a pull request says all about the repository it is for. Only where there is none it has to be asked for itself
    repo = pulls?.find((p) => p.base?.repo?.full_name)?.base.repo ?? (await gh('repos/' + full));
  // of the very largest GitHub names nobody, but it does say who wrote what last
  if (!people && commits?.length === 100 && left > 12) commits.push(...(await Promise.all([2, 3, 4].map((n) => gh(`repos/${full}/commits?per_page=100&page=${n}`).catch(none)))).flatMap((l) => l || []));
  return {
    repo: facts(repo),
    people: people && crew(people).map((p) => ({ login: p.login, n: p.contributions })),
    full: people?.length === 100,
    lately: !people, // then only whoever was here last is known
    pulls: pulls && pulls.filter((p) => p.user?.type !== 'Bot' && person(p.user?.login)).map((p) => pull(p, p.user.login)),
    commits: commits && commits.filter((c) => c.author?.type !== 'Bot' && person(c.author?.login) && c.parents?.length < 2).map((c) => ({ by: c.author.login, title: first(c.commit.message), t: Date.parse(c.commit.author.date), url: c.html_url })),
  };
}
const facts = (r) => ({ full: r.full_name, about: r.description || '', stars: r.stargazers_count, language: r.language || '', pushed: Date.parse(r.pushed_at) || 0, born: Date.parse(r.created_at) || 0, branch: r.default_branch, fork: !!r.fork });
const pull = (p, by) => ({ by, n: p.number, title: first(p.title), t: Date.parse(p.updated_at), url: p.html_url, state: p.merged_at ? 'merged' : p.state === 'open' ? (p.draft ? 'draft' : 'open') : 'closed', new: /^FIRST/.test(p.author_association || '') });

async function fromIndex(full, parts = 'rpc', told = none) {
  const at = 'repositories/' + encodeURIComponent(full),
    get = (k, part, more = '') => (parts.includes(k) ? ask(ECO(part, at + more), 15000).catch((e) => (k === 'r' ? Promise.reject(e) : null)) : null),
    [repo, crew, pulls, commits] = await Promise.all([
      get('r', 'repos'),
      get('p', 'commits'),
      get('c', 'issues', '/issues?per_page=100&pull_request=true&sort=updated_at&order=desc'),
      get('p', 'commits', '/commits?per_page=100'),
    ]);
  const login = new Map(), // who wrote it is an address there. It is matched to an account here and then forgotten
    count = new Map();
  for (const c of [...(crew?.committers || []), ...(crew?.past_year_committers || [])]) if (c.login && c.email) login.set(c.email, c.login);
  for (const c of crew?.committers || []) if (person(c.login)) count.set(c.login, (count.get(c.login) || 0) + c.count);
  told([...count.keys()]);
  const known = (mail) => /^(?:\d+\+)?([\w-]+)@users\.noreply\.github\.com$/.exec(mail)?.[1] ?? login.get(mail); // GitHub's own address says it outright
  return {
    repo: repo && facts(repo),
    people: count.size ? [...count].map(([l, n]) => ({ login: l, n })).sort((a, b) => b.n - a.n) : null,
    total: crew?.total_committers,
    pulls: pulls?.length ? pulls.filter((p) => person(p.user)).map((p) => pull(p, p.user)) : null,
    commits: commits?.length ? commits.filter((c) => !c.merge).map((c) => ({ by: known(/<([^>]*)>$/.exec(c.author)?.[1]), title: first(c.message), t: Date.parse(c.timestamp), url: c.html_url })).filter((c) => person(c.by)) : null,
  };
}

/** Everything about one repository. told([login]) hears who is there as soon as that is known, the most active first. A visitor does
 * not wait long for the index when GitHub has answered: patient does. */
export async function repository(full, told = none, patient = false) {
  const kept = store.get(full.toLowerCase());
  if (kept) return kept;
  let a = null,
    why = null,
    index = null;
  const more = () => (index ||= fromIndex(full, 'p'));
  try {
    a = await fromGitHub(full, told, () => more().catch(none));
  } catch (e) {
    why = e;
  }
  if (why instanceof Missing) throw why;
  // the index knows everybody, GitHub names a hundred at a time
  const enough = !patient && a && (a.people || a.commits?.length);
  if (!a || !a.people || a.full) {
    const b = await (a ? Promise.race([more(), ...(enough ? [new Promise((f) => setTimeout(f, 1200, null))] : [])]) : fromIndex(full, 'rpc', told)).catch(async (e) => {
      // it may have a new name
      const now = a ? null : await ask(`https://repos.ecosyste.ms/api/v1/repositories/lookup?url=https://github.com/${full}`).catch(none);
      if (now?.full_name && now.full_name !== full) return fromIndex(now.full_name);
      if (!a) throw why instanceof Tired ? why : e;
    });
    if (!a) a = b;
    else if (b) {
      if ((b.people?.length || 0) > (a.people?.length || 0)) (a.people = b.people), (a.lately = false);
      a.total = b.total;
      a.commits ||= b.commits;
    } else a.lately = true;
  }
  a.people ||= [];
  a.pulls ||= [];
  a.commits ||= [];
  // the index does not know every account. Then it is GitHub that has to be asked again later, not a place without people
  if (!a.people.length && !a.commits.length && !a.pulls.length) throw why instanceof Tired ? why : new Empty(full);
  a.total = Math.max(a.total || 0, a.people.length);
  a.people = a.people.slice(0, 600);
  if (a.people.length + a.commits.length) store.put(full.toLowerCase(), a);
  return a;
}

/** Everything public of one person: their own repositories, the liveliest first. */
export async function person_(owner, most = 6) {
  const key = '@' + owner.toLowerCase(),
    kept = store.get(key);
  if (kept) return kept;
  let list, why;
  try {
    list = await gh(`users/${owner}/repos?per_page=100&sort=pushed`);
  } catch (e) {
    why = e;
  }
  if (why instanceof Missing) throw why;
  list ||= await ask(ECO('repos', `owners/${owner}/repositories?per_page=100&sort=pushed_at&order=desc`), 15000).catch((e) => {
    throw why instanceof Tired ? why : e;
  });
  const now = Date.now(),
    lively = (r) => Math.log10(1 + r.stars) * 1.4 + 2.2 * Math.exp(-(now - r.pushed) / (120 * DAY));
  const own = list.map(facts).filter((r) => !r.fork && r.full.split('/')[1].toLowerCase() !== '.github');
  if (!own.length) throw new Missing(owner);
  const top = own.sort((a, b) => lively(b) - lively(a)).slice(0, most);
  // who else is there comes from the index alone, or a person would use up a whole hour at GitHub. Two are asked at GitHub if it does not know them
  let spare = 3;
  const repos = await Promise.all(
    top.map(async (repo) => {
      const b = (await fromIndex(repo.full, 'p').catch(none)) || { people: null, commits: null };
      if (!b.people && spare-- > 0 && left > 20) {
        const c = await gh(`repos/${repo.full}/commits?per_page=60`).catch(none);
        b.commits = c?.filter((q) => person(q.author?.login)).map((q) => ({ by: q.author.login, title: first(q.commit.message), t: Date.parse(q.commit.author.date), url: q.html_url })) || null;
      }
      const count = new Map((b.people || []).map((p) => [p.login, p.n]));
      for (const c of b.commits || []) if (!count.has(c.by)) count.set(c.by, 1);
      if (![...count.keys()].some((l) => l.toLowerCase() === owner.toLowerCase())) count.set(repo.full.split('/')[0], 1);
      const people = [...count].map(([login, n]) => ({ login, n }));
      return { repo, people: people.slice(0, 200), total: Math.max(b.total || 0, people.length), pulls: [], commits: (b.commits || []).slice(0, 60) };
    }),
  );
  store.put(key, repos);
  return repos;
}

// ---------- pictures: the ones its own front page shows
const PLAIN = /shields\.io|badge|\.svg(\?|$)|codecov|travis|circleci|opencollective|contrib\.rocks|star-history|vercel\.com\/button|deploy|buymeacoffee|ko-fi|producthunt|trendshift|discord|sponsor|avatars\./i;
export async function pictures(repo, most = 5) {
  const key = 'pics:' + repo.full.toLowerCase(),
    kept = store.get(key);
  if (kept) return kept;
  const at = RAW + repo.full + '/HEAD/',
    text = await fetch(at + 'README.md', { signal: AbortSignal.timeout(7000) })
      .then((r) => (r.ok ? r.text() : fetch(at + 'readme.md').then((q) => (q.ok ? q.text() : ''))))
      .catch(() => ''),
    found = [];
  for (const m of text.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)[^)]*\)|<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    let src = m[2] || m[3];
    if (!src || PLAIN.test(src) || src.startsWith('data:')) continue;
    try {
      src = new URL(src.replace(/^\//, ''), at).href.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/([^?]+).*/, RAW + '$1/$2');
    } catch {
      continue;
    }
    if (src.startsWith('https:') && !found.some((f) => f.src === src)) found.push({ src, alt: m[1] || /\balt\s*=\s*["']([^"']*)/i.exec(m[0])?.[1] || '' });
    if (found.length > 11) break;
  }
  // a picture has to be large, lie down, and be allowed onto the stone
  const seen = await Promise.all(
    found.map(
      (f) =>
        new Promise((done) => {
          const im = Object.assign(new Image(), { crossOrigin: 'anonymous' }),
            end = (ok) => done(ok ? { ...f, w: im.naturalWidth, h: im.naturalHeight } : null);
          setTimeout(end, 6000, false);
          im.onload = () => end(im.naturalWidth >= 480 && im.naturalHeight >= 260 && im.naturalWidth / im.naturalHeight < 2.6 && im.naturalWidth / im.naturalHeight > 0.9);
          im.onerror = () => end(false);
          im.src = f.src;
        }),
    ),
  );
  const L = seen.filter(Boolean).slice(0, most);
  store.put(key, L);
  return L;
}
