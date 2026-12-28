#!/usr/bin/env node
// Lays out the small npm package, `npx getwilds`, in dist/npm. It has the version of Wilds itself.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const to = join(root, 'dist', 'npm')
rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
for (const [from, name] of [['npm/cli.js', 'cli.js'], ['npm/README.md', 'README.md'], ['install.sh', 'install.sh'], ['install.ps1', 'install.ps1'], ['LICENSE', 'LICENSE']]) cpSync(join(root, from), join(to, name))
const { version, description, license, repository } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
writeFileSync(join(to, 'package.json'), JSON.stringify({
  name: 'getwilds', version, description, license, homepage: 'https://github.com/nuance-dev/wilds', repository,
  keywords: ['ai', 'agents', 'claude-code', 'codex', 'opencode', 'local-first'],
  bin: { getwilds: 'cli.js', wilds: 'cli.js' }, engines: { node: '>=18' },
}, null, 2) + '\n')
console.log(`dist/npm  getwilds@${version}`)
