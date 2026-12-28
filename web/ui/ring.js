// Everything you can do to a spirit: beads on a cord, just below its face. Point at the spirit and they are there; the one your hand
// comes near swells into a stone with a word. Click, or press and hold, and the ones that fit the moment are whole at once.
// Press, slide, let go is one gesture, and every action always lies in the same place, so the hand learns it.
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more);
const R = 92, // from the middle to a stone
  NEAR = 34, // closer to the middle than this is nothing at all
  HOLD = 0.8, // seconds, for what cannot be taken back
  READ = 0.45, // and before that, sliding onto such a stone leaves time to read its word
  SMALL = 0.36,
  HALF = 0.68; // what fits the moment, before you ask
const mix = (a, b, k) => a + (b - a) * k,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** open(list, { x, y, press, touch, faint }): the middle of the ring, and { verb, word, svg, at (degrees), full, hold, run } for each. */
export function mountRing({ root, used = () => {} }) {
  const box = el('div', 'ring', { hidden: true }),
    word = el('p', 'word'),
    cord = el('span', 'cord');
  box.setAttribute('role', 'menu');
  word.setAttribute('aria-hidden', 'true');
  root.append(box);
  let L = [],
    x = 0,
    y = 0,
    lit = null,
    press = null, // the hand that is down: { id, x, y, slid }
    held = 0,
    filled = 0,
    touch = false,
    faint = false; // only pointed at so far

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
      const d = px == null ? 1e3 : Math.hypot(px - x - q.dx, py - y - q.dy),
        k = q === lit ? 1 : clamp((86 - d) / 52, 0, 1);
      q.b.style.setProperty('--s', mix(q.full ? (faint ? HALF : 1) : SMALL, 1, k * k * (3 - 2 * k)).toFixed(3));
    }
  };
  // all of it stays on the glass
  const place = (px, py) => {
    const m = R + 32;
    x = clamp(px, m, innerWidth - m);
    y = clamp(py, m + (touch ? 34 : 0), innerHeight - m);
    box.style.setProperty('--x', `${x.toFixed(1)}px`);
    box.style.setProperty('--y', `${y.toFixed(1)}px`);
  };
  const under = (px, py) => {
    const dx = px - x,
      dy = py - y;
    if (Math.hypot(dx, dy) < NEAR) return null;
    const a = Math.atan2(dy, dx),
      off = (q) => Math.abs(turn(q.a - a)),
      best = L.reduce((b, q) => (b && off(b) < off(q) ? b : q), null);
    return best && off(best) < 0.5 ? best : null;
  };
  function close() {
    if (box.hidden) return;
    light(null);
    press = null;
    box.hidden = true;
    box.classList.remove('in');
    faint = false;
  }
  const run = (q) => (close(), used(), q.run());

  function open(list, at) {
    close();
    touch = !!at.touch;
    faint = !!at.faint;
    box.classList.toggle('faint', faint);
    word.style.top = touch ? `${-R - 50}px` : 0; // a finger hides the middle, so the word stands over the ring
    word.textContent = '';
    L = list.map((q, i) => {
      const a = (q.at * Math.PI) / 180,
        b = el('button', q.full ? 'full' : '', { type: 'button', innerHTML: `<i>${q.svg}</i>` }),
        dx = Math.cos(a) * R,
        dy = Math.sin(a) * R,
        o = { ...q, a, b, dx, dy };
      b.dataset.verb = q.verb;
      b.setAttribute('role', 'menuitem');
      b.setAttribute('aria-label', q.word);
      b.style.cssText = `left:${dx}px;top:${dy}px;--dx:${-dx.toFixed(1)}px;--dy:${-dy.toFixed(1)}px;--late:${i * 14}ms`;
      b.onfocus = () => (light(o), swell());
      // whoever presses without a hand (a screen reader) is asked once more instead of holding
      b.onclick = (e) => {
        if (e.detail || e.pointerType) return;
        if (o.hold && !o.sure) return ((o.sure = true), b.setAttribute('aria-label', `${q.word}? Press again`));
        run(o);
      };
      return o;
    });
    box.replaceChildren(cord, ...L.map((q) => q.b), word);
    place(at.x, at.y);
    swell();
    box.hidden = false;
    void box.offsetWidth;
    box.classList.add('in');
    press = at.press ? { id: at.press, x: at.from[0], y: at.from[1], slid: false, read: READ } : null;
    if (at.lit) (light(L.find((q) => q.verb === at.lit)), swell(), lit?.b.focus({ preventScroll: true }));
  }

  const move = (e) => {
    if (box.hidden || (press && e.pointerId !== press.id)) return;
    const { clientX: px, clientY: py } = e;
    if (press && !press.slid && Math.hypot(px - press.x, py - press.y) < 12) return;
    if (press) press.slid = true;
    if (!press && e.pointerType === 'touch') return;
    const q = under(px, py),
      far = Math.hypot(px - x, py - y) > R + 46;
    // turning the world, or gone somewhere else
    if (faint && (e.buttons || Math.hypot(px - x, py - y) > R + 120)) return close();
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
    if (!q) {
      close();
      // an answer under your hand takes the same press
      return document.elementsFromPoint(px, py).find((o) => o.matches('.picks button'))?.click();
    }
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
    if (box.hidden || faint) return;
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
  const wheel = () => faint && close();
  addEventListener('wheel', wheel, true);
  box.addEventListener('pointerdown', down);
  box.addEventListener('contextmenu', menu);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up, true);
  for (const t of ['keydown', 'keyup']) addEventListener(t, keys, true);

  return {
    open,
    close,
    get on() {
      return !box.hidden && !faint;
    },
    get faint() {
      return !box.hidden && faint;
    },
    /** whether a hand is on it */
    get near() {
      return !!lit;
    },
    place,
    /** something that cannot be taken back is about to happen */
    get filling() {
      return filled > 0;
    },
    // the stone fills with embers for as long as it is held
    step(dt) {
      filled = 0;
      if (!press || !lit?.hold || press.first) return;
      if (press.slid) held += dt;
      const k = (filled = (held - press.read) / HOLD);
      lit.b.style.setProperty('--fill', clamp(k, 0, 1).toFixed(3));
      if (k >= 1) run(lit);
    },
    end() {
      close();
      removeEventListener('pointermove', move, true);
      removeEventListener('wheel', wheel, true);
      for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, up, true);
      for (const t of ['keydown', 'keyup']) removeEventListener(t, keys, true);
      box.remove();
    },
  };
}
