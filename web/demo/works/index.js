// Finished pieces that a project can open, play and use. Each one is loaded the first time somebody needs it.
//   works[name].title, .kind
//   works[name].still(ctx, w, h, t)  paints a living picture; returns false until its code and fonts have arrived.
//                                    What takes the chip long to prepare is a photograph until somebody comes near
//   works[name].open(el, { seed })   mounts the real thing in `el` and returns { close() }
//   works[name].ready()              resolves when still() can paint
import { now } from './kit.js';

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
      photo = null;
    const load = () => (wait ||= import(`./${name}.js`).then(async (m) => (await m.ready?.(), (mod = m))));
    return [
      name,
      {
        title,
        kind,
        ready: () => (now(), load()), // somebody wants to see it
        still(ctx, w, h, t = 0) {
          if (!mod) {
            if (!PHOTOS.includes(name)) return (load(), false);
            if (w >= 900) load(); // somebody is at its island
            if (!photo) (photo = new Image()).src = new URL(`first/${name}.webp`, import.meta.url).href;
            if (!photo.naturalWidth) return false;
            const k = Math.max(w / photo.naturalWidth, h / photo.naturalHeight),
              [a, b] = [photo.naturalWidth * k, photo.naturalHeight * k];
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(photo, (w - a) / 2, (h - b) / 2, a, b);
            return true;
          }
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
          now();
          load().then((m) => shut || (piece = m.open(el, opts)));
          return {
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
