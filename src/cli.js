// The `wilds` command, for people and for the agents they run.
import { spawn } from 'node:child_process'
import { existsSync, openSync } from 'node:fs'
import { resolve } from 'node:path'
import { at, folder, packaged, readJson, remove, running, self, shown, version, writeJson } from './home.js'
import { openFile } from './run.js'

const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const say = (words) => console.log(words)
const fail = (words) => { console.error(words); return 1 }

async function call(path, body) {
  const wilds = running()
  if (!wilds) return null
  try {
    const reply = await fetch(`http://127.0.0.1:${wilds.port}${path}`, {
      method: body ? 'POST' : 'GET', headers: { 'x-wilds': wilds.key, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(120_000),
    })
    return reply.ok ? await reply.json() : null
  } catch { return null }
}

const show = (url) => openFile(url, () => say(`Open this in your browser: ${url}`))

// One Wilds at a time. If it is closed, start it on its own so the terminal is free again.
async function wake() {
  if (await call('/api/version')) return true
  remove(at('run.json'))
  const log = openSync(at(folder(at()) && 'wilds.log'), 'w', 0o600)
  const child = spawn(self[0], [...self.slice(1), 'serve'], { detached: true, stdio: ['ignore', log, log], windowsHide: true, cwd: at() })
  let ended = false
  child.on('exit', () => { ended = true })
  child.on('error', () => { ended = true })
  child.unref()
  // A busy computer can take a while. Only give up early if it really closed.
  for (let i = 0; i < 600 && !ended; i++) { await wait(100); if (await call('/api/version')) return true }
  return false
}

function flags(args) {
  const words = [], on = {}
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) { words.push(args[i]); continue }
    const [name, value] = args[i].slice(2).split(/=(.*)/s)
    on[name] = value ?? (args[i + 1] !== undefined && !args[i + 1].startsWith('--') && !['json', 'yes', 'all', 'done', 'no-open', 'keep', 'plan'].includes(name) ? args[++i] : true)
  }
  return { words, on }
}

const alive = (pid) => { try { return !!pid && process.kill(pid, 0) } catch { return false } }
const closed = () => fail('Wilds is closed.')
const session = () => process.env.CLAUDE_CODE_SESSION_ID || process.env.CLAUDE_SESSION_ID || process.env.CODEX_THREAD_ID || process.env.OPENCODE_SESSION_ID

async function find(name) {
  const world = await call('/api/world')
  if (!world) return {}
  const low = String(name ?? '').toLowerCase()
  const agent = world.agents.find((a) => a.id === name) ?? world.agents.find((a) => a.name.toLowerCase() === low)
  const project = world.projects.find((p) => p.id === name) ?? world.projects.find((p) => p.name.toLowerCase() === low)
  return { world, agent, project }
}

const help = `Wilds ${version}

  wilds                      open Wilds
  wilds connect [app]        connect claude, codex or opencode (all of them if you name none)
  wilds connect --plan       say what that would change, and change nothing
  wilds disconnect [app]     undo that
  wilds status               what is found and connected
  wilds tidy                 clearer names and roles, by your own AI (sends it project and task titles)
  wilds update               get the newest version
  wilds quit                 close it
  wilds uninstall            disconnect everything and remove Wilds (--keep keeps your notes)

For agents:
  wilds log "<words>"        a line about your work        (--as "<your job>" if you are new here, --done, --ask "<question>")
  wilds show <file> "<words>"  a picture, video or page of your work
  wilds agents [--json]      who is here
  wilds projects             the projects and their folders
  wilds say "<name>" "<words>"
  wilds hire --in "<project>" --role <role> "<the job>"
  wilds stop "<name>"`

export async function cli(command, args) {
  const { words, on } = flags(args)
  switch (command) {
    case undefined: case 'open': case '--no-open': {
      if (!await wake()) return fail(`Wilds did not start. See ${shown(at('wilds.log'))}`)
      const reply = await call('/api/ticket', {})
      if (on['no-open'] || command === '--no-open') say(reply.url)
      else show(reply.url)
      return 0
    }
    case 'serve': {
      if (await call('/api/version')) return fail('Wilds is already open.')
      const { main } = await import('./main.js')
      await main()
      return new Promise(() => {})
    }
    case 'connect': case 'disconnect': {
      const { connect, connectable, connections, disconnect, explain } = await import('./connect.js')
      const { askShell, findProgram } = await import('./run.js')
      if (command === 'connect' && (words[0] ? [words[0]] : connectable).some((id) => !findProgram(id))) await askShell()
      if (words[0] && !connectable.includes(words[0])) return fail(`Wilds can connect: ${connectable.join(', ')}`)
      const list = words[0] ? words : connectable.filter((id) => (command === 'connect' ? findProgram(id) : connections()[id]))
      if (!list.length) return fail(command === 'connect' ? 'No agent app found yet. Wilds works with Claude Code, Codex and OpenCode.' : 'Nothing is connected.')
      if (on.plan) {
        for (const id of list) say(`${id}: ${connections()[id] ? 'already connected' : explain(id)}`)
        say(`\nWilds can then message, start and stop agents in these apps.\nNothing has changed yet. Undo it any time: ${shown(at('bin', process.platform === 'win32' ? 'wilds.cmd' : 'wilds'))} disconnect`)
        return 0
      }
      let bad = 0
      for (const id of list) {
        if (command === 'connect') say(`${id}: ${explain(id)}`)
        const result = await (command === 'connect' ? connect : disconnect)(id)
        say(result.ok ? `${id}: ${command === 'connect' ? id === 'codex' ? 'connected' : 'connected. Agents that are already open join when you restart them.' : 'disconnected'}` : `${id}: ${result.say}`)
        if (!result.ok) bad = 1
      }
      // Whoever connects here doesn't need the first page that offers the same.
      if (command === 'connect' && !bad) writeJson(at('settings.json'), { tidy: false, ...readJson(at('settings.json'), {}), met: true })
      await call('/api/again', {})
      return bad
    }
    case 'status': {
      const { connectable, connections } = await import('./connect.js')
      const { findProgram } = await import('./run.js')
      for (const id of connectable) say(`${id}: ${!findProgram(id) ? 'not on this computer' : connections()[id] ? 'connected' : 'found, not connected'}`)
      const world = await call('/api/world')
      say(world ? `Open. ${world.agents.filter((a) => a.role !== 'chief').length} agents in ${world.projects.length} projects.` : 'Closed.')
      return 0
    }
    case 'tidy': {
      if (!await wake()) return fail('Wilds did not start.')
      const result = await call('/api/sort', {})
      say(result?.say ?? 'It could not tidy this time')
      return result?.ok ? 0 : 1
    }
    case 'update': {
      const where = 'https://raw.githubusercontent.com/nuance-dev/wilds/main/install'
      if (!packaged) return fail('This copy came from git. Update it with: git pull')
      const [program, words] = process.platform === 'win32'
        ? ['powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `irm ${where}.ps1 | iex`]]
        : ['sh', ['-c', `set -e; script="$(curl -fsSL ${where}.sh)"; sh -c "$script"`]]
      // This program is about to be replaced, so the installer goes on without it.
      spawn(program, words, { stdio: 'inherit', cwd: process.platform === 'win32' ? process.env.TEMP : '/' })
      return new Promise((done) => setTimeout(() => done(0), 500))
    }
    case 'quit': { await call('/api/quit', {}); say('Closed.'); return 0 }
    case 'uninstall': {
      const code = await cli('disconnect', [])
      if (code && Object.keys(readJson(at('connections.json'), {})).length) return fail('Something could not be disconnected, so Wilds stays for now.')
      // It writes down names once more while it closes, so its files go after it has.
      const pid = running()?.pid
      await call('/api/quit', {})
      for (let i = 0; i < 50 && alive(pid); i++) await wait(100)
      const { removeIcons } = await import('./icons.js')
      removeIcons()
      for (const name of on.keep ? ['app', 'bin', 'files', 'seen', 'plugins', 'run.json', 'wilds.log'] : ['']) {
        if (process.platform === 'win32' && (name === '' || name === 'app')) {
          // Windows can't delete a program while it runs, so this happens a moment later.
          spawn('cmd.exe', ['/d', '/s', '/c', `ping -n 3 127.0.0.1 >nul & rmdir /s /q "${at(name)}"`], { detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true, cwd: process.env.TEMP }).unref()
        } else remove(at(name))
      }
      say('Wilds is gone.')
      return 0
    }
    case 'icons': { const { addIcons } = await import('./icons.js'); const place = addIcons(); say(place ? `Its icon is here: ${shown(place)}` : 'The icon could not be made.'); return place ? 0 : 1 }

    case 'log': case 'show': {
      const image = command === 'show' ? resolve(words[0] ?? '') : undefined
      if (command === 'show' && (!words[0] || !existsSync(image))) return fail('That file is not there.')
      const reply = await call('/api/report', {
        session: session(), cwd: process.cwd(), as: typeof on.as === 'string' ? on.as : undefined, image,
        say: words.slice(image ? 1 : 0).join(' '), done: !!on.done, ask: typeof on.ask === 'string' ? on.ask : undefined,
      })
      // A sandbox may block the way to Wilds. It still sees this command in the app's own record.
      if (!reply && running() && session()) { say('Seen.'); return 0 }
      if (!reply) return closed()
      if (!reply.ok) return fail(reply.say)
      say(reply.words ?? 'Seen.')
      return 0
    }
    case 'agents': {
      const { world } = await find()
      if (!world) return closed()
      if (on.json) { say(JSON.stringify(world)); return 0 }
      const order = ['ask', 'quiet', 'claims', 'work', 'proven', 'rest']
      const place = new Map(world.projects.map((p) => [p.id, p.name]))
      for (const a of [...world.agents].sort((x, y) => order.indexOf(x.state) - order.indexOf(y.state))) {
        if (a.role !== 'chief') say([a.name, a.state, a.role, place.get(a.project) ?? '', a.app, a.ask ? `asks: ${a.ask.q}` : a.task, a.log.at(-1)?.say ?? ''].join(' | '))
      }
      return 0
    }
    case 'projects': {
      const { world } = await find()
      if (!world) return closed()
      const folders = await call('/api/folders')
      for (const p of world.projects) say([p.name, `${p.size} agents`, folders?.[p.id] ?? ''].join(' | '))
      return 0
    }
    case 'say': case 'stop': {
      const { world, agent } = await find(words[0])
      if (!world) return closed()
      if (!agent) return fail(`Nobody here is called ${words[0] ?? 'that'}.`)
      const result = await call('/api/act', { agent: agent.id, do: command, text: words.slice(1).join(' ') })
      return result?.ok ? (say(result.say), 0) : fail(result?.say ?? 'That did not work.')
    }
    case 'hire': {
      const { world, project } = await find(on.in)
      if (!world) return closed()
      if (!project && !(typeof on.in === 'string' && existsSync(on.in))) return fail('Which project? Use --in with a name from `wilds projects`, or a folder.')
      const result = await call('/api/hire', { ...(project ? { project: project.id } : { cwd: resolve(on.in) }), role: on.role, app: on.app, text: words.join(' ') })
      return result?.ok ? (say(result.say), 0) : fail(result?.say ?? 'That did not work.')
    }
    case '--version': case '-v': case 'version': say(version); return 0
    case 'help': case '--help': case '-h': say(help); return 0
    default: return fail(`${help}\n\nThere is no "${command}".`)
  }
}
