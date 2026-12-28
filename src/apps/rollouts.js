// The conversations Codex keeps on disk. They show who is here before anyone connects Codex.
// This only reads. Once Codex itself answers, its own word replaces all of this.
import { closeSync, openSync, readdirSync, readSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { firstLine, personWords } from '../text.js'
import { justWords } from '../mail.js'

const DAY = 86_400_000
const list = (dir) => { try { return readdirSync(dir) } catch { return [] } }
const parse = (line) => { try { return JSON.parse(line) } catch { return null } }

export class Rollouts {
  constructor(codex, dir) { Object.assign(this, { codex, dir, files: new Map() }) }

  start() { this.look(); this.timer = setInterval(() => this.look(), 5000) }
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

  look() {
    for (let day = 0; day < 8; day++) {
      const dir = this.folder(new Date(Date.now() - (day - 1) * DAY))
      for (const name of list(dir)) if (name.endsWith('.jsonl') && !this.files.has(join(dir, name))) this.files.set(join(dir, name), { at: 0, rest: '' })
    }
    for (const [path, file] of this.files) { try { this.read(path, file) } catch { this.files.delete(path) } }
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
        this.meet(file, parse(utf8(lines.shift())), lines)
      }
      const from = Math.max(file.at, size - most)
      const lines = ((from === file.at ? file.rest : '') + part(from, size)).split('\n')
      if (from !== file.at) lines.shift()
      file.at = size
      file.rest = lines.pop()
      // Newer versions tell each thing they did in one line, older ones only in pieces.
      file.items ||= lines.some((line) => line.includes('"type":"item_completed"'))
      if (file.id) for (const line of lines) this.line(file, parse(utf8(line)))
    } finally { closeSync(handle) }
  }

  meet(file, first, lines) {
    const about = first?.payload
    if (first?.type !== 'session_meta' || !about?.cwd) return
    const session = about.id ?? about.session_id
    file.id = `codex:${session}`
    const from = about.parent_thread_id ?? about.source?.subagent?.thread_spawn?.parent_thread_id
    const asked = lines.slice(0, 400).map((line) => (line.includes('"role":"user"') ? wordsOf(parse(utf8(line))?.payload) : '')).find(Boolean)
    this.codex.world.put(file.id, {
      app: 'codex', cwd: about.cwd, fromDisk: true, can: [], phase: 'done', boss: from ? `codex:${from}` : null, kind: about.agent_role ?? '', nick: about.agent_nickname,
      started: Date.parse(about.timestamp ?? first.timestamp) || Date.now(), ...(asked && { task: firstLine(justWords(asked), 56), taskFromPrompt: true }),
    })
  }

  line(file, entry) {
    const { work, world } = this.codex
    const { id } = file, p = entry?.payload
    if (!p || !world.has(id)) return
    const t = Date.parse(entry.timestamp) || Date.now()
    if (entry.type === 'turn_context' && p.model) world.put(id, { model: p.model })
    if (entry.type === 'event_msg') {
      if (p.type === 'task_started') { file.running = true; world.put(id, { phase: 'work', moved: t }) }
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

const utf8 = (text = '') => Buffer.from(text, 'latin1').toString('utf8')
const wordsOf = (message) => {
  const words = personWords((message?.content ?? []).filter((one) => one.type === 'input_text').map((one) => one.text).join('\n'))
  return /^# AGENTS\.md/.test(words) ? '' : words
}
