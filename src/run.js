// Finding and starting other programs, on any system.
import { spawn } from 'node:child_process'
import { accessSync, constants, existsSync, readFileSync, realpathSync } from 'node:fs'
import { delimiter, join, resolve, win32 } from 'node:path'
import { user } from './home.js'

const windows = process.platform === 'win32'
const usual = windows
  ? [join(process.env.APPDATA ?? user, 'npm'), join(user, '.local', 'bin'), join(user, '.bun', 'bin'), join(process.env.LOCALAPPDATA ?? user, 'Programs')]
  : [join(user, '.local', 'bin'), join(user, '.claude', 'local'), join(user, '.opencode', 'bin'), join(user, '.bun', 'bin'), join(user, '.npm-global', 'bin'), join(user, '.volta', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin']

// Started from an icon, an app gets a short PATH. The person's own shell knows the full one,
// but some take seconds to answer, so nothing waits for it unless it has to.
let shellPath = '', asking
export function askShell() {
  return (asking ??= windows || !process.env.SHELL ? Promise.resolve() : new Promise((done) => {
    let out = ''
    const child = spawn(process.env.SHELL, ['-lic', 'printf "<<%s>>" "$PATH"'], { stdio: ['ignore', 'pipe', 'ignore'] })
    const timer = setTimeout(() => child.kill('SIGKILL'), 20_000)
    const end = () => { clearTimeout(timer); shellPath = out.match(/<<([^>]*)>>/)?.[1] ?? ''; done() }
    child.stdout.on('data', (part) => { out += part })
    child.on('error', end)
    child.on('close', end)
  }))
}

function lookIn(dirs, name) {
  const names = windows ? [`${name}.exe`, `${name}.cmd`] : [name]
  for (const dir of dirs) for (const file of names) {
    const path = join(dir, file)
    try { accessSync(path, windows ? constants.F_OK : constants.X_OK); return path } catch {}
  }
  return null
}

const found = new Map()
export function findProgram(name) {
  if (found.get(name) && existsSync(found.get(name))) return found.get(name)
  const path = lookIn((process.env.PATH ?? '').split(delimiter).filter(Boolean), name)
    ?? lookIn(usual, name) ?? lookIn(shellPath.split(delimiter).filter(Boolean), name)
  if (path) found.set(name, path)
  return path
}

export function env(extra) {
  const path = [process.env.PATH, ...usual, shellPath].filter(Boolean).join(delimiter)
  const own = { ...process.env, PATH: path, ...extra }
  // If Wilds was itself started by an agent, the agents it starts are not that agent's helpers.
  for (const key of ['CLAUDECODE', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_CODE_ENTRYPOINT']) delete own[key]
  return own
}

// On Windows, npm puts a small .cmd file in front of a program. It would read special characters
// in the words we pass, so start the program behind it instead.
export function behind(program, read = (path) => readFileSync(path, 'utf8')) {
  let target
  try { target = read(program).match(/"%(?:~dp0|dp0%)\\?([^"%]+)"\s+%\*/)?.[1] } catch {}
  if (!target) return null
  const path = win32.join(win32.dirname(program), target)
  if (/\.exe$/i.test(path)) return [path]
  return /\.[cm]?js$/i.test(path) || !win32.extname(path) ? [findProgram('node') ?? 'node', path] : null
}

// Any other .cmd file needs the shell. It reads the words twice, so they are quoted twice.
const special = /([()\][%!^"`<>&|;, *?])/g
export const quote = (word) => `"${String(word).replace(/[\r\n]+/g, ' ').replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`.replace(special, '^$1').replace(special, '^$1')
export function start(program, args, options = {}) {
  if (windows && /\.(cmd|bat)$/i.test(program)) {
    const real = behind(program)
    if (real) return spawn(real[0], [...real.slice(1), ...args], { windowsHide: true, ...options, env: env(options.env) })
    return spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', `"${[program.replace(special, '^$1'), ...args.map(quote)].join(' ')}"`], { windowsHide: true, windowsVerbatimArguments: true, ...options, env: env(options.env) })
  }
  return spawn(program, args, { windowsHide: true, ...options, env: env(options.env) })
}

export function run(program, args, { input, timeout = 20_000, ...options } = {}) {
  return new Promise((done) => {
    let out = '', err = '', timer
    const child = start(program, args, { stdio: ['pipe', 'pipe', 'pipe'], ...options })
    const end = (code) => { clearTimeout(timer); done({ ok: code === 0, code, out, err }) }
    timer = setTimeout(() => child.kill(), timeout)
    child.stdout.on('data', (part) => { if (out.length < 8_000_000) out += part })
    child.stderr.on('data', (part) => { if (err.length < 200_000) err += part })
    child.on('error', (error) => { err += error.message; end(-1) })
    child.on('close', end)
    child.stdin.on('error', () => {})
    child.stdin.end(input ?? '')
  })
}

// Opens a file, folder or address the way a double click would.
export function openFile(path, failed = () => {}) {
  const [program, args] = process.platform === 'darwin' ? ['open', [path]]
    : windows ? ['rundll32', ['url.dll,FileProtocolHandler', path]] : ['xdg-open', [path]]
  try {
    const child = spawn(program, args, { stdio: 'ignore', detached: true, windowsHide: true })
    child.on('error', failed)
    child.unref()
    return { ok: true, when: 'now', say: 'Opening' }
  } catch { return { ok: false, when: 'now', say: 'It would not open' } }
}

// Opens an app through its own kind of link. Without the app, the folder opens instead.
export async function openLink(link, folder) {
  const scheme = link?.split(':')[0]
  const there = !link ? false
    : windows ? (await run('reg', ['query', `HKCR\\${scheme}`, '/ve'])).ok
    : process.platform === 'darwin' ? null
    : !!(await run('xdg-mime', ['query', 'default', `x-scheme-handler/${scheme}`])).out.trim()
  if (there === null ? (await run('open', [link])).ok : there && openFile(link).ok) return { ok: true, when: 'now', say: 'Opening' }
  if (!folder || !existsSync(folder)) return { ok: false, when: 'now', say: 'Nothing to open' }
  return { ...openFile(folder), say: 'Opening its folder' }
}

// Waits until a program has really closed, for ten seconds at most.
export async function gone(pid) {
  for (let i = 0; i < 100; i++) {
    try { process.kill(pid, 0) } catch { return }
    await new Promise((done) => setTimeout(done, 100))
  }
}

// Two spellings of one folder: short names, links, and on Windows any mix of letters and slashes.
export function sameFolder(a, b) {
  const plain = (path) => { try { path = realpathSync.native(path) } catch { path = resolve(path) } return windows ? path.replaceAll('/', '\\').toLowerCase() : path }
  return !!a && !!b && (a === b || plain(a) === plain(b))
}
