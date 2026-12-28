// What an agent did, in the same words for every app.
import { statSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'
import { justWords } from './mail.js'
import { pageReach, pictureSize } from './media.js'
import { fileName, firstLine, hash, isCheck, isImage, isPage, isSpeech, isVideo, localPages, ownWords, sayCommand, seenFiles, short } from './text.js'

// What kind of change a file is, for telling who writes, paints or keeps things running.
const madeOf = (path) => /\.(md|mdx|txt|docx|tex|rst)$/i.test(path) ? 'words' : /\.(css|scss|less|svg|glsl|frag|vert|png|jpe?g|webp|blend)$/i.test(path) ? 'style'
  : /(\.(ya?ml|tf|toml|conf|service|plist)|Dockerfile|Makefile)$/i.test(path) ? 'ops' : 'make'
const opsCommand = /\b(docker|kubectl|terraform|ansible|systemctl|vercel|netlify|flyctl|wrangler|gh\s+(run|release|workflow))\b/i

const counted = (id, many) => ({ id, many })

export class Work {
  constructor(world, media) {
    this.world = world
    this.media = media
  }

  did(id, what) {
    const raw = this.world.get(id)
    if (raw) (raw.did ??= {})[what] = (raw.did[what] ?? 0) + 1
  }

  asked(id, text, t) {
    const raw = this.world.get(id)
    if (!raw) return
    const say = firstLine(justWords(text), 72)
    raw.first ??= say
    // "Yes, go on" is not a task. Only a real request replaces the last one.
    if (!raw.task || (raw.taskFromPrompt && say.split(' ').length > 3)) Object.assign(raw, { task: say, taskFromPrompt: true })
    Object.assign(raw, { phase: 'work', ask: null, changed: false, checked: false, turns: raw.turns + 1, moved: t ?? this.world.now() })
    this.world.log(id, say, 'you', { t })
  }

  said(id, text, t) { const say = firstLine(text, 72); if (isSpeech(say)) this.world.log(id, say, 'say', { t }) }

  read(id, path, t) {
    this.did(id, 'read')
    if (isImage(path)) this.file(id, path, t, '', true)
    this.world.log(id, `Read ${fileName(path)}`, 'read', { t, group: counted('read', (n) => `Read ${n} files`) })
  }

  looked(id, what, t) { this.did(id, 'look'); this.world.log(id, what, 'look', { t, group: counted(`look ${what}`, () => what) }) }

  changed(id, path, { diff, text, t } = {}) {
    const raw = this.world.get(id)
    if (!raw) return
    Object.assign(raw, { changed: true, checked: false, changedAt: t ?? this.world.now() })
    this.did(id, madeOf(path))
    this.world.log(id, `Changed ${fileName(path)}`, 'make', { t, group: counted('make', (n) => `Changed ${n} files`) })
    if (isPage(path)) this.file(id, path, t)
    const body = diff ?? text
    if (body) this.world.shot(id, { id: `d${hash(id + path).slice(0, 12)}`, t: t ?? this.world.now(), kind: diff ? 'diff' : 'code', text: String(body).slice(0, 2400), alt: fileName(path) })
  }

  // What an agent chose to tell the person. It can arrive twice, from the command itself
  // and from the app's own record of it, because some apps keep commands off the network.
  told(id, { say, image, done }, t) {
    const raw = this.world.get(id)
    if (!raw) return
    const line = short(say, 72)
    if (line && !raw.log.slice(-8).some((one) => one.say === line)) this.world.log(id, line, done ? 'done' : 'say', { t })
    if (image) this.file(id, image, t, line)
  }

  ran(id, command, { ok = true, output = '', t } = {}) {
    const raw = this.world.get(id)
    if (!raw) return
    const own = ownWords(command)
    if (own) return this.told(id, own, t)
    const say = sayCommand(command, ok)
    if (isCheck(command) || opsCommand.test(command)) this.did(id, isCheck(command) ? 'check' : 'ops')
    if (isCheck(command)) Object.assign(raw, { checked: ok, failed: !ok })
    this.world.log(id, ok ? say : say.startsWith('Checked') ? say : `${say}: failed`, ok ? 'run' : 'fail', { t, group: ok && !isCheck(command) ? counted(`run ${say}`, (n) => `${say}, ${n} times`) : undefined })
    for (const path of seenFiles(`${command}\n${output}`)) this.file(id, path, t)
    for (const url of localPages(output)) this.page(id, url, t)
  }

  // A file worth looking at: a picture, a video or a page, if it is really there. How large a
  // picture is, and whether a page can be shown, can take a while to find out.
  file(id, path, t, alt, seen) {
    const raw = this.world.get(id)
    if (!raw?.cwd || !path) return
    const full = isAbsolute(path) ? path : resolve(raw.cwd, path)
    let size
    try { const file = statSync(full); if (!file.isFile()) return; size = file.size } catch { return }
    if (!size || size > 400_000_000) return
    const kind = isImage(full) ? 'image' : isVideo(full) ? 'video' : isPage(full) ? 'page' : null
    if (!kind) return
    if (kind === 'page') {
      const up = pageReach(full, size, () => this.file(id, path, t, alt, seen))
      const shown = up >= 0 && this.media.keepPage(full, raw.root ?? raw.cwd, up)
      if (shown) this.world.shot(id, { id: shown.key, t: t ?? this.world.now(), kind, src: shown.src, alt: alt || short(fileName(full), 40) })
      return
    }
    const key = this.media.keep(full)
    this.world.shot(id, { id: key, t: t ?? this.world.now(), kind, src: `/media/${key}?${size}`, ...(kind === 'image' && pictureSize(full, size, (its) => this.world.sized(id, key, its))), alt: alt || short(fileName(full), 40), ...(seen && { seen }) })
  }

  image(id, data, type, t) {
    const key = this.media.keepData(data, type)
    if (key) this.world.shot(id, { id: key, t: t ?? this.world.now(), kind: 'image', src: `/media/${key}`, alt: 'What it saw', seen: true })
  }

  page(id, url, t) {
    this.media.alive(url).then((alive) => {
      if (alive) this.world.shot(id, { id: `u${hash(url).slice(0, 12)}`, t: t ?? this.world.now(), kind: 'page', src: url, alt: 'Live' })
    })
  }

  finished(id, text, t) {
    const raw = this.world.get(id)
    if (!raw) return
    Object.assign(raw, { phase: 'done', turn: null })
    raw.turns ||= 1 // only the end of a long conversation was read
    raw.running = null
    raw.moved = Math.max(raw.moved, t ?? this.world.now())
    // A helper's last question goes to whoever sent it, not to the person.
    const asking = !raw.boss && lastQuestion(text)
    if (asking) raw.ask = { id: `q${hash(id + text).slice(0, 10)}`, kind: 'text', q: asking, options: [] }
    const say = firstLine(text, 72)
    if (say) this.world.log(id, isSpeech(say) ? say : 'Finished', 'done', { t })
    this.world.touch(id)
  }
}

// Many agents ask by simply ending on a question.
export function lastQuestion(text) {
  const end = String(text ?? '').trim().split('\n').filter((line) => line.trim()).at(-1)?.slice(-400) ?? ''
  const question = end.match(/([^.!?]*\?)["')*\s]*$/)?.[1]
  return question && question.trim().length > 8 ? short(question, 140) : null
}
