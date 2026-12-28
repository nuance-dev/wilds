import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-private.mjs')
const env = { ...process.env, PRIVATE_TERMS: '', GIT_CONFIG_GLOBAL: '/dev/null' }
for (const key of Object.keys(env)) if (/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX)$/.test(key)) delete env[key]

// Test data is glued together so that this file passes the check itself.
const mail = ['sam', 'mail.com'].join('@')
const home = ['', 'Users', 'samdoe', 'code'].join('/')

function check(files, { author = 'noreply@github.com', message = 'Add files', terms = '', remove = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'check-private-'))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=test', '-c', `user.email=${author}`, ...args], { cwd: dir, env })
  try {
    git('init', '-q')
    for (const [path, body] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), body)
    }
    git('add', '-Af')
    git('commit', '-qm', message)
    if (remove) {
      git('rm', '-rq', '.')
      git('commit', '-qm', 'Remove files')
    }
    const run = spawnSync('node', [script], { cwd: dir, env: { ...env, PRIVATE_TERMS: terms }, encoding: 'utf8' })
    return { failed: run.status === 1, output: run.stdout + run.stderr }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const blocked = {
  'an email address': [{ 'a.md': `Write to ${mail}` }],
  'a home folder': [{ 'a.json': `{"cwd":"${home}"}` }],
  'a Windows home folder': [{ 'a.json': ['C:', 'Users', 'samdoe'].join('\\\\') }],
  'an encoded home folder': [{ 'a.txt': home.replaceAll('/', '-') + '-app' }],
  'a private chat link': [{ 'a.md': ['https://claude.ai', 'code', 'session_0123456789'].join('/') }],
  'an author email': [{ 'a.md': 'hello' }, { author: mail }],
  'an email in a commit message': [{ 'a.md': 'hello' }, { message: `Thanks ${mail}` }],
  'data that was deleted later': [{ 'a.md': mail }, { remove: true }],
  'a home folder inside a 3D file': [{ 'a.blend': Buffer.from(`BLENDER\0\0${home}\0`) }],
  'text stored two bytes per letter': [{ 'a.bin': Buffer.from(home, 'utf16le') }],
  'a compressed Blender file': [{ 'a.blend': Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0, 1]) }],
  'a photo with camera details': [{ 'a.jpg': Buffer.from('\xff\xd8Exif\0\0', 'latin1') }],
  'an environment file': [{ '.env': 'A=1' }],
  'a private term, whatever its case or accents': [{ 'a.md': 'By SÁMDOE' }, { terms: 'samdoe' }],
  'a private term in a file name': [{ 'samdoe/a.md': 'hello' }, { terms: 'samdoe' }],
}
for (const [name, args] of Object.entries(blocked)) {
  test(`blocks ${name}`, () => {
    const { failed, output } = check(...args)
    assert.ok(failed, output)
  })
}

test('never prints a private term', () => {
  assert.doesNotMatch(check({ 'a.md': 'by samdoe' }, { terms: 'samdoe' }).output, /samdoe/)
})

test('lets ordinary files through', () => {
  const { failed, output } = check({
    'a.md': 'git@github.com:a/b.git, you@example.com, /Users/you/code, three@0.170.0, icon@2x.png',
    '.env.example': 'PORT=3000',
    'a.glb': Buffer.from('glTF\0\0Khronos glTF Blender I/O'),
  })
  assert.ok(!failed, output)
})

test('lets through what .privacy-allow lists', () => {
  const { failed, output } = check({ 'NOTICE': mail, '.privacy-allow': mail })
  assert.ok(!failed, output)
})
