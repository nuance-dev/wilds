// One agent's whole story, told once for whoever asks. A Tape stands in for the World while
// a conversation is read again from its start, so nothing on show changes.
import { firstLine, short } from './text.js'
import { Work } from './work.js'

export class Tape {
  constructor() { this.raw = new Map(); this.lines = [] }
  now() { return Date.now() }
  has(id) { return this.raw.has(id) }
  get(id) { return this.raw.get(id) }
  note() { return {} }
  touch() {}
  sized() {}

  put(id, facts) {
    const raw = this.raw.get(id) ?? { id, log: this.lines, shots: [], turns: 0, moved: 0, started: facts.started }
    this.raw.set(id, Object.assign(raw, { root: facts.cwd ?? raw.root }, facts))
    return raw
  }

  log(id, say, kind = 'say', { t = Date.now(), group } = {}) {
    const last = this.lines.at(-1)
    if (!say) return
    if (group && last?.group === group.id) Object.assign(last, { t, count: last.count + 1, say: group.many(last.count + 1) })
    else if (last?.say === say) last.t = t
    else this.lines.push({ t, say: short(say, 72), kind, group: group?.id, count: 1 })
  }

  // What it made sits at the moment it was made.
  shot(id, shot) {
    if (!shot.src || shot.seen) return
    const last = this.lines.at(-1)
    if (last && !last.shots?.some((one) => one.id === shot.id)) (last.shots ??= []).push(shot)
  }

  told(t, first) {
    const lines = this.lines.slice(-2000).map(({ t, say, kind, text, shots }) => ({ t, say, kind, ...(text && { text }), ...(shots && { shots }) }))
    if (first && lines[0]?.t > t + 1000) lines.unshift({ t, say: first, kind: 'you' })
    return lines
  }
}

// Keeps the full words too, and doesn't look again at pictures it only passed through.
export class Recorder extends Work {
  image() {}
  page() {}
  words(text) { const last = this.world.lines.at(-1); if (last && String(text).trim().length > last.say.length) last.text = String(text).trim().slice(0, 4000) }
  asked(id, text, t) { super.asked(id, text, t); this.words(text) }
  said(id, text, t) { this.world.log(id, firstLine(text, 72), 'say', { t }); if (String(text).trim()) this.words(text) }
  finished(id, text, t) { super.finished(id, text, t); if (String(text).trim()) this.words(text) }
}
