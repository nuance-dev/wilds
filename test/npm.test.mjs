import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = fileURLToPath(new URL('..', import.meta.url))

test('the npm package is small, has the version of Wilds, and hands over to the installed one', { skip: process.platform === 'win32' }, () => {
  execFileSync(process.execPath, [join(root, 'scripts', 'npm.mjs')], { stdio: 'ignore' })
  const dir = join(root, 'dist', 'npm')
  assert.deepEqual(readdirSync(dir).sort(), ['LICENSE', 'README.md', 'cli.js', 'install.ps1', 'install.sh', 'package.json'])
  const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  assert.equal(version, JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version)

  const home = mkdtempSync(join(tmpdir(), 'wilds-npm-'))
  const run = (...words) => spawnSync(process.execPath, [join(dir, 'cli.js'), ...words], { encoding: 'utf8', env: { ...process.env, WILDS_HOME: home, WILDS_FROM: join(home, 'nothing') } })
  try {
    assert.match(run('uninstall').stdout, /not installed/)
    assert.equal(run('status').status, 1, 'a download that fails is a failure')
    mkdirSync(join(home, 'app'))
    writeFileSync(join(home, 'app', 'wilds'), '#!/bin/sh\necho "got $*"\nexit 3\n')
    chmodSync(join(home, 'app', 'wilds'), 0o755)
    writeFileSync(join(home, 'app', 'package.json'), JSON.stringify({ version }))
    const now = run('status', '--json')
    assert.equal(now.stdout, 'got status --json\n')
    assert.equal(now.status, 3)
    writeFileSync(join(home, 'app', 'package.json'), JSON.stringify({ version: '0.0.9' }))
    assert.equal(run('status').status, 1, 'an older one is updated first')
    writeFileSync(join(home, 'app', 'package.json'), JSON.stringify({ version: '99.0.0' }))
    assert.equal(run('status').status, 3, 'a newer one stays')
  } finally { rmSync(home, { recursive: true, force: true }) }
})
