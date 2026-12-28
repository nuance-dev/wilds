// Pictures, videos and pages the world may show. Only files listed here can ever be
// asked for, by a made-up key, so the page can't be used to read other files.
import { randomBytes } from 'node:crypto'
import { readdirSync, readFileSync, realpathSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, relative, sep } from 'node:path'
import { at, folder } from './home.js'
import { look } from './outside.js'
import { hash } from './text.js'

const types = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.aac': 'audio/aac',
  '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/plain; charset=utf-8', '.tsv': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
}
// What a page may load from its own folder, on top of the above. Nothing else is handed out.
const parts = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.ico': 'image/x-icon',
}
const secrets = /secret|credential|token|password|private|service.?account|\bkeys?\b/i
const endings = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }

// How many folders up a page takes its parts from, or -1 if it has to be built first.
const reach = (text) => (/\bsrc=["'][^"']+\.(tsx?|jsx|vue|svelte)["']/i.test(text) ? -1 : Math.max(0, ...[...text.matchAll(/(?:src|href)=["']((?:\.\.\/)+)/gi)].map(([, dots]) => dots.length / 3)))
export const pageReach = (path, size, later) => look(path, 4_000_000, (bytes) => (bytes ? reach(bytes.toString('utf8')) : -1), later, size)

const hasBytes = (path) => { try { return statSync(path).size > 0 } catch { return false } }

export class Media {
  constructor(dir = at('seen')) {
    this.dir = folder(dir)
    this.files = new Map()
    this.pages = new Map()
    this.folders = new Map() // a folder a page may load from, by an address nobody can guess
    this.tidy()
  }

  keep(path) {
    const key = `f${hash(path).slice(0, 16)}`
    this.files.set(key, path)
    return key
  }

  // A page needs its styles and pictures, so it gets an address inside its own folder.
  // Pages that must be built first have nothing to show.
  keepPage(path, root, text) {
    try { text ??= readFileSync(path, 'utf8') } catch { return null }
    const up = typeof text === 'number' ? text : reach(text)
    if (up < 0) return null
    let folder = dirname(path)
    for (let i = 0; i < up && folder !== root && relative(root, folder) && !relative(root, folder).startsWith('..'); i++) folder = dirname(folder)
    let code = this.folders.get(folder)
    if (!code) {
      code = randomBytes(18).toString('base64url')
      this.folders.set(folder, code).set(code, folder)
    }
    return { key: this.keep(path), src: `/page/${code}/${relative(folder, path).split(sep).map(encodeURIComponent).join('/')}` }
  }

  // A file for a page: inside its folder, of a kind pages are made of, and not hidden.
  part(code, path) {
    const folder = code.length === 24 && this.folders.get(code)
    if (!folder) return null
    if (!path || path.endsWith('/')) path += 'index.html'
    const type = types[extname(path).toLowerCase()] ?? parts[extname(path).toLowerCase()]
    if (!type || path.split(/[\\/]/).some((name) => name.startsWith('.')) || (/\.json$/i.test(path) && secrets.test(basename(path)))) return null
    try {
      const full = realpathSync(join(folder, path))
      return full.startsWith(realpathSync(folder) + sep) ? { path: full, type } : null
    } catch { return null }
  }

  pathOf(key) { return this.files.get(key) }

  keepData(data, type) {
    const ending = endings[type]
    if (!ending || !data || data.length > 14_000_000) return null
    const path = join(this.dir, hash(data.slice(0, 200_000) + data.length) + ending)
    // Nothing, or a copy cut short by a full disk, is not a picture.
    if (!hasBytes(path)) {
      const bytes = Buffer.from(data, 'base64')
      if (!bytes.length) return null
      try { writeFileSync(path, bytes, { mode: 0o600 }) } catch { return null }
    }
    return this.keep(path)
  }

  find(key) {
    const path = this.files.get(key)
    return path && { key, path, type: types[extname(path).toLowerCase()] ?? 'application/octet-stream' }
  }

  // Is this local address answering right now? Remembered for a while.
  async alive(url) {
    const known = this.pages.get(url)
    if (known && Date.now() - known.t < 60_000) return known.ok
    let ok = false
    try {
      const reply = await fetch(url, { signal: AbortSignal.timeout(1500), redirect: 'manual' })
      ok = reply.status < 400 && /html/.test(reply.headers.get('content-type') ?? '')
      await reply.body?.cancel()
    } catch {}
    this.pages.set(url, { t: Date.now(), ok })
    return ok
  }

  // Pictures copied out of conversations go after a week.
  tidy() {
    for (const name of readdirSync(this.dir)) {
      const path = join(this.dir, name)
      try { if (Date.now() - statSync(path).mtimeMs > 7 * 86_400_000) unlinkSync(path) } catch {}
    }
  }
}

// The size of a picture, from its first bytes. Nothing when the format hides it.
export const pictureSize = (path, size, later) => look(path, 65_536, (bytes) => (bytes ? measure(bytes) : {}), later, size)
function measure(bytes) {
  const b = Buffer.alloc(65_536)
  bytes.copy(b)
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
  if (b.toString('latin1', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) }
  if (b.toString('latin1', 8, 16) === 'WEBPVP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) }
  if (b.toString('latin1', 8, 16) === 'WEBPVP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
  if (b.readUInt16BE(0) !== 0xffd8) return {}
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }
  }
  return {}
}
