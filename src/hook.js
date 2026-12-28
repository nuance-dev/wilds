// The helper Claude Code starts at set moments. It must be quick, and silent when Wilds is closed.
import { request } from 'node:http'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export async function hook(waiting) {
  let wilds
  try { wilds = JSON.parse(readFileSync(join(process.env.WILDS_HOME || join(homedir(), '.wilds'), 'run.json'), 'utf8')) } catch { return 0 }
  if (process.env.WILDS_SILENT) return 0
  const parts = []
  for await (const part of process.stdin) parts.push(part)
  const reply = await new Promise((done) => {
    const call = request({ host: '127.0.0.1', port: wilds.port, path: waiting ? '/wait/claude' : '/hook/claude', method: 'POST', headers: { 'content-type': 'application/json', 'x-wilds': wilds.key } }, (response) => {
      const got = []
      response.on('data', (part) => got.push(part))
      response.on('end', () => { try { done(response.statusCode === 200 ? JSON.parse(Buffer.concat(got).toString()) : null) } catch { done(null) } })
      response.on('error', () => done(null))
    })
    call.on('error', () => done(null))
    call.end(Buffer.concat(parts))
  })
  if (waiting) {
    if (!reply?.words) return 0
    process.stderr.write(reply.words)
    return 2
  }
  if (reply) process.stdout.write(JSON.stringify(reply))
  return 0
}
