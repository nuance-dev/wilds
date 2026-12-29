// Draws any demo shot at any size: paint(ctx, w, h, shot, t). The same shot at the same t always gives the same picture.
// `shot.demo` is the kind of picture, `shot.d` its words and numbers, `shot.alt` its title. The painters live in paint/.
import { Pen, loadFonts } from './paint/pen.js';
import { SCENES, film } from './paint/film.js';
import { game } from './paint/game.js';
import { data } from './paint/data.js';
import { science } from './paint/science.js';
import { maps } from './paint/maps.js';
import { code } from './paint/code.js';
import { words } from './paint/words.js';
import { ui } from './paint/ui.js';
import { food, house, music } from './paint/home.js';
import { hands } from './paint/hand.js';
import { product } from './paint/product.js';
import { loaded } from './paint/cast.js';
import { change } from './paint/change.js';
import { look } from './previews.js';

const all = { ...film, ...game, ...data, ...science, ...maps, ...code, ...words, ...ui, ...house, ...music, ...food, ...hands, ...product, ...change };
// a project's own live picture, and what stands in for it until the shader is ready
const INSTEAD = {
  map: 'flood',
  shop: 'packshot',
  sky: 'stars',
  fields: 'fields',
  music: 'cover',
  blocks: 'flame',
  fruit: 'dish',
  pages: 'scan',
  press: 'front',
  bread: 'site',
};
all.look = (p, d) => {
  const cv = look(d.look, p.w, p.h, p.t);
  if (cv) p.whole(cv);
  else all[INSTEAD[d.look]](p, d);
};
export const KINDS = Object.keys(all);
// the front page of a newspaper needs a photograph
const photo = (p) => {
  const k = Object.keys(SCENES)[p.seed % 8];
  SCENES[k](p, 'noon');
};
// kinds that change by themselves; all others are worth painting once
const LIVE = new Set(
  'look still edit grade frame sprites phone flood rain network times orbit parts site tracks wavef cover eq view cut joint section code term tree'.split(
    ' ',
  ),
);
export const moving = (shot) => LIVE.has(shot?.demo);

export function paint(ctx, w, h, shot, t = 0) {
  ctx.save();
  const p = new Pen(ctx, w, h, t, shot);
  (all[shot.demo] || film.still)(p, { title: shot.alt || '', tint: '#2f6f62', pic: photo, ...shot.d });
  ctx.restore();
}
await Promise.all([loadFonts(), loaded]);
