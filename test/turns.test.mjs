// How long someone has been working: since the turn that runs now began, and only where the app wrote that down.
import assert from 'node:assert/strict'
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { after, test } from 'node:test'

const home = mkdtempSync(join(tmpdir(), 'wilds-turns-'))
process.env.CLAUDE_CONFIG_DIR = join(home, '.claude')
process.env.CODEX_HOME = join(home, '.codex')
const { Claude } = await import('../src/apps/claude.js')
const { Codex } = await import('../src/apps/codex.js')
const { OpenCode } = await import('../src/apps/opencode.js')
const { Media } = await import('../src/media.js')
const { World } = await import('../src/world.js')
const { Work } = await import('../src/work.js')
after(() => rmSync(home, { recursive: true, force: true }))

const now = Date.now(), before = (minutes) => now - minutes * 60_000
const site = join(home, 'site')
mkdirSync(join(site, '.git'), { recursive: true })
const save = (path, lines) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, `${lines.join('\n')}\n`); return path }

let made = 0
const said = (type, content, minutes, more = {}) => JSON.stringify({ type, cwd: site, timestamp: new Date(before(minutes)).toISOString(), message: { role: type, content, ...more } })
const step = (minutes, size = 0) => said('assistant', [{ type: 'tool_use', id: `t${minutes}`, name: 'Read', input: { file_path: 'x'.repeat(size) } }], minutes)
const claude = (...lines) => { const id = `00000000-0000-4000-8000-${String(++made).padStart(12, '0')}`; return { id: `claude:${id}`, path: save(join(home, '.claude', 'projects', 'site', `${id}.jsonl`), lines) } }
const rollout = (type, payload, minutes) => JSON.stringify({ type, payload, timestamp: new Date(before(minutes)).toISOString() })
const codex = (...lines) => {
  const id = `01a2ba9b-1985-7b43-a509-${String(++made).padStart(12, '0')}`, day = new Date(now)
  save(join(home, '.codex', 'sessions', String(day.getFullYear()), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0'), `rollout-x-${id}.jsonl`), [rollout('session_meta', { id, cwd: site }, 90), ...lines])
  return `codex:${id}`
}
const asks = (text, minutes) => rollout('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text }] }, minutes)

const fresh = claude(said('user', 'Paint it', 12), step(11), step(1))
const long = claude(said('user', 'Fix the gate', 80), said('assistant', [{ type: 'text', text: 'Fixed.' }], 70, { stop_reason: 'end_turn' }), said('user', 'Paint the whole fence', 40), ...Array.from({ length: 30 }, () => step(20, 100_000)), step(1))
const over = claude(said('user', 'Paint it', 12), said('assistant', [{ type: 'text', text: 'Painted.' }], 2, { stop_reason: 'end_turn' }))
const unclear = claude(said('user', 'Paint it', 50), JSON.stringify({ type: 'system', subtype: 'turn_duration', cwd: site, timestamp: new Date(before(45)).toISOString() }), ...Array.from({ length: 30 }, () => step(20, 100_000)), step(1))
const helped = codex(rollout('event_msg', { type: 'task_started' }, 25), asks('Sail north', 25), asks('A little to the west', 5), rollout('event_msg', { type: 'x' }, 1))
const far = codex(rollout('event_msg', { type: 'task_complete', last_agent_message: 'Ready.' }, 60), rollout('event_msg', { type: 'task_started' }, 50), asks('Sail round the world', 50), ...Array.from({ length: 900 }, () => rollout('world_state', { full: 'w'.repeat(900) }, 2)), rollout('event_msg', { type: 'item_completed', item: { type: 'AgentMessage', content: [{ text: 'Halfway there.' }] } }, 1))

const world = new World({ file: join(home, 'people.json'), passing: () => false })
const work = new Work(world, new Media(join(home, 'seen')))
const claudes = new Claude({ world, work, connected: () => false }), codexes = new Codex({ world, work, connected: () => false }), opencodes = new OpenCode({ world, work, connected: () => true })
await claudes.scan()
await codexes.disk.look()
const seen = (id) => { world.flush(); const { state, busy } = world.all().agents.find((one) => one.id === id); return [state, busy && Math.round((now - busy) / 60_000)] }

test('a turn counts from the person\'s words, also when it is longer than what is read', () => {
  assert.deepEqual(seen(fresh.id), ['work', 12])
  assert.deepEqual(seen(long.id), ['work', 40])
  assert.deepEqual(seen(helped), ['work', 25])
  assert.deepEqual(seen(far), ['work', 50])
})

test('nothing is said where it is not known, or nobody works', () => {
  assert.equal(seen(over.id)[1], undefined)
  assert.deepEqual(seen(unclear.id), ['work', undefined])
})

test('a turn that another program begins counts from there, also after one that ended without a word', () => {
  const quiet = said('user', [{ type: 'tool_result', tool_use_id: 't45', content: 'ok' }], 44)
  const program = said('user', '<wake reason="timer">\nLook again\n</wake>', 6)
  const { id, path } = claude(said('user', 'Watch the tide', 49), step(45), quiet, program, step(5))
  claudes.open(path)
  assert.deepEqual(seen(id), ['work', 6])
  // what the app adds itself, a command's own output and /usage do not begin anything
  for (const entry of [{ ...JSON.parse(said('user', 'Please continue', 2)), isMeta: true }, JSON.parse(said('user', '<local-command-stdout>ok</local-command-stdout>', 2)), JSON.parse(said('user', '<command-name>/usage</command-name>', 2))]) appendFileSync(path, `${JSON.stringify(entry)}\n`)
  claudes.follow()
  assert.deepEqual(seen(id), ['work', 6])
})

test('a question does not start it again, the next turn does', () => {
  world.put(fresh.id, { ask: { id: 'q', kind: 'allow', q: 'Can I?', options: [] } })
  assert.deepEqual(seen(fresh.id), ['ask', undefined])
  world.put(fresh.id, { ask: null, moved: now })
  assert.deepEqual(seen(fresh.id), ['work', 12])
  appendFileSync(fresh.path, `${said('assistant', [{ type: 'text', text: 'Painted.' }], 0, { stop_reason: 'end_turn' })}\n${said('user', 'And the door', 0)}\n`)
  claudes.follow()
  assert.deepEqual(seen(fresh.id), ['work', 0])
})

test('OpenCode counts from the last words, even if they arrive late', () => {
  const tell = (type, properties) => opencodes.event('me', site, { type, properties: { sessionID: 's1', ...properties } })
  tell('session.status', { status: { type: 'busy' } })
  tell('message.updated', { info: { id: 'm1', role: 'user', sessionID: 's1', time: { created: before(8) } } })
  tell('message.part.updated', { part: { id: 'a', messageID: 'm1', sessionID: 's1', type: 'text', text: 'Plant a tree' } })
  assert.deepEqual(seen('opencode:s1'), ['work', 8])
  tell('session.idle', {})
  assert.equal(seen('opencode:s1')[1], undefined)
})

test('whoever stopped without a word does not look busy', { skip: process.platform === 'win32' }, async () => {
  const id = claude(said('user', 'Count the gulls', 9), step(3)), at = claude(said('user', 'Count the boats', 9), step(3))
  for (const one of [id, at]) claudes.open(one.path)
  assert.deepEqual([seen(id.id)[0], seen(at.id)[0]], ['work', 'work'])
  const bin = join(home, 'bin'), old = process.env.PATH
  save(join(bin, 'claude'), ['#!/bin/sh', `echo '${JSON.stringify([[id, 'idle'], [at, 'busy']].map(([one, status]) => ({ pid: 1, kind: 'interactive', sessionId: one.id.slice(7), status })))}'`])
  chmodSync(join(bin, 'claude'), 0o755)
  process.env.PATH = `${bin}${delimiter}${old}`
  try { await claudes.count() } finally { process.env.PATH = old }
  assert.deepEqual([seen(id.id)[0], seen(at.id)[0]], ['rest', 'work'])
})

test('whoever asks through Wilds is not sent to their own window first', { skip: process.platform === 'win32' }, async () => {
  const hears = claude(said('user', 'Count the shells', 1)), deaf = claude(said('user', 'Count the crabs', 1))
  const files = [hears, deaf].map((one) => claudes.open(one.path)), sessions = files.map((file) => file.session)
  claudes.hears.add(sessions[0])
  const bin = join(home, 'bin'), old = process.env.PATH
  save(join(bin, 'claude'), ['#!/bin/sh', `echo '${JSON.stringify(sessions.map((sessionId) => ({ pid: 1, kind: 'interactive', sessionId, status: 'waiting' })))}'`])
  chmodSync(join(bin, 'claude'), 0o755)
  process.env.PATH = `${bin}${delimiter}${old}`
  const asks = () => [hears, deaf].map((one) => claudes.world.get(one.id).ask?.id)
  try {
    await claudes.count()
    assert.deepEqual(asks(), [undefined, 'window'])
    files[0].waiting -= 4000
    await claudes.count()
    assert.deepEqual(asks(), ['window', 'window'])
  } finally { process.env.PATH = old }
})
