import assert from 'node:assert/strict'
import { test } from 'node:test'

const kept = {}
globalThis.localStorage = { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value } }
const { layout } = await import('../web/world/layout.js')
const { toTeam } = await import('../web/world/adapt.js')
const { createDemo } = await import('../web/demo/index.js')

/** a live world that holds only the first few projects, and whatever lives inside them */
function world(count, from = 0) {
  const demo = createDemo({ run: false }), { projects, agents } = demo.world
  demo.world.mode = 'live'
  const top = (p) => (p.parent ? top(projects.find((q) => q.id === p.parent)) : p.id)
  const first = new Set(projects.filter((p) => !p.parent).slice(from, count).map((p) => p.id))
  const ids = new Set(projects.filter((p) => first.has(top(p))).map((p) => p.id))
  projects.splice(0, Infinity, ...projects.filter((p) => ids.has(p.id)))
  agents.splice(0, Infinity, ...agents.filter((a) => !a.project || ids.has(a.project)))
  return layout(toTeam(demo), 1.7)
}

test('an island keeps its place and its shape when the world grows', () => {
  // the first three are small ones: the largest of all comes later and takes nothing from them
  const before = world(10, 7).isles.flatMap((isle) => isle.lands)
  const after = new Map(world(10).isles.flatMap((isle) => isle.lands).map((land) => [land.key, land]))
  assert.ok(before.length > 3 && after.size > before.length)
  for (const land of before) {
    const now = after.get(land.key)
    assert.deepEqual([now.X, now.Z, now.form], [land.X, land.Z, land.form])
    assert.ok(Buffer.from(land.H.buffer).equals(Buffer.from(now.H.buffer)), `${land.key} changed its shape`)
  }
})

test('waking agents moves no other island, not even in another browser', async () => {
  delete kept['wilds.map']
  const demo = createDemo({ run: false }), sent = []
  demo.world.mode = 'live'
  demo.place = (map) => sent.push(JSON.stringify(map))
  const seen = () => new Map(layout(toTeam(demo), 1.7).isles.map((isle) => [isle.id, isle.lands.map((land) => [land.key, land.X, land.Z, land.R, land.form])]))
  const before = seen()
  const top = demo.world.projects.filter((p) => !p.parent)[5]
  for (let i = 0; i < 40; i++) demo.world.agents.push({ ...demo.world.agents[9], id: `woke${i}`, project: top.id, role: 'maker', state: 'rest' })
  top.size += 40
  delete kept['wilds.map'] // a browser that was never here: only Wilds itself remembers
  demo.world.map = JSON.parse(sent.at(-1))
  const after = seen()
  for (const [id, lands] of before) if (id !== top.id) assert.deepEqual(after.get(id), lands, id)
  const home = (lands) => lands[0].slice(1, 3)
  assert.deepEqual(home(after.get(top.id)), home(before.get(top.id)))
  const told = sent.length
  seen()
  assert.equal(sent.length, told, 'nothing new, nothing sent')
})
