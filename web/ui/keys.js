// For those who never leave the keyboard. Type the name of a place and you are on your way there.
// Space: who needs you. Shift+Space: what was just finished. Enter: all the work here. ? writes this on the water.
const typing = (e) => !!(e.composedPath?.()[0] ?? e.target)?.matches?.('input,textarea,select,[contenteditable]'),
  plain = (s) => s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N} ]/gu, '');

export function mountKeys({ S, w, work, tag, whisper }) {
  const HELP = 'Type a name to go there\nSpace  who needs you\nShift Space  just finished\nEnter  all the work here\nArrows  what you can do\nRight-click  talk';
  let text = '',
    since = 0,
    soon = 0,
    after = null,
    help = false;

  // a whole word beats the start of one, the start beats the middle; the larger place wins
  const find = (q) => {
    const score = (n) => ((n = plain(n)), n === q ? 4 : n.startsWith(q) ? 3 : n.split(' ').some((x) => x.startsWith(q)) ? 2 : q.length > 2 && n.includes(q) ? 1 : 0),
      best = (L, more) => L.map((x) => [score(x.name), more(x), x]).filter((x) => x[0]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
    const p = best(w.world.projects, (x) => x.size),
      a = q.length > 1 && best(w.world.agents, (x) => x.rank);
    return p && (!a || p[0] >= a[0]) ? { project: p[2].id } : a ? { agent: a[2].id } : null;
  };
  const forget = () => {
    clearTimeout(forget.t);
    text = '';
    S.typing = null;
    S.names?.hover(null);
  };
  function letter(k) {
    const now = performance.now();
    if (now - since > 1500) text = '';
    since = now;
    // a letter that leads nowhere is not taken, unless a new name begins with it
    const to = find(plain(text + k)) ? text + k : find(plain(k)) ? k : text;
    if (!to) return;
    text = to;
    const at = find(plain(text));
    S.typing = at.project ?? null;
    S.names?.hover(S.typing);
    clearTimeout(soon);
    soon = setTimeout(() => {
      if (at.agent) S.open(at.agent);
      else if (S.at() !== at.project || S.opened() != null) S.go(at.project);
    }, 170);
    clearTimeout(forget.t);
    forget.t = setTimeout(forget, 2600);
  }
  // what was finished last comes first, then the one before
  function done() {
    const L = w.world.agents.filter((a) => a.state === 'claims').sort((a, b) => b.since - a.since),
      i = L.findIndex((a) => a.id === (S.opened() ?? after));
    if (L.length) S.open((after = L[(i + 1) % L.length].id));
  }
  const hush = () => {
    if (!help) return false;
    help = false;
    S.ink.close();
    return true;
  };
  // whatever else you do ends the word
  const end = () => {
    if (text) (clearTimeout(soon), forget());
  };
  const keys = (e) => {
    if (work.on || whisper.on || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (hush() && (k === '?' || k === 'Escape')) return stop(e);
    if (S.wall?.on) return;
    if (k === '?') {
      const at = S.room?.(248, 400);
      if (!at) return;
      help = true;
      S.ink.open(at);
      S.ink.write(HELP, { pale: true, pics: [] });
    } else if (k === ' ' && e.shiftKey) done();
    else if (k === ' ' && text && performance.now() - since < 900 && find(plain(text + ' '))) letter(k);
    else if (k.length === 1 && /[\p{L}\p{N}]/u.test(k) && !(S.opened() != null && /[1-4]/.test(k))) letter(k);
    else return e.key.length > 1 || k === ' ' || k === '/' ? end() : undefined;
    stop(e);
  };
  const stop = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  addEventListener('keydown', keys, true);
  addEventListener('pointerdown', hush, true);
  return {
    end() {
      removeEventListener('keydown', keys, true);
      removeEventListener('pointerdown', hush, true);
      clearTimeout(soon);
    },
  };
}
