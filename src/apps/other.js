// Any other agent that can run a command. It appears when it uses `wilds log` or
// `wilds show`, and hears the person in the answer to that command.
import { fromPerson, Mail, withFiles } from '../mail.js'
import { hash, short } from '../text.js'

const can = ['say', 'praise', 'scold', 'fire']

export class Other {
  id = 'other'
  name = 'Other agents'

  constructor({ world, work }) {
    Object.assign(this, { world, work })
    this.mail = new Mail()
  }

  found() { return true }
  start() {}
  stop() {}

  // Which character is speaking: a conversation we already know, or a new face.
  who({ session, cwd, as }) {
    for (const app of ['claude', 'codex', 'opencode']) if (session && this.world.has(`${app}:${session}`)) return `${app}:${session}`
    if (!as) return null
    const id = `other:${hash(`${cwd} ${as}`).slice(0, 12)}`
    if (!this.world.has(id)) this.world.put(id, { app: 'other', cwd, can, phase: 'work', task: short(as, 56), kind: as })
    return id
  }

  report({ session, cwd, as, say, image, done, ask }) {
    const id = this.who({ session, cwd, as })
    // An agent we read from its own app: the same words arrive through its record.
    if (!id && session) return { ok: true }
    if (!id) return { ok: false, say: 'Wilds does not know you yet. Add --as "<your job in three words>".' }
    this.work.told(id, { say, image, done })
    if (!id.startsWith('other:')) return { ok: true }
    // Each --done is a new claim. Approval of an earlier one does not carry over.
    const moved = this.world.now()
    this.world.put(id, {
      moved, phase: done || ask ? 'done' : 'work', changed: !!done, ...(done && { changedAt: moved }),
      ask: ask ? { id: `q${hash(id + ask).slice(0, 10)}`, kind: 'text', q: short(ask, 140), options: [] } : null,
    })
    const words = this.mail.take(id)
    return { ok: true, ...(words.length && { words: fromPerson(words.join('\n\n')) }) }
  }

  async act(id, verb, { text = '', files = [], option } = {}) {
    const raw = this.world.get(id)
    if (verb === 'fire') return { ok: true, when: 'now', say: 'Gone from here. Close it in its own app too' }
    if (verb === 'answer') { text ||= raw.ask?.options[option] ?? ''; verb = 'say' }
    if (!['say', 'praise', 'scold'].includes(verb)) return { ok: false, when: 'now', say: 'Wilds can\'t do that here' }
    this.mail.send(id, withFiles(text, files))
    if (raw.ask) this.world.put(id, { ask: null })
    return { ok: true, when: 'next', say: 'It hears this when it checks in' }
  }
}
