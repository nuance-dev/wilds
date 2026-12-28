import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

process.env.WILDS_HOME = mkdtempSync(join(tmpdir(), 'wilds-server-'))
const { serve } = await import('../src/server.js')
const { Media } = await import('../src/media.js')
const { readJson, at } = await import('../src/home.js')

const acts = []
const hub = {
  world: { all: () => ({ v: 1, mode: 'live', agents: [], projects: [], apps: [] }), roots: new Map(), listeners: new Set() },
  act: async (...words) => { acts.push(words); return { ok: true, when: 'now', say: 'Heard' } },
  media: new Media(), app: () => ({ report: () => ({ ok: true }) }),
}
let server, origin, key
before(async () => {
  server = await serve(hub, { port: 47_470, tools: { fresh: () => false, look: async () => ({}), change: async () => ({}), sort: async () => ({}), quit() {}, again() {} } })
  origin = `http://localhost:${server.port}`
  key = readJson(at('run.json')).key
})
after(() => server.close())

const ask = (path, { method = 'GET', body, ...headers } = {}) => new Promise((done, fail) => {
  const call = request(origin + path, { method, headers }, (reply) => { let text = ''; reply.on('data', (part) => { text += part }).on('end', () => done({ status: reply.statusCode, headers: reply.headers, text })) })
  call.on('error', fail)
  call.end(body)
})
const enter = async () => (await ask(server.ticket().slice(origin.length))).headers['set-cookie'][0].split(';')[0]
const act = (words, headers) => ask('/api/act', { method: 'POST', 'content-type': 'application/json', body: JSON.stringify(words), ...headers })

test('nothing answers without the cookie or the key', async () => {
  for (const path of ['/', '/api/world', '/api/news', '/live.js', '/media/x']) assert.equal((await ask(path)).status, 403, path)
})
test('a ticket opens the door once', async () => {
  const path = server.ticket().slice(origin.length)
  const first = await ask(path)
  assert.match(first.headers['set-cookie'][0], /HttpOnly; ?SameSite=Strict/i)
  assert.equal((await ask(path)).status, 403)
})
test('other pages and other names for this computer are refused', async () => {
  const cookie = await enter()
  assert.equal((await ask('/api/world', { cookie })).status, 200)
  assert.equal((await ask('/api/world', { cookie, origin: 'https://evil.example' })).status, 403)
  assert.equal((await ask('/api/world', { cookie, host: 'evil.example' })).status, 403)
})
test('an agent with the key can talk, but not approve, fire or judge', async () => {
  for (const verb of ['allow', 'deny', 'answer', 'fire', 'rehire', 'replace', 'praise', 'scold']) {
    const before = acts.length
    await act({ agent: 'a', do: verb }, { 'x-wilds': key })
    assert.equal(acts.length, before, verb)
  }
  const said = await act({ agent: 'a', do: 'say', text: 'hi' }, { 'x-wilds': key })
  assert.equal(JSON.parse(said.text).ok, true)
})
test('files outside web/ stay outside', async () => {
  const cookie = await enter()
  for (const path of ['/..%2fpackage.json', '/%2e%2e/%2e%2e/etc/passwd', '/..%5cpackage.json']) assert.notEqual((await ask(path, { cookie })).status, 200, path)
})

test('a page an agent redid shows its new look at once', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wilds-page-'))
  writeFileSync(join(dir, 'index.html'), `<h1>${'words '.repeat(80)}</h1><link rel="stylesheet" href="/a.css">`)
  writeFileSync(join(dir, 'a.css'), 'h1{color:red}')
  const { src } = hub.media.keepPage(join(dir, 'index.html'), dir)
  const css = src.replace(/index\.html.*$/, 'a.css')
  const first = await ask(css)
  assert.match(first.headers['cache-control'], /no-cache/)
  assert.equal((await ask(css, { 'if-none-match': first.headers.etag })).status, 304)
  writeFileSync(join(dir, 'a.css'), 'h1{color:green}')
  assert.equal((await ask(css, { 'if-none-match': first.headers.etag })).status, 200)
})

test('a picture that is being rewritten still arrives whole, in parts or not', async () => {
  const cookie = await enter(), path = join(mkdtempSync(join(tmpdir(), 'wilds-busy-')), 'busy.png'), key = hub.media.keep(path)
  let size = 0
  const redo = setInterval(() => writeFileSync(path, Buffer.alloc((size = (size + 77_777) % 900_000) + 1, 7)), 1)
  try {
    writeFileSync(path, 'x')
    for (let i = 0; i < 60; i++) {
      const { status, headers, text } = await ask(`/media/${key}`, { cookie })
      assert.deepEqual([status, text.length], [200, Number(headers['content-length'])])
    }
  } finally { clearInterval(redo) }
  writeFileSync(path, '')
  assert.equal((await ask(`/media/${key}`, { cookie, range: 'bytes=0-' })).status, 200)
  writeFileSync(path, '0123456789')
  const some = await ask(`/media/${key}`, { cookie, range: 'bytes=2-4' })
  assert.deepEqual([some.status, some.text, some.headers['content-range']], [206, '234', 'bytes 2-4/10'])
})
