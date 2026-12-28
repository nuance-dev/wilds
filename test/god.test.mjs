import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.document ??= undefined
const { look, mentions, named, since } = await import('../web/ui/god.js')

const now = new Date(2026, 11, 28, 9).getTime(), hour = 3600e3
const agent = (id, name, project, state, more) => ({ id, name, project, state, rank: 1, updated: now - hour, log: [], ...more })
const world = {
  projects: [{ id: 'p1', name: 'Night bus' }, { id: 'p2', name: 'Night sky' }, { id: 'p3', name: 'Café' }],
  agents: [agent('a', 'Ria', 'p1', 'ask'), agent('b', 'Tariq', 'p2', 'proven'), agent('c', 'Enzo', 'p2', 'claims', { updated: now - 40 * hour }), agent('chief', 'Chief', null, 'rest')],
}
const ids = (text) => { const r = look(text, world, now); return r && [...(r.agents ?? []), ...(r.projects ?? [])] }

test('what needs me', () => {
  for (const text of ['What needs me?', 'who needs me', "what's waiting for me", 'does anything need my help', 'anyone stuck?']) assert.deepEqual(ids(text), ['a'], text)
  assert.equal(look('what needs me', { projects: [], agents: [] }, now).say, 'Nobody needs you')
})
test('what got finished, and since when', () => {
  for (const text of ['what got finished?', 'What finished tonight', "what's done today", 'who has finished overnight?']) assert.deepEqual(ids(text), ['b'], text)
  assert.equal(new Date(since('last night', now)).getHours(), 18)
  assert.equal(since('today', now), new Date(2026, 11, 28).getTime())
  assert.deepEqual(ids('what got finished this week'), ['b', 'c'])
})
test('take me to, only when the name can mean one place', () => {
  assert.deepEqual(ids('take me to Night bus'), ['p1'])
  assert.deepEqual(ids('show me the café please'), ['p3'])
  assert.deepEqual(ids('where is Ria?'), ['a'])
  assert.equal(named('night', world), null)
  assert.equal(ids('take me to the moon'), null)
})
test('anything with more in it goes to the Chief, word for word', () => {
  for (const text of ['stop everything that needs me', 'what needs me on the film', 'start a project about bees', 'open a new account', 'what got finished and who paid for it', 'go ahead', 'find the bug in Night bus']) assert.equal(look(text, world, now), null, text)
})
test('names in an answer become places', () => {
  assert.deepEqual(mentions('Ria is done in Night bus. Riad is not.', world).map((m) => m.agent ?? m.project), ['a', 'p1'])
})
test('it counts islands, not spirits, so the number is the names you see', () => {
  const w = { projects: [{ id: 'a', name: 'Bees' }, { id: 'a2', name: 'Hives', parent: 'a' }, { id: 'b', name: 'Tides' }], agents: [{ id: '1', name: 'Oma', project: 'a', state: 'ask' }, { id: '2', name: 'Iri', project: 'a2', state: 'ask' }] }
  assert.equal(look('what needs me', w, now).say, 'Bees needs you')
  w.agents.push({ id: '3', name: 'Sol', project: 'b', state: 'ask' })
  assert.equal(look('what needs me', w, now).say, '2 projects need you')
})
