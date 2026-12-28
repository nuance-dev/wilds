// Every made-up project, largest first. Sizes are for the full demo of about 1,300 agents.
import { bus, film, flood, game } from './big.js';
import { hand } from './hand.js';
import { album, bakery, compiler, letter, market, paper, parts, pines, river, shop, tenant } from './small.js';
import { tansy, lintel, sorrel } from './young.js';

// Where an island stands and how it is shaped comes from its id. A project that takes over an island takes over its ids too,
// so the map stays as it was composed: `seat` for the island, `seats` for the groups on it.
const on = (seat, story, seats = {}) => ({ ...story, seat, seats });
export const STORIES = [
  hand,
  on('dunes', sorrel, { App: 'levels', Invoices: 'night', Tax: 'storm', Website: 'look', 'Dark mode': 'scarf', Support: 'phones', Growth: 'sound' }),
  on('tide', lintel, { Search: 'edit', Map: 'storm-scene', Listings: 'grade', Viewings: 'sound', Launch: 'poster' }),
  flood,
  on('sky', tansy, { Calls: 'moving-dots', Booking: 'cleaning', Clinics: 'names' }),
  bus,
  paper,
  shop,
  parts,
  compiler,
  on('market', film),
  on('wheat', game),
  pines,
  river,
  album,
  on('recipes', market),
  tenant,
  bakery,
  letter,
];
