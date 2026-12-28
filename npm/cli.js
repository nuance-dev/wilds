#!/usr/bin/env node
// `npx getwilds` installs Wilds the first time, and opens it after that. Anything you add goes to Wilds itself.
// It runs the same installer as the line in the README, so there is only ever one Wilds, in ~/.wilds.
const { spawnSync } = require('child_process')
const { existsSync, readFileSync } = require('fs')
const { homedir } = require('os')
const { join } = require('path')

const windows = process.platform === 'win32'
const app = join(process.env.WILDS_HOME || join(homedir(), '.wilds'), 'app')
const program = join(app, windows ? 'wilds.exe' : 'wilds')
const words = process.argv.slice(2)
const mine = require('./package.json').version

const run = (file, args, env) => {
  const { status, error } = spawnSync(file, args, { stdio: 'inherit', env: { ...process.env, ...env } })
  if (error) console.error(error.message)
  return status === null ? 1 : status
}
const older = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('-')[0].split('.').map(Number))
  const i = x.findIndex((n, k) => n !== y[k])
  return i >= 0 && x[i] < y[i]
}
const installed = () => {
  try { return existsSync(program) && JSON.parse(readFileSync(join(app, 'package.json'), 'utf8')).version } catch { return '' }
}

const had = installed()
if (!had && words[0] === 'uninstall') {
  console.log('Wilds is not installed.')
  process.exit(0)
}
if (words[0] !== 'uninstall' && (!had || older(had, mine))) {
  const env = { WILDS_VERSION: process.env.WILDS_VERSION || `v${mine}`, WILDS_NO_OPEN: '1' }
  const bad = windows
    ? run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(__dirname, 'install.ps1')], env)
    : run('sh', [join(__dirname, 'install.sh'), '--no-open'], env)
  if (bad) process.exit(bad)
}
process.exit(run(program, words))
