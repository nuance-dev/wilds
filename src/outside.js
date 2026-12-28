// Files outside the apps' own folders of conversations: a project's readme, a picture an agent made.
// Opening one can take very long, while the system asks the person for permission or fetches the file
// from a cloud. So nothing ever waits for one: a few are read at a time, and what they say comes as news.
import { open } from 'node:fs/promises'

const atOnce = 3
const known = new Map() // file to what it said, or to who wants to hear it
const queue = [], idle = new Set()
let busy = 0

// What `understand` makes of the first bytes of a file, or of null when it can't be read. If that is
// not known yet the answer is undefined, and `later` is called once it is.
export function look(path, most, understand, later, stamp = '') {
  const key = `${path}\n${stamp}`, seen = known.get(key)
  if (seen?.done) return seen.value
  if (seen) { if (later) seen.later.push(later); return undefined }
  const one = { later: later ? [later] : [] }
  known.set(key, one)
  queue.push(async () => {
    let value = null
    try { value = understand(await begin(path, most)) } catch {}
    const { later } = one
    known.set(key, { done: true, value })
    for (const tell of later) try { tell(value) } catch (error) { if (process.env.WILDS_DEBUG) console.error(error) }
  })
  next()
}

function next() {
  while (busy < atOnce && queue.length) {
    busy++
    queue.shift()().finally(() => { busy--; next() })
  }
  if (!busy) { for (const done of idle) done(); idle.clear() }
}

export const isBusy = () => busy > 0 || queue.length > 0

// Resolves once everything asked so far has answered, or when the time is up.
export const answered = (most) => (isBusy() ? new Promise((done) => { const timer = setTimeout(done, most); idle.add(() => { clearTimeout(timer); done() }) }) : Promise.resolve())

async function begin(path, most) {
  let file
  try {
    file = await open(path)
    const { size, blocks } = await file.stat()
    if (process.platform === 'darwin' && size && !blocks) return null // it is only in the cloud, and reading would fetch all of it
    const bytes = Buffer.alloc(Math.min(size, most))
    return bytes.subarray(0, (await file.read(bytes, 0, bytes.length, 0)).bytesRead)
  } catch { return null } finally { await file?.close().catch(() => {}) }
}
