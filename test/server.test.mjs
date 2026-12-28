import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

process.env.WILDS_HOME = mkdtempSync(join(tmpdir(), 'wilds-server-'))
const { serve } = await import('../src/server.js')
const { readJson, at } = await import('../src/home.js')

const acts = []
const hub = {
  world: { all: () => ({ v: 1, mode: 'live', agents: [], projects: [], apps: [] }), roots: new Map(), listeners: new Set() },
  act: async (...words) => { acts.push(words); return { ok: true, when: 'now', say: 'Heard' } },
  media: { find: () => null }, app: () => ({ report: () => ({ ok: true }) }),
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
  for (const verb of ['allow', 'deny', 'answer', 'fire', 'replace', 'praise', 'scold']) {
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
