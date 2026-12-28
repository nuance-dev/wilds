// The conversations Codex keeps on disk. They show who is here before anyone connects Codex.
// This only reads. Once Codex itself answers, its own word replaces all of this.
import { closeSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { firstLine, personWords, short } from '../text.js'
import { backwards, folderIn, readStart } from '../home.js'
import { justWords } from '../mail.js'

const DAY = 86_400_000
const mark = /"type":\s*"(task_started|task_complete|turn_aborted)"/
const list = (dir) => { try { return readdirSync(dir) } catch { return [] } }
const parse = (line) => { try { return JSON.parse(line) } catch { return null } }

export class Rollouts {
  constructor(codex, dir) { Object.assign(this, { codex, dir, files: new Map() }) }

  start() { this.timer = setInterval(() => this.look(), 5000); return (this.ready = this.look()) }
  stop() { clearInterval(this.timer) }

  // Codex answers for these itself now, so what was only read about them goes.
  leave(ids) {
    if (this.left) return
    this.left = true
    this.stop()
    const read = new Set([...this.files.values()].map((file) => file.id))
    for (const id of ids) if (read.has(id)) Object.assign(this.codex.world.get(id) ?? {}, { log: [], shots: [], did: {}, turns: 0, ask: null })
    this.files.clear()
  }

  // Goes by the last change, not the start: a conversation can go on for weeks. The newest
  // folders are looked at each time, all of them once a minute.
  look() { return (this.looking ??= this.lookAgain().finally(() => { this.looking = null })) }

  async lookAgain() {
    const now = Date.now(), whole = now - (this.whole ?? 0) > 60_000
    if (whole) this.whole = now
    const days = whole
      ? list(this.dir).flatMap((year) => list(join(this.dir, year)).flatMap((month) => list(join(this.dir, year, month)).map((day) => join(this.dir, year, month, day))))
      : [0, 1, -1].map((day) => this.folder(new Date(now + day * DAY)))
    const fresh = []
    for (const dir of days) for (const name of list(dir)) {
      const path = join(dir, name)
      if (!name.endsWith('.jsonl') || this.files.has(path)) continue
      try { const { mtimeMs } = statSync(path); if (now - mtimeMs < 8 * DAY) fresh.push([path, mtimeMs]) } catch {}
    }
    this.titles()
    const read = (path, file) => { try { this.read(path, file) } catch { this.files.delete(path) } }
    for (const [path, file] of this.files) read(path, file)
    await this.codex.world.read(fresh.sort((a, b) => a[1] - b[1]).slice(-600), ([path]) => { const file = { at: 0, rest: '' }; this.files.set(path, file); read(path, file) })
    if (!fresh.length) return
    const helpers = new Map()
    for (const { boss } of this.files.values()) if (boss) helpers.set(boss, (helpers.get(boss) ?? 0) + 1)
    for (const [boss, count] of helpers) if (this.codex.world.has(boss) && this.codex.world.get(boss).helpers !== count) this.codex.world.put(boss, { helpers: count })
  }

  // Every conversation of the last month that was not read yet, helpers aside.
  older() {
    const now = Date.now(), files = []
    const folder = (path) => {
      let start = readStart(path, 8_000)
      if (!start.includes('"source"')) start = readStart(path, 200_000).split('\n')[0]
      return /"(parent_thread_id|subagent)":\s*["{]/i.test(start) ? null : folderIn(path)
    }
    const open = (path, most) => { const file = { at: 0, rest: '' }; this.files.set(path, file); this.read(path, file, most); return file.id }
    for (const year of list(this.dir)) for (const month of list(join(this.dir, year))) for (const day of list(join(this.dir, year, month))) {
      const dir = join(this.dir, year, month, day)
      for (const name of list(dir)) {
        const path = join(dir, name)
        if (!name.endsWith('.jsonl') || this.files.has(path)) continue
        try { const { mtimeMs: t } = statSync(path); if (now - t < 35 * DAY) files.push({ t, folder: () => folder(path), open: (most) => open(path, most) }) } catch {}
      }
    }
    return files
  }

  // The names Codex gives conversations itself.
  titles() {
    const path = join(this.dir, '..', 'session_index.jsonl')
    try {
      const { mtimeMs } = statSync(path)
      if (mtimeMs === this.named) return
      this.named = mtimeMs
      this.title = new Map(readFileSync(path, 'utf8').split('\n').map(parse).filter(Boolean).map((one) => [one.id, one.thread_name]))
    } catch { this.title ??= new Map() }
  }

  // Its name ends with its id, and the id begins with the time it was made.
  find(id) {
    const born = parseInt(id.replace(/-/g, '').slice(0, 12), 16)
    for (const day of [0, -1, 1]) {
      const dir = this.folder(new Date(born + day * DAY)), name = list(dir).find((one) => one.endsWith(`${id}.jsonl`))
      if (name) return join(dir, name)
    }
    return null
  }

  folder(date) { return join(this.dir, String(date.getFullYear()), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')) }

  read(path, file, most = 300_000) {
    const { size, mtimeMs } = statSync(path)
    // Nothing written for hours means it was closed in the middle of something.
    if (file.at && file.running && Date.now() - mtimeMs > 3 * 3_600_000) { file.running = false; this.codex.world.put(file.id, { phase: 'done', running: null }) }
    if (size <= file.at) return
    const handle = openSync(path, 'r')
    const part = (from, to) => { const bytes = Buffer.alloc(to - from); readSync(handle, bytes, 0, bytes.length, from); return bytes.toString('latin1') }
    try {
      if (!file.at) {
        // Who it is and what it was asked first are at the beginning.
        const lines = part(0, Math.min(size, 300_000)).split('\n')
        this.meet(file, parse(utf8(lines.shift())), lines, () => (size > 300_000 ? part(300_000, Math.min(size, 3_000_000)).split('\n') : []))
      }
      const from = Math.max(file.at, size - most)
      const lines = ((from === file.at ? file.rest : '') + part(from, size)).split('\n')
      const cut = from !== file.at
      if (cut) lines.shift()
      file.at = size
      file.rest = lines.pop()
      // Newer versions tell each thing they did in one line, older ones only in pieces.
      file.items ||= lines.some((line) => line.includes('"type":"item_completed"'))
      // A turn can be longer than the part that is read. Whether one runs, and since when, is further back.
      if (cut && file.id && !lines.some((line) => mark.test(line)) && Date.now() - mtimeMs < 3 * 3_600_000) {
        const entry = backwards(path, from, (line) => (mark.test(line) ? parse(line) : undefined))
        if (entry) this.line(file, entry)
      }
      if (file.id) for (const line of lines) this.line(file, parse(utf8(line)))
    } finally { closeSync(handle) }
  }

  meet(file, first, lines, more = () => []) {
    const about = first?.payload
    if (first?.type !== 'session_meta' || !about?.cwd) return
    const session = about.id ?? about.session_id
    file.id = `codex:${session}`
    const from = about.parent_thread_id ?? about.source?.subagent?.thread_spawn?.parent_thread_id
    file.boss = from ? `codex:${from}` : null
    const title = this.title?.get(session)
    const task = title ? firstLine(title, 56) : jobOf(about) ?? (firstAsked(lines) || firstAsked(more()))
    this.codex.world.put(file.id, {
      app: 'codex', cwd: about.cwd, fromDisk: true, can: [], phase: 'done', boss: file.boss, kind: about.agent_role ?? '', nick: about.agent_nickname,
      started: Date.parse(about.timestamp ?? first.timestamp) || Date.now(), ...(task && { task, taskFromPrompt: !title && !from }),
    })
  }

  line(file, entry) {
    const { work, world } = this.codex
    const { id } = file, p = entry?.payload
    if (!p || !world.has(id)) return
    const t = Date.parse(entry.timestamp) || Date.now()
    if (entry.type === 'turn_context' && p.model) world.put(id, { model: p.model })
    if (entry.type === 'event_msg') {
      if (p.type === 'task_started') { file.running = true; world.put(id, { phase: 'work', turn: t, moved: t }) }
      if (p.type === 'item_completed' && p.item) this.codex.item(id.slice(6), asLive(p.item), t)
      if (p.type === 'task_complete') { file.running = false; work.finished(id, p.last_agent_message ?? '', t) }
      if (p.type === 'turn_aborted') { file.running = false; world.put(id, { phase: 'done', ask: null }); world.log(id, 'Stopped', 'fail', { t }) }
    }
    if (entry.type !== 'response_item' || file.items) return
    if (p.type === 'message' && p.role === 'user') { const words = wordsOf(p); if (words) work.asked(id, words, t) }
    if (p.type === 'message' && p.role === 'assistant') work.said(id, (p.content ?? []).map((one) => one.text ?? '').join('\n'), t)
    if (p.type === 'function_call' || p.type === 'local_shell_call') {
      const input = parse(p.arguments) ?? p.action ?? {}
      const command = input.cmd ?? input.command
      if (command) (file.calls ??= new Map()).set(p.call_id, Array.isArray(command) ? command.at(-1) : command)
      else if (p.name === 'view_image' && input.path) work.file(id, input.path, t)
    }
    if (p.type === 'function_call_output' && file.calls?.has(p.call_id)) {
      const output = typeof p.output === 'string' ? p.output : p.output?.content ?? ''
      const code = String(output).match(/exited with code (\d+)|"exit_code":\s*(\d+)/)
      work.ran(id, file.calls.get(p.call_id), { ok: !code || (code[1] ?? code[2]) === '0', output: String(output).split(/^Output:\n/m).at(-1), t })
      file.calls.delete(p.call_id)
    }
    if (p.type === 'custom_tool_call' && p.name === 'apply_patch') {
      for (const [, , path] of String(p.input ?? '').matchAll(/^\*\*\* (Add|Update) File: (.+)$/gm)) work.changed(id, path.trim(), { diff: String(p.input).slice(0, 2400), t })
    }
    if (p.type === 'web_search_call') work.looked(id, 'Looked it up', t)
  }
}

// On disk a thing is written a little differently than Codex tells it live.
function asLive(item) {
  const path = (one) => { try { return String(one).startsWith('file:') ? fileURLToPath(one) : one } catch { return one } }
  const type = item.type[0].toLowerCase() + item.type.slice(1)
  if (type === 'userMessage') return { type, content: (item.content ?? []).map((one) => ({ ...one, type: one.type?.[0].toLowerCase() + one.type?.slice(1).replace(/_i/, 'I') })) }
  if (type === 'agentMessage') return { type, phase: item.phase, text: (item.content ?? []).map((one) => one.text ?? '').join('\n') }
  if (type === 'commandExecution') return { type, command: [item.command].flat().at(-1) ?? '', exitCode: item.exit_code, aggregatedOutput: item.aggregated_output, commandActions: (item.parsed_cmd ?? []).map((one) => ({ ...one, type: one.type === 'list_files' ? 'listFiles' : one.type })) }
  if (type === 'fileChange') return { type, changes: Array.isArray(item.changes) ? item.changes : Object.entries(item.changes ?? {}).map(([name, one]) => ({ path: path(name), diff: one.unified_diff ?? one.content ?? '' })) }
  if (type === 'imageView') return { type, path: path(item.path) }
  if (type === 'extension') return item.savedPath ? { type: 'imageGeneration', savedPath: path(item.savedPath) } : { type: 'webSearch' }
  if (type === 'mcpToolCall') return { type, server: item.server ?? 'a tool' }
  return { ...item, type }
}

// A helper's job is a short name at the end of its path, such as /root/check_the_links.
export function jobOf(about) {
  const path = about?.agent_path ?? about?.source?.subagent?.thread_spawn?.agent_path ?? about?.source?.subAgent?.thread_spawn?.agent_path
  const words = String(path ?? '').split('/').at(-1).replace(/[-_]+/g, ' ').trim()
  return words && words !== 'root' ? short(words[0].toUpperCase() + words.slice(1), 56) : null
}

function firstAsked(lines) {
  for (const line of lines) {
    if (!line.includes('"role":"user"') && !line.includes('"UserMessage"')) continue
    const p = parse(utf8(line))?.payload
    const words = p?.type === 'item_completed' ? wordsOf({ content: p.item?.content?.map((one) => ({ type: 'input_text', text: one.text ?? '' })) }) : wordsOf(p)
    if (words) return firstLine(justWords(words), 56)
  }
  return ''
}

const utf8 = (text = '') => Buffer.from(text, 'latin1').toString('utf8')
const wordsOf = (message) => {
  const words = personWords((message?.content ?? []).filter((one) => one.type === 'input_text').map((one) => one.text).join('\n'))
  return /^# AGENTS\.md/.test(words) ? '' : words
}
