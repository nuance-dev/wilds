import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDemo } from '../web/demo/index.js'
import { toTeam } from '../web/world/adapt.js'
import { layout, roomiest } from '../web/world/layout.js'

// projects of these sizes, the last one inside the first
function team(sizes) {
  const agents = [{ id: 0, role: 'chief', group: -1, project: -1, rank: 5, seed: 0.5 }], groups = []
  sizes.forEach((size, id) => {
    const members = Array.from({ length: size }, () => agents.push({ id: agents.length, role: 'maker', group: id, project: id, rank: 0, seed: 0.3 }) - 1)
    groups.push({ id, key: 'p' + id, name: 'Project ' + id, project: id, parent: -1, depth: 0, size, members, kids: [], lead: members[0] ?? -1 })
  })
  return { agents, groups, chief: agents[0], projects: groups.map((g) => ({ id: g.id, key: g.key, salt: 7 + g.id, root: g.id, size: g.size, tint: [0.5, 0.5, 0.5] })) }
}

test('a newcomer always finds a place among its own people', () => {
  const sizes = [1, 2, 5, 12, 40, 120], map = layout(team(sizes), 1.6, {})
  assert.ok(map.cells.some((c) => c.g < 0), 'the giant has a place of its own')
  sizes.forEach((_, id) => {
    const c = roomiest(map.groups[id].cells)
    assert.ok(c, 'project ' + id + ' has room')
    assert.equal(c.g, id)
  })
  assert.ok(roomiest(map.cells).g >= 0)
  assert.equal(roomiest(map.cells.filter((c) => c.g < 0)), null)
})

test('every project of the demo takes a newcomer, its main place and all it holds', () => {
  const demo = createDemo({ run: false }), T = toTeam(demo), map = layout(T, 1.7)
  const within = (g, top) => { for (let k = g; k >= 0; k = T.groups[k].parent) if (k === top) return true; return false }
  assert.ok(T.groups.length >= demo.world.projects.length)
  for (const g of T.groups) {
    const c = roomiest(map.groups[g.id].cells)
    assert.ok(c, g.name + ' has room')
    assert.ok(within(c.g, g.id), g.name + ' keeps its newcomers at home')
  }
})
