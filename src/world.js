// The World: every project and agent, whatever app they come from.
// Apps report plain facts here. This file turns them into the shape in docs/world.md.
import { existsSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { at, readJson, user, writeJson } from './home.js'
import { pick } from './gallery.js'
import { look } from './outside.js'
import { nameFor, rankFor, roleFor, tintFor } from './people.js'
import { hash, readable, seedOf, short } from './text.js'

const MINUTE = 60_000
const quietAfter = 6 * MINUTE
const quietAfterLongRun = 25 * MINUTE
const restAfter = 12 * 60 * MINUTE
// Long finished agents wait out of sight: helpers after a day, others after three.
const earlierAfter = { helper: 24 * 60 * MINUTE, other: 3 * 24 * 60 * MINUTE }
const alwaysHere = 3 // the newest few of a project stay, however old
export const chiefId = 'chief'

const outcome = /^(out|outputs?|renders?|rendered|dist|exports?|frames?|results?|artifacts?|generated|screenshots?|captures?|recordings?|logs?|previews?|thumbnails?)([-_ .]?(v?\d[\w-]*|final|old|new))?$/i
const isRepository = (dir) => existsSync(join(dir, '.git'))
// Someone made this folder to work in, even without a repository.
const marks = ['package.json', 'README.md', 'readme.md', 'CLAUDE.md', 'AGENTS.md', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'Package.swift', 'project.godot', 'index.html', 'Makefile']
export const isProject = (dir) => isRepository(dir) || (dir !== user && marks.some((name) => existsSync(join(dir, name))))

// What a small file of a project says: '' if there is none, undefined while it is still being read.
// Every World hears when one has answered.
const worlds = new Set()
const words = (path) => (existsSync(path) ? look(path, 20_000, (bytes) => bytes?.toString('utf8') ?? '', () => { for (const world of worlds) world.heard(path) }) : '')

// The folder a piece of work belongs to: its repository, or the folder itself.
const roots = new Map()
export function projectRoot(cwd) {
  if (!cwd) return null
  if (roots.has(cwd)) return roots.get(cwd)
  let found = resolve(cwd), sure = true
  for (let dir = found; ; dir = dirname(dir)) {
    const git = join(dir, '.git')
    if (existsSync(git) && dir !== user) {
      found = dir
      try {
        // A worktree points back at the repository it was made from.
        if (statSync(git).isFile()) {
          const says = words(git)
          sure = says !== undefined
          const target = says?.match(/^gitdir:\s*(.+)$/m)?.[1].trim()
          const main = target && resolve(dir, target).match(/^(.*)[\\/]\.git[\\/]worktrees[\\/]/)?.[1]
          if (main) found = main
        }
      } catch {}
      break
    }
    if (dirname(dir) === dir) break
  }
  if (!isRepository(found)) {
    // Outside a repository, a folder that only holds what was made belongs to the one around it.
    let dir = found
    while (outcome.test(basename(dir)) && dirname(dir) !== dir) dir = dirname(dir)
    if (dir !== user && dirname(dir) !== user && dirname(dir) !== dir && !shelfName.test(basename(dir))) found = dir
  }
  if (sure) roots.set(cwd, found)
  return found
}

// A folder called "game" says little, so the one above it joins in: "Moon game".
const plainName = /^(app|apps|web|www|site|website|game|demo|test|src|source|code|client|server|api|frontend|backend|ui|docs|main|repo|project|build|new|landing|pages?|tools?|scripts?|misc|stuff|playground|sandbox|experiments?|prototypes?|examples?|samples?|tests|v?\d+)$/i
const shelfName = /^(projects?|work|works|code|dev|src|repos?|git|github|documents|desktop|downloads|developer|sites|users|home|tmp|temp|worktrees?|packages|apps|[\da-f]{4,}|.*\d{4,}.*)$/i
const spaced = (name) => name.replace(/[-_.]+/g, ' ').trim()
// "ui", "a3f9", "2026-12-28", "three" or "option 2" say nothing to a reader.
const number = /^(v?\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|first|second|third|final|copy)$/i
const code = (name) => (name.match(/[\p{L}]/gu)?.length ?? 0) < 4 && !/[^\x00-\x7f]/.test(name) || /^(?=.*\d)[\da-f-]{4,}$/i.test(name)
  || (spaced(name).split(' ').some((word) => number.test(word)) && spaced(name).split(' ').every((word) => number.test(word) || plainName.test(word) || /^(option|version|part|take|round|try|idea|variant|step|phase|day|week)s?$/i.test(word)))
const tells = (name) => !!name && !code(name) && !plainName.test(name) && !shelfName.test(name)
const starter = /\b(vite|react|next\.?js|vue|svelte|astro|expo|electron|create|template|starter|boilerplate|getting started|untitled|readme|welcome|installation|overview|usage)\b/i
// Some apps name a new folder after the request that began it: "make me a site for my boat".
const asking = /^((hi|hey|hello|ok|okay|please|can|could|would|will|you|i|we|want|wanna|need|would like|like|to|lets|let s|let|help|me|us|just|now|quickly|make|create|build|write|design|generate|add|fix|do|give|find|show|a|an|the|my|our|some|new)\s+)+/i
const verb = /^(hi|hey|hello|ok|okay|please|can|could|would|i|we|lets|let|help|make|create|build|write|design|generate|add|fix|do|give|find|show)\b/i
export const subject = (words) => (words.split(' ').length > 3 && verb.test(words) && words.replace(asking, '')) || words
// A date at either end says when, not what.
const undated = (name) => name.replace(/^(19|20)\d\d[-_ .]?[01]\d[-_ .]?[0-3]\d[-_ .]+(?=.*\p{L})/u, '').replace(/(?<=\p{L}.*)[-_ .]*(19|20)\d\d[-_ .]?[01]\d[-_ .]?[0-3]\d$/u, '') || name

// What the project calls itself: its repository, its package, or the title of its readme.
// Undefined until all three have been read.
function ownName(root) {
  const [config, packageJson, readme] = [join('.git', 'config'), 'package.json', 'README.md'].map((name) => words(join(root, name)))
  if ([config, packageJson, readme].includes(undefined)) return undefined
  const remote = config.match(/^\s*url\s*=\s*\S*?([^/:\s]+?)(?:\.git)?\/?\s*$/m)?.[1]
  let packaged
  try { packaged = JSON.parse(packageJson).name?.replace(/^@[^/]+\//, '') } catch {}
  const title = readable(readme.match(/^#\s+(.+)$/m)?.[1] ?? '').replace(/<[^>]*>|[*_`]/g, '').split(/\s+[-–—|]\s+|:\s/)[0].trim()
  return [remote, packaged].find((name) => tells(name) && !starter.test(name)) ?? (tells(title) && title.length <= 40 && !starter.test(title) ? title : null)
}

const ownerOf = (root) => words(join(root, '.git', 'config'))?.match(/^\s*url\s*=\s*\S*?([^/:\s]+)\/[^/\s]+\s*$/m)?.[1] ?? ''
const same = (a, b) => { const [one, two] = [a, b].map((words) => String(words ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()); return !!two && (one.startsWith(two.slice(0, 40)) || two.startsWith(one)) }

const told = new Map()
export const projectName = (root) => {
  const { words } = naming(root)
  return short(words[0].toUpperCase() + words.slice(1), 28)
}
// The words, whether they still say too little after trying everything the folder knows,
// and whether everything has been read.
function naming(root) {
  if (told.has(root)) return told.get(root)
  const name = undated(basename(root)), nowhere = root === user || dirname(root) === root
  // The nearest folder around it that says something.
  let shared = null, sure = true
  for (let dir = dirname(root); !nowhere && dir !== user && dirname(dir) !== dir && dirname(dir) !== dirname(user); dir = dirname(dir)) { if (shelfName.test(basename(dir))) break; if (tells(undated(basename(dir)))) { shared = spaced(undated(basename(dir))); break } }
  let words = spaced(name) || 'Project'
  const small = !isRepository(root) && !/\s/.test(words) && words.length < 5
  if (nowhere) words = 'Odds and ends'
  else if (plainName.test(name) || code(name) || small) {
    const own = code(name) || !shared ? ownName(root) : null
    sure = own !== undefined
    if (own) words = spaced(own)
    else if (shared) words = `${shared} ${words}`
  }
  words = subject(words)
  const found = { words, vague: code(words), sure }
  if (sure) told.set(root, found)
  return found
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

// "Ran node" or "Searched the files": true, but nobody needs to read it.
const isNote = (line) => line.kind === 'look' || /^Ran /.test(line.say)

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
    this.open = Promise.resolve() // other programs are asked once the world is open
    this.listeners = new Set()
    this.dirty = new Set()
    this.dirtyProjects = new Set()
    this.gone = new Set()
    this.earlier = new Map()   // agents out of sight, to their project
    this.newest = new Set()    // the newest few of every project
    worlds.add(this)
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

  // Projects nobody touched for a week come back with their newest conversation. Only the
  // folder's name is read from the others, and that stops once every project is there.
  async older(files) {
    const known = new Set([...this.raw.values()].map((raw) => raw.root)), chosen = []
    const newest = files.sort((a, b) => b.t - a.t).slice(0, 4000), until = performance.now() + 1500
    let since = performance.now()
    for (const file of newest) {
      if (chosen.length === 60 || performance.now() > until) break
      if (performance.now() - since > 20) { await breathe(); since = performance.now() }
      let root
      try { root = projectRoot(file.folder()) } catch {}
      if (!root || known.has(root)) continue
      known.add(root)
      if (root !== user && dirname(root) !== root && !this.missing(root) && !this.passing(root)) chosen.push(file)
    }
    // Its last words are usually at the very end. If not, a longer look finds them.
    await this.read(chosen, (file) => {
      let raw
      for (const most of [60_000, 400_000]) if ((raw = this.raw.get(file.open(most)))?.log.length) break
      if (raw && !raw.moved) { raw.moved = file.t; this.touch(raw.id) }
    })
  }

  // ---- facts from the apps

  // phase: 'work' while a turn runs, 'done' after it, 'lost' if it ended without a word.
  // turn: when the turn that runs now began, only where the app says so. It ends with the turn.
  put(id, facts) {
    const raw = this.raw.get(id) ?? { id, log: [], shots: [], turns: 0, started: facts.started ?? this.now(), moved: 0 }
    if (raw.phase === 'work' && facts.phase && facts.phase !== 'work') raw.turn = null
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
    // Some take a while to be read, so each goes to its own moment.
    const one = { t: this.now(), alt: raw.task ?? '', ...shot }
    raw.shots.splice(raw.shots.findLastIndex((s) => s.t <= one.t) + 1, 0, one)
    if (raw.shots.length > 12) raw.shots.splice(0, raw.shots.length - 12)
    this.touch(id)
  }

  sized(id, shot, size) {
    const one = this.raw.get(id)?.shots.find((s) => s.id === shot)
    if (one && size.w) { Object.assign(one, size); this.touch(id) }
  }

  // A piece of work that is gone or empty now leaves. If someone makes it again, it comes back.
  lost(shot) {
    if (!shot) return
    for (const raw of this.raw.values()) {
      const left = raw.shots.filter((one) => one.id !== shot)
      if (left.length < raw.shots.length) { raw.shots = left; this.touch(raw.id) }
    }
    for (const [project, shots] of this.finds) {
      const left = shots.filter((one) => one.id !== shot)
      if (left.length < shots.length) { this.finds.set(project, left); this.dirtyProjects.add(project); this.schedule() }
    }
  }

  // A small file of a project has been read: it may have a better name now, or turn out to be a copy.
  heard(path) {
    const root = basename(path) === 'config' ? dirname(dirname(path)) : dirname(path)
    const main = basename(path) === '.git' ? projectRoot(root) : root
    if (main !== root) for (const raw of this.raw.values()) {
      if (raw.cameFrom === root) raw.cameFrom = main
      if (raw.root !== root) continue
      raw.root = main
      if (raw.cameFrom === main) delete raw.cameFrom
      this.touch(raw.id)
    }
    if (this.roots.has(this.projectId(root))) { this.dirtyProjects.add(this.projectId(root)); this.schedule() }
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
    if (id === this.kept.chief) this.touch(chiefId)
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
    const last = (kinds) => (raw.log.findLast((line) => kinds.includes(line.kind) && !isNote(line)) ?? raw.log.findLast((line) => kinds.includes(line.kind)))?.say
    if (state === 'ask') return raw.ask.kind === 'allow' ? 'Waiting for your yes' : raw.ask.kind === 'choice' ? 'Waiting for you to choose' : 'Waiting for your answer'
    if (state === 'work') return last(['read', 'make', 'run', 'look', 'say']) ?? 'Just started'
    if (state === 'quiet') return raw.phase === 'lost' ? 'It closed before it finished' : 'No news for a while, so it may be stuck'
    if (state === 'proven' && !raw.checked) return 'You checked it'
    if (state === 'proven') return 'A check passed after its last change'
    if (state === 'claims') return raw.failed ? 'Its last check failed' : 'Nothing has checked its last change yet'
    return raw.turns || raw.log.length ? 'Nothing to do right now' : 'Has not started yet'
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

  // Someone who finished long ago and whom the person never did anything with.
  old(raw, now) {
    if (this.kept.everyone || raw.id === chiefId || raw.id === this.kept.chief || this.newest.has(raw.id)) return false
    const note = this.kept.agents[raw.id]
    if (now - Math.max(raw.moved, raw.started ?? 0, note?.back ?? 0) <= (raw.boss ? earlierAfter.helper : earlierAfter.other) || this.state(raw, now) !== 'rest') return false
    return !(note?.named || note?.praise || note?.scold || note?.accepted)
  }

  // A helper in a folder of results works for its boss's project.
  // The newest few of every project are worked out here too, before anyone is hidden.
  gather() {
    const teams = new Map(), homes = new Map()
    for (const root of new Set([...this.raw.values()].map((raw) => raw.root))) if (root && !this.missing(root) && !this.passing(root)) homes.set(basename(root), homes.has(basename(root)) ? null : root)
    for (const raw of this.raw.values()) {
      // Work done in a copy that is gone, or before the folder moved, belongs to the project that is still here.
      if (raw.root && this.missing(raw.root)) {
        const home = [basename(raw.root), ...(raw.root.split(/[\\/]worktrees[\\/]/)[1]?.split(/[\\/]/) ?? [])].map((name) => !plainName.test(name) && homes.get(name)).find(Boolean)
        if (home) { Object.assign(raw, { cameFrom: raw.root, root: home, adrift: true }); this.dirty.add(raw.id) }
      }
      const boss = raw.boss && this.raw.get(raw.boss)
      if (boss?.root && !raw.homed) { raw.homed = true; if (raw.root && raw.root !== boss.root && !isProject(raw.root) && (outcome.test(basename(raw.root)) || inside(raw.root, boss.root))) { raw.cameFrom = raw.root; raw.root = boss.root; this.dirty.add(raw.id) } }
      if (!raw.root || raw.id === this.kept.chief || this.kept.agents[raw.id]?.fired) continue
      teams.get(raw.root)?.push(raw) ?? teams.set(raw.root, [raw])
    }
    this.newest.clear()
    for (const team of teams.values()) {
      const first = team.sort((a, b) => !!a.boss - !!b.boss || b.moved - a.moved).slice(0, alwaysHere)
      for (const raw of first) this.newest.add(raw.id)
    }
  }

  // Everyone from the last week, or only the recent ones.
  everyone(on) {
    this.kept.everyone = !!on
    this.save()
    for (const id of this.raw.keys()) this.touch(id)
    return { ok: true, when: 'now', say: on ? 'Everyone is here' : 'Only the recent ones' }
  }

  // Where every island stands, so that it is the same in any browser and stays when the page's own memory is cleared.
  place(map) {
    if (!map || typeof map !== 'object' || Array.isArray(map)) return { ok: false, when: 'now', say: 'No map' }
    this.kept.map = map
    this.save()
    return { ok: true, when: 'now', say: 'Kept' }
  }

  // The last few of a project who went out of sight come back, and stay as long as anyone else.
  wake(project, most = 12) {
    const under = (id) => { for (let one = id; one; one = this.projects.get(one)?.parent) if (one === project) return true; return false }
    const back = [...this.earlier].filter(([, home]) => under(home)).map(([id]) => this.raw.get(id)).filter(Boolean).sort((a, b) => b.moved - a.moved).slice(0, most)
    for (const raw of back) { this.note(raw.id).back = this.now(); this.touch(raw.id) }
    if (back.length) this.save()
    return { ok: back.length > 0, when: 'now', say: back.length ? 'Awake' : 'Nobody is asleep here' }
  }

  // Use the same conversation and approval record when the clock advances as when the page opens.
  asChief(raw) {
    return { ...raw, ...this.raw.get(this.kept.chief), id: chiefId, boss: null, root: null, can: ['say', 'answer', 'allow', 'stop'] }
  }

  agent(raw, now) {
    const note = this.kept.agents[raw.id] ?? {}
    const isChief = raw.id === chiefId
    // Since when it waits, which is later than when it started.
    const real = isChief ? this.raw.get(this.kept.chief) ?? raw : raw
    if (real.ask?.id !== real.asked?.id) real.asked = real.ask ? { id: real.ask.id, t: real.moved } : null
    if (isChief) raw = this.asChief(raw)
    const helpers = raw.helpers ?? 0
    const role = isChief ? 'chief' : note.role ?? this.roleOf(raw, note, helpers)
    const project = isChief ? null : note.group ?? (raw.root ? this.project(raw.root).id : null)
    const praise = note.praise ?? 0
    const scold = note.scold ?? 0
    const state = this.state(raw, now)
    const task = note.task ?? short(raw.task || 'Settling in', 56)
    return {
      id: raw.id, app: raw.app, name: note.named ?? note.name ?? (isChief ? 'Chief' : this.nameOf(raw)), seed: seedOf(raw.id),
      role, rank: rankFor({ role, praise, scold, turns: raw.turns }), project,
      boss: isChief ? null : raw.boss && raw.boss !== this.kept.chief && this.raw.has(raw.boss) && !this.earlier.has(raw.boss) ? raw.boss : chiefId,
      state, why: this.why(raw, state), task, line: raw.log.findLast(({ kind }) => kind === 'say' || kind === 'done')?.say ?? task, ask: state === 'ask' ? { ...raw.ask, t: real.asked.t } : null,
      log: raw.log.filter((line) => !isNote(line)).map(({ t, say, kind }) => ({ t, say, kind })), shots: raw.shots,
      praise, scold,
      can: raw.adrift ? [] : raw.can ?? [], since: raw.started, updated: raw.moved, ...(state === 'work' && raw.turn && { busy: raw.turn }), ...(raw.model && { model: raw.model }),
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
    this.gather()
    for (const id of this.dirty) {
      const raw = this.raw.get(id)
      if (this.earlier.has(id)) this.dirtyProjects.add(this.earlier.get(id))
      this.earlier.delete(id)
      if (!raw) continue
      const away = id === this.kept.chief || this.kept.agents[id]?.fired || this.left(raw)
      if (away || this.old(raw, now)) {
        const was = this.agents.get(id)
        if (!away) { this.earlier.set(id, this.projectId(raw.root)); this.dirtyProjects.add(this.projectId(raw.root)) }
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
    for (const [id, project] of this.projects) {
      const root = this.roots.get(id)
      const better = this.kept.projects[id] ?? {}
      const above = root && [...this.roots].filter(([other, path]) => other !== id && path !== user && inside(root, path) && people.has(other) && !this.shelf(path)).sort((a, b) => b[1].length - a[1].length)[0]
      Object.assign(project, { parent: above?.[0] ?? null, kind: this.kept.kinds?.[id] ?? 'code', ...(root && { name: projectName(root) }) }, better, better.named && { name: better.named })
      delete project.named
      const mine = people.get(id) ?? []
      const earlier = [...this.earlier.values()].filter((other) => other === id).length
      earlier ? project.earlier = earlier : delete project.earlier
      if (root && !better.name && !better.named && naming(root).vague) project.name = this.called(id, mine) ?? project.name
      project.lead = mine.find((a) => a.role === 'lead')?.id ?? null
      project.updated = Math.max(0, ...mine.map((a) => a.updated))
      const shown = mine.flatMap((a) => a.shots.filter((s) => s.src).map((s) => ({ ...s, by: a.id })))
      const works = new Map([...(this.finds.get(id) ?? []), ...shown].map((s) => [s.id, s]))
      project.works = pick([...works.values()]).map(({ by, ...shot }) => (by && this.agents.has(by) ? { ...shot, by } : shot))
      const best = (kind, test = () => true) => project.works.find((s) => s.kind === kind && !s.seen && test(s))
      project.preview = best('page', (s) => /^http/.test(s.src)) ?? best('video') ?? best('page') ?? best('image') ?? project.works.find((s) => s.kind === 'image') ?? null
      project.size = mine.length
    }
    this.tellApart()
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

  // Two islands never share a name, unless the person gave it. The folder above tells them apart,
  // then who the repository belongs to, then a number.
  tellApart() {
    const names = new Map()
    for (const project of this.projects.values()) {
      if (!this.roots.has(project.id) || this.kept.projects[project.id]?.named) continue
      names.get(project.name)?.push(project) ?? names.set(project.name, [project])
    }
    for (const [name, twins] of names) {
      if (twins.length < 2) continue
      const root = (one) => this.roots.get(one.id)
      // One of them may keep the bare name. A word that is already in it tells nothing.
      const useful = (word) => (!word || shelfName.test(word) || !/\p{L}{2}/u.test(word) || name.toLowerCase().includes(spaced(word).toLowerCase()) ? '' : spaced(word))
      const ways = [(one) => (dirname(root(one)) === user ? '' : useful(undated(basename(dirname(root(one)))))), (one) => useful(ownerOf(root(one)))]
      const way = ways.find((tell) => new Set(twins.map(tell)).size === twins.length)
      twins.sort((a, b) => (root(a) < root(b) ? -1 : 1)).forEach((one, i) => {
        if (way?.(one) === '') return
        if (way) { const whole = short(`${way(one)} ${/^[a-z]/.test(basename(root(one))) ? name[0].toLowerCase() + name.slice(1) : name}`, 28); one.name = whole[0].toUpperCase() + whole.slice(1) } else if (i) one.name = `${short(name, 25)} ${i + 1}`
      })
    }
  }

  // A folder that says nothing about itself takes the title its app gave the biggest job there, for good.
  // What a person typed is never used: it is a request, not a name.
  called(id, team) {
    const known = (this.kept.titles ??= {})
    if (!known[id]) {
      const job = [...team].sort((a, b) => !!(a.boss && a.boss !== chiefId) - !!(b.boss && b.boss !== chiefId) || (this.raw.get(b.id)?.turns ?? 0) - (this.raw.get(a.id)?.turns ?? 0)).map((one) => this.raw.get(one.id)).find((raw) => raw?.title && !same(raw.title, raw.first))
      if (!job || this.reading || !naming(this.roots.get(id)).sure) return job && short(subject(job.title), 28)
      known[id] = short(subject(job.title), 28)
      this.save()
    }
    return known[id]
  }

  // Time alone changes some states: working turns quiet, finished turns to rest.
  tick() {
    const now = this.now()
    this.gather()
    for (const [id, raw] of this.raw) {
      const seen = this.agents.get(id)
      if (id === chiefId) {
        if (seen && seen.state !== this.state(this.asChief(raw), now)) this.touch(id)
      } else if (seen ? seen.state !== this.state(raw, now) || this.left(raw) || this.old(raw, now) : raw.root && !this.left(raw) && !this.old(raw, now) && !this.kept.agents[id]?.fired && id !== this.kept.chief) this.touch(id)
    }
  }

  all() {
    if (this.dirty.size) this.flush()
    return { v: 1, mode: 'live', map: this.kept.map ?? {}, everyone: !!this.kept.everyone, reading: this.reading && { ...this.reading }, apps: this.apps, projects: [...this.projects.values()], agents: [...this.agents.values()] }
  }
}
