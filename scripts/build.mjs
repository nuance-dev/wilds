#!/usr/bin/env node
// Packs Wilds into one download per system, in dist/.
//
//   node scripts/build.mjs                 for this computer
//   node scripts/build.mjs linux-x64 …     for others: mac-arm64 mac-x64 linux-x64 linux-arm64 windows-x64
//
// Each holds one program (made by Bun, so nobody needs Node) with web/, skills/ and plugin/ beside it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
// "baseline" also runs on older processors.
const targets = {
  'mac-arm64': 'bun-darwin-arm64', 'mac-x64': 'bun-darwin-x64',
  'linux-x64': 'bun-linux-x64-baseline', 'linux-arm64': 'bun-linux-arm64', 'windows-x64': 'bun-windows-x64-baseline',
}
const here = `${{ darwin: 'mac', win32: 'windows' }[process.platform] ?? process.platform}-${process.arch}`
const run = (program, args, options) => execFileSync(program, args, { stdio: 'inherit', cwd: root, ...options })

const wanted = process.argv.slice(2)
for (const name of wanted.length ? wanted : [here]) {
  if (!targets[name]) throw new Error(`Unknown system ${name}. Known: ${Object.keys(targets).join(' ')}`)
  const windows = name.startsWith('windows')
  const box = join(dist, name, 'wilds')
  rmSync(join(dist, name), { recursive: true, force: true })
  mkdirSync(box, { recursive: true })
  const program = join(box, windows ? 'wilds.exe' : 'wilds')
  const words = ['build', '--compile', '--minify', `--target=${targets[name]}`, 'bin/wilds.js', '--outfile', `dist/${name}/wilds/${windows ? 'wilds.exe' : 'wilds'}`]
  // On Windows `bun` is often a .cmd file, which only a shell can start. Nothing here needs quoting.
  run('bun', words, { shell: process.platform === 'win32' })
  // Macs refuse programs without a signature. This one names nobody.
  if (name.startsWith('mac') && process.platform === 'darwin') {
    run('codesign', ['--remove-signature', program])
    run('codesign', ['--force', '--sign', '-', program])
  }
  for (const part of ['web', 'skills', 'plugin', 'icons', 'package.json', 'LICENSE']) {
    if (existsSync(join(root, part))) cpSync(join(root, part), join(box, part), { recursive: true })
  }
  const file = `wilds-${name}.${windows ? 'zip' : 'tar.gz'}`
  rmSync(join(dist, file), { force: true })
  if (!windows) run('tar', ['-czf', join('..', file), 'wilds'], { cwd: join(dist, name), env: { ...process.env, COPYFILE_DISABLE: '1' } })
  else if (process.platform === 'win32') run('powershell.exe', ['-NoProfile', '-Command', `Compress-Archive -Path wilds -DestinationPath '..\\${file}'`], { cwd: join(dist, name) })
  else run('zip', ['-qr', join('..', file), 'wilds'], { cwd: join(dist, name) })
  const sum = createHash('sha256').update(readFileSync(join(dist, file))).digest('hex')
  writeFileSync(join(dist, `${file}.sha256`), `${sum}  ${file}\n`)
  console.log(`${file}  ${sum}`)
}
