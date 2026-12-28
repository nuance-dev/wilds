// Finds the work a project really made: videos, pictures, pages, sound, documents.
// Agents often make files without naming them, so this looks in the project's own folder,
// never outside it, for things made while an agent was working there.
import { readFile, readdir, stat } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { user } from './home.js'
import { pictureSize } from './media.js'
import { short } from './text.js'
import { inside } from './world.js'

const MINUTE = 60_000
const kinds = {
  video: 'mp4 webm mov m4v', sound: 'mp3 wav m4a ogg flac aac', page: 'html htm', image: 'png jpg jpeg webp gif avif svg',
  file: 'pdf docx xlsx pptx key pages numbers odt ods odp psd ai sketch fig blend glb gltf obj fbx stl usdz step 3mf epub', table: 'csv tsv', text: 'md txt',
}
const kindOf = Object.fromEntries(Object.entries(kinds).flatMap(([kind, endings]) => endings.split(' ').map((ending) => [`.${ending}`, kind])))
export const workKind = (path) => kindOf[extname(path).toLowerCase()] ?? null

// Small pictures are icons and buttons, not work.
const least = { image: 6_000, page: 200, video: 2_000, sound: 2_000, file: 500, table: 20, text: 80 }
const notWork = /^(\.|node_modules$|bower_components$|vendor$|venv$|env$|__pycache__$|site-packages$|target$|Pods$|DerivedData$|coverage$|Library$|AppData$)|\.(app|xcassets|photoslibrary|framework)$/i
const notes = /^(license|licence|changelog|notice|authors|codeowners|robots|requirements|claude|agents|gemini|skill)\b/i

export const most = 24

// Folders that hold a person's whole life are not projects.
export const tooWide = (root) => !root || dirname(root) === root || root === user || inside(user, root)
  || (dirname(root) === user && /^(desktop|documents|downloads|pictures|movies|videos|music|library|public|onedrive|dropbox|icloud drive)$/i.test(basename(root)))

// Everything in the folder that could be work, newest first. Stops early in huge folders.
export async function look(root, { skip = [], during = () => true, folders = 3000 } = {}) {
  const found = [], queue = [[root, 0]]
  for (let i = 0; i < queue.length && i < folders; i++) {
    const [dir, depth] = queue[i]
    let entries
    try { entries = await readdir(dir, { withFileTypes: true }) } catch { continue }
    const wanted = []
    for (const entry of entries) {
      if (notWork.test(entry.name)) continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) { if (depth < 7 && !skip.includes(path)) queue.push([path, depth + 1]) }
      else if (entry.isFile() && workKind(entry.name) && !notes.test(entry.name)) wanted.push(path)
    }
    // The frames of a film are one piece of work, so of a numbered row only the last one counts.
    const rows = new Map()
    for (const path of wanted) {
      const row = basename(path).replace(/\d+/g, '#')
      rows.has(row) ? rows.get(row).push(path) : rows.set(row, [path])
    }
    for (const row of rows.values()) {
      if (row.length > 40) row.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).splice(0, row.length - 1)
      for (const path of row) {
        const kind = workKind(path)
        try {
          const { size, mtimeMs: t } = await stat(path)
          if (size >= least[kind] && during(t)) found.push({ path, kind, size, t })
        } catch {}
      }
    }
  }
  // Many files in the same second were copied or unpacked, not made.
  const second = (one) => Math.floor(one.t / 1000)
  const crowd = new Map()
  for (const one of found) crowd.set(second(one), (crowd.get(second(one)) ?? 0) + 1)
  return found.filter((one) => crowd.get(second(one)) <= 30).sort((a, b) => b.t - a.t)
}

// Some of every kind, so forty pictures never hide the one video. Newest first.
export function pick(all, count = most) {
  const turn = new Map()
  const ranked = [...all].sort((a, b) => !!a.seen - !!b.seen || b.t - a.t).map((one) => {
    const nth = turn.get(one.kind) ?? 0
    turn.set(one.kind, nth + 1)
    // Two videos for every picture, two pictures for every note.
    return { one, order: nth * ({ video: 1, page: 2, image: 2, sound: 2, file: 2 }[one.kind] ?? 4) }
  })
  return ranked.sort((a, b) => a.order - b.order || b.one.t - a.one.t).slice(0, count).map(({ one }) => one).sort((a, b) => b.t - a.t)
}

export class Gallery {
  constructor(world, media) {
    this.world = world
    this.media = media
    this.looked = new Map() // project id to when it was last looked through
  }

  start() { this.timer = setInterval(() => this.step(), 1500); this.timer.unref?.() }
  stop() { clearInterval(this.timer) }

  // One project at a time, those with the latest news first.
  async step() {
    if (this.busy) return
    const now = Date.now()
    const people = Map.groupBy([...this.world.raw.values()].filter((raw) => raw.root), (raw) => raw.root)
    const next = [...this.world.roots].map(([id, root]) => ({ id, root, team: people.get(root) ?? [] }))
      .map((one) => ({ ...one, moved: Math.max(0, ...one.team.map((raw) => raw.moved)) }))
      .filter(({ id, root, moved, team }) => {
        const last = this.looked.get(id) ?? 0
        return team.length && !tooWide(root) && moved + MINUTE > last && now - last > (last ? 15_000 : 0)
      })
      .sort((a, b) => b.moved - a.moved)[0]
    if (!next) return
    this.busy = true
    try { await this.scan(next, now) } catch {} finally { this.looked.set(next.id, now); this.busy = false }
  }

  async scan({ id, root, team }) {
    const spans = team.map((raw) => ({ id: raw.id, from: raw.started - MINUTE, to: raw.moved + 10 * MINUTE }))
    const at = (t) => spans.filter((span) => t >= span.from && t <= span.to)
    const skip = [...this.world.roots.values()].filter((other) => other !== root)
    const all = await look(root, { skip, during: (t) => at(t).length > 0 })
    const shots = []
    for (const one of pick(all, most + 8)) {
      const shot = await this.shot(one, root)
      const by = at(one.t)
      if (shot) shots.push(by.length === 1 ? { ...shot, by: by[0].id } : shot)
      if (shots.length === most) break
    }
    this.world.found(id, shots)
  }

  async shot({ path, kind, size, t }, root) {
    const alt = short(basename(path), 40)
    if (kind === 'page') {
      const shown = this.media.keepPage(path, root, (await readFile(path, 'utf8')).slice(0, 400_000))
      return shown && { id: shown.key, t: Math.round(t), kind, src: shown.src, alt }
    }
    const key = this.media.keep(path)
    if (kind === 'file') return { id: key, t: Math.round(t), kind, alt }
    if (kind === 'text' || kind === 'table') {
      if (size > 2_000_000) return { id: key, t: Math.round(t), kind: 'file', alt }
      const text = (await readFile(path, 'utf8')).trim().slice(0, 700)
      return text ? { id: key, t: Math.round(t), kind, src: `/media/${key}?${size}`, text, alt } : null
    }
    return { id: key, t: Math.round(t), kind, src: `/media/${key}?${size}`, ...(kind === 'image' && pictureSize(path)), alt }
  }
}
