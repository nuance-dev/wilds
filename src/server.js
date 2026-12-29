// The local server. It listens on this computer only, and answers only the page it opened
// and the helpers that hold the key in ~/.wilds/run.json.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { open, stat } from 'node:fs/promises'
import { extname, join, sep } from 'node:path'
import { at, remove, root, version, writeJson } from './home.js'
import { Veil } from './veil.js'

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' }
const secret = () => randomBytes(24).toString('base64url')
const same = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
// Pages made by agents run alone: no access to Wilds, its key or its cookie.
const alone = {
  'cache-control': 'private, max-age=60', 'x-content-type-options': 'nosniff',
  'content-security-policy': "sandbox allow-scripts allow-pointer-lock; default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: https:; connect-src 'self' data: blob:; form-action 'none'",
}
// Only the person, in the page, may do these. An agent must not approve itself.
const personOnly = new Set(['accept', 'allow', 'deny', 'answer', 'fire', 'rehire', 'replace', 'praise', 'scold'])

// In private mode the page may ask for these and nothing else. What it sees is made up, so nothing it presses reaches an agent.
const quietly = new Set(['/api/private', '/api/map', '/api/wake', '/api/opened', '/api/setup', '/api/sort', '/api/quit'])

export async function serve(hub, { port = 4747, tools } = {}) {
  const key = secret()       // for helpers on this computer
  const visit = secret()     // for the page, never written to disk
  const tickets = new Map()  // one-time codes that open the page
  const pages = new Set()
  const veil = new Veil(hub.world)
  const hidden = () => !!tools.private?.()
  // What the page may know. Helpers on this computer get the real thing.
  const seen = () => (hidden() ? veil.all(hub.world.all()) : hub.world.all())
  let address

  const server = createServer(async (request, response) => {
    const reply = (code, value) => {
      if (response.headersSent) return response.end()
      response.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
      response.end(JSON.stringify(value))
    }
    try {
      // A web page elsewhere can point its own name at this computer. Refuse any other name.
      const host = request.headers.host ?? ''
      if (host !== `127.0.0.1:${address}` && host !== `localhost:${address}`) return reply(403, { error: 'wrong address' })
      const url = new URL(request.url, `http://${host}`)
      if (request.method === 'GET') {
        // Pages made by agents run alone and carry no cookie. Their address is the key, and
        // it opens only their own folder.
        const [, code, rest] = url.pathname.match(/^\/page\/([\w-]+)\/(.*)$/) ?? []
        if (code && hidden()) return page(response, 404, 'Private is on.')
        if (code) return await part(request, response, code, hub.media.part(code, decodeURIComponent(rest)))
      }
      const origin = request.headers.origin
      if (origin && origin !== `http://${host}`) return reply(403, { error: 'wrong page' })
      const path = decodeURIComponent(url.pathname)

      if (request.method === 'GET' && path === '/open') {
        const good = tickets.get(url.searchParams.get('t'))
        tickets.delete(url.searchParams.get('t'))
        if (!good || Date.now() > good) return page(response, 403, 'This link has been used. Open Wilds again.')
        response.writeHead(302, { location: '/', 'set-cookie': `wilds${address}=${visit}; Path=/; HttpOnly; SameSite=Strict`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' })
        return response.end()
      }

      const cookie = request.headers.cookie?.split(/;\s*/).find((one) => one.startsWith(`wilds${address}=`))?.split('=')[1]
      const person = same(cookie, visit)
      const helper = same(request.headers['x-wilds'], key)
      if (!person && !helper) return path === '/' ? page(response, 403, 'Open Wilds from its icon.') : reply(403, { error: 'closed' })

      if (request.method === 'GET') {
        if (person && hidden() && /^\/(media|api\/(history|folders))\b/.test(path)) return reply(404, { error: 'private' })
        if (path === '/api/world') return reply(200, person ? seen() : hub.world.all())
        if (path === '/api/news' && person) return news(request, response)
        if (path === '/api/setup' && person) return reply(200, await tools.look())
        if (path === '/api/folders') return reply(200, Object.fromEntries(hub.world.roots))
        if (path === '/api/history' && person) return reply(200, await hub.history(new URL(request.url, 'http://localhost').searchParams.get('id')))
        if (path === '/api/version') return reply(200, { version })
        if (path.startsWith('/media/') && person) return await media(request, response, hub.media.find(path.slice(7)))
        if (person) return file(response, path)
        return reply(404, { error: 'nothing here' })
      }
      if (request.method !== 'POST') return reply(405, { error: 'no' })
      if (person && !origin) return reply(403, { error: 'wrong page' })

      if (person && hidden() && !quietly.has(path)) return reply(200, { ok: false, when: 'now', say: 'Private is on' })

      if (path === '/api/file' && person) {
        const bytes = await read(request, 200_000_000)
        return reply(200, { id: hub.keepFile(bytes, request.headers['content-type'] ?? '', decodeURIComponent(request.headers['x-name'] ?? '')) })
      }
      const body = JSON.parse((await read(request, 20_000_000)).toString() || '{}')
      const closed = (then) => response.on('close', () => { if (!response.writableEnded) then() })

      if (path === '/api/act') {
        if (!person && personOnly.has(body.do)) return reply(200, { ok: false, when: 'now', say: 'Only the person can do that. Ask them.' })
        return reply(200, await hub.act(body.agent, body.do, body))
      }
      if (path === '/api/hire') {
        if (!person && !slow()) return reply(200, { ok: false, when: 'now', say: 'That is a lot of hiring. Wait a few minutes, or ask the person.' })
        return reply(200, await hub.hire(person ? body : { ...body, model: undefined }))
      }
      if (path === '/api/open' && person) return reply(200, await hub.open(String(body.id ?? '')))
      if (path === '/api/private' && person) {
        tools.hide(body.on === true)
        for (const send of pages) send({ world: seen() })
        return reply(200, { ok: true })
      }
      if (path === '/api/everyone' && person) return reply(200, hub.world.everyone(body.on))
      if (path === '/api/map' && person) return reply(200, hub.world.place(body.map))
      if (path === '/api/wake' && person) return reply(200, hub.world.wake(String(body.project ?? '')))
      if (path === '/api/rename' && person) return reply(200, hub.world.rename(String(body.id ?? ''), body.name))
      if (path === '/api/opened' && person) {
        console.log(`A page opened: ${['files', 'land', 'shaders', 'up'].map((step) => `${step} ${(Number(body[step]) / 1000).toFixed(1)}`).join(', ')} s`)
        return reply(200, { ok: true })
      }
      if (path === '/api/tell' && person) return reply(200, await hub.tell(String(body.text ?? ''), body.files))
      if (path === '/api/setup' && person) return reply(200, await tools.change(body))
      if (path === '/api/sort') return reply(200, await tools.sort())
      if (path === '/api/report' && helper) return reply(200, hub.app('other').report(body))
      if (path === '/api/again' && helper) { tools.again(); return reply(200, { ok: true }) }
      if (path === '/api/ticket' && helper) return reply(200, { url: ticket() })
      if (path === '/api/quit' && (helper || person)) { reply(200, { ok: true }); return tools.quit() }

      if (!helper) return reply(403, { error: 'closed' })
      if (path === '/hook/claude') return reply(200, await hub.app('claude').hook(body, closed))
      if (path === '/wait/claude') {
        closed(() => hub.app('claude').mail.release(hub.app('claude').keyOf(body)))
        return reply(200, { words: await hub.app('claude').wait(body) })
      }
      if (path === '/opencode/orders') return reply(200, await hub.app('opencode').take(body, closed))
      if (path === '/opencode/events') { hub.app('opencode').events(body); return reply(200, {}) }
      if (path === '/opencode/done') { hub.app('opencode').finish(body); return reply(200, {}) }
      reply(404, { error: 'nothing here' })
    } catch (error) {
      if (process.env.WILDS_DEBUG) console.error(error)
      reply(error.code === 'BIG' ? 413 : 400, { error: 'That did not work' })
    }
  })
  server.requestTimeout = 0
  server.keepAliveTimeout = 60_000

  // At most 30 hires in ten minutes when agents do the hiring.
  let hires = []
  const slow = () => { hires = hires.filter((t) => Date.now() - t < 600_000); return hires.length < 30 && hires.push(Date.now()) }

  const ticket = () => { const code = secret(); tickets.set(code, Date.now() + 120_000); return `http://localhost:${address}/open?t=${code}` }

  // Sends changes to the page as they happen.
  function news(request, response) {
    response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' })
    const send = (value) => response.write(`data: ${JSON.stringify(value)}\n\n`)
    send({ world: seen() })
    pages.add(send)
    const beat = setInterval(() => response.write(': still here\n\n'), 20_000)
    response.on('close', () => { pages.delete(send); clearInterval(beat) })
  }
  hub.world.listeners.add((change) => { if (!pages.size) return; const news = hidden() ? veil.news(change) : change; for (const send of pages) send(news) })

  // In a page, /style.css means the top of its own folder. The browser asks each time whether
  // a part has changed, so work an agent just redid never shows its old look.
  function part(request, response, code, found) {
    const open = { 'access-control-allow-origin': '*', 'cache-control': 'private, no-cache' }
    try {
      const { mtimeMs, size } = statSync(found.path)
      open.etag = `"${Math.round(mtimeMs).toString(36)}-${size.toString(36)}"`
      if (request.headers['if-none-match'] === open.etag) { response.writeHead(304, { ...alone, ...open }); return response.end() }
    } catch {}
    if (!found || !/^text\/(html|css)/.test(found.type)) return media(request, response, found, open)
    const top = `/page/${code}/`
    const text = readFileSync(found.path, 'utf8').replace(/((?:src|href|poster|srcset)=["']?|url\(["']?|@import\s+["'])\/(?!\/)/gi, `$1${top}`)
    response.writeHead(200, { ...alone, ...open, 'content-type': found.type })
    response.end(text)
  }

  // Gone or empty for a moment means someone is writing it. If it stays that way, it isn't work any more.
  function doubt({ key, path }) {
    if (!key) return
    setTimeout(() => stat(path).then(({ size }) => size, (error) => (error.code === 'ENOENT' ? 0 : 1)).then((size) => { if (!size) hub.world.lost(key) }), 5000).unref()
  }

  // An agent may be writing the file right now. It is opened once, and small ones are read whole
  // before their length is told, so the length is always true.
  async function media(request, response, found, more = { 'cross-origin-resource-policy': 'same-origin' }) {
    let handle, size, whole
    try {
      handle = await open(found.path)
      size = (await handle.stat()).size
      if (size <= 16_000_000) { whole = await handle.readFile(); size = whole.length }
    } catch (error) {
      await handle?.close().catch(() => {})
      if (error.code === 'ENOENT') doubt(found)
      return page(response, 404, 'It is gone.')
    }
    if (!size) doubt(found)
    if (whole) await handle.close()
    const head = {
      ...alone, ...more, 'content-type': found.type, 'accept-ranges': 'bytes',
    }
    const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
    let from = 0, to = size - 1, code = 200
    if (size && range && (range[1] || range[2])) { // an empty file has no parts: someone is still writing it
      from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
      to = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
      if (from > to) { if (!whole) await handle.close(); response.writeHead(416, { 'content-range': `bytes */${size}` }); return response.end() }
      code = 206
      head['content-range'] = `bytes ${from}-${to}/${size}`
    }
    response.writeHead(code, { ...head, 'content-length': to - from + 1 })
    if (whole) return response.end(whole.subarray(from, to + 1))
    const stream = handle.createReadStream({ start: from, end: to }).on('error', () => response.destroy())
    response.on('close', () => stream.destroy())
    stream.pipe(response)
  }

  const web = realpathSync(join(root, 'web'))
  function file(response, path) {
    if (path === '/') path = tools.fresh() ? '/connect.html' : '/index.html'
    if (path.endsWith('/')) path += 'index.html'
    let full, body
    try { full = realpathSync(join(web, path)); if (!full.startsWith(web + sep)) throw 0; body = readFileSync(full) } catch { return page(response, 404, 'Nothing here.') }
    const head = { 'content-type': types[extname(full)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }
    if (extname(full) === '.html') {
      const own = [...body.toString().matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
      Object.assign(head, {
        'content-security-policy': `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' ${own.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'self' http://localhost:* http://127.0.0.1:*; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
        'referrer-policy': 'no-referrer', 'cross-origin-opener-policy': 'same-origin',
      })
    }
    response.writeHead(200, head)
    response.end(body)
  }

  address = await listen(server, port)
  writeJson(at('run.json'), { port: address, key, pid: process.pid, version })
  return {
    port: address, ticket,
    close: () => { remove(at('run.json')); server.close(); server.closeAllConnections() },
  }
}

function page(response, code, words) {
  response.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" })
  response.end(`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Wilds</title><body style="margin:0;display:grid;place-items:center;height:100vh;font:600 20px system-ui;color:#2b2a26;background:#e9e4d8">${words}`)
}

// The usual address, or the next free one if something else has it.
function listen(server, port) {
  return new Promise((done, fail) => {
    let tries = 0
    server.on('error', (error) => {
      if (error.code !== 'EADDRINUSE' || ++tries > 20) return fail(error)
      server.listen(port + tries, '127.0.0.1')
    })
    server.on('listening', () => done(server.address().port))
    server.listen(port, '127.0.0.1')
  })
}

function read(request, most) {
  return new Promise((done, fail) => {
    const parts = []
    let size = 0
    request.on('data', (part) => { size += part.length; if (size > most) { fail(Object.assign(new Error('too big'), { code: 'BIG' })); request.destroy() } else parts.push(part) })
    request.on('end', () => done(Buffer.concat(parts)))
    request.on('error', fail)
  })
}
