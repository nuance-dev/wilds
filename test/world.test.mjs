import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { test } from 'node:test'
import { Other } from '../src/apps/other.js'
import { Gallery, tooWide } from '../src/gallery.js'
import { shown } from '../src/home.js'
import { Media } from '../src/media.js'
import { answered } from '../src/outside.js'
import { projectName, projectRoot, World } from '../src/world.js'
import { Work } from '../src/work.js'
import { look } from '../web/ui/god.js'

const dir = mkdtempSync(join(tmpdir(), 'wilds-world-'))
const MINUTE = 60_000
function fresh(name) {
  const clock = { now: 1_800_000_000_000 }
  const world = new World({ file: join(dir, `${name}.json`), now: () => clock.now, passing: () => false })
  const work = new Work(world, { keep: () => 'k', keepData: () => 'k', alive: async () => false })
  return { clock, world, work, see: (id) => { world.tick(); return world.all().agents.find((agent) => agent.id === id) } }
}

test('each state says only what is known', () => {
  const { clock, world, work, see } = fresh('states')
  const id = 'claude:1'
  world.put(id, { app: 'claude', cwd: dir, phase: 'work', moved: clock.now })
  work.asked(id, 'Fix the door')
  assert.equal(see(id).state, 'work')
  clock.now += 7 * MINUTE
  assert.equal(see(id).state, 'quiet')
  work.changed(id, 'door.js', { text: 'x' })
  work.finished(id, 'The door is fixed.')
  assert.equal(see(id).state, 'claims')
  work.asked(id, 'Check it')
  work.changed(id, 'door.js', { text: 'y' })
  work.ran(id, 'npm test', { ok: true })
  work.finished(id, 'It passes.')
  assert.equal(see(id).state, 'proven')
  world.put(id, { ask: { id: 'q', kind: 'allow', q: 'Can I?', options: [] } })
  assert.equal(see(id).state, 'ask')
  assert.equal(see(id).why, 'Waiting for your yes')
  world.put(id, { ask: null })
  clock.now += 13 * 60 * MINUTE
  assert.equal(see(id).state, 'rest')
})

// Made-up conversations, with the same clock for the app and the page.
test('the Chief falls quiet too, and only a change reaches the page', () => {
  const { clock, world, see } = fresh('chief')
  const id = 'codex:harbour', start = clock.now
  world.put(id, { app: 'codex', phase: 'work', turn: start, moved: start })
  world.alias(id)
  assert.equal(see('chief').busy, start)
  const news = []
  world.listeners.add(({ agents }) => news.push(...agents))
  clock.now += 6 * MINUTE
  assert.equal(see('chief').state, 'work')
  assert.equal(news.length, 0)
  clock.now++
  const quiet = see('chief')
  assert.equal(quiet.state, 'quiet')
  assert.equal(quiet.updated, start)
  assert.ok(!('busy' in quiet))
  world.tick()
  world.flush()
  assert.deepEqual(news.map((a) => a.id), ['chief'])
})

test('the Chief stops asking after half a day, unless permission is still open', () => {
  const { clock, world, work, see } = fresh('questions')
  const id = 'claude:harbour'
  const waiting = () => look('who needs me', world.all(), clock.now).agents
  world.put(id, { app: 'claude', phase: 'work', moved: clock.now })
  world.alias(id)
  work.finished(id, 'Which sail should we use?')
  assert.equal(see('chief').ask.t, clock.now)
  assert.deepEqual(waiting(), ['chief'])
  clock.now += 12 * 60 * MINUTE
  assert.equal(see('chief').ask, null)
  assert.deepEqual(waiting(), [])
  world.put(id, { moved: clock.now, ask: { id: 'gate', kind: 'allow', q: 'Open the gate?', options: [] } })
  assert.equal(see('chief').why, 'Waiting for your yes')
  clock.now += 13 * 60 * MINUTE
  assert.equal(see('chief').state, 'ask')
  world.drop(id)
  assert.deepEqual(waiting(), [])
  assert.equal(see('chief').state, 'rest')
})

test('a new report cannot inherit approval of an earlier job', async (t) => {
  const { clock, world, work, see } = fresh('reports')
  t.mock.method(Date, 'now', () => clock.now)
  const other = new Other({ world, work })
  const who = { cwd: dir, as: 'sail maker' }
  const id = other.who(who)
  const done = () => look('what finished', world.all(), clock.now).agents
  other.report({ ...who, say: 'First sail ready', done: true })
  assert.equal(see(id).state, 'claims')
  clock.now++
  world.accept(id)
  assert.equal(see(id).state, 'proven')
  clock.now++
  other.report({ ...who, say: 'Starting the next sail' })
  assert.equal(see(id).state, 'work')
  other.report({ ...who, ask: 'Which colour?' })
  assert.equal(see(id).state, 'ask')
  await other.act(id, 'answer', { text: 'Blue' })
  assert.equal(see(id).state, 'rest')
  assert.deepEqual(done(), [])
  other.report({ ...who, say: 'Blue sail ready', done: true })
  assert.equal(see(id).state, 'claims')
  assert.deepEqual(done(), [id])
  clock.now += 13 * 60 * MINUTE
  assert.equal(see(id).state, 'rest')
  assert.deepEqual(done(), [])
})

test('a repository is one project, and one inside another is its child', async () => {
  const { world } = fresh('projects')
  const outer = join(dir, 'outer'), inner = join(outer, 'apps', 'inner')
  for (const path of [join(outer, '.git'), join(inner, '.git'), join(outer, 'src')]) mkdirSync(path, { recursive: true })
  mkdirSync(join(outer, '.git', 'worktrees', 'w'), { recursive: true })
  const tree = join(dir, 'tree')
  mkdirSync(tree)
  writeFileSync(join(tree, '.git'), `gitdir: ${join(outer, '.git', 'worktrees', 'w')}\n`)
  world.put('a:1', { app: 'claude', cwd: join(outer, 'src') })
  world.put('a:2', { app: 'claude', cwd: inner })
  world.put('a:3', { app: 'claude', cwd: tree })
  world.all()
  await answered(5000)
  const { projects, agents } = world.all()
  const [big, small] = ['Outer', 'Inner'].map((name) => projects.find((p) => p.name === name))
  assert.equal(projects.length, 2)
  assert.equal(small.parent, big.id)
  assert.equal(big.size, 3)
  assert.equal(agents.find((a) => a.id === 'a:3').project, big.id)
})

test('a project is called something that tells', async () => {
  const make = (path, files = {}) => { const root = join(dir, 'names', path); mkdirSync(root, { recursive: true }); for (const [name, text] of Object.entries(files)) { mkdirSync(join(root, name, '..'), { recursive: true }); writeFileSync(join(root, name), text) } return root }
  const called = [
    [make('projects/wl', { '.git/config': '[remote "origin"]\n\turl = git@github.com:one/wind-lab.git\n' }), 'Wind lab'],
    [make('projects/x1', { 'package.json': '{"name":"@one/paper-boats"}' }), 'Paper boats'],
    [make('projects/2026-12-01', { 'README.md': '# Tide tables: a small site\n' }), 'Tide tables'],
    [make('harbour/ui', { 'README.md': '# React + Vite\n' }), 'Harbour ui'],
    [make('harbour/experiments/three'), 'Harbour three'],
    [make('harbour/option-2'), 'Harbour option 2'],
    [make('projects/pier-lights-20261201'), 'Pier lights'],
    [make('projects/area-51'), 'Area 51'],
    [make('projects/2026-12-20-can-you-make-me-a-landing-page'), 'Landing page'],
    [make('projects/make-waves'), 'Make waves'],
  ]
  // What a readme or a repository says is read beside everything else, so the first answer comes from the folder alone.
  for (const [root] of called) assert.ok(projectName(root))
  await answered(5000)
  for (const [root, name] of called) assert.equal(projectName(root), name)
  const { world } = fresh('called')
  world.put('a:1', { app: 'claude', cwd: make('projects/zq'), task: 'please draw it', turns: 3 })
  const name = () => world.all().projects[0].name
  assert.ok(!/please/i.test(name()))
  world.put('a:1', { title: 'Draw the tide map' })
  world.flush()
  assert.equal(name(), 'Draw the tide map')
})
test('two islands never share a name, and work from a copy that is gone comes home', () => {
  const { world, see } = fresh('twins')
  const place = (path, owner) => { const root = join(dir, 'twins', path); mkdirSync(join(root, '.git'), { recursive: true }); writeFileSync(join(root, '.git', 'config'), `\turl = https://github.com/${owner}/x.git\n`); return root }
  for (const [i, root] of [place('old/reef', 'ann'), place('new/reef', 'ben'), place('work/tides', 'ann')].entries()) world.put(`a:${i}`, { app: 'claude', cwd: root, can: ['say'] })
  world.put('a:gone', { app: 'codex', cwd: join(dir, 'twins', 'worktrees', '1f3a', 'tides'), can: ['say'] })
  world.put('a:lost', { app: 'codex', cwd: join(dir, 'twins', 'nowhere') })
  const { projects } = world.all()
  assert.deepEqual(projects.map((one) => one.name).sort(), ['New reef', 'Old reef', 'Tides'])
  assert.deepEqual([see('a:gone').project, see('a:gone').can, see('a:lost')], [see('a:2').project, [], undefined])
})
test('pictures and pages an agent made keep their order, however long they take to read', async () => {
  const { clock, world } = fresh('made'), root = join(dir, 'made'), work = new Work(world, new Media(join(dir, 'seen-made')))
  mkdirSync(root, { recursive: true })
  const picture = Buffer.alloc(9000)
  picture.writeUInt32BE(0x89504e47, 0); picture.writeUInt32BE(1280, 16); picture.writeUInt32BE(720, 20)
  writeFileSync(join(root, 'boat.png'), picture)
  writeFileSync(join(root, 'boat.html'), '<h1>Boat</h1>')
  writeFileSync(join(root, 'unbuilt.html'), '<script src="/src/main.tsx"></script>')
  world.put('a:1', { app: 'claude', cwd: root })
  for (const [i, name] of ['boat.html', 'unbuilt.html', 'boat.png'].entries()) work.file('a:1', name, clock.now + i)
  await answered(5000)
  assert.deepEqual(world.get('a:1').shots.map(({ kind, w, h }) => [kind, w, h]), [['page', undefined, undefined], ['image', 1280, 720]])
})
test('empty and lost work leaves, and nobody sees the name of the account', () => {
  const { world } = fresh('empty'), media = new Media(join(dir, 'seen-empty')), work = new Work(world, media)
  world.put('a:1', { app: 'claude', cwd: dir })
  work.image('a:1', '====', 'image/png')
  assert.equal(world.get('a:1').shots.length, 0)
  work.image('a:1', Buffer.from('a picture').toString('base64'), 'image/png')
  const [{ id }] = world.get('a:1').shots
  world.lost(id)
  assert.equal(world.get('a:1').shots.length, 0)
  assert.equal(shown(join(homedir(), '.wilds', 'bin')), ['~', '.wilds', 'bin'].join(sep))
  assert.equal(shown(join(`${homedir()}x`, 'a')), join(`${homedir()}x`, 'a'))
})
test('a file that never answers holds nobody up', { skip: process.platform === 'win32' }, async () => {
  const { world } = fresh('stuck'), place = (name) => { const root = join(dir, 'stuck', 'projects', name); mkdirSync(root, { recursive: true }); return root }
  const stuck = join(place('x7'), 'README.md'), names = () => world.all().projects.map((one) => one.name).sort()
  execFileSync('mkfifo', [stuck])
  writeFileSync(join(place('x8'), 'README.md'), '# Quiet harbour\n')
  world.put('a:1', { app: 'claude', cwd: place('x7') })
  world.put('a:2', { app: 'claude', cwd: place('x8') })
  try {
    assert.deepEqual(names(), ['X7', 'X8'])
    await answered(300)
    world.flush()
    assert.deepEqual(names(), ['Quiet harbour', 'X7'])
  } finally { writeFileSync(stuck, '') }
  await answered(5000)
})
test('a folder of results belongs to the work around it', () => {
  const film = join(dir, 'reef-film'), out = join(film, 'renders', 'frames-2')
  mkdirSync(out, { recursive: true })
  assert.equal(projectRoot(out), film)
})
test('no project disappears because its agents are old or helpers', () => {
  const { clock, world, see } = fresh('all')
  const place = (name) => { const root = join(dir, 'every', name); mkdirSync(root, { recursive: true }); writeFileSync(join(root, 'README.md'), ''); return root }
  const day = 24 * 60 * MINUTE, roots = ['kites', 'lanterns', 'whistles'].map(place)
  world.put('a:boss', { app: 'claude', cwd: roots[0], moved: clock.now, started: clock.now })
  for (const [i, root] of roots.entries()) for (let n = 0; n < 5; n++) world.put(`a:${i}-${n}`, { app: 'claude', boss: 'a:boss', cwd: root, moved: clock.now - 6 * day, started: clock.now - 6 * day })
  world.log('a:boss', 'Hung the kites', 'done'); world.log('a:boss', 'Ran node', 'run'); world.log('a:boss', 'Searched the files', 'look')
  const { projects } = world.all()
  assert.deepEqual(projects.map((one) => [one.name, one.size, one.earlier]), [['Kites', 3, 3], ['Lanterns', 3, 2], ['Whistles', 3, 2]])
  assert.deepEqual([see('a:boss').why, see('a:boss').log.map((line) => line.say)], ['Nothing to do right now', ['Hung the kites']])
})

test('names stay the same after a restart, and two people never share one', () => {
  const one = fresh('names').world
  for (let i = 0; i < 300; i++) one.put(`a:${i}`, { app: 'claude', cwd: dir })
  const names = new Map(one.all().agents.map((agent) => [agent.id, agent.name]))
  assert.equal(new Set(names.values()).size, names.size)
  one.saveNow()
  const two = fresh('names').world
  for (let i = 299; i >= 0; i--) two.put(`a:${i}`, { app: 'claude', cwd: dir })
  for (const agent of two.all().agents) assert.equal(agent.name, names.get(agent.id))
})

test('a project shows what was made in its folder, and nothing else', async () => {
  const { clock, world } = fresh('works')
  const at = join(dir, 'studio'), other = join(at, 'packages', 'other')
  for (const path of [join(at, '.git'), join(at, 'out'), join(at, 'frames'), join(at, 'node_modules', 'x'), join(other, '.git'), join(at, 'art')]) mkdirSync(path, { recursive: true })
  const make = (path, minutes = -5, size = 9000) => { writeFileSync(join(at, path), 'x'.repeat(size)); const t = (clock.now + minutes * MINUTE) / 1000; utimesSync(join(at, path), t, t) }
  for (let i = 1; i <= 5; i++) make(`out/take-${i}.mp4`, -i)
  for (let i = 0; i < 300; i++) make(`frames/${i}.png`, -10 - i / 100)
  for (let i = 0; i < 60; i++) make(`art/copied${'abcdefghij'[i % 10]}${'klmnop'[Math.floor(i / 10)]}.png`, -20)
  make('node_modules/x/demo.mp4'); make('.hidden.png'); make('old.mp4', -9000); make('icon.png', -5, 100)
  make('packages/other/theirs.mp4'); make('report.pdf'); make('notes.md')
  world.put('a:1', { app: 'claude', cwd: at, started: clock.now - 60 * MINUTE, moved: clock.now })
  world.put('a:2', { app: 'claude', cwd: other, started: clock.now - 60 * MINUTE, moved: clock.now })
  world.all()
  const media = new Media(join(dir, 'seen'))
  const gallery = new Gallery(world, media)
  await gallery.step()
  await gallery.step()
  const { projects } = world.all()
  world.flush()
  const [studio, inner] = ['Studio', 'Other'].map((name) => projects.find((p) => p.name === name))
  const names = studio.works.map((shot) => shot.alt)
  assert.deepEqual(names.filter((name) => /mp4/.test(name)), [1, 2, 3, 4, 5].map((i) => `take-${i}.mp4`))
  assert.deepEqual(names.filter((name) => /png/.test(name)), ['299.png'])
  assert.ok(names.includes('report.pdf') && names.includes('notes.md'))
  assert.equal(studio.preview.alt, 'take-1.mp4')
  assert.equal(studio.works[0].by, 'a:1')
  assert.deepEqual(inner.works.map((shot) => shot.alt), ['theirs.mp4'])
  assert.ok(tooWide(homedir()) && tooWide(join(homedir(), 'Downloads')) && tooWide('/') && !tooWide(join(homedir(), 'Downloads', 'game')))
})

test('a page loads its own parts and nothing private', () => {
  const at = join(dir, 'site')
  mkdirSync(join(at, 'pages'), { recursive: true })
  for (const [path, text] of [['style.css', 'a{}'], ['.env', 'KEY=1'], ['run.sh', 'x'], ['secrets.json', '{}'], ['pages/one.html', '<link href="../style.css">'], ['app.html', '<script src="/src/main.tsx"></script>']]) writeFileSync(join(at, path), text)
  writeFileSync(join(dir, 'outside.css'), 'b{}')
  const media = new Media(join(dir, 'seen'))
  const [, , code, ...rest] = media.keepPage(join(at, 'pages', 'one.html'), at).src.split('/')
  assert.equal(rest.join('/'), 'pages/one.html')
  assert.ok(media.part(code, 'style.css') && media.part(code, 'pages/one.html'))
  for (const path of ['.env', 'run.sh', 'secrets.json', '../outside.css', 'nope.css']) assert.equal(media.part(code, path), null, path)
  assert.equal(media.part('guess', 'style.css'), null)
  assert.equal(media.keepPage(join(at, 'app.html'), at), null)
})
