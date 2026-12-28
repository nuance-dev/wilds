// Pictures, videos and pages the world may show. Only files listed here can ever be
// asked for, by a made-up key, so the page can't be used to read other files.
import { existsSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { at, folder } from './home.js'
import { hash } from './text.js'

const types = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
}
const endings = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }

export class Media {
  constructor(dir = at('seen')) {
    this.dir = folder(dir)
    this.files = new Map()
    this.pages = new Map()
    this.tidy()
  }

  keep(path) {
    const key = `f${hash(path).slice(0, 16)}`
    this.files.set(key, path)
    return key
  }

  keepData(data, type) {
    const ending = endings[type]
    if (!ending || !data || data.length > 14_000_000) return null
    const path = join(this.dir, hash(data.slice(0, 200_000) + data.length) + ending)
    if (!existsSync(path)) writeFileSync(path, Buffer.from(data, 'base64'), { mode: 0o600 })
    return this.keep(path)
  }

  find(key) {
    const path = this.files.get(key)
    return path && { path, type: types[extname(path).toLowerCase()] ?? 'application/octet-stream' }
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
