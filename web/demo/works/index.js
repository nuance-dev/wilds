// Finished pieces that a project can open, play and use. Each one is loaded the first time somebody needs it.
//   works[name].title, .kind
//   works[name].still(ctx, w, h, t)  paints a living picture; returns false until its code and fonts have arrived.
//                                    What takes the chip long to prepare is a photograph here, and alive once you open it
//   works[name].open(el, { seed })   mounts the real thing in `el` and returns { close() }
//   works[name].ready()              resolves when still() can paint
import { fit } from '../../world/util.js';

const list = {
  hand: ['A new hand', 'object'],
  film: ['The Long Tide', 'film'],
  game: ['Dune Runner', 'game'],
  house: ['House in the pines', 'house'],
  sheet: ['Harbour market', 'spreadsheet'],
  music: ['Slow weather', 'music'],
  website: ['Noon', 'website'],
  app: ['Crumb', 'app'],
  design: ['Lampblack', 'interface'],
  map: ['Flood map', 'map'],
  research: ['Do night buses pay?', 'research'],
  document: ['How to bring back a river', 'document'],
  sorrel: ['Sorrel', 'website'],
  lintel: ['Lintel', 'app'],
  tansy: ['Tansy', 'slide'],
};

// Pages of today's companies: a still picture until they are opened (pages.js)
const PAGES = ['sorrel', 'lintel', 'tansy'];
const PHOTOS = ['hand', 'film', 'house', 'website', 'map'];
export const NEAR = 1.03;

export const works = Object.fromEntries(
  Object.entries(list).map(([name, [title, kind]]) => {
    let mod = null,
      wait = null,
      warm = null,
      alive = !PHOTOS.includes(name) && !PAGES.includes(name),
      photo = null;
    const load = () => (wait ||= import(PAGES.includes(name) ? './pages.js' : `./${name}.js`).then(async (m) => ((m = m[name] || m), await m.ready?.(), (mod = m))));
    // films take their time: there the picture itself is alive
    const wake = () =>
      (warm ||= load().then(async (m) => {
        await m.warm?.();
        alive = true;
      }));
    const shown = () => {
      if (!photo) (photo = new Image()).src = new URL(`first/${name}.webp`, import.meta.url).href;
      return photo;
    };
    return [
      name,
      {
        title,
        kind,
        // a photograph does not have to be painted twice
        get moves() {
          return alive;
        },
        // until then a giant shows it moving: a short film that begins with the photograph
        get film() {
          return alive || PAGES.includes(name) ? null : new URL(`first/${name}.mp4`, import.meta.url).href;
        },
        ready: () => (alive ? load() : (load(), shown().decode())),
        still(ctx, w, h, t = 0) {
          if (!alive) {
            if (window.__still && !PAGES.includes(name)) wake();
            const p = shown();
            if (!p.naturalWidth) return false;
            if (PAGES.includes(name)) return (fit(ctx, p, w, h), true);
            // looked at from close by, it comes a little nearer while the piece itself gets ready
            const near = w < 900 ? 1 : 1 + (NEAR - 1) * (1 - Math.exp(-t / 3)),
              k = Math.max(w / p.naturalWidth, h / p.naturalHeight) * near,
              [a, b] = [p.naturalWidth * k, p.naturalHeight * k];
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(p, (w - a) / 2, (h - b) / 2, a, b);
            return true;
          }
          if (!mod) return (load(), false);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          ctx.clip();
          mod.still(ctx, w, h, t);
          ctx.restore();
          return true;
        },
        // alive: resolves when it can be seen
        open(el, opts = {}) {
          let piece = null,
            shut = false;
          const alive = load().then((m) => {
            if (!shut) piece = m.open(el, opts);
            return piece?.awake;
          });
          return {
            alive,
            close() {
              shut = true;
              piece?.close();
            },
          };
        },
      },
    ];
  }),
);
