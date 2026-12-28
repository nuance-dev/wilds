import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstLine, isCheck, localPages, ownWords, sayCommand, seenFiles, short } from '../src/text.js'
import { lastQuestion } from '../src/work.js'

test('long words get short, without hidden characters', () => {
  assert.equal(short('a_b **bold**\n\u202Eevil'), 'a_b bold evil')
  assert.ok(short('word '.repeat(40), 30).length <= 30)
})
test('a message is known by its first sentence', () => assert.equal(firstLine('\n# Title\n\nMore'), 'Title'))
test('commands become plain words', () => {
  assert.equal(sayCommand("/bin/bash -lc 'npm test'"), 'Checked it: passed')
  assert.equal(sayCommand('git commit -m x'), 'Saved the work')
  assert.equal(sayCommand('FOO=1 ./tool --x'), 'Ran tool')
  assert.ok(isCheck('cargo test') && !isCheck('echo hi'))
})
test('an agent\'s own words are read from the command it ran', () => {
  assert.deepEqual(ownWords('~/.wilds/bin/wilds log "Checkout is \\"one\\" tap" --done'), { image: undefined, say: 'Checkout is "one" tap', done: true })
  assert.deepEqual(ownWords("bash -lc '~/.wilds/bin/wilds show a.png \"New map\"'"), { image: 'a.png', say: 'New map' })
  assert.equal(ownWords('cat wilds.log'), null)
})
test('finds pictures and pages in what a program printed', () => {
  assert.ok(seenFiles('saved shots/home.png').includes('shots/home.png'))
  assert.deepEqual(localPages('Local: http://127.0.0.1:5173/ and http://localhost:80/api/users?y=1'), ['http://localhost:5173/'])
})
test('ending on a question is asking', () => {
  assert.equal(lastQuestion('Done.\n\nShould I ship it now?'), 'Should I ship it now?')
  assert.equal(lastQuestion('Why? Because.'), null)
})

test('a wall of text never holds anything up', () => {
  const walls = ['x', '-', '/', '*_', 'a b.png ', 'why? ', '"', 'http://localhost:3000/a/', 'wilds log "'].map((piece) => piece.repeat(60_000 / piece.length))
  const start = performance.now()
  for (const wall of walls) for (const read of [seenFiles, localPages, ownWords, sayCommand, firstLine, lastQuestion]) read(wall)
  assert.ok(performance.now() - start < 1500)
})
