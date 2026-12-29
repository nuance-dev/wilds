// The controls of an island nobody manages: look, visit, find, share. No orders, because these are people.
import { mountWork } from '../ui/work.js';
import { mountKeys } from '../ui/keys.js';
import { stoneTile } from '../ui/work-kinds.js';
import { card } from './share.js';
import { avatar } from './poster.js';
import { LEAVE } from './out.js';

const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more),
  BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5.5 7.5 12l6.5 6.5"/></svg>';
// who is looking, once they said so
const me = {
  get: () => {
    try {
      return localStorage.getItem('island.me') || '';
    } catch {
      return '';
    }
  },
  set: (v) => {
    try {
      localStorage.setItem('island.me', v);
    } catch {}
  },
};
const same = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
export function mount({ S, w, name, who, self, repos, address, crowd }) {
  const work = mountWork({ S, w }),
    root = el('div', '', { id: 'ui' }),
    tag = el('aside', 'tag', { hidden: true }),
    face = el('a', 'who', { target: '_blank', rel: 'noopener' }),
    pic = el('img', '', { alt: '', width: 38, height: 38 }),
    words = el('span'),
    called = el('b'),
    did = el('small'),
    back = el('button', 'peb back', { type: 'button', innerHTML: BACK, hidden: true }),
    foot = el('div', '', { id: 'foot' }),
    share = el('button', '', { type: 'button', textContent: 'Share' }),
    ours = el('a', 'us', { href: 'https://github.com/nuance-dev/wilds', target: '_blank', rel: 'noopener', textContent: 'Your agents, like this' });
  // "Are you here?" becomes a field, and the field an answer. With somebody in front of you it is the way out for them
  const here_ = el('form', 'here', { innerHTML: '<button type="button">Are you here?</button><label hidden>@<input spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" enterkeyhint="go" placeholder="username" aria-label="Your GitHub username"></label><span role="status" hidden></span>' }),
    [ask, label, told_] = here_.children,
    mine = label.querySelector('input'),
    leave = el('a', 'leave', { href: LEAVE, target: '_blank', rel: 'noopener', textContent: 'Leave me out' }),
    pin = el('button', 'pin', { type: 'button', hidden: true }),
    of = (login) => w.world.agents.find((a) => same(a.login, login));
  let you = of(self || me.get());
  const only = (n) => [ask, label, told_].forEach((e) => (e.hidden = e !== n)),
    face_ = () => you && ((pin.style.backgroundImage = `url("${avatar(you.login)}")`), pin.setAttribute('aria-label', you.login));
  face_();
  if (self) here_.hidden = true;
  ask.onclick = () => {
    if (you) return S.open(you.id);
    only(label);
    mine.value = me.get();
    mine.focus();
    mine.select();
  };
  const known = () => (ask.textContent = you ? 'You are here' : 'Are you here?');
  known();
  mine.onkeydown = (e) => (e.stopPropagation(), e.key === 'Escape' ? only(ask) : e.key === 'Enter' && (e.preventDefault(), here_.requestSubmit()));
  mine.onblur = () => !label.hidden && !mine.value.trim() && only(ask);
  here_.onsubmit = (e) => {
    e.preventDefault();
    const login = mine.value.trim().replace(/^@|^https?:\/\/github\.com\/|\/$/g, '');
    if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(login)) return;
    me.set(login);
    mine.blur();
    you = of(login);
    known();
    if (you) return only(ask), face_(), S.open(you.id);
    told_.replaceChildren(repos.some((r) => r.lately || r.total > w.world.agents.length) ? `Not among the ${w.world.agents.length} shown. ` : 'Not on this one. ', ...(window.__islands ? [] : [el('a', '', { href: address(login), textContent: 'See yours' })]));
    only(told_);
    setTimeout(() => only(ask), 9000);
  };
  pin.onclick = () => you && S.open(you.id);
  back.setAttribute('aria-label', 'Back');
  root.style.setProperty('--stone', `url(${stoneTile()})`);
  words.append(called, did);
  face.append(pic, words);
  tag.append(face);
  root.append(back, tag);
  foot.append(share, here_, leave, ours);
  document.body.append(root, foot, pin);
  crowd?.join(S);
  // on one line with the address, wherever the browser puts that
  const field = document.querySelector('#of'),
    level = () => {
      const r = field.getBoundingClientRect();
      if (r.height) share.style.top = `${((r.top + r.bottom) / 2).toFixed(1)}px`;
    };
  level();
  addEventListener('resize', level);
  document.fonts.ready.then(level);
  mountKeys({ S, w, work, tag: {}, whisper: {} });

  // the name of the only island stands in the address already
  if (repos.length === 1) S.renamed(w.world.projects[0].id, ' ');

  // whoever waits for a review: the sea says how many, and a press on it goes to the longest wait
  const waits = w.world.agents.filter((a) => a.waits).sort((a, b) => a.waits.t - b.waits.t);
  let turn = -1;
  const next = () => waits.length && S.open(waits[(turn = (turn + 1) % waits.length)].id);
  S.onLine = next;
  const count = () => waits.length && innerWidth > innerHeight && // upright, the words would stand behind the address
    S.lines.offer([{ n: waits.length, words: waits.length === 1 ? 'open pull request' : 'open pull requests' }]);
  // from somebody on the only island there is, one step back shows all of it
  const step_ = S.back;
  S.back = () => (repos.length === 1 && S.opened() ? S.go(null) : step_.call(S));
  back.onclick = () => S.back();
  addEventListener('keydown', (e) => {
    if (work.on || e.target.matches?.('input') || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') S.back();
    else if (e.key === ' ' && !e.target.closest?.('button,a')) next();
    else if (e.key === 'Enter' && S.opened()) work.show({ agent: S.opened() });
  });

  const tail = () => (S.opened() ? '@' + w.agent(S.opened()).login : ''),
    link = () => address(name) + tail();
  // GitHub Pages calls every address it has no file for missing, although it shows it, and then no picture comes with a link.
  // Where there is no page made for this island, the link goes through the one that is there
  let page = window.__islands ? null : address('island/') + '?' + name;
  if (page) fetch(address(name) + '/', { method: 'HEAD' }).then((r) => r.ok && (page = address(name) + '/'), () => {});
  const send = () => (!page ? 'https://nuance-dev.github.io/wilds/' + name + tail() : tail() ? address('island/') + '?' + name + tail() : page);
  let held = null; // a phone lets go of a press that took too long. Then the next one sends what is ready
  share.onclick = async () => {
    if (held) return navigator.share(held).catch(() => {}), (held = null), void (share.textContent = 'Share');
    const say = (s) => ((share.textContent = s), setTimeout(() => (share.textContent = 'Share'), 2200)),
      url = send(),
      a = S.opened() && w.agent(S.opened());
    // copied first: Safari only allows it right after the press
    const copied = matchMedia('(pointer:coarse)').matches ? null : navigator.clipboard?.writeText(url).then(() => true, () => false);
    const blob = await card({ S, title: a ? a.login : name, address: window.__islands ? 'https://nuance-dev.github.io/wilds/' + name + tail() : link() });
    const file = new File([blob], `${(a ? a.login : name).replace(/\W+/g, '-')}-island.png`, { type: 'image/png' });
    if (window.__islands) {
      // nothing can be saved from inside a preview, but it can be looked at
      const im = el('img', 'card', { src: URL.createObjectURL(blob), alt: name, onclick: () => im.remove() });
      return document.body.append(im);
    }
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
      const what = { files: [file], text: url };
      return navigator.share(what).catch((e) => {
        if (e.name === 'NotAllowedError') (held = what), (share.textContent = 'Send');
      });
    }
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }).click();
    say((await copied) ? 'Picture saved, link copied' : 'Picture saved');
  };

  let id = null,
    was = '',
    came = false,
    told = false,
    here = 0, // how long you have been with them, in seconds
    far = 0;
  return {
    work,
    root,
    step(dt = 0) {
      crowd?.step(dt);
      if (!told && !document.documentElement.classList.contains('rising')) ((told = true), count(), level());
      if (!came && !document.documentElement.classList.contains('opening') && (S.risen || window.__still)) {
        came = true;
        const a = who && w.world.agents.find((q) => q.login.toLowerCase() === who.toLowerCase());
        if (a) S.open(a.id);
      }
      const now = S.opened() && w.agent(S.opened()) ? S.opened() : null;
      if (now !== id) {
        id = now;
        here = far = 0;
        tag.hidden = !id;
        tag.classList.remove('in');
        document.documentElement.classList.toggle('visiting', !!id);
        if (id) {
          const a = w.agent(id);
          pic.src = avatar(a.login);
          face.href = 'https://github.com/' + a.login;
          called.textContent = a.login;
          did.textContent = a.commits ? `${a.commits.toLocaleString('en')} commit${a.commits > 1 ? 's' : ''}` : a.waits ? 'First pull request' : '';
          void tag.offsetWidth;
          tag.classList.add('in');
        }
        if (!window.__islands) history.replaceState(null, '', id ? link() : address(name));
      }
      // your own face stays over your spirit
      const p = you && !id && !root.closest('.rising') && S.where(you.id);
      if (pin.hidden === !!p) pin.hidden = !p;
      if (p) pin.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] - Math.min(60, p[2] * 0.6)).toFixed(1)}px)`;
      const deep = !!id || S.at() != null;
      if (back.hidden === deep) back.hidden = !deep;
      if (!id) return;
      // the tall ones need a step back, or their face is above the glass
      here += dt;
      if (here > 2.4 + far * 0.7 && far < 4 && !work.on && S.chin?.(true)?.[1] < 24) {
        far++;
        S.renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, clientX: innerWidth / 2, clientY: innerHeight / 2, cancelable: true }));
      }
      const f = S.feet(),
        sig = f?.map(Math.round).join();
      if (!f || sig === was) return;
      was = sig;
      tag.classList.toggle('pale', !!S.pale);
      tag.style.transform = `translate(${Math.max(130, Math.min(innerWidth - 130, f[0])).toFixed(1)}px,${Math.min(innerHeight - 108, f[1] + 24).toFixed(1)}px)`;
    },
  };
}
