// Private mode: a mask in the corner. One press closes its eyes, and every name, word and picture is made up from then on
// (src/veil.js). To open them again you hold it, so that no slip of the hand shows anything.
import { stoneTile } from './work-kinds.js';

// one of their masks, pointed and painted in two halves
const EYES = '<path d="M9.3 9.2v2.4M14.7 9.2v2.4"/>',
  SHUT = '<path d="M7.9 10.3q1.3 1.5 2.7 0M13.4 10.3q1.4 1.5 2.7 0"/>',
  HOLD = 800;
const mask = (eyes) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c4.2 3.3 6.2 6.5 6.2 10 0 4.2-2.7 7.8-6.2 10-3.5-2.2-6.2-5.8-6.2-10 0-3.5 2-6.7 6.2-10zM6.3 14.6h11.4"/>${eyes}</svg>`;
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls }, more);

// The demo has nothing to hide. Far out it says what the real one does with yours, and where to get it.
function mountTold(S) {
  const a = el('a', 'told', { href: 'https://github.com/nuance-dev/wilds', target: '_blank', rel: 'noreferrer', textContent: 'A demo. The real one runs on your computer and sends us nothing.', hidden: true });
  document.body.append(a);
  return () => {
    const no = !S.risen || S.at() != null || S.opened() != null || !!S.court;
    if (a.hidden !== no) a.hidden = no;
  };
}

export function mountPrivate({ S, w }) {
  if (!w.hide) return w.world.mode === 'demo' && !window.__still ? mountTold(S) : () => {};
  const on = !!w.world.private,
    box = el('aside', on ? 'veil on' : 'veil'),
    b = el('button', 'peb', { type: 'button', innerHTML: mask(on ? SHUT : EYES) }),
    say = el('p', '');
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-checked', on);
  b.setAttribute('aria-label', 'Private');
  say.append(el('b', '', { textContent: 'Private' }), el('span', '', { textContent: on ? 'All of this is made up. Hold to end' : 'Hides names, words and pictures' }), el('span', '', { textContent: 'Runs on your computer. Sends us nothing' }));
  box.style.setProperty('--stone', `url(${stoneTile()})`);
  box.append(b, say);
  // beside the other controls, not inside them: over an open piece of work it has to be seen too
  document.body.append(box);
  let busy = false,
    timer = 0;
  const turn = async (to) => {
    if (busy) return;
    busy = true;
    try {
      const k = S.at();
      if (k) sessionStorage.setItem('at', k);
    } catch {}
    const r = await w.hide(to);
    if (!r.ok) busy = false;
  };
  const rest = () => (clearTimeout(timer), box.classList.remove('held'));
  if (on) {
    const hold = () => (rest(), box.classList.add('held'), (timer = setTimeout(() => turn(false), HOLD)));
    b.onpointerdown = (e) => !e.button && (b.setPointerCapture(e.pointerId), hold());
    b.onpointerup = b.onpointercancel = b.onblur = rest;
    b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => /^( |Enter)$/.test(e.key) && (e.preventDefault(), e.stopPropagation(), e.repeat || hold());
    b.onkeyup = rest;
    // who cannot hold, such as a screen reader, is asked once more
    let sure = false;
    b.onclick = (e) => {
      if (e.detail || e.pointerType) return;
      if (sure) return turn(false);
      sure = true;
      b.setAttribute('aria-label', 'Show everything? Press again');
    };
  } else b.onclick = () => turn(true);
  return () => {};
}
