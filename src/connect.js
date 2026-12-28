// Connecting an app, and undoing it. Each step only adds files or uses the app's own
// commands, and everything added is written down so it can be taken away again.
import { cpSync, existsSync, mkdirSync, readdirSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { configDir } from './apps/opencode.js'
import { at, folder, readJson, remove, root, self, user, version, writeJson } from './home.js'
import { findProgram, run } from './run.js'
import { short } from './text.js'

const file = () => at('connections.json')
export const connections = () => readJson(file(), {})
const save = (value) => writeJson(file(), value)

// Skills that go to every agent. `chief` is only for the coordinator.
const skills = ['show-your-work', 'hand-over']
const shared = () => join(user, '.agents', 'skills')

export function writePlugin() {
  const dir = at('plugins', 'claude')
  remove(dir)
  cpSync(join(root, 'plugin', 'claude'), dir, { recursive: true })
  for (const name of skills) cpSync(join(root, 'skills', name), join(dir, 'skills', name), { recursive: true })
  const call = (...more) => ({ type: 'command', command: self[0], args: [...self.slice(1), 'hook', 'claude', ...more] })
  const soon = (event) => [event, [{ hooks: [{ ...call(), timeout: 10 }] }]]
  writeJson(join(dir, 'hooks', 'hooks.json'), {
    hooks: {
      ...Object.fromEntries(['SessionStart', 'UserPromptSubmit', 'PostToolBatch', 'SubagentStop', 'SessionEnd'].map(soon)),
      PermissionRequest: [{ hooks: [{ ...call(), timeout: 86_400 }] }],
      Stop: [{ hooks: [{ ...call(), timeout: 10 }, { ...call('wait'), asyncRewake: true, timeout: 86_400 }] }],
    },
  }, 0o644)
  writeJson(join(dir, '.claude-plugin', 'plugin.json'), { name: 'wilds', version, description: 'Lets Wilds, on this computer, show and talk to your Claude Code agents.', author: { name: 'Wilds' } }, 0o644)
  writeJson(at('plugins', '.claude-plugin', 'marketplace.json'), { name: 'wilds', owner: { name: 'Wilds' }, plugins: [{ name: 'wilds', source: './claude', description: 'Wilds on this computer' }] }, 0o644)
  return at('plugins')
}

// One copy of the skills for the apps that share ~/.agents/skills.
function addShared(app, all) {
  const added = []
  for (const name of skills) {
    const to = join(shared(), `wilds-${name}`)
    cpSync(join(root, 'skills', name), to, { recursive: true })
    added.push(to)
  }
  all.skills = { paths: added, apps: [...new Set([...(all.skills?.apps ?? []), app])] }
}
function removeShared(app, all) {
  if (!all.skills) return
  all.skills.apps = all.skills.apps.filter((one) => one !== app)
  if (all.skills.apps.length) return
  all.skills.paths.forEach(remove)
  delete all.skills
  for (const dir of [shared(), join(user, '.agents')]) try { if (!readdirSync(dir).length) rmdirSync(dir) } catch {}
}

const apps = {
  claude: {
    says: 'Adds a small plugin through Claude Code\'s own plugin command. It tells Wilds what your agents do, and carries your messages and answers to them.',
    async on() {
      const program = findProgram('claude')
      if (!program) throw new Error('Claude Code is not installed')
      const dir = writePlugin()
      await run(program, ['plugin', 'marketplace', 'remove', 'wilds'], { timeout: 60_000 })
      const added = await run(program, ['plugin', 'marketplace', 'add', dir], { timeout: 60_000 })
      if (!added.ok) throw new Error(added.err || added.out)
      const put = await run(program, ['plugin', 'install', 'wilds@wilds'], { timeout: 60_000 })
      if (!put.ok) throw new Error(put.err || put.out)
      return { added: ['plugin wilds@wilds'] }
    },
    async off() {
      const program = findProgram('claude')
      if (program) {
        const gone = await run(program, ['plugin', 'uninstall', 'wilds@wilds'], { timeout: 60_000 })
        await run(program, ['plugin', 'marketplace', 'remove', 'wilds'], { timeout: 60_000 })
        const left = readJson(join(process.env.CLAUDE_CONFIG_DIR || join(user, '.claude'), 'settings.json'), {})
        if (!gone.ok && left.enabledPlugins?.['wilds@wilds'] !== undefined) throw new Error(gone.err || gone.out)
      }
      remove(at('plugins'))
    },
  },
  codex: {
    says: 'Adds two skills to ~/.agents/skills. Wilds then reads and talks to your agents through Codex\'s own local server.',
    async on(all) {
      if (!findProgram('codex')) throw new Error('Codex is not installed')
      addShared('codex', all)
      return { added: ['skills in ~/.agents/skills'] }
    },
    async off(all) { removeShared('codex', all) },
  },
  opencode: {
    says: 'Adds one file to OpenCode\'s plugin folder, and two skills to ~/.agents/skills. The file tells Wilds what your agents do, and carries your messages and answers to them.',
    async on(all) {
      const dir = join(configDir(), 'plugin')
      const path = join(dir, 'wilds.js')
      const made = [configDir(), dir].filter((one) => !existsSync(one))
      mkdirSync(dir, { recursive: true })
      cpSync(join(root, 'plugin', 'opencode', 'wilds.js'), path)
      addShared('opencode', all)
      return { added: [path], made }
    },
    async off(all, was) {
      for (const path of was?.added ?? []) remove(path)
      for (const dir of [...(was?.made ?? [])].reverse()) try { if (!readdirSync(dir).length) rmdirSync(dir) } catch {}
      removeShared('opencode', all)
    },
  },
}

export const explain = (id) => apps[id]?.says

export async function connect(id) {
  const all = connections()
  folder(at())
  try {
    all[id] = { on: true, version, at: new Date().toISOString(), ...(await apps[id].on(all)) }
    save(all)
    return { ok: true }
  } catch (error) { return { ok: false, say: short(error.message, 160) } }
}

export async function disconnect(id) {
  const all = connections()
  try {
    await apps[id].off(all, all[id])
    delete all[id]
    save(all)
    return { ok: true }
  } catch (error) { return { ok: false, say: short(error.message, 160) } }
}

// A new version of Wilds may bring new hooks or skills.
export async function freshen() {
  for (const [id, connection] of Object.entries(connections())) {
    if (apps[id] && connection.on && connection.version !== version) await connect(id)
  }
}
export const connectable = Object.keys(apps)
