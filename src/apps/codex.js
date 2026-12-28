// Codex. Its terminal app keeps one local server that every terminal shares. Wilds joins
// that server as one more window, so nothing has to be installed in Codex at all.
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Duplex } from 'node:stream'
import { user, version } from '../home.js'
import { Recorder, Tape } from '../history.js'
import { withFiles } from '../mail.js'
import { findProgram, run, start } from '../run.js'
import { firstLine, hash, isImage, isSound, personWords, short, unwrap } from '../text.js'
import { overSocket, webSocket } from '../ws.js'
import { jobOf, Rollouts } from './rollouts.js'

const list = (dir) => { try { return readdirSync(dir) } catch { return [] } }
const WEEK = 7 * 86_400
const home = () => process.env.CODEX_HOME || join(user, '.codex')
const can = ['say', 'allow', 'stop', 'fire', 'replace', 'praise', 'scold']
const sources = ['cli', 'vscode', 'exec', 'appServer', 'subAgent', 'subAgentReview', 'subAgentThreadSpawn', 'subAgentOther']

export class Codex {
  id = 'codex'
  name = 'Codex'

  constructor({ world, work, connected }) {
    Object.assign(this, { world, work, connected })
    this.calls = new Map()
    this.next = 1
    this.turns = new Map()
    this.asks = new Map()
    this.seen = new Map()
    this.joined = new Set()
    this.quiet = new Map()
    this.disk = new Rollouts(this, join(home(), 'sessions'))
  }

  found() { return !!findProgram('codex') || existsSync(join(home(), 'sessions')) }
  start() {
    this.on = true
    this.timer = setInterval(() => (this.link && !this.alone ? this.census() : this.join()), 10_000)
    const read = this.disk.start()
    this.join()
    return read
  }
  older() { return this.disk.older() }
  stop() { this.on = false; this.disk.stop(); clearInterval(this.timer); this.link?.close() }
  refresh() { if (this.connected()) this.join(); for (const id of this.world.raw.keys()) if (id.startsWith('codex:')) this.world.put(id, { can: this.connected() ? can : [] }) }

  // ---- the line to Codex

  async stream() {
    const place = join(home(), 'app-server-control', 'app-server-control.sock')
    if (process.platform !== 'win32') return overSocket(place)
    if (!list(dirname(place)).length) throw new Error('No Codex window is open')
    const child = start(findProgram('codex'), ['app-server', 'proxy'], { stdio: ['pipe', 'pipe', 'ignore'] })
    const stream = Duplex.from({ writable: child.stdin, readable: child.stdout })
    child.on('error', () => stream.destroy())
    child.on('close', () => stream.destroy())
    stream.on('close', () => child.kill())
    return stream
  }

  join() { return (this.joining ??= Promise.all([this.disk.ready, this.world.open]).then(() => this.enter()).finally(() => { this.joining = null })) }

  async enter() {
    if (!this.connected() || !findProgram('codex') || (this.link && !this.alone)) return
    const hears = { onMessage: (text) => this.heard(JSON.parse(text)), onClose: () => this.left() }
    const busy = [...this.turns.values()].some(Boolean)
    try {
      // The server Codex's own windows share. If there is none, ask Codex for a private one,
      // which closes with Wilds, and move over as soon as a window opens the shared one.
      const shared = busy && this.alone ? null : await this.stream().then((stream) => webSocket(stream, hears)).catch(() => null)
      if (!shared && this.link) return this.census()
      if (shared && this.link) { this.alone = false; this.link.close(); this.left() }
      this.alone = !shared
      this.link = shared ?? this.ownServer(hears)
      await this.call('initialize', { clientInfo: { name: 'wilds', title: 'Wilds', version }, capabilities: { experimentalApi: true } })
      this.link.send(JSON.stringify({ method: 'initialized' }))
      await this.census()
    } catch { this.link?.close(); this.link = null }
  }

  ownServer({ onMessage, onClose }) {
    const child = start(findProgram('codex'), ['app-server'], { stdio: ['pipe', 'pipe', 'ignore'], cwd: user })
    let rest = '', open = true
    const close = () => { if (!open) return; open = false; child.stdin.end(); child.kill(); if (this.link === link) onClose() }
    const link = { send: (text) => { if (open) child.stdin.write(`${text}\n`) }, close }
    child.stdout.setEncoding('utf8').on('data', (part) => {
      const lines = (rest + part).split('\n')
      rest = lines.pop()
      for (const line of lines) if (line.trim()) try { onMessage(line) } catch (error) { console.error(error) }
    })
    child.stdin.on('error', close)
    child.on('error', close)
    child.on('exit', close)
    return link
  }

  left() {
    this.link = null
    this.joined.clear()
    for (const { fail } of this.calls.values()) fail(new Error('Codex closed'))
    this.calls.clear()
    for (const ask of this.asks.values()) this.world.put(ask.agent, { ask: null })
    this.asks.clear()
  }

  call(method, params = {}) {
    if (!this.link) return Promise.reject(new Error('Codex is closed'))
    return new Promise((done, fail) => {
      const id = `w${this.next++}`
      const timer = setTimeout(() => { this.calls.delete(id); fail(new Error('Codex did not answer')) }, 30_000)
      this.calls.set(id, { done: (value) => { clearTimeout(timer); done(value) }, fail: (error) => { clearTimeout(timer); fail(error) } })
      this.link.send(JSON.stringify({ id, method, params }))
    })
  }

  heard(message) {
    if (message.method && message.id !== undefined) return this.request(message)
    if (message.id !== undefined) {
      const call = this.calls.get(message.id)
      this.calls.delete(message.id)
      return message.error ? call?.fail(new Error(message.error.message)) : call?.done(message.result)
    }
    this.news(message.method, message.params ?? {})
  }

  // ---- watching

  async census() {
    try {
      const oldest = Date.now() / 1000 - WEEK
      // The latest hundred every time, the rest of the week now and then.
      const whole = Date.now() - (this.whole ?? 0) > 5 * 60_000
      const threads = []
      for (let cursor = null, page = 0; page < (whole ? 6 : 1); page++) {
        const { data, nextCursor } = await this.call('thread/list', { limit: 100, cursor, sortKey: 'updated_at', sourceKinds: sources, useStateDbOnly: true })
        threads.push(...data)
        cursor = nextCursor
        if (!cursor || !data.length || data.at(-1).updatedAt < oldest) break
      }
      if (whole) this.whole = Date.now()
      const loaded = new Set((await this.call('thread/loaded/list')).data)
      // Everyone shows up at once. What each did follows, latest first.
      const recent = threads.filter((thread) => (thread.recencyAt ?? thread.updatedAt) >= oldest || loaded.has(thread.id))
      for (const thread of recent) this.thread(thread)
      this.disk.leave(recent.map((thread) => `codex:${thread.id}`))
      for (const thread of recent) {
        if (loaded.has(thread.id)) await this.follow(thread.id)
        else if (this.seen.get(thread.id) !== thread.updatedAt) { this.seen.set(thread.id, thread.updatedAt); await this.catchUp(thread.id) }
      }
    } catch {}
  }

  thread(thread) {
    if (thread.ephemeral) return
    const id = `codex:${thread.id}`
    const active = thread.status?.type === 'active'
    const known = this.world.get(id)
    // Read from its file before, and told by Codex itself from now on.
    if (known?.fromDisk && this.disk.left) Object.assign(known, { log: [], shots: [], did: {}, turns: 0, ask: null })
    this.world.put(id, {
      app: 'codex', cwd: thread.cwd, fromDisk: false, boss: thread.parentThreadId ? `codex:${thread.parentThreadId}` : null, kind: thread.agentRole ?? '', nick: thread.agentNickname,
      started: thread.createdAt * 1000, can, ...(thread.model && { model: thread.model }),
      phase: active ? 'work' : known?.phase ?? 'done', moved: Math.max(known?.moved ?? 0, thread.updatedAt * 1000),
      ...(thread.name || !known?.task ? { task: short(thread.name || jobOf(thread) || firstLine(personWords(thread.preview), 56) || 'Settling in', 56) } : {}),
    })
    if (!known && thread.parentThreadId) {
      const boss = this.world.get(`codex:${thread.parentThreadId}`)
      if (boss) this.world.put(boss.id, { helpers: (boss.helpers ?? 0) + 1 })
    }
  }

  // Joining an open conversation brings its news here as it happens.
  async follow(thread) {
    if (this.joined.has(thread)) return
    this.joined.add(thread)
    try {
      await this.call('thread/resume', { threadId: thread, excludeTurns: true })
      await this.catchUp(thread)
    } catch { this.joined.delete(thread) }
  }

  async catchUp(thread) {
    try {
      const { data } = await this.call('thread/turns/list', { threadId: thread, limit: 6, sortDirection: 'desc', itemsView: 'full' })
      for (const turn of [...data].reverse()) {
        const key = `${turn.id} ${turn.status}`
        if (this.seen.get(turn.id) === key) continue
        this.seen.set(turn.id, key)
        for (const item of turn.items ?? []) this.item(thread, item, (item.completedAtMs ?? (turn.startedAt ?? 0) * 1000) || undefined)
        if (turn.status === 'inProgress') { this.turns.set(thread, turn.id); if (this.world.has(`codex:${thread}`) && turn.startedAt) this.world.put(`codex:${thread}`, { turn: turn.startedAt * 1000 }) }
        else this.ended(thread, turn)
      }
    } catch {}
  }

  // The whole conversation, read from Codex's own files when someone asks.
  history(id, media) {
    const tape = new Tape()
    const reader = new Codex({ world: tape, work: new Recorder(tape, media), connected: () => false })
    const path = this.disk.find(id.slice(6))
    if (!path) return []
    reader.disk.read(path, { at: 0, rest: '' }, 30_000_000)
    return tape.told()
  }

  door(id) { return `codex://threads/${id.slice(6)}` }

  item(thread, item, t) {
    const id = `codex:${thread}`
    if (!this.world.has(id)) return
    const words = (parts) => (parts ?? []).filter((part) => part.type === 'text').map((part) => part.text).join('\n')
    switch (item.type) {
      case 'userMessage':
        if (personWords(words(item.content))) this.work.asked(id, personWords(words(item.content)), t)
        for (const part of item.content) if (part.type === 'localImage') this.work.file(id, part.path, t)
        break
      case 'agentMessage': this.quiet.set(thread, item.text); if (item.phase !== 'final_answer') this.work.said(id, item.text, t); break
      case 'commandExecution':
        if (item.status === 'inProgress') break
        if (item.commandActions?.length && item.commandActions.every((a) => a.type === 'read')) for (const a of item.commandActions) this.work.read(id, a.path || a.name, t)
        else if (item.commandActions?.length && item.commandActions.every((a) => a.type === 'search' || a.type === 'listFiles')) this.work.looked(id, 'Searched the files', t)
        else this.work.ran(id, item.command, { ok: item.exitCode === 0 || item.exitCode == null, output: item.aggregatedOutput ?? '', t })
        break
      case 'fileChange': if (item.status !== 'inProgress') for (const change of item.changes) this.work.changed(id, change.path, { diff: change.diff, t }); break
      case 'webSearch': this.work.looked(id, 'Looked it up', t); break
      case 'imageView': this.work.file(id, item.path, t); break
      case 'imageGeneration': if (item.savedPath) this.work.file(id, item.savedPath, t); break
      case 'collabAgentToolCall': if (item.prompt) this.world.log(id, `Called a helper: ${short(item.prompt, 40)}`, 'say', { t }); break
      case 'mcpToolCall': this.work.looked(id, `Used ${short(item.server, 24)}`, t); break
    }
  }

  ended(thread, turn) {
    const id = `codex:${thread}`
    this.turns.delete(thread)
    if (!this.world.has(id)) return
    if (turn.status === 'interrupted') { this.world.put(id, { phase: 'done', running: null, ask: null }); this.world.log(id, 'Stopped', 'fail'); return }
    if (turn.status === 'failed') { this.world.put(id, { phase: 'lost', running: null }); this.world.log(id, short(turn.error?.message ?? 'Something broke', 72), 'fail'); return }
    this.work.finished(id, this.quiet.get(thread) ?? '', turn.completedAt ? turn.completedAt * 1000 : undefined)
    this.quiet.delete(thread)
  }

  news(method, p) {
    const id = `codex:${p.threadId}`
    switch (method) {
      case 'thread/started': this.thread(p.thread); this.follow(p.thread.id); break
      case 'thread/name/updated': if (this.world.has(id)) this.world.put(id, { task: short(p.threadName ?? p.name, 56), taskFromPrompt: false }); break
      case 'thread/status/changed':
        if (!this.world.has(id)) { this.census(); break }
        if (p.status.type === 'active') { this.world.put(id, { phase: 'work', moved: Date.now() }); this.follow(p.threadId) }
        if (p.status.type === 'systemError') this.world.put(id, { phase: 'lost' })
        break
      case 'turn/started': this.turns.set(p.threadId, p.turn.id); if (this.world.has(id)) this.world.put(id, { phase: 'work', ask: null, turn: (p.turn.startedAt ?? 0) * 1000 || Date.now(), moved: Date.now() }); break
      case 'turn/completed': this.seen.set(p.turn.id, `${p.turn.id} ${p.turn.status}`); this.ended(p.threadId, p.turn); break
      case 'item/started': if (this.world.has(id)) this.world.put(id, { running: p.item.type === 'commandExecution' ? 'command' : null, moved: Date.now() }); break
      case 'item/completed': this.item(p.threadId, p.item, p.completedAtMs); break
      case 'thread/archived': case 'thread/deleted': this.world.drop(id); this.joined.delete(p.threadId); break
      case 'thread/closed': this.joined.delete(p.threadId); break
      case 'serverRequest/resolved': {
        const ask = this.asks.get(p.requestId)
        this.asks.delete(p.requestId)
        if (ask && this.world.get(ask.agent)?.ask?.id === ask.id) this.world.put(ask.agent, { ask: null, moved: Date.now() })
        break
      }
    }
  }

  // Codex asks every open window at once. The first answer wins.
  request({ id: request, method, params: p }) {
    const agent = `codex:${p.threadId}`
    const kinds = {
      'item/commandExecution/requestApproval': () => ({ kind: 'allow', q: 'Can I run this?', options: ['Yes', 'No'], detail: [unwrap(p.command), p.reason].filter(Boolean).join('\n\n') }),
      'item/fileChange/requestApproval': () => ({ kind: 'allow', q: 'Can I change these files?', options: ['Yes', 'No'], detail: p.reason ?? p.grantRoot ?? '' }),
      'item/tool/requestUserInput': () => { const q = p.questions[0]; return { kind: q.options?.length ? 'choice' : 'text', q: q.question, options: (q.options ?? []).map((o) => o.label) } },
    }
    // Anything else is left for Codex's own window.
    if (!kinds[method] || !this.world.has(agent)) return
    const ask = { id: `q${hash(`${agent} ${request} ${p.itemId}`).slice(0, 10)}`, ...kinds[method]() }
    this.asks.set(request, { id: ask.id, agent, request, method, params: p, answers: {} })
    this.world.put(agent, { ask, moved: Date.now() })
  }

  answer(pending, verb, text) {
    if (pending.method !== 'item/tool/requestUserInput') {
      this.reply(pending, { decision: verb === 'allow' || text === 'Yes' ? 'accept' : 'decline' })
      return
    }
    const { questions } = pending.params
    const done = Object.keys(pending.answers).length
    pending.answers[questions[done].id] = { answers: verb === 'deny' ? [] : [text] }
    const following = questions[done + 1]
    if (!following) return this.reply(pending, { answers: pending.answers })
    pending.id = `${pending.id.split('.')[0]}.${done + 1}`
    this.world.put(pending.agent, { ask: { id: pending.id, kind: following.options?.length ? 'choice' : 'text', q: following.question, options: (following.options ?? []).map((o) => o.label) } })
  }

  reply(pending, result) {
    this.link?.send(JSON.stringify({ id: pending.request, result }))
    this.asks.delete(pending.request)
    this.world.put(pending.agent, { ask: null, moved: Date.now() })
  }

  // ---- what the person does

  input(text, files = []) {
    const seen = files.filter((file) => isImage(file.path)).map(({ path }) => ({ type: 'localImage', path }))
    const heard = files.filter((file) => isSound(file.path)).map(({ path }) => ({ type: 'localAudio', path }))
    const others = files.filter((file) => !isImage(file.path) && !isSound(file.path))
    return [{ type: 'text', text: withFiles(text || (others.length ? '' : 'Look at this.'), others), text_elements: [] }, ...seen, ...heard]
  }

  async act(id, verb, { text = '', files = [], ask, option } = {}) {
    const raw = this.world.get(id)
    const thread = id.slice('codex:'.length)
    if (!this.link) return { ok: false, when: 'now', say: 'Connect Codex first' }
    const pending = raw.ask && [...this.asks.values()].find((one) => one.id === raw.ask.id)
    if (verb === 'answer' && !text && raw.ask) text = typeof option === 'number' ? raw.ask.options[option] : option ?? ''
    if (['allow', 'deny', 'answer'].includes(verb)) {
      if (ask && raw.ask?.id !== ask) return { ok: false, when: 'now', say: 'Already answered' }
      if (pending) {
        const extra = verb === 'deny' && text && text !== 'No'
        this.answer(pending, verb, text)
        if (extra) await this.say(thread, id, text, [])
        return { ok: true, when: 'now', say: 'Heard' }
      }
      if (!text) return { ok: false, when: 'now', say: 'Nothing to answer' }
      verb = 'say'
    }
    if (verb === 'praise') {
      // Slipped into the conversation without starting a turn.
      await this.follow(thread)
      const heard = await this.call('thread/inject_items', { threadId: thread, items: [{ type: 'message', role: 'user', content: [{ type: 'input_text', text }] }] }).then(() => true, () => false)
      return heard ? { ok: true, when: 'next', say: 'It hears this with its next message' } : { ok: false, when: 'now', say: 'It is open somewhere else' }
    }
    if (verb === 'say' || verb === 'scold') return this.say(thread, id, text, files)
    if (verb === 'stop' || verb === 'fire') {
      const turn = this.turns.get(thread)
      if (pending) this.answer(pending, 'deny', '')
      if (turn) await this.call('turn/interrupt', { threadId: thread, turnId: turn }).catch(() => {})
      this.world.put(id, { phase: 'done', running: null, ask: null })
      return { ok: true, when: 'now', say: turn ? 'Stopped' : 'It was resting' }
    }
    return { ok: false, when: 'now', say: 'It can\'t do that' }
  }

  async say(thread, id, text, files) {
    this.world.put(id, { ask: null })
    try {
      const turn = this.turns.get(thread)
      if (turn) { await this.call('turn/steer', { threadId: thread, expectedTurnId: turn, input: this.input(text, files) }); return { ok: true, when: 'now', say: 'Heard' } }
      await this.follow(thread)
      await this.call('turn/start', { threadId: thread, input: this.input(text, files) })
      return { ok: true, when: 'now', say: 'Heard' }
    } catch (error) {
      // Open somewhere else, such as the desktop app: leave it in that conversation's own queue.
      const queued = await run(findProgram('codex'), ['queue', '--thread', thread, `--message=${withFiles(text, files)}`])
      return queued.ok ? { ok: true, when: 'next', say: 'Waiting in its queue' } : { ok: false, when: 'now', say: short(error.message, 80) }
    }
  }

  async hire({ cwd, text, files = [], model, config }) {
    await this.join()
    try {
      const { thread } = await this.call('thread/start', {
        cwd, ...(model && { model }), ...(config && { config }),
      })
      this.thread(thread)
      this.joined.add(thread.id)
      this.world.put(`codex:${thread.id}`, { task: short(text, 56) })
      await this.call('turn/start', { threadId: thread.id, input: this.input(text, files) })
      return { ok: true, id: `codex:${thread.id}` }
    } catch (error) { return { ok: false, say: short(error.message, 80) } }
  }
}

