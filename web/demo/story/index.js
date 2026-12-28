// Every made-up project, largest first. Sizes are for the full demo of about 1,300 agents.
import { bus, film, flood, game, sky } from './big.js';
import { hand } from './hand.js';
import { album, bakery, compiler, letter, market, paper, parts, pines, recipes, river, shop, tenant, wheat } from './small.js';

// Where an island stands and how it is shaped comes from its id. A project that takes over an island takes over its ids too,
// so the map stays as it was composed: `seat` for the island, `seats` for the groups on it.
const on = (seat, story, seats = {}) => ({ ...story, seat, seats });
export const STORIES = [
  hand,
  on('dunes', shop, { Orders: 'levels', Packing: 'night', Returns: 'storm', Pages: 'look', Photos: 'scarf', Customers: 'phones', Stock: 'sound' }),
  on('tide', market, { Stalls: 'edit', Permits: 'storm-scene', Takings: 'grade', Nights: 'sound', Poster: 'poster' }),
  flood,
  on('sky', wheat, { Fields: 'moving-dots', Harvest: 'cleaning', Buyers: 'names' }),
  bus,
  paper,
  on('shop', game, { Levels: 'pages', Sound: 'customers' }),
  parts,
  compiler,
  on('market', film),
  on('wheat', sky),
  pines,
  river,
  album,
  recipes,
  tenant,
  bakery,
  letter,
];
