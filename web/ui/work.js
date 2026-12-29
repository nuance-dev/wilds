// Seeing what was made. A work grows out of the stone it stands on, can be used right there,
// and sinks back when you are done. No words, and nothing to learn: the world around it is the way out.
//
//   const work = mountWork({ S, w })
//   work.show({ project: id } | { agent: id }, shotId?)   work.hide()   work.on
//
// It reads S.face(ref) (four corners of the stone's face, CSS pixels, clockwise from top left) while
// opening and closing, and sets S.hold while the world may rest so the work gets the graphics chip.
import { ahead, fill, isPicture, sizeOf, stoneTile, glimpse } from './work-kinds.js'
import { story } from './story.js'
import { mountReply, TALK } from './reply.js'

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls }, more)
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>'
const OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L17 7M9.5 7H17v7.5"/></svg>'

// The transform that lays a w by h box onto any four corners.
function onto(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dx2 * dy1 || 1e-6, g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3
  return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => +n.toFixed(7)).join()})`
}

// A value that moves like something with weight, and can change its mind halfway.
const spring = (v, speed) => ({ v, to: v, d: 0, speed,
  step(dt) { const k = this.speed, x = this.v - this.to, e = Math.exp(-k * dt), c = this.d + k * x; this.v = this.to + (x + c * dt) * e; this.d = (this.d - c * k * dt) * e; if (Math.abs(this.v - this.to) < 4e-4 && Math.abs(this.d) < 4e-3) { this.v = this.to; this.d = 0 } },
  set(x) { this.v = this.to = x; this.d = 0 }, get still() { return this.v === this.to } })

export function mountWork({ S = {}, w, root = document.body }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const box = el('div', 'wk', { tabIndex: -1, hidden: true }); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true')
  const marks = el('button', 'wk-marks', { type: 'button' }); marks.setAttribute('aria-label', 'All')
  const shut = el('button', 'wk-peb', { type: 'button', innerHTML: CROSS }); shut.setAttribute('aria-label', 'Back')
  const apart = el('button', 'wk-peb', { type: 'button', innerHTML: OUT }); apart.setAttribute('aria-label', 'Open on this computer')
  const talk = el('button', 'wk-peb', { type: 'button', innerHTML: TALK }); talk.setAttribute('aria-label', 'Answer')
  const far = el('canvas', 'wk-far'), fg = far.getContext('2d', { alpha: false }), soft = 'filter' in fg
  box.append(far, marks, apart, talk, shut); root.append(box)
  box.style.setProperty('--stone', `url(${stoneTile()})`)

  const open = spring(0, 11), wall = spring(0, 11), at = spring(0, 13), pullX = spring(0, 16), pullY = spring(0, 16), zoom = spring(1, 16), scroll = spring(0, 18), film = spring(0, 11)
  const springs = [open, wall, at, pullX, pullY, zoom, scroll, film]
  let ref = null, slabs = [], now = 0, W = 0, H = 0, tall = 0, viaWall = false, raf = 0, last = 0, beat = 0, seen = 0, before = null, from = null, faceQuad = null, loose = null, born = 0, aside = [], viaStory = false

  // ---------- what there is to see
  const people = (id) => { const inside = new Set([id]); for (let grew = true; grew;) { grew = false; for (const p of w.world.projects) if (p.parent && inside.has(p.parent) && !inside.has(p.id)) { inside.add(p.id); grew = true } } return w.world.agents.filter((a) => inside.has(a.project)) }
  function worksOf({ project, agent }) {
    let list
    if (agent) list = [...(w.agent(agent)?.shots ?? [])].reverse()
    else {
      const p = w.project(project)
      list = p?.works?.length ? [...p.works] : [p?.preview, ...people(project).flatMap((a) => a.shots ?? []).sort((a, b) => b.t - a.t)]
      const best = p?.preview && list.findIndex((s) => s && (s.id === p.preview.id || (s.src && s.src === p.preview.src)))
      if (best > 0) list.unshift(...list.splice(best, 1))
    }
    const had = new Set(), out = []
    for (const s of list) { const key = s && (s.src || s.work || (s.url ? s.id : s.demo) || s.id); if (!s || had.has(key)) continue; had.add(key); out.push(s.work ? { ...s, kind: 'work' } : s); if (out.length === 24) break }
    if (!out.length) out.push(quiet({ project, agent }))
    if (agent) out.push(...aside.filter((s) => !had.has(s.src || s.demo || s.id)), { id: 'story', kind: 'story', alt: w.agent(agent)?.name ?? '' }); return out
  }
  // Nothing to show yet: the stone tells what has been happening instead.
  function quiet({ project, agent }) {
    const a = agent && w.agent(agent), name = a ? a.name : w.project(project)?.name ?? ''
    const log = a ? a.log : people(project).flatMap((one) => (one.log ?? []).slice(-3).map((l) => ({ ...l, who: one.name }))).sort((x, y) => x.t - y.t)
    return { id: 'log', kind: 'log', alt: name, log: (log ?? []).slice(-12) }
  }

  function build(shot) {
    const box = el('div', 'wk-slab wk-k-' + shot.kind), face = el('div', 'wk-face'); box.append(face); box.setAttribute('aria-label', shot.alt ?? '')
    const s = { shot, box, face, size: sizeOf(shot), w: 1, h: 1, live: null, seen: { ...shot }, far: { x: 0, y: 0, s: 1 } }
    label(s); return s
  }
  const same = (a, b) => a.src === b.src && a.text === b.text && (a.t === b.t || !a.src) && b.kind !== 'log'
  const tale = (s) => s?.shot.kind === 'story', count = () => slabs.length - tale(slabs.at(-1))
  const feed = (s) => tale(s) ? story(s.face, { agent: w.agent(ref.agent), w, thumb: glimpse, open: fromStory }) : fill(s.face, s.shot, { project: ref.project ? w.project(ref.project) : w.project(w.agent(ref.agent)?.project), size: (a, b) => { if (!a || !b || (s.size.w === a && s.size.h === b)) return; s.size = { ...s.size, w: a, h: b }; measure(); run() } })
  // A new version of the piece you are looking at takes its place while you watch: the old one stays until the new one is there.
  function renew(s) {
    const old = [...s.face.children], was = s.live; was.play?.(false); s.live = feed(s); s.live.fit?.(s.w, s.h); for (const n of old) s.face.append(n)
    const t0 = performance.now(), look = () => { if (!s.face.querySelector(':scope > .in:not(.wk-old)') && performance.now() - t0 < 6000 && s.face.isConnected) return setTimeout(look, 40); s.box.classList.add('wk-new'); setTimeout(() => { was.end?.(); for (const n of old) n.remove(); s.box.classList.remove('wk-new') }, 900) }; for (const n of old) n.classList.add('wk-old'); look() }
  function gather(keep) {
    const known = new Map(slabs.map((s) => [s.shot.id, s])), list = worksOf(ref), next = list.map((shot) => {
      const s = known.get(shot.id); if (!s) return build(shot); if (same(s.seen, shot)) { known.delete(shot.id); s.shot = shot; return s }
      if (s.shot.kind !== shot.kind || shot.kind === 'log') return build(shot)
      known.delete(shot.id); s.shot = shot; s.seen = { ...shot }; if (s.live) renew(s); if (s !== slabs[now] || wall.to) s.fresh = true; return s })
    const here = keep ?? slabs[now]?.shot.id
    for (const s of known.values()) { drop(s); s.box.remove() }
    if (slabs.length) for (const s of next) if (!slabs.includes(s)) s.fresh = true
    slabs = next; for (const s of slabs) if (!s.box.parentNode) box.insertBefore(s.box, marks)
    const i = Math.max(0, slabs.findIndex((s) => s.shot.id === here)), jump = i - now; now = i; at.v += jump; at.to = i
    marks.replaceChildren(...slabs.map((s, k) => { const m = el('i', ''); m.style.setProperty('--r', ((k * 47) % 31) - 15 + 'deg'); s.mark = m; return m }).slice(0, count())); marks.hidden = count() < 2; if (awaited) coming()
    measure()
  }

  // ---------- where everything stands
  function measure() {
    W = innerWidth; H = innerHeight; const small = Math.min(W, H) < 560, port = W < H, c = film.to
    const mx = c ? 0 : port ? 16 : Math.max(56, W * .065), mt = c ? 0 : port ? 60 : small ? 18 : Math.max(38, H * .055), mb = c ? 0 : port ? 76 : small ? 40 : Math.max(64, H * .08)
    const AW = W - 2 * mx, AH = H - mt - mb; box.classList.toggle('wk-small', small)
    for (const s of slabs) {
      const z = s.size; let w0, h0
      if (z.fill) { w0 = Math.min(AW, z.max ?? 1e9); h0 = z.max ? Math.min(AH, z.tall ?? 1e9) : AH } else { const f = Math.min(AW / z.w, AH / z.h, z.grow && !c ? z.grow : 1e9); w0 = z.w * f; h0 = z.h * f }
      s.w = Math.round(w0); s.h = Math.round(h0); s.y = Math.round(mt + (AH - s.h) / 2); s.x = Math.round((W - s.w) / 2)
      s.face.style.width = s.w + 'px'; s.face.style.height = s.h + 'px'; s.box.style.width = s.w + 'px'; s.box.style.height = s.h + 'px'; s.live?.fit?.(s.w, s.h)
    }
    // the wall: rows of equal height, like stones fitted side by side
    const gap = small ? 16 : 30, side = small ? 18 : Math.max(48, W * .06), full = W - 2 * side, want = port ? H * .20 : H * (count() < 4 ? .44 : .30); let y = small ? 64 : 60, row = [], sum = 0
    const lay = (h) => { let x = side + (full - sum * h - gap * (row.length - 1)) / 2; for (const [s, a] of row) { s.far = { x, y, s: h / s.h }; x += a * h + gap } y += h + gap; row = []; sum = 0 }
    const shapes = slabs.slice(0, count()).map((s) => [s, clamp(s.w / s.h, .3, 4)]), total = shapes.reduce((n, [, a]) => n + a, 0), room = H - y - (small ? 40 : 56), fits = (r) => (full - gap * (r.length - 1)) / r.reduce((n, [, a]) => n + a, 0)
    // a few works share the whole view, in whichever rows make them largest
    let best = null; for (let n = 1; n <= Math.min(5, count()); n++) { const rows = Array.from({ length: n }, () => []); let run = 0; for (const p of shapes) { rows[Math.min(n - 1, Math.floor((run + p[1] / 2) / total * n))].push(p); run += p[1] } if (rows.some((r) => !r.length)) continue; const h = Math.min((room - gap * (n - 1)) / n, ...rows.map(fits)); if (!best || h > best.h) best = { h, rows } }
    if (best && best.h > (port ? H * .13 : H * .22)) for (row of best.rows) { sum = row.reduce((n, [, a]) => n + a, 0); lay(best.h) }
    else { for (const p of shapes) { row.push(p); sum += p[1]; const h = (full - gap * (row.length - 1)) / sum; if (h <= want) lay(h) } if (row.length) lay(Math.min(want, (full - gap * (row.length - 1)) / sum)) }
    tall = Math.max(0, y + 40 - H); const spare = H - (y + 24); if (spare > 0) for (const s of slabs) s.far.y += spare / 2; scroll.to = clamp(scroll.to, 0, tall)
  }
  const near = (i, c) => { if (i === c) return slabs[i].x; const g = Math.min(W, H) < 560 ? 12 : 30, peek = film.to ? -20 : W < H ? 8 : 34, dir = Math.sign(i - c), gapTo = Math.max(slabs[c].w / 2 + g, W / 2 - peek); let x = W / 2 + dir * gapTo; for (let k = c + dir; k !== i; k += dir) x += dir * (slabs[k].w + g); return dir > 0 ? x : x - slabs[i].w }
  const along = (i) => { const p = clamp(at.v, 0, slabs.length - 1), c = Math.floor(p), f = p - c, over = (at.v - p) * W * .5; return (f ? mix(near(i, c), near(i, c + 1), f) : near(i, c)) - over }
  const origin = () => { let q = null; try { q = S.face?.(ref) } catch {} if (q && q.every((p) => p.every(Number.isFinite))) return q; const [x, y] = from ?? [W / 2, H / 2], a = 60, b = 34; return [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]] }

  function place() {
    const o = open.v, m = wall.v; faceQuad = o < 1 || !open.still ? origin() : faceQuad
    slabs.forEach((s, i) => {
      const cur = i === now, f = s.far, lift = cur ? pullY.v : 0, shrink = cur ? 1 - Math.min(.35, Math.abs(pullY.v) / H * .7) : 1, z = cur ? zoom.v * shrink : 1
      const X = along(i) + (cur ? pullX.v : 0) + s.w * (1 - z) / 2, Y = s.y + lift + s.h * (1 - z) / 2
      const x = mix(X, f.x, m), y = mix(Y, f.y - scroll.v, m), k = mix(z, f.s, m), ww = s.w * k, hh = s.h * k
      s.on = x < W + 60 && x + ww > -60 && y < H + 60 && y + hh > -60; s.shown = clamp((Math.min(W, x + ww) - Math.max(0, x)) / ww) * clamp((Math.min(H, y + hh) - Math.max(0, y)) / hh)
      if (tale(s) && (m > 0 || at.v <= i - .96)) s.on = false // nothing tells you it is there
      const st = s.box.style; st.visibility = s.on || (o < 1 && !tale(s)) ? 'visible' : 'hidden'; st.zIndex = cur ? 3 : 1
      if (o >= 1) st.transform = m === 0 && z === 1 ? `translate(${Math.round(x)}px,${Math.round(y)}px)` : `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${k.toFixed(5)})`
      else { const r = [[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]], e = calm.matches ? 1 : o; st.transform = onto(s.w, s.h, r.map((p, j) => [mix(faceQuad[j][0], p[0], e), mix(faceQuad[j][1], p[1], e)])) }
      st.opacity = calm.matches ? o : cur ? clamp(o * 14) : tale(s) ? clamp((at.v - i + 1) * 3) : clamp(o * (m > .5 ? 4 : 1.6) - (m > .5 ? 0 : .6))
    })
    const s = slabs[now]; if (s) { const show = clamp(o * 3 - 2) * (1 - clamp(film.v * 2)) * (1 - clamp((zoom.v - 1) * 3)), q = m > .5, room = Math.max(8, (W - s.w) / 2 - 58), port = W < H
      const px = q || port ? W - 58 : Math.min(W - 58, s.x + s.w + Math.min(14, room)), py = q || port ? 10 : s.y - 4
      talk.style.transform = port ? `translate(${W - 58}px,${H - 56}px)` : `translate(${px}px,${s.y + s.h - 40}px)`; talk.style.opacity = show * (1 - m); talk.style.visibility = m > .9 ? 'hidden' : ''
      shut.style.transform = `translate(${px}px,${py}px)`; apart.style.transform = port ? `translate(10px,10px)` : `translate(${px}px,${py + 52}px)`; shut.style.opacity = show; apart.style.opacity = show * (1 - m); marks.style.opacity = show * (1 - m); marks.style.visibility = m > .9 ? 'hidden' : '' }
  }

  // ---------- only what you can see is awake
  function drop(s) { if (!s.live) return; s.live.end?.(); s.live = null; s.face.replaceChildren(); label(s) }
  const runs = (s) => /^(page|work)$/.test(s?.shot.kind)
  const label = (s) => { if (s.shot.kind === 'page') s.face.append(el('p', 'wk-name', { textContent: s.shot.alt ?? '' })) }
  function wake() {
    const m = wall.to > .5, ready = open.v > .4; let films = 0, pages = 0
    slabs.forEach((s, i) => {
      const cur = i === now && !m, page = s.shot.kind === 'page', close = m ? s.shown > .05 : Math.abs(i - now) <= 1
      let want = cur || (close && ready); if (page && !cur) want = m && s.shown > .3 && ready && pages++ < (Math.min(W, H) < 560 ? 1 : 3)
      if (tale(s)) want = cur || !!s.live
      if (want && !s.live) { s.face.replaceChildren(); s.live = feed(s); s.live.fit?.(s.w, s.h) }
      else if (!want && s.live && (page || !close) && !tale(s)) drop(s)
      const film = s.shot.kind === 'video' || s.shot.demo; s.live?.play?.(open.to === 1 && (cur || (m && film && s.shown > .4 && films++ < (Math.min(W, H) < 560 ? 4 : 9))), cur)
      if (s.cur !== cur) { s.cur = cur; s.box.classList.toggle('wk-now', cur); s.box.inert = !cur }
    })
    ;slabs.forEach(({ mark: k }, i) => { if (i === now) slabs[i].fresh = false; k.classList.toggle('on', i === now); k.classList.toggle('new', !!slabs[i].fresh) }); apart.hidden = !canOpen(); talk.hidden = !!w.world.private
  }
  const canOpen = () => !!w.open && w.world.mode !== 'demo' && slabs[now] && !/^(log|story)$/.test(slabs[now].shot.kind)

  function tick(t) {
    const dt = Math.min(.06, (t - last) / 1000 || .016); last = t; const wait = open.to === 1 && open.v === 0 && t - born < 180 && !slabs[now]?.face.querySelector('.in,.wk-file'); for (const s of springs) if (s !== open || !wait) s.step(dt) // never leave the stone empty-handed
    if (glide) { scroll.v = scroll.to = scroll.v + glide * dt; glide *= Math.exp(-dt * 3.2); if (scroll.v < 0 || scroll.v > tall) { scroll.to = clamp(scroll.v, 0, tall); glide = 0 } if (Math.abs(glide) < 8) glide = 0 }
    place(); wake(); const page = runs(slabs[now]) && wall.v < .5, busy = open.to === 1 && open.v > .97; rest(busy, page, dt)
    if (loose === null && !reply.on && performance.now() - seen > 2600 && open.to) box.classList.add('wk-idle')
    if (open.to === 0 && open.v < .012) return done(); raf = requestAnimationFrame(tick)
  }
  // Once the work is open the world behind it becomes a small soft picture, painted now and then.
  // Blurring the real one again for every frame of a video costs more than the videos do.
  let away = false
  function rest(busy, page, dt) {
    if (!soft || !S.draw) { S.hold = busy && (page || film.v > .98 || ++beat % 3 !== 0); return }
    const go = busy && open.still && performance.now() - born > 620; if (go !== away) { away = go; if (go) paint(0); box.classList.toggle('wk-away', go); world()?.classList.toggle('wk-out', go) }
    S.hold = away || (busy && page); if (away && !page && wall.to === 0 && film.to === 0 && springs.every((s) => s.still) && ++beat % 3 === 0) paint(dt * 3) }
  function paint(dt) { const gl = world(); if (!gl) return; if (dt) S.step(Math.min(.05, dt)); S.draw(); const a = Math.round(innerWidth / 4), b = Math.round(innerHeight / 4); if (far.width !== a || far.height !== b) { far.width = a; far.height = b } fg.filter = 'blur(1.75px) saturate(1.06)'; fg.drawImage(gl, 0, 0, a, b) }
  const near0 = () => { if (ref || document.hidden) return; const id = S.at?.(); if (id != null && w.project(id)) ahead(worksOf({ project: id })[0]) }
  const run = () => { if (!raf && ref) { last = performance.now(); raf = requestAnimationFrame(tick) } }
  // After you answer: a hollow stone while its maker works on it, then the piece itself, then what the maker said.
  let awaited = null, wordsOff = 0, asked = null; const ghost = el('i', 'wk-soon'), words = el('p', 'wk-word'); words.setAttribute('role', 'status'); words.hidden = true; box.append(words)
  function coming() {
    if (!awaited || !ref) return; const a = w.agent(awaited.id), last = a?.log.findLast?.((l) => (l.kind === 'say' || l.kind === 'done') && l.t >= awaited.t)
    const wants = a?.state === 'ask' && a.ask, going = a && (a.state === 'work' || wants || (!last && Date.now() - awaited.t < 20000))
    if (going) { if (ghost.parentNode !== marks) marks.prepend(ghost); marks.hidden = false } else { ghost.remove(); marks.hidden = count() < 2; awaited = null }
    box.classList.toggle('wk-wait', !!going); if (open.to === 0) return
    if (wants) return asks(a, wants); if (asked) { asked = null; words.hidden = true }
    if (!going && last) { words.className = 'wk-word'; words.replaceChildren(el('b', '', { textContent: a.name }), last.say); words.hidden = false; clearTimeout(wordsOff); wordsOff = setTimeout(() => { words.hidden = true }, 5200) } }
  // Its maker needs a yes or a choice before going on: answer it here, without leaving the work.
  function asks(a, ask) {
    if (asked === ask.id) return; asked = ask.id; clearTimeout(wordsOff); words.className = 'wk-word wk-ask wk-own'; const put = el('span', 'wk-picks'), act = (verb, more) => async () => { put.inert = true; const r = await w.act(a.id, verb, { ask: ask.id, ...more }).catch(() => null); if (!r?.ok) { put.inert = false; asked = null } else { words.hidden = true } coming() }
    const pick = (label, inner, go, cls = '') => { const b = el('button', cls, { type: 'button' }); b.setAttribute('aria-label', label); inner ? (b.innerHTML = inner) : (b.textContent = label); b.onclick = go; put.append(b) }
    if (ask.kind === 'choice') ask.options.forEach((o, option) => pick(o, '', act('answer', { option }))); else if (ask.kind === 'allow') { pick('No', CROSS, act('deny'), 'round'); pick('Yes', TICK, act('allow'), 'round yes') }
    words.replaceChildren(el('b', '', { textContent: a.name }), ask.q, ...(ask.detail && ask.detail !== ask.q ? [el('code', '', { textContent: ask.detail })] : []), put); words.hidden = false }
  const reply = mountReply({ w, host: box, sent: (who, t) => { if (who) { S.heard?.(who.id); awaited = { id: who.id, t }; asked = null; coming() } }, now: () => { const s = !wall.to && open.to && slabs[now]; return s ? { shot: s.shot, ref, face: s.face, live: s.live } : null }, lift: (up) => { if (zoom.to > 1 || !slabs[now]) return; const s = slabs[now]; pullY.to = up ? -Math.max(0, s.y + s.h - (H - up - 78)) : 0; run() } })
  function done() { cancelAnimationFrame(raf); raf = 0; for (const s of slabs) { drop(s); s.box.remove() } slabs = []; ref = null; words.hidden = true; asked = null; box.hidden = true; S.hold = false; away = false; box.classList.remove('wk-away'); world()?.classList.remove('wk-out'); open.set(0); before?.focus?.(); before = null }

  // ---------- coming and going
  const world = () => S.renderer?.domElement ?? document.getElementById('gl')
  function show(what, id, point) {
    reply.close()
    if (ref) { for (const s of slabs) { drop(s); s.box.remove() } slabs = [] } else before = document.activeElement
    ref = { ...what }; aside = []; viaStory = false; from = point ?? null; viaWall = false; for (const [s, v] of [[wall, 0], [pullX, 0], [pullY, 0], [zoom, 1], [scroll, 0], [film, 0], [at, 0]]) s.set(v); now = 0
    box.hidden = false; box.classList.remove('wk-idle', 'wk-film', 'wk-warm'); seen = performance.now(); gather(id); at.set(now); open.set(0); open.to = 1; born = performance.now(); place(); wake(); world()?.classList.add('wk-behind'); box.focus({ preventScroll: true }); run()
    try { S.seen?.(ref) } catch {}
    coming()
    try { if (!history.state?.wk) history.pushState({ wk: 1 }, '') } catch {}
  }
  function hide(quietly) { if (!ref || open.to === 0) return; reply.close(); words.hidden = true; asked = null; open.to = 0; open.speed = 13; if (away) { away = false; box.classList.remove('wk-away'); world()?.classList.remove('wk-out') } cinema(false); pullX.to = 0; world()?.classList.remove('wk-behind'); S.hold = false; box.classList.add('wk-gone'); if (quietly !== true) try { if (history.state?.wk) history.back() } catch {} setTimeout(() => { box.classList.remove('wk-gone'); open.speed = 11 }, 600); run() }
  const back = () => { if (reply.on) return reply.close(); if (film.to) return cinema(false); if (zoom.to > 1) return flat(); if (viaStory && !tale(slabs[now])) { viaStory = false; return go(slabs.length - 1) } if (viaWall && !wall.to) return all(); hide() }
  const go = (i) => { reply.close(); flat(); now = i; at.to = i; stir() }
  // A piece from the agent's story opens like any other, and going back returns to the story.
  function fromStory(shot) { shot = { ...shot, id: shot.id ?? shot.src }; viaStory = true; let i = slabs.findIndex((s) => s.shot.id === shot.id || (shot.src && s.shot.src === shot.src)); if (i < 0) { aside = [shot]; gather(); i = slabs.findIndex((s) => s.shot.id === shot.id) } if (i >= 0) go(i) }
  const all = () => { if (count() < 2) return ghost.parentNode ? undefined : hide(); reply.close(); if (tale(slabs[now])) at.set(now = count() - 1); cinema(false); flat(); viaWall = true; pullY.to = 0; wall.to = 1; const f = slabs[now].far; scroll.set(clamp(f.y + slabs[now].h * f.s / 2 - H / 2, 0, tall)); stir() }
  const pick = (i) => { now = i; at.set(i); wall.to = 0; stir() }
  const flat = () => { zoom.to = 1; pullX.to = 0; pullY.to = 0 }
  function cinema(on) { if (!!film.to === on) return; film.to = on ? 1 : 0; box.classList.toggle('wk-film', on); measure(); const f = document.fullscreenElement; if (on) box.requestFullscreen?.().catch(() => {}); else if (f === box) document.exitFullscreen().catch(() => {}) }
  function turn(by) { if (wall.to) return; reply.close(); const n = clamp(now + by, 0, slabs.length - 1); flat(); if (n === now) { at.d += by * 2.2; return stir() } now = n; at.to = n; stir() }
  function stir() { seen = performance.now(); box.classList.remove('wk-idle'); run() }
  function zoomAt(z, x, y) { const s = slabs[now], k = clamp(z, 1, 8), r = k / zoom.to, cx = W / 2 + pullX.to, cy = s.y + s.h / 2 + pullY.to; pullX.to += (x - cx) * (1 - r); pullY.to += (y - cy) * (1 - r); zoom.to = k; edge() }
  function edge() { const s = slabs[now], a = Math.max(0, (s.w * zoom.to - W) / 2 + 24), b = Math.max(0, (s.h * zoom.to - H) / 2 + 24); if (zoom.to <= 1) { pullX.to = pullY.to = 0 } else { pullX.to = clamp(pullX.to, -a, a); pullY.to = clamp(pullY.to, -b, b) } }
  const canZoom = () => slabs[now] && isPicture(slabs[now].shot) && !wall.to

  // ---------- hands
  const P = new Map(); let hold = null, glide = 0, tapT = 0, tapAt = null
  const hit = (e) => { const t = e.target; if (t.closest?.('.wk-peb')) return { what: 'key' }; if (t.closest?.('.wk-say')) return { what: 'own' }; if (t.closest?.('.wk-marks')) return { what: 'marks' }; if (t.closest?.('.wk-own')) return { what: 'own' }; const b = t.closest?.('.wk-slab'); if (b) return { what: 'slab', i: slabs.findIndex((s) => s.box === b) }
    const i = slabs.findIndex((s, k) => k !== now && s.on && inside(s, e)); return i >= 0 ? { what: 'slab', i } : { what: 'world' } }
  const inside = (s, e) => { const r = s.box.getBoundingClientRect(); return e.clientX > r.left - 10 && e.clientX < r.right + 10 && e.clientY > r.top - 10 && e.clientY < r.bottom + 10 }
  box.addEventListener('pointerdown', (e) => { stir(); const h = hit(e); if (h.what === 'key' || h.what === 'own' || e.button > 0) return; glide = 0
    P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { hold = { ...h, reads: !!e.target.closest?.('.wk-read'), x: e.clientX, y: e.clientY, axis: null, vx: 0, vy: 0, t: e.timeStamp, a0: at.v, s0: scroll.v, px: pullX.to, py: pullY.to }; loose = hold; if (e.pointerType === 'mouse' && !e.target.closest('.wk-read')) e.preventDefault(); if (h.what !== 'slab') { window.focus(); box.focus({ preventScroll: true }) } } else if (P.size === 2) { const [a, b] = [...P.values()]; hold = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: zoom.to } } })
  addEventListener('pointermove', (e) => { if (!ref) return; if (e.pointerType === 'mouse') stir(); const p = P.get(e.pointerId); if (!p || !hold) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], dt = Math.max(1, e.timeStamp - hold.t) / 1000; p[0] = e.clientX; p[1] = e.clientY
    if (hold.pinch) { const [a, b] = [...P.values()]; if (!b) return; const r = Math.hypot(a[0] - b[0], a[1] - b[1]) / hold.pinch; if (canZoom() && (r > 1 || hold.z0 > 1)) zoomAt(hold.z0 * r, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); else if (r < .78 && !hold.did) { hold.did = 1; wall.to ? hide() : all() } else if (r > 1.25 && !hold.did && slabs[now]?.shot.kind === 'video' && !wall.to) { hold.did = 1; cinema(true) } return }
    hold.t = e.timeStamp; const q = Math.min(1, dt * 24); hold.vx = mix(hold.vx, dx / dt, q); hold.vy = mix(hold.vy, dy / dt, q); const X = e.clientX - hold.x, Y = e.clientY - hold.y
    if (!hold.axis && Math.hypot(X, Y) > 8) hold.axis = Math.abs(X) > Math.abs(Y) ? 'x' : 'y'; if (!hold.axis) return
    if (wall.to) { const v = hold.s0 - Y; scroll.set(v < 0 ? v * .35 : v > tall ? tall + (v - tall) * .35 : v) }
    else if (zoom.to > 1) { pullX.set(hold.px + X); pullY.set(hold.py + Y) }
    else if (hold.axis === 'x') at.set(hold.a0 - X / (W * .9))
    else if (!hold.reads) pullY.set(Y) })
  box.addEventListener('mousedown', (e) => { if (reply.on && !e.target.closest?.('.wk-say')) e.preventDefault() }) // keep the phone's keyboard up while pointing
  const lift = (e) => { if (!P.delete(e.pointerId) || !hold) return; if (hold.pinch) { if (!P.size) { hold = loose = null; edge() } return } const h = hold; hold = loose = null; if (!ref) return
    if (!h.axis && e.type === 'pointerup') return tap(h, e)
    if (e.type !== 'pointerup') { flat(); at.to = now; scroll.to = clamp(scroll.v, 0, tall); return }
    if (wall.to) { if (scroll.v < -70 && h.vy > 0) return hide(); glide = scroll.v < 0 || scroll.v > tall ? 0 : -h.vy; scroll.to = clamp(scroll.v, 0, tall); return }
    if (zoom.to > 1) return edge()
    if (h.axis === 'x') { const p = at.v - h.vx / W * .22; const n = clamp(Math.round(p), now - 1, now + 1); const v = -h.vx / W; at.to = now; turn(n - now); at.d = v; return }
    if (h.reads) return
    if (Math.abs(pullY.v) > H * .13 || Math.abs(h.vy) > 700) { viaWall ? (all()) : hide() } else pullY.to = 0 }
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift)
  function tap(h, e) {
    if (h.what === 'marks') return all(); if (h.what === 'world') return wall.to ? hide() : back(); if (wall.to) return pick(h.i); if (h.i !== now) return turn(Math.sign(h.i - now)); if (reply.on) return void reply.point(e.clientX, e.clientY)
    const twice = performance.now() - tapT < 320 && tapAt && Math.hypot(tapAt[0] - e.clientX, tapAt[1] - e.clientY) < 30; tapT = twice ? 0 : performance.now(); tapAt = [e.clientX, e.clientY]; const s = slabs[now], k = s.shot.kind
    if (k === 'image') { if (twice || e.pointerType === 'mouse') zoom.to > 1 ? flat() : zoomAt(2.4, e.clientX, e.clientY) } else if (k === 'file') openApart()
    else if (twice && k === 'video') { s.live?.tap?.(); cinema(!film.to) } else s.live?.tap?.() }
  async function openApart() { if (!canOpen()) return; const r = await w.open(slabs[now].shot.id).catch(() => null); apart.classList.toggle('no', !r?.ok); if (!r?.ok) setTimeout(() => apart.classList.remove('no'), 500) }
  talk.onclick = () => (reply.on ? reply.close() : reply.open()); shut.onclick = () => (wall.to ? hide() : back()); marks.onclick = (e) => { if (!e.detail) all() }; apart.onclick = openApart
  let turnBy = 0, outBy = 0, spent = false, wheelT = 0
  box.addEventListener('wheel', (e) => { stir(); const unit = e.deltaMode === 1 ? 18 : 1, dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit, dy = e.shiftKey ? 0 : e.deltaY * unit, side = Math.abs(dx) > Math.abs(dy); if (e.timeStamp - wheelT > 160) { turnBy = outBy = 0; spent = false } wheelT = e.timeStamp
    if (!e.ctrlKey) { const r = e.target.closest?.('.wk-read'); if (r) { if (!side) return; const c = r.scrollLeft + Math.sign(dx); if (c > 0 && c < r.scrollWidth - r.clientWidth) return } } e.preventDefault()
    if (wall.to && !e.ctrlKey) { glide = 0; scroll.to = clamp(scroll.to + dy, 0, tall); return }
    if (side && !e.ctrlKey) { if (zoom.to > 1) { pullX.to -= dx; return edge() } if (spent) return; turnBy += dx; if (Math.abs(turnBy) > 70) { spent = true; turn(Math.sign(turnBy)) } return }
    if (canZoom() && (dy < 0 || zoom.to > 1)) { spent = true; return zoomAt(zoom.to * Math.exp(-clamp(dy, -90, 90) * (e.ctrlKey ? .012 : .004)), e.clientX, e.clientY) }
    if (spent) return; outBy += dy * (e.ctrlKey ? 6 : 1); if (outBy > 170) { spent = true; film.to ? cinema(false) : wall.to ? hide() : all() } else if (outBy < -170 && slabs[now]?.shot.kind === 'video') { spent = true; cinema(true) } }, { passive: false })
  // A piece that runs here hears a key first, and what it has no use for comes back to turn the page or close it.
  const own = (e) => e.composedPath().some((n) => n.classList?.contains('wk-piece'))
  addEventListener('keydown', (e) => { if (!ref || !open.to || !own(e) || e.key === 'Escape') return keys(e); stir() }, true)
  box.addEventListener('keydown', (e) => { if (!own(e)) return; const n = e.composedPath()[0]; if (e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || (n.tagName === 'BUTTON' && /^(Enter| )$/.test(e.key))) return e.stopPropagation(); keys(e) })
  const keys = (e) => { if (!ref || open.to === 0 || e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.closest?.('.wk-say')) return e.key === 'Tab' ? undefined : void stir(); const s = slabs[now], k = e.key; let did = true; if (/^(Enter| )$/.test(k) && e.target.closest?.('.wk-peb,.wk-marks')) return e.stopImmediatePropagation()
    if (k === 'Escape') wall.to ? hide() : back(); else if (k === 'ArrowRight' || k === 'ArrowLeft') { const d = k === 'ArrowRight' ? 1 : -1; if (e.shiftKey) s.live?.seek?.(d * 5); else if (wall.to) { now = clamp(now + d, 0, count() - 1); at.set(now); pick(now) } else turn(d) }
    else if (k === ' ' || k === 'k') wall.to ? pick(now) : s.live?.tap?.(); else if (k === 'Enter') wall.to ? pick(now) : reply.open(); else if (k === 'f') cinema(!film.to); else if (k === 'm') s.live?.mute?.(); else if (k === 'g') wall.to ? pick(now) : all(); else if (k === 'o') openApart()
    else if ((k === 'ArrowDown' || k === 'ArrowUp' || k === 'PageDown' || k === 'PageUp') && !wall.to) s.live?.scroll?.(/Down/.test(k) ? 1 : -1, /Page/.test(k)); else did = false
    if (did) e.preventDefault(); if (k !== 'Tab') e.stopImmediatePropagation(); stir() }
  addEventListener('resize', () => { if (ref) { measure(); run() } })
  addEventListener('popstate', () => { if (ref && open.to) hide(true) })
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && film.to && ref) cinema(false) })
  // A page that knows it lives here may ask to be closed. It can ask for nothing else.
  addEventListener('message', (e) => { if (e.data === 'wilds:back' && ref && e.source && e.source === slabs[now]?.live?.frame?.contentWindow) back() })
  const stop = w.on?.('change', ({ agents, projects }) => { if (!ref || !open.to) return; if (awaited && agents.has(awaited.id)) coming(); if (ref.agent ? agents.has(ref.agent) && w.agent(ref.agent) : w.project(ref.project) && (projects.has(ref.project) || people(ref.project).some((a) => agents.has(a.id)))) { const a = worksOf(ref), still = a.length === slabs.length && a.every((s, i) => s.id === slabs[i].shot.id && same(slabs[i].seen, s)); if (!still) { gather(); run() } } })
  if (S) S.onWork ??= ({ shot, ...what }) => show(what, shot)
  // First use is slow in every browser: shaders for the shadow and the blur, the stone, the font. Do it while nobody waits.
  const warm = setTimeout(() => (globalThis.requestIdleCallback ?? setTimeout)(() => { if (ref) return; const s = build({ kind: 'text', id: 'warm', text: '# a\n\nb', alt: '' }); s.face.style.cssText = s.box.style.cssText = 'width:300px;height:200px'; fill(s.face, s.shot, {}); box.insertBefore(s.box, marks); box.classList.add('wk-warm'); box.hidden = false; setTimeout(() => { s.box.remove(); box.classList.remove('wk-warm'); if (!ref) box.hidden = true }, 260) }), 1600), watch = setInterval(near0, 400)
  return { show, hide, all, get on() { return !!ref }, step() {}, end() { clearTimeout(warm); clearInterval(watch); stop?.(); if (ref) done(); reply.end(); box.remove() } }
}
