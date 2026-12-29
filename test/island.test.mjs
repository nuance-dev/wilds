import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)),
  web = join(root, 'web'),
  read = (f) => readFileSync(join(web, f), 'utf8').replace(/\r\n/g, '\n'); // Windows checks files out with its own line ends

test('an island is found by whatever people type', async () => {
  const { parse } = await import('../web/island/read.js');
  assert.deepEqual(parse('mrdoob/three.js'), { owner: 'mrdoob', name: 'three.js', who: undefined });
  assert.deepEqual(parse('https://github.com/a/b.git'), { owner: 'a', name: 'b', who: undefined });
  assert.deepEqual(parse('@a'), { owner: 'a', name: undefined, who: undefined });
  assert.equal(parse('a/b@c').who, 'c');
  assert.equal(parse('github.com/a/b/tree/main/src').name, 'b');
  for (const bad of ['', '-', '<b>', 'a b', '..']) assert.equal(parse(bad), null, bad);
});

// 404.html answers for every address there is no page for. The pages that exist are the same one, with a picture of their own for a link
test('the pages made for islands are the same page', () => {
  const plain = (s) => s.replace(/<title>.*<\/title>/, '').replace(/<meta property="og:.*">\n/g, ''),
    page = plain(read('404.html')),
    made = readdirSync(web, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => readdirSync(join(web, d.name)).map((n) => `${d.name}/${n}`))
      .filter((d) => existsSync(join(web, d, 'card.jpg')));
  assert.equal(plain(read('island/index.html')), page);
  assert.ok(made.length);
  for (const d of made) {
    assert.equal(plain(read(d + '/index.html')), page, d);
    assert.ok(read(d + '/index.html').includes(`wilds/${d}/card.jpg"`), d);
  }
});

test('whoever asks to be left out is kept as a fingerprint, and their pages go', () => {
  const dir = mkdtempSync(join(tmpdir(), 'out-'));
  mkdirSync(join(dir, 'island'));
  writeFileSync(join(dir, 'island/out.json'), '[]');
  for (const f of ['Some-One/thing', 'other/thing']) {
    mkdirSync(join(dir, f), { recursive: true });
    for (const n of ['card.jpg', 'index.html']) writeFileSync(join(dir, f, n), 'x');
  }
  mkdirSync(join(dir, 'world'));
  writeFileSync(join(dir, 'world/main.js'), 'x');
  const run = (who) => execFileSync(process.execPath, [join(root, 'scripts/leave-out.mjs'), who, dir], { stdio: 'pipe' });
  for (const who of ['some-one', 'SOME-ONE', 'world']) run(who);
  const text = readFileSync(join(dir, 'island/out.json'), 'utf8');
  assert.equal(JSON.parse(text).length, 2);
  assert.ok(!/some/i.test(text));
  assert.ok(!existsSync(join(dir, 'Some-One/thing')) && existsSync(join(dir, 'other/thing')) && existsSync(join(dir, 'world/main.js')));
  assert.throws(() => run('$(x)'));
  rmSync(dir, { recursive: true });
});
