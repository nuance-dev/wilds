// The words on the sea (world/lines.js): how many need you, and at an island how many are asleep there.
// Press the first to meet the one who has waited longest, the second to wake the last few who finished.
export function mountSea({ S, w, root, next }) {
  const L = [0, 1].map(() => Object.assign(document.createElement('button'), { type: 'button', className: 'said', hidden: true }));
  root.append(...L);
  let old = true,
    at,
    does = [];
  const inside = (id, top) => {
    for (let p = w.project(id); p; p = w.project(p.parent)) if (p.id === top) return true;
    return false;
  };
  const stop = w.on('change', () => (old = true));
  S.onLine = (i) => does[i]?.();
  L.forEach((b, i) => (b.onclick = () => does[i]?.()));
  return {
    step() {
      const here = S.at();
      if (here !== at) ((at = here), (old = true));
      if (!old) return;
      old = false;
      const asks = w.world.agents.filter((a) => a.state === 'ask' && (at == null || inside(a.project, at))).length,
        asleep = at == null || !w.wake ? 0 : w.world.projects.reduce((n, p) => n + (p.earlier && inside(p.id, at) ? p.earlier : 0), 0),
        say = [];
      does = [];
      if (asks) (say.push({ n: asks, words: asks === 1 ? 'needs you' : 'need you', burn: true }), does.push(() => next(at)));
      if (asleep) (say.push({ n: asleep, words: 'asleep' }), does.push(() => w.wake(at)));
      S.lines.offer(say);
      // the same for whoever cannot see the sea
      L.forEach((b, i) => {
        b.hidden = !say[i];
        if (say[i]) b.textContent = `${say[i].n} ${say[i].words}`;
      });
    },
    end: stop,
  };
}
