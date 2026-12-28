// Who comes back: those fired by mistake, and those who finished long ago.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { World } from '../src/world.js'
import { Work } from '../src/work.js'
import { Hub } from '../src/hub.js'
import { createDemo } from '../web/demo/index.js'

const dir = mkdtempSync(join(tmpdir(), 'wilds-back-')), day = 24 * 3600e3
const place = (...path) => { const root = join(dir, ...path); mkdirSync(root, { recursive: true }); writeFileSync(join(root, 'README.md'), ''); return root }
function fresh(name) {
  const clock = { now: 1_800_000_000_000 }
  const world = new World({ file: join(dir, `${name}.json`), now: () => clock.now, passing: () => false })
  return { clock, world, ids: () => (world.tick(), world.all().agents.map((one) => one.id).filter((id) => id !== 'chief')) }
}

test('someone fired comes back, and one who was still to stop carries on', async () => {
  const { clock, world, ids } = fresh('fired'), spared = []
  const app = { id: 'claude', act: async () => ({ ok: true, when: 'next', say: 'It stops after this step' }), spare: (id) => spared.push(id) }
  const hub = { world, chief: { agent: () => null }, files: new Map(), appOf: () => app }
  for (const name of ['act', 'rehire']) hub[name] = Hub.prototype[name]
  world.put('claude:1', { app: 'claude', cwd: place('kites'), phase: 'work', moved: clock.now })
  assert.deepEqual(ids(), ['claude:1'])
  assert.equal((await hub.act('claude:1', 'rehire')).ok, false, 'nobody was fired')
  await hub.act('claude:1', 'fire')
  assert.deepEqual(ids(), [])
  assert.equal((await hub.act('claude:1', 'rehire')).ok, true)
  assert.deepEqual([ids(), spared], [['claude:1'], ['claude:1']])
  assert.equal((await hub.act('claude:9', 'rehire')).ok, false)
})

test('the newest twelve of an island wake, and fall asleep again after three days', () => {
  const { clock, world, ids } = fresh('asleep'), outer = place('harbour'), inner = place('harbour', 'lights'), other = place('meadow')
  for (const [name, root] of [['o', outer], ['i', inner], ['m', other]]) for (let n = 0; n < 20; n++) world.put(`a:${name}${n}`, { app: 'claude', cwd: root, phase: 'done', moved: clock.now - (5 + n / 10) * day, started: clock.now - 9 * day })
  assert.equal(ids().length, 9, 'the newest three of each stay')
  const project = world.projectId(outer)
  assert.equal(world.wake(project).ok, true)
  const awake = ids()
  assert.equal(awake.length, 21)
  assert.deepEqual(awake.filter((id) => id.startsWith('a:m')).length, 3, 'nobody on another island')
  for (const id of ['a:o3', 'a:i3', 'a:o8', 'a:i8']) assert.ok(awake.includes(id), id)
  assert.ok(!awake.includes('a:o9'))
  clock.now += 4 * day
  assert.equal(ids().length, 9)
  assert.equal(world.wake('nowhere').ok, false)
})

test('the demo: fired and back is as if nothing happened', async () => {
  const w = createDemo({ size: 120, run: false })
  const lead = w.world.projects.map((p) => w.agent(p.lead)).find((a) => a && w.world.agents.some((b) => b.boss === a.id && b.role !== 'lead'))
  const picture = () => JSON.stringify([w.world.projects.map((p) => [p.id, p.lead, p.size]), w.world.agents.map((a) => [a.id, a.boss, a.role, a.rank, a.state])])
  const before = picture()
  await w.act(lead.id, 'fire')
  assert.equal(w.agent(lead.id), undefined)
  assert.equal((await w.act(lead.id, 'rehire')).ok, true)
  assert.equal(picture(), before)
  const top = w.world.projects.find((p) => p.earlier), asleep = () => w.world.projects.reduce((n, p) => n + (p.earlier ?? 0), 0), had = [asleep(), top.size]
  await w.wake(top.id, 2)
  assert.deepEqual([asleep(), top.size], [had[0] - 2, had[1] + 2])
})

test('only those who wait for the person are counted, and it is known since when', () => {
  const { clock, world, ids } = fresh('waiting'), cwd = place('orchard'), start = clock.now
  const work = new Work(world, { keep: () => 'k', keepData: () => 'k', alive: async () => false })
  for (const [id, boss] of [['a:boss', null], ['a:helper', 'a:boss'], ['a:guard', 'a:boss']]) world.put(id, { app: 'codex', cwd, boss, phase: 'work', moved: start })
  ids()
  clock.now += 60_000
  work.finished('a:helper', 'Both work. Shall I take the second one?')
  world.put('a:guard', { ask: { id: 'p1', kind: 'allow', q: 'Run the tests?', options: [] }, moved: clock.now })
  ids()
  clock.now += 60_000
  work.finished('a:boss', 'It is ready. Shall I publish it?')
  world.log('a:guard', 'Still here')
  ids()
  const asks = Object.fromEntries(world.all().agents.filter((one) => one.state === 'ask').map((one) => [one.id, one.ask.t - start]))
  assert.deepEqual(asks, { 'a:guard': 60_000, 'a:boss': 120_000 })
})
