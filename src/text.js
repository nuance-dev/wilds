// Turning what agents do into a few plain words.
import { createHash } from 'node:crypto'
import { basename } from 'node:path'

export const hash = (text) => createHash('sha1').update(String(text)).digest('hex')
export const seedOf = (text) => parseInt(hash(text).slice(0, 8), 16) / 0xffffffff

export function short(text, most = 64) {
  const line = String(text ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ')
    .replace(/[*`#>]+/g, '').replace(/(^|\s)_+|_+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim()
  if (line.length <= most) return line
  const cut = line.slice(0, most - 1)
  const space = cut.lastIndexOf(' ')
  return (space > most * 0.6 ? cut.slice(0, space) : cut) + '…'
}

// Addresses and long paths are for computers. A person reads where they lead.
const placeOf = (url) => {
  try {
    const { hostname, pathname, port } = new URL(url), way = pathname.split('/').filter(Boolean)
    if (/^(localhost|127\.0\.0\.1)$/.test(hostname)) return `localhost${port && `:${port}`}`
    return /^(www\.)?(github|gitlab)\.com$/.test(hostname) && way.length > 1 ? way[1].replace(/\.git$/, '') : hostname.replace(/^www\./, '')
  } catch { return '' }
}
export const readable = (text) => String(text ?? '')
  .replace(/!?\[([^\]\n]*)\]\((?:<[^>\n]*>|[^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)/g, '$1')
  .replace(/<?\bhttps?:\/\/[^\s<>"'`)\]]+>?/gi, (url) => { const [, open, address, end] = url.match(/^(<?)(.*?)([.,;:!?]*)>?$/); return placeOf(address) + end })
  .replace(/(^|[\s("'`])(?:file:\/\/)?(?:~|[A-Za-z]:)?(?:[\\/][\w@%+.-]+){2,}[\\/]?(?=$|[\s)"'`,;:!?.])/g, (path, before) => before + basename(path.trim().replaceAll('\\', '/').replace(/["'`(]/g, '')))
  .replace(/(^|[\s("'`])(?:\.{0,2}[\w@%+.-]*\/)+([\w@%+.-]+\.[a-z]\w{0,4})(?=$|[\s)"'`,;:!?.])/gi, '$1$2')

// Words a person would say, and not data, code or what a program printed.
export const isSpeech = (line) => {
  const text = String(line ?? '').trim(), letters = text.match(/[\p{L}\p{M}]/gu)?.length ?? 0
  return letters > 1 && letters / text.replace(/\s/g, '').length > 0.6
    && !/^([{}<>$|\\/]|\[["{\d[]|[\w-]+=\S|["'][\w-]+["']\s*:|(at|import|const|let|var|function|export|return)\s.*[;{]|(npm|yarn|pnpm|error|warn(ing)?|info|debug|traceback)[\s:!]+(err|warn|info|\(|\[|\w+\/))/i.test(text)
    && !/^\S+\.[a-z]\w{0,4}$|[;{}]$|=>|\S{45,}/.test(text)
}

// The part of a message a person reads first.
export function firstLine(text, most) {
  const lines = String(text ?? '').replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, '').split('\n').map((l) => readable(l).trim()).filter((l) => l && !/^([-=*_#`~|:\s]+|<[^>]+>)$/.test(l))
  const line = lines.find(isSpeech) ?? lines[0]
  const sentence = line?.match(/^.{12,}?[.!?](?=\s|$)/)?.[0]
  return short(sentence ?? line ?? '', most)
}

const checks = /\b(test|tests|vitest|jest|pytest|rspec|playwright|cypress|tsc|typecheck|type-check|lint|eslint|clippy|ruff|mypy|verify|e2e|(go|cargo|swift|dotnet|mvn|gradle|gradlew|make|ctest|phpunit|xcodebuild)\s+(test|check|vet|build))\b/i
export const isCheck = (command) => checks.test(String(command))

const commands = [
  [/\bgit\s+commit\b/, 'Saved the work'], [/\bgit\s+push\b/, 'Sent it up'], [/\bgit\s+(status|diff|log|show)\b/, 'Looked at the changes'],
  [/\bgh\s+pr\s+create\b/, 'Opened a pull request'], [/\b(npm|pnpm|yarn|bun)\s+(i|install|add|ci)\b|\bpip3?\s+install\b|\bbrew\s+install\b/, 'Got the parts it needs'],
  [/\b(npm|pnpm|yarn|bun)\s+(run\s+)?(dev|start)\b/, 'Started it up'], [/\bbuild\b/, 'Built it'],
  [/^\s*(ls|find|tree|pwd|du|wc)\b/, 'Looked around'], [/^\s*(cat|head|tail|sed -n|less)\b/, 'Read a file'],
  [/^\s*(rg|grep|ag)\b/, 'Searched the files'], [/\b(curl|wget)\b/, 'Fetched something'], [/^\s*(rm|trash)\b/, 'Cleared something away'],
]
// Some apps wrap what they run in a shell: bash -lc '…'
export const unwrap = (command) => String(command ?? '').replace(/^\S*\b(?:ba|z)?sh\s+-l?c\s+(['"]?)([\s\S]*)\1$/, '$2')

// `wilds log "words"` or `wilds show file "words"` inside a command an agent ran.
export function ownWords(command) {
  const found = unwrap(command).match(/(?:^|[\s;&/\\])wilds(?:\.cmd)?["']?\s+(log|show)\s+([^\n;&|]*)/)
  if (!found) return null
  const words = [], on = {}
  const parts = [...found[2].matchAll(/"((?:\\.|[^"\\])*)"|'([^']*)'|(\S+)/g)].map((part) => part[1]?.replace(/\\(.)/g, '$1') ?? part[2] ?? part[3])
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === '--as' || parts[i] === '--ask') on[parts[i].slice(2)] = parts[++i]
    else if (parts[i] === '--done') on.done = true
    else words.push(parts[i])
  }
  return { image: found[1] === 'show' ? words.shift() : undefined, say: words.join(' '), ...on }
}

export function sayCommand(command, ok = true) {
  const text = unwrap(command).replace(/^cd\s+\S+\s*(&&|;)\s*/, '')
  if (isCheck(text)) return ok ? 'Checked it: passed' : 'Checked it: failed'
  const known = commands.find(([test]) => test.test(text))
  if (known) return known[1]
  const program = text.trim().split(/\s+/).find((word) => !/=/.test(word)) ?? 'something'
  return `Ran ${short(basename(program), 24)}`
}

export const fileName = (path) => short(basename(String(path ?? '').replaceAll('\\', '/')), 32)
export const isImage = (path) => /\.(png|jpe?g|webp|gif|avif)$/i.test(path)
export const isVideo = (path) => /\.(mp4|webm|mov)$/i.test(path)
export const isPage = (path) => /\.html?$/i.test(path)
export const isSound = (path) => /\.(mp3|wav|m4a|ogg|webm|flac)$/i.test(path)

// Files an agent mentions that a person would want to see.
export function seenFiles(text) {
  const all = String(text ?? '').slice(0, 20_000)
  // From each ending, read back to where the path could have begun.
  const found = [...all.matchAll(/\.(?:png|jpe?g|webp|gif|avif|mp4|webm|mov)\b/gi)].slice(0, 12)
    .map((ending) => all.slice(Math.max(0, ending.index - 240), ending.index).match(/(?:[A-Za-z]:)?[\w@%+~ ./\\-]*$/)[0] + ending[0])
  // Paths may hold spaces, and so do sentences: offer every reading, and only real files get shown.
  const readings = (words) => words.trim().split(' ').map((_, i, all) => all.slice(i).join(' ')).filter((path) => path.length > 4)
  return [...new Set(found.flatMap(readings))].slice(0, 60)
}

// Addresses of something the agent is running on this computer.
export function localPages(text) {
  const found = String(text ?? '').slice(0, 20_000).match(/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):\d{2,5}(?:\/[\w./-]*)?/gi)
  // Only addresses that look like a page, so nothing else on the computer gets called.
  return [...new Set((found ?? []).filter((url) => /:\d+(\/|\/[\w./-]*(\/|\.html?))?$/.test(url)).map((url) => url.replace('127.0.0.1', 'localhost').replace('[::1]', 'localhost')))]
}

// Apps wrap what a person typed in blocks of their own: <context>…</context> before it, or
// <message>…</message> around it. This finds the person's words, or nothing if there are none.
const machine = /^(system|command|local-command|bash|task-notification|environment|user_instructions|skills?_|permissions|instructions$|turn_aborted|ide_|session|project-memory|user_memory|memory|subagent|hook|function|tool|agent-|recommended|attached|available|teammate|coordinator|relay|peer|project_|artifact-)/i
// Words inside a wrapper have their signs written as codes, sometimes twice over.
const signs = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function plain(text) {
  for (let i = 0; i < 3 && /&(#\d+|#x[\da-f]+|amp|lt|gt|quot|apos|nbsp);/i.test(text); i++) {
    text = text.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi, (all, n, x, name) => (name ? signs[name.toLowerCase()] : String.fromCodePoint(Math.min(n ? Number(n) : parseInt(x, 16), 0x10ffff))))
  }
  return text
}

export function personWords(text) {
  const all = String(text ?? '').slice(0, 200_000).trim()
  const people = [...all.matchAll(/<(message|cited)\b[^>]*(?:from="human"|author="user")[^>]*>/g)]
  const typed = people.find(([tag]) => tag.includes('trigger="true"')) ?? people.at(-1)
  if (typed) {
    const from = typed.index + typed[0].length, to = all.indexOf(`</${typed[1]}`, from)
    return plain(all.slice(from, to < 0 ? undefined : to)).trim()
  }
  const order = all.match(/^<command-(?:name|message)>[\s\S]{0,400}?<command-args>([\s\S]*?)<\/command-args>/)
  if (order) return order[1].trim()
  let rest = all
  const blocks = []
  for (let i = 0; i < 60; i++) {
    const open = rest.match(/^<([A-Za-z][\w:-]*)(?:\s[^<>]*)?(\/?)>/)
    if (!open) break
    const from = open[0].length, close = open[2] ? from : rest.indexOf(`</${open[1]}`, from)
    if (close < 0) { rest = rest.slice(from).trim(); continue }
    if (!machine.test(open[1]) && !open[2]) blocks.push(rest.slice(from, close))
    rest = rest.slice(open[2] ? from : rest.indexOf('>', close) + 1 || rest.length).trim()
  }
  if (rest) return rest
  for (const block of blocks.reverse()) { const words = block.length < all.length ? personWords(block) : ''; if (words) return words }
  return ''
}
