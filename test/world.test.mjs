import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { World } from '../src/world.js'
import { Work } from '../src/work.js'

const dir = mkdtempSync(join(tmpdir(), 'wilds-world-'))
const MINUTE = 60_000
function fresh(name) {
  const clock = { now: 1_800_000_000_000 }
  const world = new World({ file: join(dir, `${name}.json`), now: () => clock.now })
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

test('a repository is one project, and one inside another is its child', () => {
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
  const { projects, agents } = world.all()
  const [big, small] = ['Outer', 'Inner'].map((name) => projects.find((p) => p.name === name))
  assert.equal(projects.length, 2)
  assert.equal(small.parent, big.id)
  assert.equal(big.size, 3)
  assert.equal(agents.find((a) => a.id === 'a:3').project, big.id)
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
