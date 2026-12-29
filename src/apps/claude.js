// Claude Code, in the terminal and in the Claude desktop app's Code tab.
//
// Watching: reads the conversation files Claude Code writes, and asks `claude agents --json`
// which sessions are alive. Talking: a small plugin (plugin/claude) whose hooks call hook()
// below. Wilds only ever starts the person's own installed `claude`, as they would, and
// never touches their sign-in.
import { randomUUID } from 'node:crypto'
import { closeSync, openSync, readdirSync, readSync, statSync } from 'node:fs'
import { basename, dirname, join, sep } from 'node:path'
import { at, backwards, folderIn, readJson, user } from '../home.js'
import { Recorder, Tape } from '../history.js'
import { fromPerson, justWords, Mail, withFiles } from '../mail.js'
import { tooWide } from '../gallery.js'
import { isProject, projectRoot } from '../world.js'
import { gone, findProgram, run } from '../run.js'
import { fileName, firstLine, hash, personWords, short } from '../text.js'

const DAY = 86_400_000
const config = () => process.env.CLAUDE_CONFIG_DIR || join(user, '.claude')
// What the person typed, without what the app put around it.
const typed = ({ message }) => personWords(typeof message?.content === 'string' ? message.content : (message?.content ?? []).filter((block) => block.type === 'text').map((block) => block.text).join('\n'))
// Words that begin a turn, whoever they come from: the person, another program, a helper that is back. What someone or
// something says in the middle of a turn is kept as an attachment. A command like /usage can be used at any time, so it only counts if nobody works.
const begins = ({ message, isMeta, isCompactSummary }, working) => {
  const content = typeof message?.content === 'string' ? [{ type: 'text', text: message.content }] : message?.content ?? []
  const words = content.find((block) => block.type === 'text')?.text?.trimStart()
  return !!words && !isMeta && !isCompactSummary && !content.some((block) => block.type === 'tool_result') && !/^(<local-command-|<bash-)/.test(words) && !(working && words.startsWith('<command-'))
}
const all = ['say', 'stop', 'fire', 'replace', 'praise', 'scold', 'allow']
const list = (dir) => { try { return readdirSync(dir, { withFileTypes: true }) } catch { return [] } }

export class Claude {
  id = 'claude'
  name = 'Claude Code'

  constructor({ world, work, connected }) {
    Object.assign(this, { world, work, connected })
    this.files = new Map()    // conversation file to how far we have read
    this.alive = new Map()    // session id to what `claude agents` says
    this.mail = new Mail()
    this.stops = new Set()
    this.asks = new Map()
    this.hears = new Set()
  }

  found() { return !!findProgram('claude') || list(join(config(), 'projects')).length > 0 }

  start() {
    this.world.open.then(() => this.census())
    this.timers = [setInterval(() => this.follow(), 1500), setInterval(() => this.scan(), 8000), setInterval(() => this.rounds(), 2000)]
    return this.scan()
  }
  stop() { this.timers?.forEach(clearInterval) }

  // ---- watching

  scan() { return (this.scanning ??= this.look().finally(() => { this.scanning = null })) }

  async look() {
    const now = Date.now()
    const files = []
    for (const folder of list(join(config(), 'projects'))) {
      if (!folder.isDirectory()) continue
      const dir = join(config(), 'projects', folder.name)
      for (const entry of list(dir)) {
        if (entry.isFile() && entry.name.endsWith('.jsonl')) files.push([join(dir, entry.name), 7 * DAY])
        if (entry.isDirectory()) {
          for (const helper of list(join(dir, entry.name, 'subagents'))) {
            if (helper.name.endsWith('.jsonl')) files.push([join(dir, entry.name, 'subagents', helper.name), DAY])
          }
        }
      }
    }
    const recent = []
    for (const [path, age] of files) {
      if (this.files.has(path)) continue
      try { const { mtimeMs, size } = statSync(path); if (now - mtimeMs < age && size) recent.push([path, mtimeMs]) } catch {}
    }
    await this.world.read(recent.sort((a, b) => a[1] - b[1]).slice(-600), ([path]) => this.open(path))
  }

  // Claude Code keeps one folder of conversations per project folder, so the newest of each is enough.
  older() {
    const now = Date.now(), files = [], known = new Set([...this.files.keys()].map(dirname))
    for (const folder of list(join(config(), 'projects'))) {
      const dir = join(config(), 'projects', folder.name)
      if (!folder.isDirectory() || known.has(dir)) continue
      let newest = null
      for (const entry of list(dir)) {
        if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue
        try { const { mtimeMs: t, size } = statSync(join(dir, entry.name)); if (size && now - t < 35 * DAY && t > (newest?.t ?? 0)) newest = { path: join(dir, entry.name), t } } catch {}
      }
      if (newest) files.push({ ...newest, folder: () => folderIn(newest.path), open: (most) => { this.files.delete(newest.path); return this.open(newest.path, most).id } })
    }
    return files
  }

  open(path, most) {
    if (this.files.has(path)) return this.files.get(path)
    const helper = path.includes(`${sep}subagents${sep}`)
    const session = helper ? basename(join(path, '..', '..')) : basename(path, '.jsonl')
    const file = { path, session, at: 0, rest: '', pending: new Map(), helper: helper ? basename(path, '.jsonl').replace(/^agent-/, '') : null }
    file.id = helper ? `claude:${session}/${file.helper}` : `claude:${session}`
    this.files.set(path, file)
    this.read(file, most)
    return file
  }

  follow() {
    for (const file of this.files.values()) this.read(file)
    for (const [path, file] of this.files) {
      if (file.gone) { this.files.delete(path); this.world.drop(file.id) }
    }
  }

  // Reads what was added since last time. Long conversations start near their end.
  read(file, limit) {
    let size, touched
    // A new conversation can be known before its file is there. Only a file we have read can go.
    try { ({ size, mtimeMs: touched } = statSync(file.path)) } catch { file.gone = file.at > 0; return }
    if (size < file.at) Object.assign(file, { at: 0, rest: '' })
    if (size === file.at) return
    const most = limit ?? (Date.now() - touched < DAY ? 1_500_000 : 300_000)
    const skipped = size - file.at > most
    const from = skipped ? size - most : file.at
    const bytes = Buffer.alloc(size - from)
    const handle = openSync(file.path, 'r')
    try {
      readSync(handle, bytes, 0, bytes.length, from)
      if (skipped && !file.began) {
        // What it was first asked, and when, is at the very beginning.
        const start = Buffer.alloc(Math.min(size, 400_000))
        readSync(handle, start, 0, start.length, 0)
        this.beginning(file, start.toString('utf8').split('\n').slice(0, -1))
      }
    } finally { closeSync(handle) }
    file.at = size
    // Keep an unfinished last line as bytes, so a letter is never cut in half.
    const whole = Buffer.concat([skipped ? Buffer.alloc(0) : Buffer.from(file.rest, 'latin1'), bytes])
    const end = whole.lastIndexOf(10) + 1
    file.rest = whole.subarray(end).toString('latin1')
    const lines = whole.subarray(0, end).toString('utf8').split('\n')
    if (skipped) lines.shift()
    for (const line of lines) {
      if (!line || line.startsWith('{"type":"api-request')) continue
      let entry
      try { entry = JSON.parse(line) } catch { continue }
      this.entry(file, entry)
    }
    // It has been at this for so long that what it was asked lies before the part that was read.
    const raw = skipped && this.world.get(file.id)
    if (raw?.phase === 'work' && raw.turn === undefined && Date.now() - touched < DAY) raw.turn = backwards(file.path, from, (line) => {
      if (line.includes('"subtype":"turn_duration"')) return null
      if (!line.includes('"type":"user"') || line.includes('"type":"tool_result"')) return
      try { const entry = JSON.parse(line); return /^\[Request interrupted/.test(typed(entry)) ? null : begins(entry, true) ? Date.parse(entry.timestamp) : undefined } catch {}
    })
  }

  beginning(file, lines) {
    for (const line of lines) {
      let entry
      try { entry = JSON.parse(line) } catch { continue }
      file.began ??= Date.parse(entry.timestamp) || undefined
      file.cwd ??= entry.cwd
      if (entry.type === 'ai-title' && entry.aiTitle) file.title ??= entry.aiTitle
      if (entry.type !== 'user' || entry.isMeta || entry.isCompactSummary) continue
      const words = typed(entry)
      if (!words) continue
      file.first ??= firstLine(justWords(words), 56)
      return
    }
  }

  person(file, entry = {}) {
    const known = this.world.get(file.id)
    if (known) {
      if (entry.cwd && !known.cwd) this.world.put(file.id, { cwd: entry.cwd })
      return known
    }
    if (!entry.cwd) return null
    // An agent can walk into other folders. It belongs to the project it works in now, and
    // otherwise to the folder it was started in, which is also where its conversation is kept.
    const cwd = file.cwd ?? entry.cwd
    const [from, now] = [cwd, entry.cwd].map(projectRoot)
    const root = from !== now && (tooWide(from) || isProject(now)) ? now : from
    const about = file.helper ? readJson(file.path.replace(/\.jsonl$/, '.meta.json'), {}) : {}
    const boss = file.helper ? `claude:${file.session}` : null
    if (boss && this.world.has(boss)) this.world.put(boss, { helpers: (this.world.get(boss).helpers ?? 0) + 1 })
    return this.world.put(file.id, {
      app: 'claude', cwd, root, ...(now !== root && { cameFrom: now }), ...(file.first && { first: file.first }), boss, phase: 'done', started: file.began ?? (Date.parse(entry.timestamp) || Date.now()),
      kind: about.agentType && !/general/.test(about.agentType) ? about.agentType : '', can: this.can(file.helper, file.session),
      ...(about.description ? { task: short(about.description, 56) } : file.first && { task: file.first, taskFromPrompt: true }),
    })
  }

  // A session that was open before the plugin arrived can't hear us until it restarts.
  can(helper, session) {
    if (!this.connected()) return []
    if (this.alive.get(session)?.pid && !this.hears.has(session)) return ['replace']
    return helper ? ['say', 'stop', 'fire', 'praise', 'scold', 'allow'] : all
  }

  entry(file, entry) {
    file.last = Date.now()
    if (entry.type === 'ai-title' && entry.aiTitle) { file.title = entry.aiTitle; if (this.world.has(file.id)) this.world.put(file.id, { task: short(file.title, 56), title: file.title, taskFromPrompt: false }) }
    if (entry.type !== 'user' && entry.type !== 'assistant' && entry.type !== 'system') return
    const raw = this.person(file, entry)
    if (!raw) return
    if (file.title && (!raw.task || raw.taskFromPrompt)) Object.assign(raw, { task: short(file.title, 56), title: file.title, taskFromPrompt: false })
    const id = file.id
    const t = Date.parse(entry.timestamp) || Date.now()
    if (entry.type === 'system') {
      if (entry.subtype === 'turn_duration') this.world.put(id, { phase: 'done', running: null })
      return
    }
    const content = typeof entry.message?.content === 'string' ? [{ type: 'text', text: entry.message.content }] : entry.message?.content ?? []
    if (entry.type === 'user') {
      if (entry.isMeta || entry.isCompactSummary) return
      const words = typed(entry)
      if (/^\[Request interrupted/.test(words)) { this.world.put(id, { phase: 'done', running: null, ask: null }); this.world.log(id, 'Stopped', 'fail', { t }); return }
      if (begins(entry, raw.phase === 'work')) raw.turn = t
      if (words) this.work.asked(id, words, t)
      for (const block of content) {
        if (block.type === 'image' && block.source?.data) this.work.image(id, block.source.data, block.source.media_type, t)
        if (block.type === 'tool_result') this.result(file, block, t)
      }
      return
    }
    if (entry.message.model && !entry.message.model.startsWith('<')) raw.model = entry.message.model
    let words = ''
    for (const block of content) {
      if (block.type === 'text' && block.text?.trim()) { words = block.text; if (entry.message.stop_reason !== 'end_turn') this.work.said(id, block.text, t) }
      if (block.type === 'tool_use') {
        file.pending.set(block.id, block)
        this.world.put(id, { phase: 'work', running: block.name, moved: Math.max(raw.moved, t) })
      }
    }
    if (entry.message.stop_reason === 'end_turn' && words) this.work.finished(id, words, t)
  }

  result(file, block, t) {
    const call = file.pending.get(block.tool_use_id)
    file.pending.delete(block.tool_use_id)
    if (!file.pending.size) this.world.put(file.id, { running: null })
    const parts = typeof block.content === 'string' ? [{ type: 'text', text: block.content }] : block.content ?? []
    for (const part of parts) if (part.type === 'image' && part.source?.data) this.work.image(file.id, part.source.data, part.source.media_type, t)
    if (!call) return
    const output = parts.map((part) => part.text ?? '').join('\n')
    const { name, input = {} } = call
    const id = file.id
    if (name === 'Bash' || name === 'PowerShell') this.work.ran(id, input.command, { ok: !block.is_error, output, t })
    else if (name === 'Read') this.work.read(id, input.file_path, t)
    else if (block.is_error) return
    else if (name === 'Edit') this.work.changed(id, input.file_path, { diff: diffOf(input.old_string, input.new_string), t })
    else if (name === 'MultiEdit') this.work.changed(id, input.file_path, { diff: (input.edits ?? []).map((edit) => diffOf(edit.old_string, edit.new_string)).join('\n'), t })
    else if (name === 'Write') this.work.changed(id, input.file_path, { text: input.content, t })
    else if (name === 'Grep' || name === 'Glob') this.work.looked(id, 'Searched the files', t)
    else if (name === 'WebSearch' || name === 'WebFetch') this.work.looked(id, 'Looked it up', t)
    else if (name === 'Agent' || name === 'Task') this.world.log(id, `Called a helper: ${short(input.description, 40)}`, 'say', { t })
    else if (/screenshot|computer|navigate/i.test(name)) this.work.looked(id, 'Looked at the screen', t)
  }

  // The whole conversation, told in the same words, apart from everything on show.
  history(id, media) {
    const known = [...this.files.values()].find((file) => file.id === id)
    if (!known) return []
    const tape = new Tape()
    const reader = new Claude({ world: tape, work: new Recorder(tape, media), connected: () => false })
    const file = { ...known, at: 0, rest: '', pending: new Map(), began: undefined }
    reader.read(file, 30_000_000)
    return tape.told(file.first && file.began, file.first)
  }

  // Which sessions are alive, from the command Claude Code offers for this.
  census() { return (this.counting ??= this.count().finally(() => { this.counting = null })) }

  // The command takes about half a second of work, so it is asked less often the longer it takes,
  // and once a minute while nobody is busy. Someone who went still in the middle of a step may be
  // waiting in their own window, which only this command knows until Claude Code is connected.
  rounds() {
    const now = Date.now(), { counted = 0, took = 0 } = this
    let gap = 60_000
    for (const file of this.files.values()) {
      const raw = this.world.get(file.id), waits = raw?.ask?.id === 'window'
      if (!waits && raw?.phase !== 'work') continue
      const news = file.last > counted && !this.hears.has(file.session)
      gap = Math.min(gap, Math.max(5000, (news && (waits || (file.pending.size && now - file.last > 2000)) ? 10 : 30) * took))
    }
    if (now - counted > gap - 500) this.census()
  }

  async count() {
    await this.world.open
    const began = Date.now()
    const program = findProgram('claude')
    if (!program) return
    const { ok, out } = await run(program, ['agents', '--json', '--all'], { cwd: user })
    Object.assign(this, { counted: Date.now(), took: Date.now() - began })
    let sessions
    try { sessions = JSON.parse(out) } catch { return }
    if (!ok || !Array.isArray(sessions)) return
    this.alive = new Map(sessions.filter((s) => s.sessionId).map((s) => [s.sessionId, s]))
    for (const file of this.files.values()) {
      const raw = this.world.get(file.id)
      if (!raw) continue
      const session = this.alive.get(file.session)
      const running = !!session?.pid
      const can = this.can(file.helper, file.session)
      if (raw.can?.join() !== can.join()) this.world.put(file.id, { can })
      if (file.helper) { if (!running && raw.phase === 'work') this.world.put(file.id, { phase: 'lost' }); continue }
      if (!running && raw.phase === 'work' && Date.now() - raw.moved > 60_000) this.world.put(file.id, { phase: 'lost', running: null, ask: null })
      // A turn can end without a word, and then only this says so. Someone who just began may not be counted as busy yet.
      if (running && session.status === 'idle' && raw.phase === 'work' && !raw.ask && raw.moved < began - 5000) this.world.put(file.id, { phase: 'done', running: null })
      // Whoever hears us asks through Wilds, a moment after this says "waiting". Only if no question came by a later look is it in their window.
      file.waiting = running && session.status === 'waiting' && !raw.ask ? file.waiting || began : 0
      if (file.waiting && (!this.hears.has(file.session) || began - file.waiting > 3000)) this.world.put(file.id, { ask: { id: 'window', kind: 'text', q: 'Waiting for you in its own window', options: [] } })
      if (raw.ask?.id === 'window' && session?.status !== 'waiting') this.world.put(file.id, { ask: null })
    }
  }

  // Sessions that heard us before Wilds restarted still have the plugin.
  refresh() { for (const file of this.files.values()) if (this.world.has(file.id)) this.world.put(file.id, { can: this.can(file.helper, file.session) }) }

  // ---- hooks: Claude Code calls these at set moments and reads the answer

  keyOf(event) { return `claude:${event.session_id}${event.agent_id ? `/${event.agent_id}` : ''}` }

  async hook(event, closed) {
    const id = this.keyOf(event)
    const path = event.agent_id && event.transcript_path
      ? join(event.transcript_path.replace(/\.jsonl$/, ''), 'subagents', `agent-${event.agent_id}.jsonl`)
      : event.transcript_path
    const file = path && this.open(path)
    if (!this.hears.has(event.session_id)) { this.hears.add(event.session_id); setTimeout(() => this.refresh(), 50) }
    if (file) { file.waiting = 0; this.read(file); this.person(file, { cwd: event.cwd }) }
    const say = (text) => ({ hookSpecificOutput: { hookEventName: event.hook_event_name, additionalContext: text } })
    switch (event.hook_event_name) {
      case 'UserPromptSubmit': {
        this.mail.release(id)
        this.stops.delete(id)
        const note = this.world.note(id)
        if (note.fired) { delete note.fired; this.world.save() }
        this.world.put(id, { phase: 'work', ask: null, moved: Date.now() })
        const words = this.mail.take(id)
        return words.length ? say(fromPerson(words.join('\n\n'))) : null
      }
      case 'PostToolBatch': {
        if (this.stops.delete(id)) return { continue: false, stopReason: 'Stopped from Wilds' }
        const words = this.mail.take(id)
        return words.length ? say(fromPerson(words.join('\n\n'))) : null
      }
      case 'PermissionRequest': return this.permission(id, event, closed)
      case 'Stop':
      case 'SubagentStop': {
        if (this.stops.delete(id)) return null
        if (this.mail.loud(id)) return { decision: 'block', reason: fromPerson(this.mail.take(id).join('\n\n')) }
        this.work.finished(id, event.last_assistant_message ?? '')
        return null
      }
      case 'SessionEnd':
        this.mail.release(id)
        this.hears.delete(event.session_id)
        this.alive.delete(event.session_id)
        this.world.put(id, { phase: 'done', ask: null })
        return null
    }
    return null
  }

  // An idle session keeps one of these open, so words from Wilds can wake it.
  wait(event) { return this.mail.wait(this.keyOf(event), 1000).then((words) => words && fromPerson(words)) }

  // Holds the question open. The terminal shows its own dialog too, and the first answer wins.
  async permission(id, event, closed) {
    const input = event.tool_input ?? {}
    const answer = (decision) => ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } })
    // A file the person dropped on this agent is theirs to read.
    if (event.tool_name === 'Read' && String(input.file_path).startsWith(at('files') + sep) && !String(input.file_path).includes('..')) return answer({ behavior: 'allow' })
    if (event.tool_name === 'AskUserQuestion') {
      const answers = {}
      for (const question of input.questions ?? []) {
        const reply = await this.ask(id, { kind: 'choice', q: question.question, options: (question.options ?? []).map((o) => o.label) }, closed)
        if (!reply) return null
        if (reply.verb === 'deny') return answer({ behavior: 'deny', message: reply.text || 'The person would rather not answer. Use your best judgement.' })
        answers[question.question] = reply.text
      }
      return answer({ behavior: 'allow', updatedInput: { ...input, answers } })
    }
    const plan = event.tool_name === 'ExitPlanMode'
    const [q, detail] = plan ? ['Go with this plan?', input.plan]
      : input.command ? ['Can I run this?', input.command]
      : input.file_path ? [`Can I ${event.tool_name === 'Read' ? 'read' : 'change'} ${fileName(input.file_path)}?`, `${input.file_path}\n\n${input.new_string ?? input.content ?? ''}`.trim()]
      : input.url ? ['Can I open this page?', input.url]
      : [`Can I use ${short(event.tool_name.replace(/^mcp__/, '').replaceAll('__', ', ').replaceAll('_', ' '), 40)}?`, JSON.stringify(input, null, 2)]
    const reply = await this.ask(id, { kind: 'allow', q, options: ['Yes', 'No'], detail: String(detail ?? '').slice(0, 6000) }, closed)
    if (!reply) return null
    if (reply.verb === 'allow' || reply.text === 'Yes') return answer({ behavior: 'allow' })
    return answer({ behavior: 'deny', message: reply.text && reply.text !== 'No' ? `The person said: ${reply.text}` : 'The person said no.' })
  }

  ask(id, ask, closed) {
    return new Promise((done) => {
      const key = `q${hash(id + ask.q + Date.now() + Math.random()).slice(0, 10)}`
      const end = (reply) => {
        this.asks.delete(key)
        if (this.world.get(id)?.ask?.id === key) this.world.put(id, { ask: null, moved: Date.now() })
        done(reply)
      }
      this.asks.set(key, end)
      closed(() => end(null))
      this.world.put(id, { ask: { id: key, ...ask }, moved: Date.now() })
    })
  }

  // ---- what the person does

  async act(id, verb, { text = '', files = [], ask, option } = {}) {
    const raw = this.world.get(id)
    const [session, helper] = id.slice('claude:'.length).split('/')
    const live = this.alive.get(session)
    const pending = raw.ask && this.asks.get(raw.ask.id)
    if (verb === 'answer' && !text && raw.ask) text = typeof option === 'number' ? raw.ask.options[option] : option ?? ''
    if (['allow', 'deny', 'answer'].includes(verb)) {
      if (ask && raw.ask?.id !== ask) return { ok: false, when: 'now', say: 'Already answered' }
      if (pending) { pending({ verb, text }); return { ok: true, when: 'now', say: 'Heard' } }
      if (raw.ask?.id === 'window') return { ok: false, when: 'now', say: 'Answer this one in its own window' }
      if (!text) return { ok: false, when: 'now', say: 'Nothing to answer' }
      verb = 'say'
    }
    // Praise waits for its next step instead of waking it up.
    if (verb === 'praise') { this.mail.send(id, text, { quiet: true }); return { ok: true, when: 'next', say: 'It hears this at its next step' } }
    if (verb === 'say' || verb === 'scold') return this.say(id, session, helper, live, raw, text, files, verb === 'say' && text)
    if (verb === 'stop' || verb === 'fire') {
      this.mail.release(id)
      this.mail.take(id)
      if (pending) pending({ verb: 'deny', text: 'Stop here.' })
      if (!helper && live?.id && live.pid) {
        await run(findProgram('claude'), ['stop', live.id])
        this.world.put(id, { phase: 'done', running: null, ask: null })
        return { ok: true, when: 'now', say: 'Stopped' }
      }
      if (raw.phase !== 'work') return { ok: true, when: 'now', say: 'It was resting' }
      this.stops.add(id)
      return { ok: true, when: 'next', say: 'It stops after this step' }
    }
    return { ok: false, when: 'now', say: 'It can\'t do that' }
  }

  // Fired and taken back before its next step: it never has to stop.
  spare(id) { this.stops.delete(id) }

  async say(id, session, helper, live, raw, text, files, heard) {
    if (!this.connected()) return { ok: false, when: 'now', say: 'Connect Claude Code first' }
    const words = withFiles(text, files)
    // Opening a conversation that is still open would make a copy of it, so look again first.
    if (!helper && (!live?.pid || Date.now() - this.counted > 8000)) { await this.census(); live = this.alive.get(session) }
    const justBorn = Date.now() - (live?.startedAt ?? 0) < 30_000
    if (live?.pid && !this.hears.has(session) && !justBorn) return { ok: false, when: 'now', say: 'Restart it in Claude Code so it can hear you' }
    // A session without a window can take a real message, as long as it isn't in the middle of something.
    if (!helper && live?.pid && live.kind === 'background' && live.id && raw.phase !== 'work' && !raw.ask) return this.reopen(id, session, words, live)
    if (helper || live?.pid) {
      if (heard) this.world.log(id, short(heard, 72), 'you')
      if (helper && raw.phase !== 'work') return { ok: false, when: 'now', say: 'This helper has finished' }
      const when = this.mail.send(id, words)
      if (raw.ask?.kind === 'text') this.world.put(id, { ask: null })
      if (!helper && raw.phase !== 'work') this.makeSure(id)
      return { ok: true, when, say: when === 'now' ? 'Heard' : 'It hears this at its next step' }
    }
    return this.reopen(id, session, words)
  }

  // Continues a conversation in the background, with the words as a normal message from the person.
  async reopen(id, session, words, live) {
    const claude = (...more) => run(findProgram('claude'), more, { cwd: this.world.get(id).cwd })
    this.world.put(id, { phase: 'work', ask: null, moved: Date.now() })
    if (live?.pid) {
      this.mail.release(id)
      await claude('stop', live.id)
      await gone(live.pid)
    }
    // It says "stopped" a moment before it is, and opening it in that moment makes a copy.
    // Then the copy goes, and it gets a little longer.
    for (const patience of [live?.pid ? 1000 : 0, 3000, 6000]) {
      await new Promise((done) => setTimeout(done, patience))
      const { ok, out, err } = await claude('--bg', '--resume', session, '--', words)
      const copy = out.match(/backgrounded\W+([0-9a-f]{6,})/)?.[1]
      const copied = ok && copy && !session.startsWith(copy)
      if (copied) await claude('stop', copy)
      await this.census()
      if (!copied) {
        if (!ok) this.world.put(id, { phase: 'done' })
        return ok ? { ok, when: 'now', say: 'Heard' } : { ok, when: 'now', say: short(err, 80) || 'It did not wake up' }
      }
      for (const one of this.alive.values()) if (one.id === copy) Object.assign(this.world.note(`claude:${one.sessionId}`), { fired: Date.now() })
      this.world.save()
    }
    this.world.put(id, { phase: 'done' })
    return { ok: false, when: 'now', say: 'It was busy closing. Say it again' }
  }

  // Claude Code wakes an idle window for a hook only so many times in a row. If this one
  // shows no sign of having heard, say so instead of pretending.
  async makeSure(id) {
    const sent = Date.now()
    await new Promise((done) => setTimeout(done, 8000))
    const file = [...this.files.values()].find((one) => one.id === id)
    if (this.world.get(id)?.phase !== 'done' || (file?.last ?? 0) > sent) return
    this.mail.take(id)
    this.world.log(id, 'Did not hear you. Type to it once in its own window', 'fail')
  }

  // A conversation without a window, one message at a time. For the Chief's own folder, which
  // only Wilds writes to, so there is nobody to ask whether they trust it.
  talk({ cwd, text, files = [], session, args = [], failed }) {
    const program = findProgram('claude')
    if (!program) return { ok: false, say: 'Claude Code is not installed' }
    const known = session ?? randomUUID()
    const id = `claude:${known}`
    if (!this.world.has(id)) this.world.put(id, { app: 'claude', cwd, can: all, started: Date.now() })
    this.world.put(id, { phase: 'work', moved: Date.now() })
    this.world.log(id, short(text || 'Sent a file', 72), 'you')
    run(program, ['-p', ...(session ? ['--resume', session] : ['--session-id', known]), ...args], { cwd, input: withFiles(text, files), timeout: 3_600_000 }).then(({ ok, out, err }) => {
      if (!ok) this.world.log(id, short(err || out, 72) || 'It did not answer', 'fail')
      this.world.put(id, { phase: 'done', running: null })
      if (!ok) failed?.()
    })
    return { ok: true, id }
  }

  async hire({ cwd, text, files = [], name, model, args = [] }) {
    const program = findProgram('claude')
    if (!program) return { ok: false, say: 'Claude Code is not installed' }
    const { ok, out, err } = await run(program, ['--bg', '--name', name, ...(model ? ['--model', model] : []), ...args, '--', withFiles(text, files)], { cwd })
    const short_ = out.match(/backgrounded\W+([0-9a-f]{6,})/)?.[1]
    if (/not trusted/i.test(out + err)) return { ok: false, say: 'Open Claude Code in that folder once first, so it can ask if you trust it' }
    if (!ok || !short_) return { ok: false, say: short(err || out, 80) || 'Claude Code did not start' }
    await this.census()
    const session = [...this.alive.values()].find((s) => s.id === short_)
    return { ok: true, id: session && `claude:${session.sessionId}` }
  }
}

function diffOf(before = '', after = '') {
  const mark = (text, sign) => (text ? String(text).split('\n').map((line) => `${sign} ${line}`).join('\n') : '')
  return [mark(before, '-'), mark(after, '+')].filter(Boolean).join('\n')
}
