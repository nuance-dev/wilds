// Takes an account off every island: node scripts/leave-out.mjs LOGIN [web folder]
// Only a fingerprint of the name is kept (web/island/out.js). Pages made for its own repositories go.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [login, web = 'web'] = process.argv.slice(2);
if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(login || '')) throw new Error('not an account name');
const name = login.toLowerCase(),
  list = join(web, 'island/out.json'),
  out = new Set(JSON.parse(readFileSync(list, 'utf8')));
out.add(createHash('sha256').update(name).digest('hex'));
writeFileSync(list, JSON.stringify([...out].sort(), null, 1) + '\n');
// an account can be called like a folder of the site itself, so only what is a made page is removed
for (const owner of readdirSync(web).filter((d) => d.toLowerCase() === name))
  for (const d of readdirSync(join(web, owner), { withFileTypes: true }))
    if (d.isDirectory() && existsSync(join(web, owner, d.name, 'card.jpg')) && existsSync(join(web, owner, d.name, 'index.html'))) rmSync(join(web, owner, d.name), { recursive: true });
