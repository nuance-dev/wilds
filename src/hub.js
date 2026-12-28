// Everything the person can do, whichever app the agent lives in.
import { existsSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { Claude } from './apps/claude.js'
import { Codex } from './apps/codex.js'
import { OpenCode } from './apps/opencode.js'
import { Other } from './apps/other.js'
import { Chief } from './chief.js'
import { connections } from './connect.js'
import { Gallery } from './gallery.js'
import { at, folder } from './home.js'
import { means } from './means.js'
import { Media } from './media.js'
import { nameFor } from './people.js'
import { answered, isBusy } from './outside.js'
import { openFile, openLink } from './run.js'
import { firstLine, hash } from './text.js'
import { Work } from './work.js'
import { chiefId, World } from './world.js'

const roleWords = {
  lead: 'You lead this piece of work: split it, hand parts out, and join the results.',
  scout: 'You find things out. Come back with what is true, where you saw it, and what is still unknown.',
  maker: 'You build it, and run it to see it work.',
  painter: 'You decide how it looks. Look at it with your own eyes before you say it is done.',
  writer: 'You put it in words, as few as it takes.',
  judge: 'You check other people\'s work. Try to break it, and show proof either way.',
  keeper: 'You keep it running. Prefer steps that can be undone.',
}
// How long the page waits for files outside the conversations, counted from the start.
const patience = 2500
const finish = 'When you finish, say in one line what is done and what proves it.'

export class Hub {
  constructor() {
    this.world = new World()
    this.media = new Media()
    this.work = new Work(this.world, this.media)
    this.gallery = new Gallery(this.world, this.media)
    this.files = new Map()
    this.connections = connections()
    this.apps = [Claude, Codex, OpenCode, Other].map((App) => {
      const parts = { world: this.world, work: this.work }
      const app = new App({ ...parts, connected: () => !!this.connections[app?.id]?.on })
      return app
    })
    this.chief = new Chief(this)
  }

  // The page can already be open. It hears how far the reading is, and then who is here.
  async start() {
    const until = performance.now() + patience
    let open
    this.world.open = new Promise((done) => { open = done })
    this.world.reading = { done: 0, total: 0 }
    this.timers = [setInterval(() => this.world.tick(), 5000), setInterval(() => this.describe(), 15_000)]
    this.describe()
    await Promise.all(this.apps.map((app) => app.found() && app.start()))
    await this.world.older(this.apps.flatMap((app) => app.older?.() ?? []))
    // Names and pictures from the projects' own folders usually take a moment. If not, they come later.
    for (let i = 0; i < 3; i++) { this.world.flush(); await answered(Math.max(0, until - performance.now())) }
    this.world.reading = null
    open()
    this.world.tick()
    this.world.schedule()
    this.gallery.start()
  }

  stop() {
    this.timers?.forEach(clearInterval)
    this.gallery.stop()
    for (const app of this.apps) app.stop()
    this.world.saveNow()
  }

  describe() {
    this.world.apps = this.apps.map((app) => {
      const here = app.found()
      const on = here && !!this.connections[app.id]?.on
      return { id: app.id, name: app.name, state: on || app.id === 'other' ? 'on' : here ? 'off' : 'missing', means: means[app.id] }
    })
    return this.world.apps
  }

  // After connecting or disconnecting an app.
  reconnect() {
    this.connections = connections()
    this.describe()
    for (const app of this.apps) { if (app.found() && !app.timer && !app.timers) app.start(); app.refresh?.() }
  }

  app(id) { return this.apps.find((app) => app.id === id) }
  appOf(agent) { return this.app(this.world.get(agent)?.app) }

  // ---- files the person pastes, drops, records

  keepFile(bytes, type, name) {
    const ending = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'audio/mpeg': '.mp3', 'audio/wav': '.wav', 'audio/mp4': '.m4a', 'audio/webm': '.webm', 'audio/ogg': '.ogg', 'application/pdf': '.pdf', 'text/plain': '.txt' }[type.split(';')[0]]
    const clean = String(name ?? '').replace(/[^\p{L}\p{N}._ -]+/gu, '').replace(/^\.+/, '').slice(-60)
    const id = hash(bytes.length + String(Date.now()) + Math.random()).slice(0, 16)
    const path = join(folder(at('files', id)), clean && extname(clean) ? clean : `${clean || 'file'}${ending ?? ''}`)
    writeFileSync(path, bytes, { mode: 0o600 })
    this.files.set(id, { path, type })
    return id
  }

  // ---- the person's actions

  async act(id, verb, { text = '', files = [], ask, option } = {}) {
    if (verb === 'rehire') return this.rehire(id)
    const agent = this.world.agents.get(id)
    if (!agent) return { ok: false, when: 'now', say: 'It is gone' }
    text = String(text ?? '').slice(0, 50_000)
    if (id === chiefId && !this.chief.agent()) return verb === 'say' ? this.tell(text, files) : { ok: false, when: 'now', say: 'Say something first' }
    if (verb === 'accept') return this.world.accept(id)
    const real = id === chiefId ? this.chief.agent() : id
    const app = this.appOf(real)
    const opened = files.map((file) => this.files.get(file)).filter(Boolean)
    if (verb === 'replace') return this.replace(id, text)
    if (verb === 'praise' || verb === 'scold') {
      this.world.judge(real, verb)
      this.world.log(real, text || (verb === 'praise' ? 'Great job' : 'Not good enough'), 'you')
      text = verb === 'praise' ? `You're doing a great job.${text ? ` ${text}` : ''} Keep going like this.` : `This isn't good enough.${text ? ` ${text}` : ''} Look at your last piece of work again, find what is wrong and fix it.`
    }
    const result = await app.act(real, verb, { text, files: opened, ask, option })
    if (verb === 'fire' && result.ok) {
      Object.assign(this.world.note(real), { fired: Date.now() })
      this.world.save()
      this.world.touch(real)
    }
    return result
  }

  // Fired by mistake. Its conversation never left, so it only has to be shown again.
  // One that was told to stop but had not yet carries on.
  rehire(id) {
    const raw = this.world.get(id), note = this.world.kept.agents[id]
    if (!raw || !note?.fired) return { ok: false, when: 'now', say: 'It is gone' }
    delete note.fired
    note.back = this.world.now()
    this.appOf(id)?.spare?.(id)
    this.world.save()
    this.world.touch(id)
    return { ok: true, when: 'now', say: 'Back again' }
  }

  // Everything an agent did, from the start, read only when someone asks.
  // What is outside the conversation gets a moment to answer, and then it is told again with that.
  async history(id) {
    const before = this.story(id)
    if (!isBusy()) return before
    await answered(3000)
    return this.story(id)
  }
  story(id) {
    const real = id === chiefId ? this.world.kept.chief : id
    const raw = this.world.get(real)
    if (!raw) return []
    const all = this.appOf(real)?.history?.(real, this.media)
    return all?.length ? all : raw.log.map(({ t, say, kind }) => ({ t, say, kind }))
  }

  // A piece of work opens in the person's own app for it, a project as its folder,
  // and an agent's own conversation where its app has a link for that.
  open(id) {
    if (this.world.has(id)) {
      const raw = this.world.get(id)
      return openLink(this.appOf(id)?.door?.(id), raw.root ?? raw.cwd)
    }
    const path = this.world.roots.get(id) ?? this.media.pathOf(id)
    if (path) return existsSync(path) ? openFile(path) : { ok: false, when: 'now', say: 'It is gone' }
    const live = [...this.world.projects.values()].flatMap((project) => project.works).find((shot) => shot.id === id && /^http:\/\/localhost:/.test(shot.src ?? ''))
    return live ? openFile(live.src) : { ok: false, when: 'now', say: 'Nothing to open' }
  }

  async replace(id, text) {
    const agent = this.world.agents.get(id)
    const raw = this.world.get(id)
    const cwd = raw.cwd
    const story = raw.log.slice(-12).map((line) => `- ${line.say}`).join('\n')
    const handover = [
      `You are taking over from another agent. Its job: ${raw.task}`,
      story && `What it did last:\n${story}`,
      text ? `Why you are here: ${text}` : 'The person was not happy with how it went, so look at it fresh before you trust any of it.',
      'Read the current state of the files first. They are the truth, not this summary.',
    ].filter(Boolean).join('\n\n')
    const hired = await this.hire({ cwd, app: raw.app, role: agent.role, text: handover, task: raw.task, boss: raw.boss })
    if (!hired.ok) return hired
    await this.act(id, 'fire')
    return { ...hired, say: 'Taking over' }
  }

  async hire({ project, cwd, role = 'maker', text, files = [], app, model, task, boss }) {
    const where = cwd ?? this.world.roots.get(project) ?? this.world.roots.get(this.world.projects.get(project)?.parent)
    if (!where) return { ok: false, when: 'now', say: 'Pick a project first' }
    if (!existsSync(where)) return { ok: false, when: 'now', say: 'That folder is gone' }
    if (!String(text ?? '').trim() && !files.length) return { ok: false, when: 'now', say: 'What should it do?' }
    const wanted = app ? [this.app(app)] : this.preferred(project)
    const chosen = wanted.find((one) => one && this.connections[one.id]?.on && one.found())
    if (!chosen) return { ok: false, when: 'now', say: 'Connect an app first' }
    const name = nameFor(`new ${Date.now()} ${Math.random()}`, this.world.kept.names)
    const words = [text || 'Look at what I attached.', roleWords[role], finish].filter(Boolean).join('\n\n')
    const opened = files.map((file) => this.files.get(file)).filter(Boolean)
    const hired = await chosen.hire({ cwd: where, text: words, files: opened, name, model })
    delete this.world.kept.names[name]
    if (!hired.ok) return { ok: false, when: 'now', say: hired.say }
    if (hired.id) {
      this.world.kept.names[name] = hired.id
      Object.assign(this.world.note(hired.id), { name, role, task: firstLine(task ?? text ?? '', 56) || 'Looking at what you sent' })
      if (!this.world.has(hired.id)) this.world.put(hired.id, { app: chosen.id, cwd: where, phase: 'work', started: Date.now(), moved: Date.now(), can: chosen.can?.() ?? ['say', 'stop', 'fire', 'replace', 'praise', 'scold', 'allow'] })
      this.world.put(hired.id, { ...(boss && { boss }) })
      this.world.save()
    }
    return { ok: true, when: 'now', say: `${name} is on the way`, id: hired.id }
  }

  // New people in a project use the app most agents there use.
  preferred(project) {
    const count = (app) => [...this.world.agents.values()].filter((agent) => agent.app === app.id && agent.project === project).length
    return [...this.apps].sort((a, b) => count(b) - count(a))
  }

  tell(text, files = []) { return this.chief.tell(text, files.map((file) => this.files.get(file)).filter(Boolean)) }
}
