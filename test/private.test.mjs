// Private mode: a secret is put everywhere an app or a person can put words, and must not come out anywhere the page can ask.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

process.env.WILDS_HOME = mkdtempSync(join(tmpdir(), 'wilds-private-'))
const { serve } = await import('../src/server.js')
const { Hub } = await import('../src/hub.js')
const { World } = await import('../src/world.js')
const { Veil } = await import('../src/veil.js')
const { readJson, at } = await import('../src/home.js')
const { wardrobe } = await import('../web/private.js')

const KEY = 'sk-secret-9f3a', say = (what) => `${what} ${KEY}`
const folder = join(mkdtempSync(join(tmpdir(), 'wilds-shown-')), `client-${KEY}`)
mkdirSync(folder)
writeFileSync(join(folder, 'package.json'), JSON.stringify({ name: `client-${KEY}` }))
writeFileSync(join(folder, `${KEY}.txt`), KEY)
writeFileSync(join(folder, 'index.html'), `<h1>${KEY}</h1>`)

const hub = new Hub(), { world } = hub
world.passing = () => false
const settings = { private: true }
let server, origin, cookie, files
const arrive = (id, more = {}) => {
  world.put(id, { app: 'codex', cwd: folder, phase: 'done', task: say('Pay'), nick: `Ann ${KEY}`.slice(0, 18), title: say('Title'), first: say('First'), kind: KEY, model: KEY, can: ['say', 'fire'], moved: Date.now(), new: say('A field nobody knows yet'), ...more })
  for (const kind of ['you', 'say', 'run', 'done', KEY]) world.log(id, say(kind), kind)
}
before(async () => {
  const page = hub.media.keepPage(join(folder, 'index.html'), folder), text = hub.media.keep(join(folder, `${KEY}.txt`))
  files = [{ id: text, src: `/media/${text}` }, { id: page.key, src: page.src }]
  arrive('codex:one', { ask: { id: KEY, kind: 'choice', q: say('Send'), options: [KEY, say('No')], detail: say('rm') } })
  arrive('codex:two', { phase: 'work', turn: Date.now() })
  for (const [i, file] of files.entries()) world.shot('codex:two', { kind: i ? 'page' : 'text', alt: say('Alt'), text: KEY, ...file })
  world.flush()
  world.rename('codex:two', KEY)
  world.rename([...world.projects.keys()][0], KEY)
  Object.assign(world.note('codex:one'), { role: KEY, task: KEY })
  server = await serve(hub, { port: 47_570, tools: { private: () => settings.private, hide: (on) => { settings.private = on }, fresh: () => false, look: async () => ({}), change: async () => ({}), sort: async () => ({}), quit() {}, again() {} } })
  origin = `http://localhost:${server.port}`
  cookie = (await ask(server.ticket().slice(origin.length), { cookie: '' })).headers['set-cookie'][0].split(';')[0]
})
after(() => { server.close(); hub.stop() })

const ask = (path, { method = 'GET', body, ...headers } = {}) => new Promise((done, fail) => {
  const call = request(origin + path, { method, headers: { cookie, ...(method === 'POST' && { origin, 'content-type': 'application/json' }), ...headers } }, (reply) => { let text = ''; reply.on('data', (part) => { text += part }).on('end', () => done({ status: reply.statusCode, headers: reply.headers, text })) })
  call.on('error', fail)
  call.end(body && JSON.stringify(body))
})
const post = (path, body) => ask(path, { method: 'POST', body })
const clean = (text, where) => { assert.ok(!text.includes(KEY), `${where} lets it out`); assert.ok(!text.includes('client-'), `${where} names the folder`) }
// what the page hears while something happens
const listen = () => new Promise((ready) => {
  const heard = { text: '' }
  const call = request(`${origin}/api/news`, { headers: { cookie } }, (reply) => { reply.on('data', (part) => { heard.text += part }); ready(Object.assign(heard, { stop: () => call.destroy() })) })
  call.on('error', () => {})
  call.end()
})
const soon = (ms) => new Promise((done) => setTimeout(done, ms))

test('the secret is there to be found', async () => {
  settings.private = false
  const { text } = await ask('/api/world')
  assert.ok(text.split(KEY).length > 20)
  assert.ok((await ask('/api/history?id=codex:one')).text.includes(KEY))
  assert.ok((await ask(files[0].src)).text.includes(KEY))
  settings.private = true
})

test('nothing the page can read holds it', async () => {
  const all = await ask('/api/world'), world = JSON.parse(all.text)
  assert.equal(world.private, true)
  assert.equal(world.agents.length, 3)
  clean(all.text, 'the world')
  for (const path of ['/api/history?id=codex:one', '/api/history?id=chief', '/api/folders', ...files.map((file) => file.src)]) {
    const reply = await ask(path)
    assert.equal(reply.status, 404, path)
    clean(reply.text, path)
  }
})

test('what happens while it is on is hidden from its first moment', async () => {
  const news = await listen()
  arrive('codex:three', { ask: { id: 'q', kind: 'allow', q: say('May I'), options: [], detail: KEY } })
  world.shot('codex:three', { kind: 'text', alt: KEY, text: KEY, ...files[0] })
  await soon(600)
  news.stop()
  assert.ok(news.text.includes('codex:three'))
  clean(news.text, 'the news')
})

test('nothing pressed in it reaches an agent, opens a file or changes a name', async () => {
  const [project] = world.projects.keys(), before = JSON.stringify(world.kept.projects)
  for (const [path, body] of [['/api/act', { agent: 'codex:one', do: 'fire' }], ['/api/tell', { text: 'hi' }], ['/api/hire', { project, text: 'hi' }], ['/api/open', { id: files[0].id }], ['/api/rename', { id: project, name: 'x' }], ['/api/file', {}]]) {
    assert.deepEqual(JSON.parse((await post(path, body)).text), { ok: false, when: 'now', say: 'Private is on' }, path)
  }
  assert.ok(world.agents.has('codex:one'))
  assert.equal(JSON.stringify(world.kept.projects), before)
})

test('every open page hears of it, and helpers can not switch it', async () => {
  const news = await listen(), { key } = readJson(at('run.json'))
  await post('/api/private', { on: false })
  assert.equal(settings.private, false)
  await post('/api/private', { on: true })
  await soon(50)
  news.stop()
  const told = news.text.split('\n\n').filter(Boolean).map((one) => JSON.parse(one.slice(6)).world.private)
  assert.deepEqual(told, [true, undefined, true])
  assert.equal((await ask('/api/private', { method: 'POST', body: { on: false }, cookie: '', origin: '', 'x-wilds': key })).status, 404)
  assert.equal(settings.private, true)
  assert.ok((await ask('/api/world', { cookie: '', 'x-wilds': key })).text.includes(KEY), 'agents on this computer still find each other')
})

test('made-up names are all different, stay the same, and keep those Wilds gave', () => {
  const own = new World({ file: join(folder, 'people.json'), passing: () => false })
  for (let i = 0; i < 60; i++) { const cwd = join(folder, `part ${i}`); mkdirSync(cwd); writeFileSync(join(cwd, 'README.md'), '# x'); for (let k = 0; k < 6; k++) own.put(`codex:${i}-${k}`, { app: 'codex', cwd, phase: 'done', task: 't', moved: Date.now(), ...(k ? {} : { nick: `Mr Real ${i}` }) }) }
  own.flush()
  const names = (list) => list.map((one) => one.name), first = new Veil(own).all(own.all()), again = new Veil(own).all(own.all())
  assert.deepEqual(names(first.projects), names(again.projects))
  assert.deepEqual(names(first.agents), names(again.agents))
  assert.equal(new Set(names(first.projects)).size, first.projects.length)
  assert.equal(new Set(names(first.agents)).size, first.agents.length)
  assert.ok(!names(first.agents).some((name) => /Real/.test(name)))
  assert.equal(first.agents.find((a) => a.id === 'codex:3-1').name, own.agents.get('codex:3-1').name)
})

test('the page gives everyone something made up to do, the same each time', async () => {
  const one = JSON.parse((await ask('/api/world')).text), two = JSON.parse((await ask('/api/world')).text)
  wardrobe()(one); wardrobe()(two)
  assert.deepEqual(one, two)
  for (const a of one.agents) { assert.ok(a.task && a.line); assert.ok(a.log.every((line) => line.say)); assert.ok(a.shots.every((shot) => shot.demo && !shot.src)) }
  assert.ok(one.projects.every((p) => p.name && p.works.every((shot) => shot.demo && !shot.src)))
})

// "It sends us nothing" stays true: every address in the code is known, and none is called without being asked.
test('Wilds knows no address on the internet that it could send anything to', () => {
  const top = fileURLToPath(new URL('..', import.meta.url))
  const known = /^https?:\/\/(\$\{host\}|localhost|127\.0\.0\.1|nuance-dev\.github\.io\/wilds|github\.com\/nuance-dev\/wilds|raw\.githubusercontent\.com\/nuance-dev\/wilds\/main\/install|www\.apple\.com\/DTDs|www\.w3\.org\/)/
  for (const dir of ['src', 'bin', 'plugin', 'web']) for (const name of readdirSync(join(top, dir), { recursive: true })) {
    if (!/\.(m?js|html|css)$/.test(name) || /vendor/.test(name) || !statSync(join(top, dir, name)).isFile()) continue
    // the page that shows any GitHub project reads GitHub. It is a page of the website, and nothing in Wilds opens it
    if (dir === 'web' && /^island[\\/]/.test(name)) continue
    if (dir === 'web' && /^(ui|world|[\w-]+\.js$|index\.html$|connect\.html$)/.test(name)) assert.doesNotMatch(readFileSync(join(top, dir, name), 'utf8'), /(from|import\()\s*['"][^'"]*island\//, `${name} opens it`)
    for (const [url] of readFileSync(join(top, dir, name), 'utf8').matchAll(/https?:\/\/[\w$][^\s'"`)<]*/g)) assert.match(url, known, `${dir}/${name}`)
  }
})
