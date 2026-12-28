// Words waiting for an agent that can only hear at certain moments.
export class Mail {
  constructor() {
    this.boxes = new Map()
    this.waiting = new Map()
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

  // Resolves with words, or null when the wait is over for another reason.
  wait(id) {
    this.release(id)
    if (this.loud(id)) return Promise.resolve(this.take(id).join('\n\n'))
    return new Promise((done) => this.waiting.set(id, done))
  }

  release(id) {
    this.waiting.get(id)?.(null)
    this.waiting.delete(id)
  }
}

const from = 'Message from the person you work for, sent through Wilds:\n\n'
export const fromPerson = (text) => from + text
export const justWords = (text) => String(text ?? '').replaceAll(from, '')
export function withFiles(text, files = []) {
  if (!files.length) return text
  return `${text || 'Look at this.'}\n\nThey attached ${files.length === 1 ? 'a file' : 'files'}. Open ${files.length === 1 ? 'it' : 'them'} first:\n${files.map((file) => `- ${file.path}`).join('\n')}`
}
