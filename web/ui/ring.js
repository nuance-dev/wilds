// Everything you can do to a spirit, in a ring around your hand. Press and hold (or right-click), slide, let go: with practice, one flick,
// because every action always lies in the same direction. A plain click leaves the ring open, for one stone at a time.
// Only what fits the moment is a whole stone. The rest are pebbles until your hand comes near. Only the stone under your hand has a word.
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more);
const R = 92, // from the middle to a stone
  NEAR = 34, // closer to the middle than this is nothing at all
  HOLD = 0.8, // seconds, for what cannot be taken back
  READ = 0.45, // and before that, sliding onto such a stone leaves time to read its word
  SMALL = 0.3;
const mix = (a, b, k) => a + (b - a) * k,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** open(list, { x, y, press, touch }): list of { verb, word, svg, at (degrees), full, hold, run }. */
export function mountRing({ root, closed = () => {} }) {
  const box = el('div', 'ring', { hidden: true }),
    word = el('p', 'word');
  box.setAttribute('role', 'menu');
  word.setAttribute('aria-hidden', 'true');
  root.append(box);
  let L = [],
    x = 0,
    y = 0,
    lit = null,
    press = null, // the hand that is down: { id, x, y, slid }
    held = 0,
    touch = false;

  const light = (q) => {
    if (q === lit) return;
    lit?.b.classList.remove('lit');
    lit?.b.style.setProperty('--fill', 0);
    held = 0;
    lit = q;
    q?.b.classList.add('lit');
    word.textContent = q?.word ?? '';
  };
  // a pebble swells as the hand comes near it
  const swell = (px, py) => {
    for (const q of L) {
      const d = px == null ? 1e3 : Math.hypot(px - q.x, py - q.y),
        k = q === lit ? 1 : clamp((86 - d) / 52, 0, 1);
      q.b.style.setProperty('--s', q.full ? 1 : mix(SMALL, 1, k * k * (3 - 2 * k)).toFixed(3));
    }
  };
  const under = (px, py) => {
    const dx = px - x,
      dy = py - y;
    if (Math.hypot(dx, dy) < NEAR) return null;
    const a = Math.atan2(dy, dx),
      off = (q) => Math.abs(turn(q.a - a)),
      best = L.reduce((b, q) => (off(q) < off(b) ? q : b));
    return off(best) < 0.42 ? best : null;
  };
  function close() {
    if (box.hidden) return;
    light(null);
    press = null;
    box.hidden = true;
    box.classList.remove('in');
    closed();
  }
  const run = (q) => (close(), q.run());

  function open(list, at) {
    close();
    touch = !!at.touch;
    const m = R + 34,
      top = touch ? 40 : 0; // a finger hides the middle, so the word stands over the ring
    x = clamp(at.x, m, innerWidth - m);
    y = clamp(at.y, m + top, innerHeight - m);
    box.classList.toggle('touch', touch);
    word.style.cssText = `left:${x}px;top:${touch ? y - R - 56 : y}px`;
    word.textContent = '';
    L = list.map((q, i) => {
      const a = (q.at * Math.PI) / 180,
        b = el('button', q.full ? 'full' : '', { type: 'button', innerHTML: `<i>${q.svg}</i>` }),
        o = { ...q, a, b, x: x + Math.cos(a) * R, y: y + Math.sin(a) * R };
      b.dataset.verb = q.verb;
      b.setAttribute('role', 'menuitem');
      b.setAttribute('aria-label', q.word);
      b.style.cssText = `left:${o.x}px;top:${o.y}px;--dx:${(x - o.x).toFixed(1)}px;--dy:${(y - o.y).toFixed(1)}px;--late:${i * 14}ms`;
      b.onfocus = () => (light(o), swell());
      // whoever presses without a hand (a screen reader) is asked once more instead of holding
      b.onclick = (e) => {
        if (e.detail || e.pointerType) return;
        if (o.hold && !o.sure) return ((o.sure = true), b.setAttribute('aria-label', `${q.word}? Press again`));
        run(o);
      };
      return o;
    });
    box.replaceChildren(...L.map((q) => q.b), word);
    swell();
    box.hidden = false;
    void box.offsetWidth;
    box.classList.add('in');
    press = at.press ? { id: at.press, x: at.x, y: at.y, slid: false, read: READ } : null;
    if (at.lit) (light(L.find((q) => q.verb === at.lit)), swell(), lit?.b.focus({ preventScroll: true }));
  }

  const move = (e) => {
    if (box.hidden || (press && e.pointerId !== press.id)) return;
    const { clientX: px, clientY: py } = e;
    if (press && !press.slid && Math.hypot(px - press.x, py - press.y) < 12) return;
    if (press) press.slid = true;
    if (!press && e.pointerType === 'touch') return;
    const q = under(px, py),
      far = Math.hypot(px - x, py - y) > R + 60;
    light(!press && far ? null : q);
    swell(px, py);
  };
  const down = (e) => {
    if (box.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.button || press) return e.button ? close() : undefined;
    const { clientX: px, clientY: py } = e,
      d = Math.hypot(px - x, py - y),
      q = d > R + 44 ? null : under(px, py);
    if (!q) return close();
    const known = q.full || q === lit;
    light(q);
    swell(px, py);
    press = { id: e.pointerId, x: px, y: py, slid: true, read: 0, first: !known };
  };
  const up = (e) => {
    if (box.hidden || !press || e.pointerId !== press.id) return;
    const p = press;
    press = null;
    lit?.b.style.setProperty('--fill', 0);
    held = 0;
    if (!p.slid || e.type === 'pointercancel') return; // the ring stays, for one click at a time
    if (!lit) return close();
    if (!lit.hold && !p.first) run(lit);
  };
  const keys = (e) => {
    if (box.hidden) return;
    const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Tab: e.shiftKey ? -1 : 1 }[e.key];
    if (e.type === 'keyup') {
      if (press?.id === 'key' && /^(Enter| )$/.test(e.key)) {
        press = null;
        held = 0;
        lit?.b.style.setProperty('--fill', 0);
      }
    } else if (n) {
      const O = [...L].sort((a, b) => turn(a.a - 2.2) - turn(b.a - 2.2)),
        i = O.indexOf(lit);
      O[lit ? (i + n + O.length) % O.length : O.findIndex((q) => q.verb === 'say')].b.focus({ preventScroll: true });
    } else if (e.key === 'Escape') close();
    else if (/^(Enter| )$/.test(e.key) && lit) {
      if (!lit.hold) run(lit);
      else if (!press) press = { id: 'key', slid: true, read: 0 };
    } else if (e.key.length > 1) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const menu = (e) => e.preventDefault();
  addEventListener('pointermove', move, true);
  box.addEventListener('pointerdown', down);
  box.addEventListener('contextmenu', menu);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up, true);
  for (const t of ['keydown', 'keyup']) addEventListener(t, keys, true);

  return {
    open,
    close,
    get on() {
      return !box.hidden;
    },
    // the stone fills with embers for as long as it is held
    step(dt) {
      if (!press || !lit?.hold || press.first) return;
      if (press.slid) held += dt;
      const k = (held - press.read) / HOLD;
      lit.b.style.setProperty('--fill', clamp(k, 0, 1).toFixed(3));
      if (k >= 1) run(lit);
    },
    end() {
      close();
      removeEventListener('pointermove', move, true);
      for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, up, true);
      for (const t of ['keydown', 'keyup']) removeEventListener(t, keys, true);
      box.remove();
    },
  };
}
