// What the pages made for one island show, read before anybody asks: node scripts/islands.mjs [web folder]
// GitHub runs it each time the site is put online, and once a day (.github/workflows/pages.yml). It is never part of the repository:
// names of people do not belong into its history, and whoever asks to be left out is gone with the next run.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const web = process.argv[2] || 'web',
  key = process.env.GH_TOKEN,
  plain = globalThis.fetch;
// signed in, GitHub answers more often
if (key) globalThis.fetch = (url, o = {}) => plain(url, String(url).startsWith('https://api.github.com/') ? { ...o, headers: { ...o.headers, authorization: `Bearer ${key}` } } : o);
const { repository } = await import('../web/island/read.js'),
  { without } = await import('../web/island/out.js'),
  out = JSON.parse(readFileSync(join(web, 'island/out.json'), 'utf8')),
  pages = readdirSync(web, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(join(web, d.name)).map((n) => `${d.name}/${n}`))
    .filter((d) => existsSync(join(web, d, 'card.jpg')));

let bad = 0;
for (const full of pages)
  try {
    const repos = await without([await repository(full, undefined, true)], out);
    if (!repos) continue;
    // as many as an island has room for, and those who did something lately
    const { people, pulls, commits, ...rest } = repos[0],
      lately = new Set([...pulls, ...commits].map((d) => d.by));
    writeFileSync(join(web, full, 'island.json'), JSON.stringify({ t: Date.now(), repos: [{ ...rest, people: people.filter((p, i) => i < 260 || lately.has(p.login)), pulls, commits }] }));
    console.log(full, people.length, 'people');
  } catch (e) {
    bad++; // the page then reads for itself
    console.log(full, 'not read:', e.message || e.name);
  }
if (bad && bad === pages.length) process.exitCode = 1;
