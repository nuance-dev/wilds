#!/usr/bin/env node
const [first, ...rest] = process.argv.slice(2)
if (first === 'hook') {
  const { hook } = await import('../src/hook.js')
  process.exitCode = await hook(rest[1] === 'wait').catch(() => 0)
} else {
  const { cli } = await import('../src/cli.js')
  process.exitCode = await cli(first, rest)
}
