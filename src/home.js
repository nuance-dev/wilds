// Where Wilds keeps its own files, and small helpers to read and write them.
import { chmodSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const user = homedir()
export const home = process.env.WILDS_HOME || join(user, '.wilds')
export const at = (...parts) => join(home, ...parts)
// A path the way a person sees it, without the name of their account.
export const shown = (path) => (path.startsWith(user + sep) ? `~${path.slice(user.length)}` : path)

// In the packaged app the code is one program with its folders beside it.
export const packaged = !/^(node|bun)(\.exe)?$/i.test(basename(process.execPath))
export const root = packaged
  ? dirname(process.execPath)
  : dirname(dirname(fileURLToPath(import.meta.url)))
export const version = (() => {
  try { return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version } catch { return '0.0.0' }
})()

// How another program starts Wilds: a path plus arguments.
export const self = packaged ? [process.execPath] : [process.execPath, join(root, 'bin', 'wilds.js')]

export function folder(path, mode = 0o700) {
  mkdirSync(path, { recursive: true, mode })
  return path
}

export function readJson(path, fallback = null) {
  try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return fallback }
}

// Writes to a new file first, so a crash never leaves half a file.
export function writeFile(path, text, mode = 0o600) {
  folder(dirname(path))
  const next = `${path}.${process.pid}.new`
  writeFileSync(next, text, { mode })
  if (process.platform !== 'win32') chmodSync(next, mode)
  renameSync(next, path)
}
// The beginning of a file, without reading the rest.
export function readStart(path, most) {
  const file = openSync(path, 'r')
  try { const bytes = Buffer.alloc(most); return bytes.toString('utf8', 0, readSync(file, bytes, 0, most, 0)) } finally { closeSync(file) }
}

// Goes back through a file from a place in it, line by line, until one line has an answer.
export function backwards(path, from, answer, most = 24_000_000) {
  const handle = openSync(path, 'r'), piece = 1_000_000
  try {
    let rest = Buffer.alloc(0)
    for (let end = from; end > 0 && from - end < most; end -= piece) {
      const start = Math.max(0, end - piece), bytes = Buffer.alloc(end - start)
      readSync(handle, bytes, 0, bytes.length, start)
      const whole = Buffer.concat([bytes, rest]), first = start ? whole.indexOf(10) + 1 : 0
      if (start && !first) { rest = whole; continue }
      rest = whole.subarray(0, first)
      const lines = whole.subarray(first).toString('utf8').split('\n')
      for (let i = lines.length - 1; i >= 0; i--) { const found = answer(lines[i]); if (found !== undefined) return found }
    }
  } finally { closeSync(handle) }
  return null
}

// The folder a conversation was started in, from its first lines.
export function folderIn(path) {
  for (const most of [8_000, 200_000]) {
    const found = readStart(path, most).match(/"cwd":\s*("(?:[^"\\]|\\.)*")/)
    if (found) return JSON.parse(found[1])
  }
  return null
}
export const writeJson = (path, value, mode) => writeFile(path, JSON.stringify(value, null, 2) + '\n', mode)

export const remove = (path) => rmSync(path, { recursive: true, force: true })
export { existsSync as exists }

// What a running Wilds leaves for its helpers: its address and their key.
export const running = () => readJson(at('run.json'))
