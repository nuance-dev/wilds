import assert from 'node:assert/strict'
import { test } from 'node:test'
import { behind, quote } from '../src/run.js'

test('finds the program behind the .cmd file npm makes', () => {
  const at = 'D:\\my tools\\npm\\claude.cmd'
  assert.deepEqual(behind(at, () => '"%dp0%\\node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe"   %*'), ['D:\\my tools\\npm\\node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe'])
  assert.equal(behind(at, () => 'title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*').at(-1), 'D:\\my tools\\npm\\node_modules\\@openai\\codex\\bin\\codex.js')
  assert.equal(behind(at, () => '@echo hello %*'), null)
})

test('words for a Windows shell can not become commands', () => {
  // The shell takes one ^ away each time it reads. After both, every special letter is still held.
  const once = (words) => words.replace(/\^(.)/g, '$1')
  assert.equal(once(once(quote('a "b" & del > c'))), '"a \\"b\\" & del > c"')
  assert.doesNotMatch(once(quote('a & b | c > d')), /(^|[^^])[&|>]/)
})
