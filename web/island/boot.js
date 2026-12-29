// One page for every public repository on GitHub: owner/name behind this site's address is its island.
import { parse, repository, person_, pictures, Missing, Empty, Tired } from './read.js';
import { faces } from './faces.js';
import { poster } from './poster.js';
import { shown, without } from './out.js';
import { toWorld, still } from './world.js';
import { mount } from './ui.js';
import { toTeam } from '../world/adapt.js';
import { layout } from '../world/layout.js';

const at = window.__at || '/',
  root = document.documentElement,
  EXAMPLES = window.__islands ? Object.keys(window.__islands) : ['mrdoob/three.js', 'excalidraw/excalidraw', 'sindresorhus'];
// made beforehand: { 'owner/name': { repos, pictures } }, for a place where GitHub can't be asked
const made = window.__islands,
  find = (q) => q && Object.keys(made).find((k) => k.toLowerCase() === q.toLowerCase());
let asked = made ? parse(Object.keys(made).find((k) => '#' + k.replace(/\W+/g, '-') === location.hash)) : parse(new URLSearchParams(location.search).get('of') || location.search.slice(1).replace(/=$/, '') || location.pathname.slice(at.length).replace(/^island\/?$/, ''));
const address = (q) => (made ? (q ? '#' + q.replace(/\W+/g, '-') : 'https://nuance-dev.github.io/wilds/') : new URL(at + q, location.origin).href);
if (made) addEventListener('hashchange', () => location.reload());
addEventListener('popstate', () => location.reload());

const form = Object.assign(document.createElement('form'), { id: 'where', innerHTML: '<label for="of">github.com/</label><input id="of" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" enterkeyhint="go" placeholder="owner/name" aria-label="GitHub repository or username"><button aria-label="Go"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' }),
  field = form.querySelector('input'),
  say = Object.assign(document.createElement('p'), { id: 'say' });
say.setAttribute('role', 'status');
document.body.append(form, say);
const nameOf = (q) => (q ? q.owner + (q.name ? '/' + q.name : '') : '');
let name = nameOf(asked);
const fit = () => {
  const g = (fit.g ||= document.createElement('canvas').getContext('2d')), css = getComputedStyle(field);
  g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  g.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
  field.style.width = g.measureText(field.value || field.placeholder).width / parseFloat(css.fontSize) + 0.12 + 'em';
  form.classList.toggle('typed', field.value.trim() !== '' && field.value.trim() !== field.dataset.now);
};
const words = (...L) => (say.replaceChildren(...L), say.classList.add('on'));
const link = (q) => Object.assign(document.createElement('a'), { href: address(q), textContent: q });
field.value = field.dataset.now = name;
field.oninput = fit;
fit();
document.fonts.load('680 20px Host').then(fit);
addEventListener('resize', fit);
for (const f of ['in', 'out']) form.addEventListener('focus' + f, fit);
form.addEventListener('transitionend', fit);
field.onfocus = () => field.select();
field.onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') ((field.value = field.dataset.now), fit(), field.blur());
};
form.onsubmit = (e) => {
  e.preventDefault();
  const q = parse(field.value);
  if (!q) return void (field.focus(), root.classList.contains('first') && words('owner/name, or a username'));
  const to = nameOf(q);
  if (made && !find(to)) return void words('Not in this preview. Try ', ...EXAMPLES.map(link));
  // nothing stands here yet: then it comes up on this very water, with all that was made ready while you typed
  if (standing) return void (location.href = address(made ? find(to) : to));
  asked = q;
  name = made ? find(to) : to;
  history.pushState(null, '', address(name));
  field.value = field.dataset.now = name;
  fit();
  field.blur();
  go();
};
// What every island needs, whoever lives on it: files, and the shaders, which take a graphics chip longest the first time
const prepare = () => import('../world/main.js').then((m) => m.prepare({ canvas: document.getElementById('gl'), still: !!window.__still, ready: window.sea.up }));
// while you type, or while GitHub is still answering, a small island comes and goes unseen, so that the graphics chip has met everything
const rehearse = () =>
  prepare()
    .then(() => import('../world/main.js'))
    .then((m) => {
      if (window.__still) return;
      const people = Array.from({ length: 12 }, (_, i) => ({ login: 'n' + i, n: 1 })),
        repo = { full: 'n0/n', about: '', stars: 1, language: 'Rust', pushed: Date.now(), born: 0 },
        commits = people.map((p, i) => ({ by: p.login, title: 'n', t: Date.now() - i * 1e6, url: '' }));
      return m.rehearsal({ canvas: document.getElementById('gl'), hud: document.getElementById('hud'), team: toTeam(still(toWorld([{ repo, people, pulls: [], commits, total: 12 }]))) });
    })
    .catch(() => {});
const cap = (p, ms, or) => window.__still ? p : Promise.race([p, new Promise((r) => setTimeout(r, ms, or))]);
let standing = false,
  crowd = null;

const start = (...L) => {
  root.classList.add('first');
  root.classList.remove('opening', 'reading');
  crowd?.end();
  crowd = null;
  words(...L);
  if (matchMedia('(hover:hover)').matches) field.focus();
};
// Of a small island there are many shapes. This takes the one where most of its people stand before the great stone, not behind it
function face(world, w) {
  const P = world.projects[0],
    first = Math.floor(P.seed * 9973);
  let best = null;
  for (let i = 0; i < 10; i++) {
    P.salt = first + i * 131;
    const team = toTeam(w),
      map = layout(team, innerWidth / innerHeight, {}),
      court = map.cells.find((c) => c.court);
    let n = 0;
    for (const a of team.agents) {
      const p = map.spots[a.id]?.p;
      if (p && court) n += Math.max(-1, Math.min(1, (p[2] - court.z) / court.r));
    }
    if (!best || n > best.n + 0.01) best = { n, salt: P.salt };
  }
  P.salt = best.salt;
}
class Left extends Error {}
// A page made for one island has what there is to read beside it, a day old at most (scripts/islands.mjs). An old one is not used
const kept = () => {
  const l = document.querySelector('link[data-island]');
  if (!l || made || l.dataset.island.toLowerCase() !== name.toLowerCase()) return null;
  return fetch(l.href, { signal: AbortSignal.timeout(4000) })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (d && Date.now() - d.t < 4 * 864e5 ? d.repos : null))
    .catch(() => null);
};
async function own() {
  root.classList.add('reading');
  let repos;
  // a page made beforehand carries what it needs
  const ready = made?.[find(name)] ?? window.__island;
  crowd = faces();
  // the great stone shows whose place it is. That is known before anything is read
  const sign = asked.name && !ready && poster({ full: name }).catch(() => null);
  const come = (L) => L.length && shown(L).then((l) => crowd?.add(l.map((login) => ({ login }))));
  if (ready) repos = ready.repos;
  else {
    // the one whose place it is comes first, then those who did most
    const first = come([asked.owner]),
      near = await kept();
    const slow = setTimeout(words, 2500, 'Reading who is there');
    try {
      repos = near ? near : asked.name ? [await repository(name, (L) => first.then(() => come(L.slice(0, 9))))] : await person_(asked.owner);
    } finally {
      clearTimeout(slow);
      say.classList.remove('on');
    }
  }
  repos = await without(repos);
  if (!repos) throw new Left();
  if (!repos.some((r) => r.people.length + r.pulls.length + r.commits.length)) throw new Empty(name);
  window.sea.light(0.5);
  window.sea.found(repos.length);
  if (made) window.__faces = await fetch(`faces/${find(name).replace(/\W+/g, '-')}.json`).then((r) => r.json());
  performance.mark('wilds:read');
  crowd?.add(toWorld(repos, { owner: asked.owner }).agents);
  // pictures are worth a moment, not a wait: what is late joins the great stone when it comes
  const signs = repos.map((r) => (sign && r.repo.full.split('/')[0].toLowerCase() === asked.owner.toLowerCase() ? sign : poster(r.repo).catch(() => null))),
    shows = repos.map((r, i) => ready?.pictures[i] ?? (i < 6 ? pictures(r.repo, asked.name ? 5 : 2).catch(() => []) : [])),
    posters = await Promise.all(signs.map((p) => cap(p, 800, null))),
    pics = await Promise.all(shows.map((p) => cap(p, 50, null)));
  const world = toWorld(repos, { owner: asked.owner, pictures: pics, posters }),
    w = still(world);
  if (repos.length === 1 && world.agents.length < 40) face(world, w);
  w.open = async (id) => {
    const s = id && [...world.projects.flatMap((p) => p.works), ...world.agents.flatMap((a) => a.shots)].find((q) => q.id === id);
    if (s?.url) open(s.url, '_blank', 'noopener');
    return { ok: !!s?.url, when: 'now', say: '' };
  };
  repos.forEach(async (r, i) => {
    if (posters[i] && pics[i]) return;
    const [sign, L] = await Promise.all([signs[i], shows[i]]),
      p = world.projects.find((q) => q.id === r.repo.full.toLowerCase()),
      full = toWorld(repos, { owner: asked.owner, pictures: repos.map((_, k) => (k === i ? L : [])), posters: repos.map((_, k) => (k === i ? sign : null)) }).projects.find((q) => q.id === p.id);
    p.works.splice(0, p.works.length, ...full.works);
    p.preview = p.works[0];
    window.S?.shown.changed(new Set([p.id]), () => null);
  });
  window.__repos = { repos, pictures: pics };
  root.classList.remove('reading');
  return { w, title: name, mount: (o) => mount({ ...o, name, who: asked.who, self: asked.name ? null : asked.owner, repos, address, crowd }) };
}
const go = () => {
  root.classList.remove('first');
  if (window.sea.full && !window.__still) root.classList.add('opening');
  say.classList.remove('on');
  // if it can't, the world says so
  document.querySelector('link[data-island]') || made ? prepare().catch(() => {}) : rehearse();
  window.__own = own();
  window.__own.then(
    () => {
      standing = true;
      return import('../boot.js').catch((e) => {
        console.warn(e);
        document.getElementById('faces')?.remove();
        start('This browser can’t draw it');
      });
    },
    (e) => {
      console.warn(e);
      if (e instanceof Missing) start('Nothing public there');
      else if (e instanceof Empty) start('Nobody there yet');
      else if (e instanceof Left) start('Its owner wants no island');
      else if (e instanceof Tired) start(`GitHub answers again ${e.until > Date.now() ? 'at ' + new Date(e.until).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'soon'}`);
      else start('GitHub is not answering');
    },
  );
};
if (asked) go();
else {
  start(...EXAMPLES.map(link));
  rehearse();
}
