// Lets Wilds (a local app on this computer) see and talk to the agents in this OpenCode.
// It does nothing while Wilds is closed. Remove it with `wilds disconnect`, or delete this file.
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const place = join(process.env.WILDS_HOME || join(homedir(), '.wilds'), 'run.json')
const wait = (ms) => new Promise((done) => setTimeout(done, ms).unref?.())
const wanted = /^(session\.(created|updated|deleted|status|idle|error)|message\.updated|message\.part\.updated|permission\.(asked|replied)|question\.(asked|replied|rejected))$/

export const Wilds = async ({ client, directory }) => {
  const me = `${process.pid}-${Math.random().toString(36).slice(2, 8)}`
  let queue = [], open = null, timer = null

  const post = async (path, body, signal) => {
    const { port, key } = open
    const reply = await fetch(`http://127.0.0.1:${port}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-wilds': key }, body: JSON.stringify(body), signal })
    if (!reply.ok) throw new Error(String(reply.status))
    return reply.json()
  }

  const send = () => {
    if (timer || !open) return
    timer = setTimeout(async () => {
      timer = null
      const events = queue.splice(0, 200)
      if (events.length && open) await post('/opencode/events', { me, directory, events }).catch(() => {})
      if (queue.length) send()
    }, 120)
    timer.unref?.()
  }

  const raw = client._client
  const does = {
    say: ({ session, parts }) => client.session.promptAsync({ path: { id: session }, body: { parts } }),
    note: ({ session, parts }) => client.session.prompt({ path: { id: session }, body: { noReply: true, parts } }),
    stop: ({ session }) => client.session.abort({ path: { id: session } }),
    allow: ({ request, reply, message }) => raw.post({ url: `/permission/${request}/reply`, body: { reply, ...(message && { message }) }, headers: { 'content-type': 'application/json' } }),
    answer: ({ request, answers }) => raw.post({ url: `/question/${request}/reply`, body: { answers }, headers: { 'content-type': 'application/json' } }),
    skip: ({ request }) => raw.post({ url: `/question/${request}/reject`, headers: { 'content-type': 'application/json' } }),
    hire: async ({ title, parts }) => {
      const made = await client.session.create({ body: { title } })
      await client.session.promptAsync({ path: { id: made.data.id }, body: { parts } })
      return { session: made.data.id }
    },
  }

  // What was already going on before Wilds opened.
  const catchUp = async () => {
    const { data = [] } = await client.session.list()
    const { data: status = {} } = await client.session.status()
    const recent = data.filter((s) => Date.now() - s.time.updated < 7 * 86_400_000).sort((a, b) => b.time.updated - a.time.updated).slice(0, 40)
    for (const info of recent.reverse()) {
      queue.push({ type: 'session.updated', properties: { info } })
      const { data: messages = [] } = await client.session.messages({ path: { id: info.id }, query: { limit: 12 } })
      for (const message of messages) {
        queue.push({ type: 'message.updated', properties: { info: message.info, old: true } })
        for (const part of message.parts) queue.push({ type: 'message.part.updated', properties: { part, old: true } })
      }
      queue.push({ type: 'session.status', properties: { sessionID: info.id, status: status[info.id] ?? { type: 'idle' } } })
    }
    send()
  }

  const listen = async () => {
    for (;;) {
      try { open = JSON.parse(readFileSync(place, 'utf8')) } catch { open = null }
      if (open) {
        try {
          let first = true
          for (;;) {
            const { orders, hello } = await post('/opencode/orders', { me, directory, first })
            if (first || hello) catchUp().catch(() => {})
            first = false
            for (const order of orders) {
              let result
              try { const reply = await does[order.do](order); result = reply?.error ? { error: JSON.stringify(reply.error).slice(0, 300) } : { ok: true, ...(reply?.session && { session: reply.session }) } } catch (error) { result = { error: String(error?.message ?? error) } }
              await post('/opencode/done', { me, id: order.id, result })
            }
          }
        } catch { open = null; queue = [] }
      }
      await wait(4000)
    }
  }
  setTimeout(listen, 300).unref?.()

  return {
    event: async ({ event }) => {
      if (!open || !wanted.test(event.type)) return
      const part = event.properties?.part
      if (part && part.type !== 'tool' && part.type !== 'text' && part.type !== 'file') return
      queue.push({ type: event.type, properties: event.properties })
      if (queue.length > 2000) queue.splice(0, 1000)
      send()
    },
  }
}
