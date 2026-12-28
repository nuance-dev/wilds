// Finished pieces that a project can open, play and use. Each one is loaded the first time somebody needs it.
//   works[name].title, .kind
//   works[name].still(ctx, w, h, t)  paints a living picture; returns false until its code and fonts have arrived.
//                                    What takes the chip long to prepare is a photograph until it has been opened once
//   works[name].open(el, { seed })   mounts the real thing in `el` and returns { close() }
//   works[name].ready()              resolves when still() can paint
import { risen } from './kit.js';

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
};

const PHOTOS = ['hand', 'film', 'house', 'website', 'map'];

export const works = Object.fromEntries(
  Object.entries(list).map(([name, [title, kind]]) => {
    let mod = null,
      wait = null,
      warm = null,
      alive = !PHOTOS.includes(name),
      photo = null;
    const load = () => (wait ||= import(`./${name}.js`).then(async (m) => (await m.ready?.(), (mod = m))));
    // once it has been opened its picture may come alive too, when nobody is busy
    const wake = () =>
      (warm ||= Promise.all([load(), risen()])
        .then(([m]) => m.warm?.())
        .then(() => (alive = true)));
    const shown = () => {
      if (!photo) (photo = new Image()).src = new URL(`first/${name}.webp`, import.meta.url).href;
      return photo;
    };
    return [
      name,
      {
        title,
        kind,
        ready: () => (alive ? load() : Promise.all([load(), shown().decode()])),
        still(ctx, w, h, t = 0) {
          if (!alive) {
            if (window.__still) wake();
            const p = shown();
            if (!p.naturalWidth) return false;
            const k = Math.max(w / p.naturalWidth, h / p.naturalHeight),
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
        open(el, opts = {}) {
          let piece = null,
            shut = false;
          load().then((m) => shut || (piece = m.open(el, opts)));
          return {
            close() {
              shut = true;
              piece?.close();
              if (!alive) wake();
            },
          };
        },
      },
    ];
  }),
);
