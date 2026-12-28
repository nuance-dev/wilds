// Installs nothing and needs no account: drives a real Wilds with the real Claude Code, Codex
// and OpenCode on this computer, inside a throwaway home folder, against a stand-in AI.
//
//   node test/real/run.mjs                      the code in this folder
//   WILDS=<path to wilds> node test/real/run.mjs    an installed Wilds
//   … claude codex                              only these apps
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { standIn } from './ai.mjs'

const windows = process.platform === 'win32'
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ['claude', 'codex', 'opencode']
const ai = await standIn()
// Codex keeps a socket here, and a Mac allows only short paths for those.
const home = realpathSync(mkdtempSync(join(windows ? tmpdir() : '/tmp', 'wt-')))
const place = join(home, 'garden')
const wilds = process.env.WILDS ? [process.env.WILDS] : [process.execPath, fileURLToPath(new URL('../../bin/wilds.js', import.meta.url))]
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
let failed = 0
const passed = []
const check = (name, good, more) => { console.log(`${good ? 'ok  ' : 'FAIL'}  ${name}${good || more === undefined ? '' : `  ${JSON.stringify(more).slice(0, 700)}`}`); if (!good) failed++; else passed.push(name); return good }

for (const dir of [place, join(home, '.codex'), join(home, '.config', 'opencode'), join(home, '.claude'), join(home, 'AppData', 'Roaming'), join(home, 'AppData', 'Local')]) mkdirSync(dir, { recursive: true })
const key = `sk-ant-${'0'.repeat(40)}`
writeFileSync(join(home, '.claude.json'), JSON.stringify({ hasCompletedOnboarding: true, customApiKeyResponses: { approved: [key.slice(-20)] }, projects: { [place.replaceAll('\\', '/')]: { hasTrustDialogAccepted: true } } }))
writeFileSync(join(home, '.claude', 'settings.json'), '{"permissions":{"defaultMode":"default"}}')
writeFileSync(join(home, '.codex', 'config.toml'), `model = "stand-in"\nmodel_provider = "standin"\napproval_policy = "on-request"\n[model_providers.standin]\nname = "standin"\nbase_url = "http://127.0.0.1:${ai.port}/v1"\nenv_key = "STANDIN_KEY"\nwire_api = "responses"\n[projects.'${place}']\ntrust_level = "trusted"\n`)
writeFileSync(join(home, '.config', 'opencode', 'opencode.json'), JSON.stringify({ $schema: 'https://opencode.ai/config.json', model: 'standin/m', provider: { standin: { npm: '@ai-sdk/openai-compatible', name: 'standin', options: { baseURL: `http://127.0.0.1:${ai.port}/v1`, apiKey: 'none' }, models: { m: { name: 'm', tool_call: true } } } }, permission: { bash: 'ask' } }))
const before = Object.fromEntries(['.codex/config.toml', '.config/opencode/opencode.json'].map((path) => [path, readFileSync(join(home, path), 'utf8')]))

const env = { STANDIN_KEY: 'none', ANTHROPIC_API_KEY: key, ANTHROPIC_BASE_URL: `http://127.0.0.1:${ai.port}`, DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1', HOME: home, USERPROFILE: home, CODEX_HOME: join(home, '.codex'), APPDATA: join(home, 'AppData', 'Roaming'), LOCALAPPDATA: join(home, 'AppData', 'Local'), XDG_CONFIG_HOME: join(home, '.config'), WILDS_DEBUG: '1' }
for (const name of ['PATH', 'Path', 'LANG', 'SHELL', 'TMPDIR', 'TEMP', 'TMP', 'SystemRoot', 'ComSpec', 'PATHEXT', 'SystemDrive', 'ProgramFiles', 'ProgramData', 'windir', 'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE', 'HTTPS_PROXY', 'https_proxy', 'NODE_EXTRA_CA_CERTS', 'CLAUDE_CODE_GIT_BASH_PATH']) if (process.env[name]) env[name] = process.env[name]
env.NO_PROXY = '127.0.0.1,localhost'
env.PATH = [env.PATH ?? env.Path, join(homedir(), '.local', 'bin')].join(delimiter)
if (windows) delete env.Path

// OpenCode fetches its own parts the first time it ever runs. Whoever uses it already has them.
async function warmUp() {
  const child = spawn('opencode', ['serve', '--port', '45870'], { cwd: place, env, stdio: 'ignore', shell: windows })
  child.on('error', () => {})
  const parts = join(home, '.config', 'opencode', 'package-lock.json')
  for (const end = Date.now() + 240_000; Date.now() < end && !existsSync(parts); await wait(1000)) await fetch(`http://127.0.0.1:45870/session?directory=${encodeURIComponent(place)}`, { signal: AbortSignal.timeout(20_000) }).catch(() => {})
  await wait(1500)
  if (windows) spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
  else child.kill()
}

const run = (...words) => new Promise((done) => {
  const batch = windows && /\.cmd$/i.test(wilds[0])
  const child = spawn(wilds[0], [...wilds.slice(1), ...words], { cwd: place, env, stdio: ['ignore', 'pipe', 'pipe'], shell: batch })
  let out = ''
  const timer = setTimeout(() => { out += ' [took too long]'; child.kill() }, 150_000)
  child.stdout.on('data', (part) => { out += part })
  child.stderr.on('data', (part) => { out += part })
  child.on('exit', (code) => { clearTimeout(timer); setTimeout(() => done({ code, out: out.trim() }), 50) })
})

try {
  if (wanted.includes('opencode')) { const start = Date.now(); await warmUp(); console.log(`OpenCode was ready after ${Math.round((Date.now() - start) / 1000)} s`) }
  const connected = await run('connect', ...wanted)
  for (const app of wanted) check(`${app} connects`, new RegExp(`^${app}: connected`, 'm').test(connected.out), connected.out)
  const opened = (await run('--no-open')).out
  if (!check('Wilds opens', /^http:\/\/localhost:\d+\/open/.test(opened), opened)) throw new Error('closed')
  const origin = new URL(opened).origin
  const cookie = (await fetch(opened, { redirect: 'manual' })).headers.get('set-cookie').split(';')[0]
  const get = (path) => fetch(origin + path, { headers: { cookie } }).then((r) => r.json())
  const post = (path, body) => fetch(origin + path, { method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json())
  const agent = async (id) => (await get('/api/world')).agents.find((one) => one.id === id)
  const until = async (id, test, ms = 40_000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(200)) { const one = await agent(id); if (one && test(one)) return one } return null }
  const heard = (word) => (one) => one.log.some((line) => line.say === `Heard ${word}.`)

  const tools = {
    claude: (file) => `DO Bash ${JSON.stringify({ command: `echo hi > ${file}`, description: 'Say hi' })}`,
    codex: (file) => `DO exec_command ${JSON.stringify({ cmd: `echo hi > ${file}`, sandbox_permissions: 'require_escalated', justification: 'Try it' })}`,
    opencode: (file) => `DO bash ${JSON.stringify({ command: `echo hi > ${file}`, description: 'Say hi' })}`,
  }
  await Promise.all(wanted.map(async (app) => {
    const hired = await post('/api/hire', { cwd: place, app, role: 'maker', text: 'SAY hello' })
    // Without an open project there is no island yet, so the folder comes from the command.
    const born = hired.ok ? hired : await (async () => { await run('hire', '--in', place, '--app', app, 'SAY hello'); await wait(500); const one = (await get('/api/world')).agents.find((a) => a.app === app); return { ok: !!one, id: one?.id, say: hired.say } })()
    if (!check(`${app}: hire`, born.ok && born.id, born)) return
    const { id } = born
    if (!check(`${app}: it works and shows its words`, await until(id, heard('hello'), 90_000), await agent(id))) return
    await post('/api/act', { agent: id, do: 'say', text: 'SAY again' })
    check(`${app}: hears you`, await until(id, heard('again')), (await agent(id))?.log)
    for (const [verb, there] of [['allow', true], ['deny', false]]) {
      const file = `${app}-${verb}.txt`
      await until(id, (one) => one.state !== 'work', 15_000)
      const said = await post('/api/act', { agent: id, do: 'say', text: tools[app](file) })
      const asking = await until(id, (one) => one.ask)
      if (!check(`${app}: asks before it runs something`, asking?.ask.kind === 'allow', [said, await agent(id)])) continue
      await post('/api/act', { agent: id, do: verb, ask: asking.ask.id })
      await until(id, (one) => !one.ask && one.state !== 'work', 20_000)
      for (let i = 0; i < 20 && there && !existsSync(join(place, file)); i++) await wait(200)
      check(`${app}: ${verb}`, existsSync(join(place, file)) === there)
    }
    check(`${app}: praise`, (await post('/api/act', { agent: id, do: 'praise' })).ok)
    const next = await post('/api/act', { agent: id, do: 'replace' })
    check(`${app}: replace`, next.ok && next.id && !!(await until(next.id, () => true, 20_000)), next)
    await wait(600)
    check(`${app}: the old one left`, !(await agent(id)))
    if (next.id) { await post('/api/act', { agent: next.id, do: 'fire' }); await wait(600); check(`${app}: fire`, !(await agent(next.id))) }
  }))

  const told = await run('log', 'The gate is open', '--as', 'gate painter')
  check('any other agent can report', (await get('/api/world')).agents.some((one) => one.app === 'other' && one.log.some((line) => line.say === 'The gate is open')), told.out)
  if (wanted.includes('claude')) {
    const chief = await post('/api/tell', { text: 'SAY chief' })
    check('the Chief answers', chief.ok && await until('chief', heard('chief')), chief)
    await until('chief', (one) => one.state !== 'work')
    await post('/api/tell', { text: 'SAY chieftwo' })
    check('the Chief remembers you', await until('chief', (one) => heard('chief')(one) && heard('chieftwo')(one)), await agent('chief'))
    const tidy = await post('/api/sort', {})
    check('tidying uses the person\'s own AI', tidy.ok && (await get('/api/world')).projects.some((p) => p.name === 'Tidy Place'), tidy)
  }
} catch (error) { check('no surprises', false, error.stack) } finally {
  const log = join(home, '.wilds', 'wilds.log')
  if (failed && existsSync(log)) console.log(`\nwilds.log\n${readFileSync(log, 'utf8').slice(-4000)}`)
  const undone = await run('disconnect')
  check('disconnects', undone.code === 0, undone.out)
  check('leaves other settings alone', Object.entries(before).every(([path, text]) => readFileSync(join(home, path), 'utf8').startsWith(text)))
  check('takes its own files back', !existsSync(join(home, '.agents')) && !existsSync(join(home, '.config', 'opencode', 'plugin', 'wilds.js')) && !/wilds@wilds"\s*:/.test(readFileSync(join(home, '.claude', 'settings.json'), 'utf8')))
  await run('quit')
  if (wanted.includes('codex')) await new Promise((done) => spawn('codex', ['app-server', 'daemon', 'stop'], { env, stdio: 'ignore', shell: windows }).on('close', done).on('error', done))
  ai.close()
}
console.log(`\n${passed.length} passed, ${failed} failed on ${process.platform} ${process.arch}`)
if (!failed) try { rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }) } catch {}
process.exit(failed ? 1 : 0)
