// OpenCode. A small plugin (plugin/opencode) inside each open OpenCode sends its news here
// and carries out what the person decides.
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { user } from '../home.js'
import { withFiles } from '../mail.js'
import { findProgram, start, sameFolder } from '../run.js'
import { fileName, hash, isImage, short } from '../text.js'

const can = ['say', 'allow', 'stop', 'fire', 'replace', 'praise', 'scold']
export const configDir = () => join(process.env.XDG_CONFIG_HOME || join(user, '.config'), 'opencode')

export class OpenCode {
  id = 'opencode'
  name = 'OpenCode'

  constructor({ world, work, connected }) {
    Object.assign(this, { world, work, connected })
    this.windows = new Map()   // open OpenCode windows
    this.home = new Map()      // session to window
    this.orders = new Map()
    this.asks = new Map()
    this.roles = new Map()
    this.asked = new Map()     // when the person said something
    this.done = new Set()
    this.words = new Map()
    this.opened = []           // the ones we started ourselves
  }

  found() { return !!findProgram('opencode') || existsSync(join(user, '.local', 'share', 'opencode')) }
  start() { this.timer = setInterval(() => this.census(), 5000) }
  stop() {
    clearInterval(this.timer)
    for (const window of this.windows.values()) window.wake?.()
    // Close the ones we opened, unless someone is still working there.
    const busy = [...this.world.raw.values()].filter((raw) => raw.app === 'opencode' && raw.phase === 'work').map((raw) => raw.cwd)
    for (const { child, cwd } of this.opened) if (!busy.includes(cwd)) child.kill()
  }
  refresh() {}

  census() {
    for (const [me, window] of this.windows) {
      if (Date.now() - window.seen < 40_000) continue
      this.windows.delete(me)
      for (const [session, at] of this.home) {
        if (at !== me) continue
        this.home.delete(session)
        const raw = this.world.get(`opencode:${session}`)
        if (raw) this.world.put(raw.id, { ask: null, can: [], phase: raw.phase === 'work' ? 'lost' : raw.phase })
      }
    }
  }

  // ---- called by the plugin

  async take({ me, directory, first }, closed) {
    const known = this.windows.get(me)
    const window = known ?? { me, directory, queue: [] }
    this.windows.set(me, window)
    window.seen = Date.now()
    if (!window.queue.length && !first) {
      await new Promise((go) => { window.wake = go; const timer = setTimeout(go, 25_000); closed(() => { clearTimeout(timer); go() }) })
      window.wake = null
      window.seen = Date.now()
    }
    return { orders: window.queue.splice(0), hello: !known && !first }
  }

  finish({ id, result }) { this.orders.get(id)?.(result); this.orders.delete(id) }

  order(me, order) {
    const window = this.windows.get(me)
    if (!window) return Promise.resolve({ error: 'Open it in OpenCode first' })
    const id = `o${hash(Math.random() + order.do).slice(0, 12)}`
    return new Promise((done) => {
      const timer = setTimeout(() => { this.orders.delete(id); done({ error: 'OpenCode did not answer' }) }, 30_000)
      this.orders.set(id, (result) => { clearTimeout(timer); done(result) })
      window.queue.push({ id, ...order })
      window.wake?.()
    })
  }

  events({ me, directory, events }) {
    const window = this.windows.get(me)
    if (window) window.seen = Date.now()
    for (const event of events) { try { this.event(me, directory, event) } catch {} }
  }

  event(me, directory, { type, properties: p = {} }) {
    const session = p.sessionID ?? p.info?.sessionID ?? p.part?.sessionID ?? p.info?.id
    if (!session) return
    const id = `opencode:${session}`
    this.home.set(session, me)
    if (type === 'session.deleted') return this.world.drop(id)
    if (type.startsWith('session.') && p.info) {
      const titled = p.info.title && !/^New session/.test(p.info.title)
      const known = this.world.get(id)
      this.world.put(id, {
        app: 'opencode', cwd: p.info.directory ?? directory, boss: p.info.parentID ? `opencode:${p.info.parentID}` : null, can, kind: p.info.agent && p.info.agent !== 'build' ? p.info.agent : '',
        started: p.info.time.created, moved: Math.max(known?.moved ?? 0, p.info.time.updated), phase: known?.phase ?? 'done', ...(p.info.model?.id && { model: p.info.model.id }),
        ...(titled && { task: short(p.info.title, 56), taskFromPrompt: false }),
      })
      if (!known && p.info.parentID) { const boss = this.world.get(`opencode:${p.info.parentID}`); if (boss) this.world.put(boss.id, { helpers: (boss.helpers ?? 0) + 1 }) }
      return
    }
    if (!this.world.has(id)) this.world.put(id, { app: 'opencode', cwd: directory, can, phase: 'done' })
    if (type === 'session.status') {
      if (p.status.type === 'idle') this.idle(id, session)
      else this.world.put(id, { phase: 'work', can, moved: Date.now() })
    } else if (type === 'session.idle') this.idle(id, session)
    else if (type === 'session.error') { this.world.put(id, { phase: 'lost' }); this.world.log(id, 'Something broke', 'fail') }
    else if (type === 'message.updated') { this.roles.set(p.info.id, p.info.role); if (p.info.role === 'user') this.asked.set(p.info.id, p.info.time?.created) }
    else if (type === 'message.part.updated') this.part(id, session, p.part)
    else if (type === 'permission.asked') this.ask(id, p.id, { kind: 'allow', q: p.permission === 'bash' ? 'Can I run this?' : p.permission === 'edit' ? 'Can I change this?' : `Can I use ${short(p.permission.replaceAll('_', ' '), 32)}?`, options: ['Yes', 'No'], detail: String(p.metadata?.command ?? p.metadata?.diff ?? (p.patterns ?? []).join('\n')).slice(0, 6000) }, { type: 'permission' })
    else if (type === 'question.asked') this.question(id, p.id, p.questions, [])
    else if (/^(permission|question)\.(replied|rejected)$/.test(type)) this.clear(p.requestID)
  }

  idle(id, session) {
    const raw = this.world.get(id)
    if (raw.phase === 'done') return
    this.work.finished(id, this.words.get(session) ?? '')
    this.words.delete(session)
  }

  part(id, session, part) {
    const role = this.roles.get(part.messageID)
    const time = part.time?.end ?? part.time?.start ?? part.state?.time?.end
    if (part.type === 'text' && part.text?.trim()) {
      if (role === 'user') { if (!part.synthetic && !this.done.has(part.id)) { this.done.add(part.id); const raw = this.world.get(id); if (raw.phase !== 'work' || !raw.turn) raw.turn = this.asked.get(part.messageID) ?? time; this.work.asked(id, part.text, time) } return }
      this.words.set(session, part.text)
      if (part.time?.end && !this.done.has(part.id)) { this.done.add(part.id); this.work.said(id, part.text, time) }
      return
    }
    if (part.type !== 'tool') return
    const { status, input = {}, output = '', metadata = {} } = part.state
    if (status === 'running') this.world.put(id, { running: part.tool, moved: Date.now() })
    if ((status !== 'completed' && status !== 'error') || this.done.has(part.id)) return
    this.done.add(part.id)
    this.world.put(id, { running: null })
    const path = input.filePath ?? input.path
    const ok = status === 'completed'
    if (part.tool === 'bash') this.work.ran(id, input.command, { ok: ok && !metadata.exit, output: output || metadata.output || '', t: time })
    else if (part.tool === 'read') this.work.read(id, path, time)
    else if (!ok) return
    else if (part.tool === 'edit' || part.tool === 'write' || part.tool === 'multiedit') this.work.changed(id, path ?? 'a file', { diff: metadata.diff, text: input.content, t: time })
    else if (part.tool === 'apply_patch' || part.tool === 'patch') this.work.changed(id, metadata.files?.[0]?.filePath ?? 'files', { diff: metadata.diff ?? input.patchText, t: time })
    else if (/^(grep|glob|list|codesearch)$/.test(part.tool)) this.work.looked(id, 'Searched the files', time)
    else if (/^web/.test(part.tool)) this.work.looked(id, 'Looked it up', time)
    else if (part.tool === 'task') this.world.log(id, `Called a helper: ${short(input.description, 40)}`, 'say', { t: time })
  }

  ask(id, request, ask, more) {
    const key = `q${hash(request + (more.answers?.length ?? 0)).slice(0, 10)}`
    this.asks.set(key, { request, agent: id, ...more })
    this.world.put(id, { ask: { id: key, ...ask }, moved: Date.now() })
  }

  question(id, request, questions, answers) {
    const q = questions[answers.length]
    this.ask(id, request, { kind: q.options?.length ? 'choice' : 'text', q: q.question, options: (q.options ?? []).map((o) => o.label) }, { type: 'question', questions, answers })
  }

  clear(request) {
    for (const [key, ask] of this.asks) {
      if (ask.request !== request) continue
      this.asks.delete(key)
      if (this.world.get(ask.agent)?.ask?.id === key) this.world.put(ask.agent, { ask: null, moved: Date.now() })
    }
  }

  // ---- what the person does

  parts(text, files) {
    const seen = files.filter((file) => isImage(file.path))
    const others = files.filter((file) => !isImage(file.path))
    return [
      { type: 'text', text: withFiles(text || (others.length ? '' : 'Look at this.'), others) },
      ...seen.map((file) => ({ type: 'file', mime: file.type, filename: fileName(file.path), url: pathToFileURL(file.path).href })),
    ]
  }

  async act(id, verb, { text = '', files = [], ask, option } = {}) {
    const raw = this.world.get(id)
    const session = id.slice('opencode:'.length)
    const me = this.home.get(session)
    if (!me) return { ok: false, when: 'now', say: 'Open it in OpenCode first' }
    const tell = (result, say) => (result.error ? { ok: false, when: 'now', say: short(result.error, 80) } : { ok: true, when: 'now', say })
    if (verb === 'answer' && !text && raw.ask) text = typeof option === 'number' ? raw.ask.options[option] : option ?? ''
    if (['allow', 'deny', 'answer'].includes(verb)) {
      if (ask && raw.ask?.id !== ask) return { ok: false, when: 'now', say: 'Already answered' }
      const pending = this.asks.get(raw.ask?.id)
      if (pending) {
        if (pending.type === 'permission') {
          const yes = verb === 'allow' || text === 'Yes'
          return tell(await this.order(me, { do: 'allow', request: pending.request, reply: yes ? 'once' : 'reject', ...(!yes && text && text !== 'No' && { message: text }) }), 'Heard')
        }
        if (verb === 'deny') return tell(await this.order(me, { do: 'skip', request: pending.request }), 'Heard')
        const answers = [...pending.answers, [text]]
        if (answers.length < pending.questions.length) { this.question(id, pending.request, pending.questions, answers); return { ok: true, when: 'now', say: 'One more' } }
        return tell(await this.order(me, { do: 'answer', request: pending.request, answers }), 'Heard')
      }
      if (!text) return { ok: false, when: 'now', say: 'Nothing to answer' }
      verb = 'say'
    }
    if (verb === 'praise') return { ...tell(await this.order(me, { do: 'note', session, parts: this.parts(text, []) }), 'It hears this with its next message'), when: 'next' }
    if (verb === 'say' || verb === 'scold') { this.world.put(id, { ask: null }); return tell(await this.order(me, { do: 'say', session, parts: this.parts(text, files) }), 'Heard') }
    if (verb === 'stop' || verb === 'fire') {
      if (raw.phase !== 'work') return { ok: true, when: 'now', say: 'It was resting' }
      return tell(await this.order(me, { do: 'stop', session }), 'Stopped')
    }
    return { ok: false, when: 'now', say: 'It can\'t do that' }
  }

  async hire({ cwd, text, files = [] }) {
    let window = [...this.windows.values()].find((one) => sameFolder(one.directory, cwd))
    if (!window) {
      // No OpenCode is open there, so open one without a window.
      const program = findProgram('opencode')
      if (!program) return { ok: false, say: 'OpenCode is not installed' }
      const port = 20_000 + Math.floor(Math.random() * 40_000)
      const password = randomBytes(24).toString('hex')
      const child = start(program, ['serve', '--hostname', '127.0.0.1', '--port', String(port)], { cwd, stdio: 'ignore', detached: process.platform !== 'win32', env: { OPENCODE_SERVER_PASSWORD: password } })
      let closed = false
      child.on('error', () => { closed = true })
      child.on('exit', () => { closed = true })
      child.unref()
      this.opened.push({ child, cwd })
      for (const end = Date.now() + 100_000; Date.now() < end && !window && !closed;) {
        // It opens a folder, and with it our plugin, when someone first asks about that folder.
        await fetch(`http://127.0.0.1:${port}/session?directory=${encodeURIComponent(cwd)}`, { headers: { authorization: `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}` }, signal: AbortSignal.timeout(20_000) }).catch(() => {})
        await new Promise((go) => setTimeout(go, 400))
        window = [...this.windows.values()].find((one) => sameFolder(one.directory, cwd))
      }
      if (!window && process.env.WILDS_DEBUG) console.error('OpenCode did not join', { cwd, closed, here: [...this.windows.values()].map((one) => one.directory) })
      if (!window) return { ok: false, say: 'OpenCode is still getting ready. Try again in a minute' }
    }
    const made = await this.order(window.me, { do: 'hire', title: short(text, 48), parts: this.parts(text, files) })
    if (made.error) return { ok: false, say: short(made.error, 80) }
    this.home.set(made.session, window.me)
    const id = `opencode:${made.session}`
    this.world.put(id, { app: 'opencode', cwd, can, phase: 'work', task: short(text, 56), moved: Date.now() })
    return { ok: true, id }
  }
}
