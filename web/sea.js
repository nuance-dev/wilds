// Puts the sea on the page at once, before anything else is fetched. The world comes up out of it (world/opening.js).
// On the first page (data-first) it looks down on open water, and leave it to rise(): the eye lifts as you go in, and the sea goes on
// in the next page from the same moment.
// Wilds remembers the view it ended on: whoever has been here before starts right there, and gets the short opening.
window.sea = (() => {
  const here = document.currentScript,
    first = 'first' in here.dataset,
    asked = window.__open || (location.search.includes('opening') && 'full'),
    still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    low = { x: 0, y: 4, z: 0, d: 200, pitch: 0.13, sx: 0, sy: -0.12, home: 190 },
    down = { x: 0, y: 0, z: 0, d: 60, pitch: 0.85, sx: 0, sy: 0, home: 190 };
  let eye = null,
    born = Date.now();
  try {
    eye = JSON.parse(localStorage.getItem('wilds:eye'));
    const since = +sessionStorage.getItem('wilds:sea');
    if (born - since < 6e5) born = since;
    first ? sessionStorage.setItem('wilds:sea', born) : sessionStorage.removeItem('wilds:sea');
  } catch {}
  const full = asked ? asked === 'full' : !still && !eye,
    view = first ? down : full || !eye ? low : eye,
    none = () => {},
    nothing = { born, full, still, to: none, light: none, found: none, land: none, rise: none, lit: async () => 0, leave: none };
  document.documentElement.classList.add(view === low ? 'low' : 'high');
  if (full && !first) document.documentElement.classList.add('opening'); // the controls wait until there is something to control
  if (window.__still || !window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) return nothing;

  const c = Object.assign(document.createElement('canvas'), { id: 'sea' }),
    w = new Worker(new URL('sea-worker.js', here.src), { type: 'module' }),
    size = () => ({ w: innerWidth, h: innerHeight, dpr: Math.min(devicePixelRatio || 1, 1.5) }),
    fit = () => w.postMessage(['size', size()]);
  here.before(c);
  const canvas = c.transferControlToOffscreen();
  w.postMessage(['sea', { canvas, ...size(), view, born, still }], [canvas]);
  if (!still && !first) w.postMessage(['light', 0.2]);
  let tell = none;
  w.onmessage = ({ data }) => {
    if (data === 'ready') requestAnimationFrame(() => c.classList.add('on'));
    else if (data >= 0) tell(data);
  };
  addEventListener('resize', fit);
  return {
    born,
    full,
    still,
    to: (v) => w.postMessage(['to', v]),
    rise: () => w.postMessage(['to', eye || low]),
    // while there is something to wait for, light gathers in the water where land is about to rise
    light: still ? none : (p) => w.postMessage(['light', p]),
    found: (n) => w.postMessage(['found', n]),
    land: (o) => w.postMessage(['land', o]),
    lit: () => new Promise((r) => ((tell = r), w.postMessage(['lit']), setTimeout(r, 200, 0))),
    // the world is there, in the same place, behind it
    leave() {
      removeEventListener('resize', fit);
      c.classList.add('off');
      setTimeout(() => {
        w.terminate();
        c.remove();
      }, 700);
    },
  };
})();
