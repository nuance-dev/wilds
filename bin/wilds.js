#!/usr/bin/env node
if (!process.versions.bun && parseInt(process.versions.node) < 22 && process.argv[2] !== 'hook') {
  console.error(`Wilds needs Node 22 or newer. This is Node ${process.versions.node}.`)
  process.exit(1)
}
const [first, ...rest] = process.argv.slice(2)
if (first === 'hook') {
  const { hook } = await import('../src/hook.js')
  process.exitCode = await hook(rest[1] === 'wait').catch(() => 0)
} else {
  const { cli } = await import('../src/cli.js')
  process.exitCode = await cli(first, rest)
}
