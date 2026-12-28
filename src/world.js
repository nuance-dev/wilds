// The World: every project and agent, whatever app they come from.
// Apps report plain facts here. This file turns them into the shape in docs/world.md.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { at, readJson, user, writeJson } from './home.js'
import { pick } from './gallery.js'
import { nameFor, rankFor, roleFor, tintFor } from './people.js'
import { hash, seedOf, short } from './text.js'

const MINUTE = 60_000
const quietAfter = 6 * MINUTE
const quietAfterLongRun = 25 * MINUTE
const restAfter = 12 * 60 * MINUTE
export const chiefId = 'chief'

// The folder a piece of work belongs to: its repository, or the folder itself.
const roots = new Map()
export function projectRoot(cwd) {
  if (!cwd) return null
  if (roots.has(cwd)) return roots.get(cwd)
  let found = resolve(cwd)
  for (let dir = found; ; dir = dirname(dir)) {
    const git = join(dir, '.git')
    if (existsSync(git) && dir !== user) {
      found = dir
      try {
        // A worktree points back at the repository it was made from.
        if (statSync(git).isFile()) {
          const target = readFileSync(git, 'utf8').match(/^gitdir:\s*(.+)$/m)?.[1].trim()
          const main = target && resolve(dir, target).match(/^(.*)[\\/]\.git[\\/]worktrees[\\/]/)?.[1]
          if (main) found = main
        }
      } catch {}
      break
    }
    if (dirname(dir) === dir) break
  }
  roots.set(cwd, found)
  return found
}

// A folder called "game" says little, so the one above it joins in: "Moon game".
const plainName = /^(app|apps|web|www|site|website|game|demo|test|src|source|code|client|server|api|frontend|backend|ui|docs|main|repo|project|build|new|v?\d+)$/i
const shelfName = /^(projects?|work|works|code|dev|src|repos?|git|github|documents|desktop|downloads|developer|sites|users|home|tmp|temp|worktrees?|packages|apps|[\da-f]{4,}|.*\d{4,}.*)$/i
const spaced = (name) => name.replace(/[-_.]+/g, ' ').trim()
export function projectName(root, twin = false) {
  if (root === user || dirname(root) === root) return 'Odds and ends'
  let words = spaced(basename(root)) || 'Project'
  const above = dirname(root)
  if ((twin || plainName.test(basename(root))) && above !== user && !shelfName.test(basename(above))) words = `${spaced(basename(above))} ${words}`
  return short(words[0].toUpperCase() + words.slice(1), 28)
}

// Folders that computers and agents throw things in for a moment.
const passing = /[\\/](tmp|temp|scratch|scratchpad)[\\/]|[\\/]var[\\/]folders[\\/]/i
export const isPassing = (root) => {
  const own = inside(root, user) ? root.slice(user.length) : root
  return passing.test(`${own}/`)
}

export const inside = (child, parent) => {
  const way = relative(parent, child)
  return way !== '' && !way.startsWith('..') && !isAbsolute(way)
}

const breathe = () => new Promise((done) => setImmediate(done))

export class World {
  constructor({ file = at('people.json'), now = Date.now, passing = isPassing } = {}) {
    this.passing = passing
    this.file = file
    this.now = now
    this.kept = { names: {}, agents: {}, projects: {}, ...readJson(file, {}) }
    this.raw = new Map()       // what apps told us
    this.agents = new Map()    // what the page sees
    this.projects = new Map()
    this.roots = new Map()     // project id to folder
    this.there = new Map()     // folder to whether it still exists
    this.finds = new Map()     // project id to what was found in its folder
    this.apps = []
    this.reading = null        // { done, total } files while the history is read for the first time
    this.listeners = new Set()
    this.dirty = new Set()
    this.dirtyProjects = new Set()
    this.gone = new Set()
    this.put(chiefId, { app: null, phase: 'done', task: 'Ready when you are', can: ['say'], started: this.now(), moved: this.now() })
  }

  // ---- the first read of the history

  // The page is open while this happens and shows how far it is.
  // Each app says how many files it has, and then counts them off, letting others speak between.
  async read(files, open) {
    if (this.reading) { this.reading.total += files.length; this.schedule() }
    let since = performance.now()
    for (const file of files) {
      try { open(file) } catch (error) { if (process.env.WILDS_DEBUG) console.error(error) }
      if (this.reading) { this.reading.done += 1; this.schedule() }
      if (performance.now() - since < 20) continue
      await breathe()
      since = performance.now()
    }
  }

  // ---- facts from the apps

  // phase: 'work' while a turn runs, 'done' after it, 'lost' if it ended without a word.
  put(id, facts) {
    const raw = this.raw.get(id) ?? { id, log: [], shots: [], turns: 0, started: facts.started ?? this.now(), moved: 0 }
    Object.assign(raw, facts)
    if (!raw.root && raw.cwd) raw.root = projectRoot(raw.cwd)
    this.raw.set(id, raw)
    this.touch(id)
    return raw
  }

  // The Chief is a character of its own that shows whichever conversation runs it.
  alias(id) {
    this.kept.chief = id
    this.touch(id)
    this.touch(chiefId)
  }

  has(id) { return this.raw.has(id) }
  get(id) { return this.raw.get(id) }

  log(id, say, kind = 'say', { t = this.now(), group } = {}) {
    const raw = this.raw.get(id)
    if (!raw || !say) return
    const last = raw.log.at(-1)
    if (group && last?.group === group.id) {
      last.count += 1
      last.t = t
      last.say = group.many(last.count)
    } else if (last?.say === say) last.t = t
    else raw.log.push({ t, say: short(say, 72), kind, group: group?.id, count: 1 })
    if (raw.log.length > 40) raw.log.splice(0, raw.log.length - 40)
    raw.moved = Math.max(raw.moved, t)
    this.touch(id)
  }

  shot(id, shot) {
    const raw = this.raw.get(id)
    if (!raw) return
    const same = raw.shots.findIndex((s) => s.id === shot.id)
    if (same >= 0) raw.shots.splice(same, 1)
    raw.shots.push({ t: this.now(), alt: raw.task ?? '', ...shot })
    if (raw.shots.length > 12) raw.shots.splice(0, raw.shots.length - 12)
    this.touch(id)
  }

  // What a project made, whoever made it.
  found(project, shots) {
    if (!this.projects.has(project) || JSON.stringify(this.finds.get(project) ?? []) === JSON.stringify(shots)) return
    this.finds.set(project, shots)
    this.dirtyProjects.add(project)
    this.schedule()
  }

  drop(id) {
    if (!this.raw.delete(id)) return
    const was = this.agents.get(id)
    this.agents.delete(id)
    this.gone.add(id)
    if (was?.project) this.dirtyProjects.add(was.project)
    this.schedule()
  }

  touch(id) {
    this.dirty.add(id)
    if (id === this.kept.chief) this.dirty.add(chiefId)
    this.schedule()
  }

  // ---- what the person decides, kept on disk

  note(id) { return (this.kept.agents[id] ??= {}) }

  // Praise and scolding: a count on its record. The words themselves go to the agent.
  judge(id, way) {
    const note = this.note(id)
    note[way] = (note[way] ?? 0) + 1
    this.save()
    this.touch(id)
  }

  // Better names, roles and groups, from the person's own AI or their hand.
  sort({ projects = {}, agents = {} }) {
    for (const [id, better] of Object.entries(projects)) this.kept.projects[id] = { ...this.kept.projects[id], ...better }
    for (const [id, better] of Object.entries(agents)) Object.assign(this.note(id), better)
    this.save()
    for (const id of this.raw.keys()) this.dirty.add(id)
    this.schedule()
  }

  save() {
    if (this.saving) return
    this.saving = setTimeout(() => { this.saving = null; this.saveNow() }, 400)
    this.saving.unref?.()
  }
  saveNow() { writeJson(this.file, this.kept) }

  // ---- the shape the page sees

  projectId(root) { return `p${hash(root).slice(0, 12)}` }

  project(root) {
    const id = this.projectId(root)
    if (this.projects.has(id)) return this.projects.get(id)
    const project = {
      id, name: projectName(root), parent: null, lead: null, size: 0, kind: 'code',
      tint: tintFor(id), seed: seedOf(id), preview: null, works: [], updated: 0,
    }
    this.roots.set(id, root)
    this.projects.set(id, project)
    for (const [other, path] of this.roots) {
      if (inside(path, root)) this.dirtyProjects.add(other)
    }
    this.dirtyProjects.add(id)
    return project
  }

  // Someone waiting at an open request for permission waits as long as it takes.
  // Anything else that has been still for half a day is history.
  state(raw, now) {
    if (raw.ask && (raw.ask.kind !== 'text' || now - raw.moved < restAfter)) return 'ask'
    if (now - raw.moved > restAfter && !raw.running) return 'rest'
    if (raw.phase === 'lost') return 'quiet'
    if (raw.phase === 'work') return now - raw.moved > (raw.running ? quietAfterLongRun : quietAfter) ? 'quiet' : 'work'
    if (raw.checked || (raw.changed && this.accepted(raw))) return 'proven'
    return raw.changed ? 'claims' : 'rest'
  }

  accepted(raw) { return (this.kept.agents[raw.id]?.accepted ?? 0) > (raw.changedAt ?? 0) }

  // One true sentence behind the state, for whoever looks closer.
  why(raw, state) {
    const last = (kinds) => raw.log.findLast((line) => kinds.includes(line.kind))?.say
    if (state === 'ask') return raw.ask.kind === 'allow' ? 'Waiting for your yes' : raw.ask.kind === 'choice' ? 'Waiting for you to choose' : 'Waiting for your answer'
    if (state === 'work') return last(['read', 'make', 'run', 'look', 'say']) ?? 'Just started'
    if (state === 'quiet') return raw.phase === 'lost' ? 'It closed before it finished' : 'No news for a while, so it may be stuck'
    if (state === 'proven' && !raw.checked) return 'You checked it'
    if (state === 'proven') return 'A check passed after its last change'
    if (state === 'claims') return raw.failed ? 'Its last check failed' : 'Nothing has checked its last change yet'
    return raw.turns ? 'Nothing to do right now' : 'Has not started yet'
  }

  // Once it has done enough to tell, a role stays, so nobody changes face between visits.
  roleOf(raw, note, helpers) {
    if (note.was && note.was !== 'maker' && helpers < 3) return note.was
    const role = roleFor({ kind: raw.kind, task: raw.task, helpers, did: raw.did })
    if (Object.values(raw.did ?? {}).reduce((sum, n) => sum + n, 0) >= 12 && note.was !== role) { this.note(raw.id).was = role; this.save() }
    return role
  }

  // The first name it gets is its name for good.
  nameOf(raw) {
    this.names ??= new Map(Object.entries(this.kept.names).map(([name, id]) => [id, name]))
    if (!this.names.has(raw.id)) { this.names.set(raw.id, nameFor(raw.id, this.kept.names, raw.nick)); this.save() }
    return this.names.get(raw.id)
  }

  // The person's own name for someone or for a project. Nothing else ever changes it,
  // and an empty one brings the old name back.
  rename(id, name) {
    name = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 28)
    const note = this.projects.has(id) ? (this.kept.projects[id] ??= {}) : this.agents.has(id) ? this.note(id) : null
    if (!note) return { ok: false, when: 'now', say: 'It has left' }
    if (name) note.named = name
    else delete note.named
    this.save()
    if (this.projects.has(id)) { this.dirtyProjects.add(id); this.schedule() } else this.touch(id)
    return { ok: true, when: 'now', say: name || 'Its old name is back' }
  }

  // The person looked at the work and it is good. That counts as proof until the next change.
  accept(id) {
    this.note(id).accepted = this.now()
    this.save()
    this.touch(id)
    return { ok: true, when: 'now', say: 'Checked by you' }
  }

  // A project whose folder is gone was a test or a copy. Its agents leave with it.
  missing(root) {
    const known = this.there.get(root)
    if (known && this.now() - known.t < MINUTE) return known.missing
    const missing = !existsSync(root)
    this.there.set(root, { t: this.now(), missing })
    return missing
  }

  // Tests in a temporary folder leave an hour after their last word.
  left(raw) { return !!raw.root && (this.missing(raw.root) || (this.passing(raw.root) && this.now() - raw.moved > 60 * MINUTE && this.state(raw, this.now()) !== 'ask')) }

  agent(raw, now) {
    const note = this.kept.agents[raw.id] ?? {}
    const isChief = raw.id === chiefId
    if (isChief) raw = { ...raw, ...this.raw.get(this.kept.chief), id: chiefId, boss: null, root: null, can: ['say', 'answer', 'allow', 'stop'] }
    const helpers = raw.helpers ?? 0
    const role = isChief ? 'chief' : note.role ?? this.roleOf(raw, note, helpers)
    const project = isChief ? null : note.group ?? (raw.root ? this.project(raw.root).id : null)
    const praise = note.praise ?? 0
    const scold = note.scold ?? 0
    const state = this.state(raw, now)
    return {
      id: raw.id, app: raw.app, name: note.named ?? note.name ?? (isChief ? 'Chief' : this.nameOf(raw)), seed: seedOf(raw.id),
      role, rank: rankFor({ role, praise, scold, turns: raw.turns }), project,
      boss: isChief ? null : raw.boss && raw.boss !== this.kept.chief && this.raw.has(raw.boss) ? raw.boss : chiefId,
      state, why: this.why(raw, state), task: note.task ?? short(raw.task || 'Settling in', 56), ask: state === 'ask' ? raw.ask : null,
      log: raw.log.map(({ t, say, kind }) => ({ t, say, kind })), shots: raw.shots,
      praise, scold,
      can: raw.can ?? [], since: raw.started, updated: raw.moved, ...(raw.model && { model: raw.model }),
    }
  }

  schedule() {
    if (this.timer) return
    this.timer = setTimeout(() => { this.timer = null; this.flush() }, 250)
    this.timer.unref?.()
  }

  // Works out what changed and tells everyone once.
  flush() {
    const now = this.now()
    const changed = new Set()
    for (const id of this.dirty) {
      const raw = this.raw.get(id)
      if (!raw) continue
      if (id === this.kept.chief || this.kept.agents[id]?.fired || this.left(raw)) {
        const was = this.agents.get(id)
        if (this.agents.delete(id)) this.gone.add(id)
        if (was?.project) this.dirtyProjects.add(was.project)
        continue
      }
      const before = this.agents.get(id)
      const after = this.agent(raw, now)
      this.agents.set(id, after)
      this.gone.delete(id)
      changed.add(id)
      for (const project of [before?.project, after.project]) if (project) this.dirtyProjects.add(project)
    }
    this.dirty.clear()
    const projects = this.settleProjects()
    const gone = [...this.gone]
    this.gone.clear()
    const reading = this.reading?.done !== this.readBefore?.done || this.reading?.total !== this.readBefore?.total
    this.readBefore = this.reading && { ...this.reading }
    if (!changed.size && !projects.size && !gone.length && !reading) return
    const news = {
      ...(reading && { reading: this.readBefore ?? null }),
      agents: [...changed].map((id) => this.agents.get(id)).filter(Boolean),
      projects: [...projects].map((id) => this.projects.get(id)).filter(Boolean),
      gone,
    }
    for (const listen of this.listeners) listen(news)
  }

  // A plain folder that holds several projects is a shelf, not a project they belong to.
  shelf(path) {
    return !existsSync(join(path, '.git')) && [...this.roots.values()].filter((root) => inside(root, path)).length > 1
  }

  // What a project is about, remembered so its island looks the same next time.
  about(project, kind) {
    if ((this.kept.kinds ??= {})[project] === kind) return
    this.kept.kinds[project] = kind
    this.save()
    this.dirtyProjects.add(project)
    this.schedule()
  }

  settleProjects() {
    if (!this.dirtyProjects.size) return new Set()
    const people = new Map()
    for (const agent of this.agents.values()) {
      if (agent.project) (people.get(agent.project) ?? people.set(agent.project, []).get(agent.project)).push(agent)
    }
    for (const [id, better] of Object.entries(this.kept.projects)) {
      if (better.parent && people.has(id) && !this.projects.has(id)) {
        this.projects.set(id, { id, name: better.name, parent: better.parent, lead: null, size: 0, kind: 'code', tint: tintFor(better.parent), seed: seedOf(id), preview: null, works: [], updated: 0 })
      }
    }
    const changed = new Set()
    const before = new Map([...this.projects].map(([id, project]) => [id, JSON.stringify(project)]))
    const once = new Set(), twins = new Set()
    for (const id of people.keys()) { const root = this.roots.get(id), name = root && projectName(root); if (name) once.has(name) ? twins.add(name) : once.add(name) }
    for (const [id, project] of this.projects) {
      const root = this.roots.get(id)
      const better = this.kept.projects[id] ?? {}
      const above = root && [...this.roots].filter(([other, path]) => other !== id && inside(root, path) && people.has(other) && !this.shelf(path)).sort((a, b) => b[1].length - a[1].length)[0]
      Object.assign(project, { parent: above?.[0] ?? null, kind: this.kept.kinds?.[id] ?? 'code', ...(root && { name: projectName(root, twins.has(projectName(root))) }) }, better, better.named && { name: better.named })
      delete project.named
      const mine = people.get(id) ?? []
      project.lead = mine.find((a) => a.role === 'lead')?.id ?? null
      project.updated = Math.max(0, ...mine.map((a) => a.updated))
      const shown = mine.flatMap((a) => a.shots.filter((s) => s.src).map((s) => ({ ...s, by: a.id })))
      const works = new Map([...(this.finds.get(id) ?? []), ...shown].map((s) => [s.id, s]))
      project.works = pick([...works.values()])
      const best = (kind, test = () => true) => project.works.find((s) => s.kind === kind && !s.seen && test(s))
      project.preview = best('page', (s) => /^http/.test(s.src)) ?? best('video') ?? best('page') ?? best('image') ?? project.works.find((s) => s.kind === 'image') ?? null
      project.size = mine.length
    }
    for (const project of [...this.projects.values()]) {
      const seen = new Set([project.id])
      for (let up = this.projects.get(project.parent); up && !seen.has(up.id); up = this.projects.get(up.parent)) {
        seen.add(up.id)
        up.size += (people.get(project.id) ?? []).length
      }
    }
    for (const [id, project] of this.projects) {
      if (!project.size && !(people.get(id)?.length)) { this.projects.delete(id); this.roots.delete(id); this.finds.delete(id); this.gone.add(id) }
      else if (before.get(id) !== JSON.stringify(project) || this.dirtyProjects.has(id)) changed.add(id)
    }
    this.dirtyProjects.clear()
    return changed
  }

  // Time alone changes some states: working turns quiet, finished turns to rest.
  tick() {
    const now = this.now()
    for (const [id, raw] of this.raw) {
      const seen = this.agents.get(id)
      if (id !== chiefId && (seen ? seen.state !== this.state(raw, now) || this.left(raw) : raw.root && !this.left(raw) && !this.kept.agents[id]?.fired && id !== this.kept.chief)) this.touch(id)
    }
  }

  all() {
    if (this.dirty.size) this.flush()
    return { v: 1, mode: 'live', reading: this.reading && { ...this.reading }, apps: this.apps, projects: [...this.projects.values()], agents: [...this.agents.values()] }
  }
}
