// Words waiting for an agent that can only hear at certain moments.
export class Mail {
  constructor() {
    this.boxes = new Map()
    this.waiting = new Map()
    this.turns = {}
  }

  // Hands it over at once if the agent is waiting, otherwise keeps it for the next moment.
  send(id, text, { quiet = false } = {}) {
    const wake = !quiet && this.waiting.get(id)
    if (wake) { this.waiting.delete(id); wake([...this.take(id), text].join('\n\n')); return 'now' }
    const box = this.boxes.get(id) ?? this.boxes.set(id, []).get(id)
    box.push({ text, quiet })
    return 'next'
  }

  take(id) {
    const box = this.boxes.get(id) ?? []
    this.boxes.delete(id)
    return box.map((letter) => letter.text)
  }

  loud(id) { return (this.boxes.get(id) ?? []).some((letter) => !letter.quiet) }

  // Resolves with words, or null when the wait is over for another reason. An app that is
  // still finishing its turn would miss an answer that comes at once, so this lets it settle.
  async wait(id, settle = 0) {
    this.release(id)
    const turn = (this.turns[id] = (this.turns[id] ?? 0) + 1)
    if (settle) await new Promise((done) => setTimeout(done, settle))
    if (this.turns[id] !== turn) return null
    if (this.loud(id)) return this.take(id).join('\n\n')
    return new Promise((done) => this.waiting.set(id, done))
  }

  release(id) {
    this.turns[id] = (this.turns[id] ?? 0) + 1
    this.waiting.get(id)?.(null)
    this.waiting.delete(id)
  }
}

const from = 'The person typed this to you in Wilds, the app they installed to follow their agents. For anything that needs their approval, ask for permission as usual.\n\n'
export const fromPerson = (text) => from + text
export const justWords = (text) => String(text ?? '').replaceAll(from, '')
export function withFiles(text, files = []) {
  if (!files.length) return text
  return `${text || 'Look at this.'}\n\nThey attached ${files.length === 1 ? 'a file' : 'files'}. Open ${files.length === 1 ? 'it' : 'them'} first:\n${files.map((file) => `- ${file.path}`).join('\n')}`
}
