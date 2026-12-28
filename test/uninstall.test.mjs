import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const wilds = fileURLToPath(new URL('../bin/wilds.js', import.meta.url))

test('uninstall leaves nothing behind, also while Wilds is open', { skip: process.platform === 'win32' }, () => {
  for (let i = 0; i < 3; i++) {
    const user = mkdtempSync(join(tmpdir(), 'wilds-gone-'))
    const run = (...words) => spawnSync(process.execPath, [wilds, ...words], { encoding: 'utf8', timeout: 60_000, env: { PATH: process.env.PATH, SHELL: '/bin/sh', HOME: user, WILDS_HOME: join(user, '.wilds') } })
    try {
      // Somebody with a name, so there is something to write down while it closes.
      const talks = join(user, '.claude', 'projects', '-work'), work = join(user, 'work')
      for (const dir of [join(user, '.wilds'), talks, work]) mkdirSync(dir, { recursive: true })
      const said = { type: 'user', cwd: work, sessionId: 'a1', timestamp: new Date().toISOString(), message: { role: 'user', content: 'Paint the bridge' } }
      writeFileSync(join(talks, 'a1.jsonl'), JSON.stringify(said) + '\n')
      assert.match(run('--no-open').stdout, /localhost/)
      for (let k = 0; k < 40 && !run('agents').stdout.includes('claude'); k++);
      assert.match(run('uninstall').stdout, /Wilds is gone/)
      spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 600)'])
      assert.equal(existsSync(join(user, '.wilds')), false)
    } finally { rmSync(user, { recursive: true, force: true }) }
  }
})
