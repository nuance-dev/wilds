// Finished pieces that a project can open, play and use. Each one is loaded the first time somebody needs it.
//   works[name].title, .kind
//   works[name].still(ctx, w, h, t)  paints a living picture; returns false until its code and fonts have arrived
//   works[name].open(el, { seed })   mounts the real thing in `el` and returns { close() }
//   works[name].ready()              resolves when still() can paint
const list = {
  film: ['The Long Tide', 'film'],
  game: ['Dune Runner', 'game'],
  house: ['House in the pines', 'house'],
  science: ['Malaria vaccine', 'science'],
  sheet: ['Harbour market', 'spreadsheet'],
  music: ['Slow weather', 'music'],
  website: ['Noon', 'website'],
  app: ['Crumb', 'app'],
  design: ['Lampblack', 'interface'],
  map: ['Flood map', 'map'],
  research: ['Do night buses pay?', 'research'],
  document: ['How to bring back a river', 'document'],
};

export const works = Object.fromEntries(
  Object.entries(list).map(([name, [title, kind]]) => {
    let mod = null,
      wait = null;
    const ready = () => (wait ||= import(`./${name}.js`).then(async (m) => (await m.ready?.(), (mod = m))));
    return [
      name,
      {
        title,
        kind,
        ready,
        still(ctx, w, h, t = 0) {
          if (!mod) return (ready(), false);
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
          ready().then((m) => shut || (piece = m.open(el, opts)));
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
