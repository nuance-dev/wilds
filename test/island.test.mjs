import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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
  const plain = (s) => s.replace(/<title>.*<\/title>/, '').replace(/<(meta property="og:|base href=|link rel="preload" ).*">\n/g, ''),
    page = plain(read('404.html')),
    made = readdirSync(web, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => readdirSync(join(web, d.name)).map((n) => `${d.name}/${n}`))
      .filter((d) => existsSync(join(web, d, 'card.jpg')));
  assert.equal(plain(read('island/index.html')), page);
  assert.ok(made.length);
  for (const d of made) {
    assert.equal(plain(read(d + '/index.html')), page, d);
    for (const own of [`wilds/${d}/card.jpg"`, '<base href="../../">', `href="${d}/island.json" data-island="${d}"`]) assert.ok(read(d + '/index.html').includes(own), d);
  }
});

test('an island asks for all of its files at once', () => {
  const had = new Set(),
    go = (f) => {
      if (had.has(f)) return;
      had.add(f);
      for (const [, to] of read(f).matchAll(/(?:^|;|\n)\s*(?:import|export)\s*(?:[\w*{}\s,$]+?from\s*)?['"](\.[^'"]+)['"]/g)) go(join(dirname(f), to).replaceAll('\\', '/'));
    };
  for (const f of ['island/boot.js', 'world/main.js', 'boot.js', 'demo/shots.js']) go(f);
  const list = /for \(const f of `([^`]+)`/.exec(read('404.html'))[1].split(' ').filter((f) => !f.startsWith('vendor/')).map((f) => f + '.js');
  assert.deepEqual([...list].sort(), [...had].sort());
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

test('the sea and the island are code that a browser can read', () => {
  for (const f of ['sea.js', 'sea-worker.js', 'world/main.js', 'world/opening.js', 'island/boot.js', 'island/ui.js', 'island/faces.js']) {
    const r = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: readFileSync(new URL(`../web/${f}`, import.meta.url)) });
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
  }
});
