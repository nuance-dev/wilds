// One way in for each kind of work. Everything here was written by agents, so words only ever
// become text, and pages run in a frame that can't reach Wilds.
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more)
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`

// How big it wants to be: a shape to fit, or a reading page that fills the height.
export const isPicture = ({ kind, demo, src }) => kind === 'image' || !!demo && !src && kind !== 'work' && kind !== 'video'
// pages laid out once, shown whole
const WHOLE = new Set(['sorrel', 'lintel', 'tansy'])
export function sizeOf({ kind, w, h, text, demo, src, work }) {
  if (WHOLE.has(work)) return { w: 1920, h: 1200, grow: 2 }
  if (isPicture({ kind, demo, src })) return { w: w || 1600, h: h || 1000, grow: 2 }
  if (kind === 'video' || !kind) return { w: w || 1600, h: h || 900 }
  if (kind === 'page' || kind === 'work') return { fill: true }
  if (kind === 'sound') return { w: 1000, h: 380, grow: 1 }
  if (kind === 'file') return { w: 620, h: 420, grow: 1 }
  if (kind === 'story') return { fill: true, max: 680, tall: 1200 }
  if (kind === 'log') return { fill: true, max: 620, tall: 520 }
  const lines = text ? text.split('\n').length : 99
  return { fill: true, max: kind === 'text' ? 780 : 1160, tall: kind === 'text' ? 1200 : Math.max(280, lines * (kind === 'table' ? 38 : 23) + 90) }
}

// The same file, changed, has the same address. The date makes the browser fetch the new one.
const dated = ({ src, t }) => { if (!src || !t || !/^\/(media|page)\//.test(src)) return src; return src + (src.includes('?') ? '&' : '?') + 'v=' + Math.round(t) }

// fill() puts the work on the slab and returns its handles: play(on, sound), tap, seek, mute, scroll, fit, end,
// and for answering it: still (the picture), time, rest.
export function fill(face, shot, { size, project }) {
  shot = { ...shot, src: dated(shot) }
  const make = shot.kind === 'work' ? work : shot.demo && !shot.src ? drawn : KINDS[shot.kind] ?? file
  return make(face, shot, { size, project }) ?? {}
}

// The piece you are most likely to open next is fetched before you ask for it.
let soon = null
export function ahead(shot) {
  shot &&= { ...shot, src: dated(shot) }
  if (!shot?.src || soon?.src === shot.src || !/^(image|video)$/.test(shot.kind)) return; soon?.end(); const v = el(shot.kind === 'video' ? 'video' : 'img')
  if (shot.kind === 'video') { v.muted = true; v.playsInline = true; v.preload = 'auto' }
  v.src = shot.src; soon = { src: shot.src, node: v, end() { if (v.pause) { v.removeAttribute('src'); v.load() } } }; v.decode?.().catch(() => {}) }
const early = (shot, kind) => { if (soon?.src !== shot.src || shot.kind !== kind) return null; const n = soon.node; soon = null; return n.error ? null : n }

const come = (node) => requestAnimationFrame(() => node.classList.add('in'))
const media = 'wk-media'

function image(face, shot, { size }) {
  const had = early(shot, 'image'), im = Object.assign(had ?? el('img'), { className: media, alt: shot.alt ?? '', draggable: false, decoding: 'async' })
  im.onload = () => { size(im.naturalWidth, im.naturalHeight); come(im) }; im.onerror = () => { im.remove(); file(face, shot) }
  if (!had) im.src = shot.src; face.append(im); if (had?.complete) im.naturalWidth ? im.onload() : im.onerror(); return { still: () => im }
}

function video(face, shot, { size }) {
  const had = early(shot, 'video'), v = Object.assign(had ?? el('video'), { className: media, loop: true, playsInline: true, preload: 'auto' }); if (shot.poster) v.poster = shot.poster
  const sign = el('div', 'wk-sign', { innerHTML: svg('M8 5.5v13l11-6.5z') }), line = groove(() => v.duration, () => v.currentTime, (t) => { v.currentTime = t })
  let stopped = false, on = false, raf = 0, lone = true
  const look = () => { if (lone) line.draw(); if (on) raf = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(look) : requestAnimationFrame(look) }
  // before the first click a browser refuses sound: then it plays without (v._no), and the first tap brings the sound
  const go = () => { v.play().catch((e) => { if (e.name !== 'NotAllowedError' || !on) return; v._no = v.muted = true; v.play().catch(() => { v._no = false; still(true) }) }) }
  const still = (yes) => { stopped = yes; face.classList.toggle('wk-still', yes) }
  v.onloadedmetadata = () => size(v.videoWidth, v.videoHeight); v.onloadeddata = () => { come(v); line.draw() }; v.onseeked = line.draw
  v.onerror = () => { v.remove(); line.box.remove(); sign.remove(); file(face, shot) }
  if (!had) v.src = shot.src; face.append(v, sign, line.box); if (v.readyState > 0) v.onloadedmetadata(); if (v.readyState > 1) v.onloadeddata()
  return {
    still: () => v, time: () => v.currentTime, rest(yes) { if (yes && !stopped) { v._rest = true; still(true); v.pause() } else if (!yes && v._rest) { v._rest = false; still(false); if (on) go() } },
    play(yes, sound) { lone = sound; if (yes && !on) v._no = false; const hush = v._off || v._no || !sound; if (v.muted !== hush) v.muted = hush; if (yes === on) return; on = yes; if (on && !stopped) { go(); look() } else v.pause() },
    tap() { if (v._no && !stopped) { v._no = v.muted = false; return } still(!stopped); if (stopped) v.pause(); else { if (lone) v.muted = !!v._off; go() } }, seek(by) { v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + by)); line.draw() }, mute() { v._off = v._no ? v._no = false : !v._off },
    end() { on = false; cancelAnimationFrame(raf); v.pause(); v.removeAttribute('src'); v.load() },
  }
}

// A line cut in the stone, with a pebble on it: where you are, and where you want to be.
function groove(length, now, go) {
  const box = el('div', 'wk-groove wk-own'), bar = el('i'), peb = el('b'); box.append(bar, peb)
  const draw = () => box.style.setProperty('--at', length() ? now() / length() : 0)
  const to = (e) => { const r = box.getBoundingClientRect(), pad = 18, t = Math.max(0, Math.min(1, (e.clientX - r.left - pad) / (r.width - 2 * pad))); if (length()) { go(t * length()); box.style.setProperty('--at', t) } }
  box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); box.classList.add('held'); to(e) }); box.addEventListener('pointermove', (e) => { if (box.classList.contains('held')) to(e) })
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => box.classList.remove('held'))
  return { box, draw }
}

function sound(face, shot) {
  const a = el('audio', '', { preload: 'metadata', loop: false }), cv = el('canvas', media + ' in wk-own'), name = el('p', 'wk-name', { textContent: shot.alt ?? '' }), g = cv.getContext('2d'); a.src = shot.src; face.append(cv, name, a)
  let peaks = Array.from({ length: 96 }, () => .06), on = false, stopped = false, raf = 0, grown = 0
  fetch(shot.src).then((r) => (+r.headers.get('content-length') > 6e7 ? null : r.arrayBuffer())).then((b) => b && new OfflineAudioContext(1, 1, 22050).decodeAudioData(b)).then((d) => { if (!d) return; const c = d.getChannelData(0), n = peaks.length, k = Math.floor(c.length / n); const p = peaks.map((_, i) => { let s = 0; for (let j = i * k; j < (i + 1) * k; j += 16) s += c[j] * c[j]; return Math.sqrt(s / (k / 16)) }), top = Math.max(...p) || 1; peaks = p.map((x) => Math.max(.04, x / top)); grown = 0; draw() }).catch(() => {})
  const draw = () => { const W = cv.width, H = cv.height, n = peaks.length, t = a.duration ? a.currentTime / a.duration : 0, pad = W * .06, s = (W - 2 * pad) / n; grown = Math.min(1, grown + .05); g.clearRect(0, 0, W, H); peaks.forEach((p, i) => { const h = p * H * .62 * grown + 4; g.fillStyle = i / n < t ? '#b4431f' : 'rgba(52,42,30,.34)'; g.beginPath(); g.roundRect(pad + i * s + s * .2, H * .46 - h / 2, s * .6, h, s * .3); g.fill() }) }
  const look = () => { draw(); raf = on || grown < 1 ? requestAnimationFrame(look) : 0 }
  let down = null; cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); down = [e.offsetX, false] }; cv.onpointermove = (e) => { if (down && (down[1] ||= Math.abs(e.offsetX - down[0]) > 5) && a.duration) { a.currentTime = Math.max(0, Math.min(1, (e.offsetX / cv.clientWidth - .06) / .88)) * a.duration; draw() } }
  const tap = () => { stopped = !stopped; stopped ? a.pause() : a.play().catch(() => {}) }; a.onended = () => { stopped = true }
  cv.onpointerup = () => { if (down && !down[1]) tap(); down = null }
  return { time: () => a.currentTime, play(yes, loud) { a.muted = !loud; if (yes === on) return; on = yes; if (on) { if (!stopped) a.play().catch(() => { stopped = true }); look() } else a.pause() }, tap, seek(by) { a.currentTime += by }, mute() { a.muted = !a.muted }, fit(w, h) { const d = Math.min(2, devicePixelRatio); cv.width = w * d; cv.height = h * d; draw() }, end() { on = false; cancelAnimationFrame(raf); a.pause(); a.removeAttribute('src') } }
}

// Pages and games run for real, walled off. Only something served from another address
// (an agent's own running server) keeps its origin, because it can't be ours.
export function boxed(src, here = location.href) {
  const url = new URL(src, here), mine = new URL(here), same = (h) => /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0)$/.test(h)
  if (!/^https?:$/.test(url.protocol)) return null
  const ours = url.origin === mine.origin || (same(url.hostname) && same(mine.hostname) && url.port === mine.port)
  return 'allow-scripts allow-pointer-lock allow-forms' + (ours ? '' : ' allow-same-origin')
}
function page(face, shot) {
  const rules = shot.src ? boxed(shot.src) : null; if (!rules) return file(face, shot)
  const wait = el('p', 'wk-name wk-late', { textContent: shot.alt ?? '' }), f = el('iframe', media, { title: shot.alt ?? '' }); f.setAttribute('sandbox', rules); f.allow = 'autoplay; fullscreen; gamepad'; f.referrerPolicy = 'no-referrer'
  f.onload = () => { come(f); setTimeout(() => wait.remove(), 400) }; f.src = shot.src; face.append(wait, f); return { frame: f, end() { f.remove() } }
}

// ---------- reading
function sheet(face, shot, draw) {
  const box = el('div', 'wk-read'); face.append(box); const put = (t) => { box.replaceChildren(); draw(box, t ?? ''); come(box); wide() }
  // Only what is wider than the slab takes a sideways thumb; everywhere else that turns to the next work.
  const wide = () => requestAnimationFrame(() => { for (const n of [box, ...box.querySelectorAll('pre,.wk-wide')]) n.classList.toggle('over', n.scrollWidth > n.clientWidth + 2) })
  // `text` may be only the beginning; when there is a src, the whole of it follows.
  if (shot.text != null) put(shot.text); if (shot.src) fetch(shot.src).then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => put(t.slice(0, 6e5))).catch(() => { if (shot.text == null) { box.remove(); file(face, shot) } }); else if (shot.text == null) { box.remove(); file(face, shot) }
  return { fit: wide, scroll(d, far) { box.scrollBy({ top: d * (far ? box.clientHeight * .9 : 90), behavior: 'smooth' }) } }
}
const text = (face, shot) => sheet(face, shot, (box, t) => { box.classList.add('wk-prose'); prose(box, t) })
const table = (face, shot) => sheet(face, shot, (box, t) => box.append(grid(rows(t))))
const code = (face, shot) => sheet(face, shot, (box, t) => { const pre = el('pre'); t.replace(/\n$/, '').split('\n').slice(0, 4000).forEach((l) => { const d = el('div'); paint(d, l); pre.append(d) }); box.append(pre) })
const diff = (face, shot) => sheet(face, shot, (box, t) => { const pre = el('pre', 'wk-diff'); t.replace(/\n$/, '').split('\n').slice(0, 4000).forEach((l) => { if (/^(diff |index |--- |new file|similarity)/.test(l)) return; if (/^\+\+\+ /.test(l)) return pre.append(el('h3', '', { textContent: l.slice(4).replace(/^b\//, '') })); const d = el('div', l[0] === '+' ? 'add' : l[0] === '-' ? 'cut' : /^@@/.test(l) ? 'gap' : ''); if (d.className !== 'gap') paint(d, l.slice(1) || ' '); pre.append(d) }); box.append(pre) })

const WORDS = /^(?:const|let|var|function|return|if|else|for|while|import|export|from|class|new|async|await|def|fn|pub|use|match|struct|enum|impl|type|interface|self|this|true|false|null|None|True|False|in|of|try|catch|except|with|as|func|go|defer|package|static|void|int|float|public|private|end|do|then|switch|case|break|continue|yield|not|and|or)$/
function paint(node, line) {
  for (const m of line.matchAll(/(\/\/.*|#(?![0-9a-f]{3,8}\b)\s.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d._]*\b)|([A-Za-z_]\w*)|([^A-Za-z_\d"'`/#]+|.)/g)) {
    const c = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : m[4] && WORDS.test(m[4]) ? 'k' : ''; node.append(c ? el('span', c, { textContent: m[0] }) : m[0]) }
  if (!line) node.append('\u200b')
}

export function rows(t) {
  const cut = t.includes('\t') && !/^[^\n]*,/.test(t) ? '\t' : /^[^\n,]*;/.test(t) ? ';' : ',', out = [[]]; let v = '', q = false
  if (/^\s*\|.*\|/.test(t)) return t.trim().split('\n').filter((l) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()))
  for (let i = 0; i < t.length && out.length < 3000; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++ } else q = false } else v += c } else if (c === '"') q = true; else if (c === cut) { out.at(-1).push(v); v = '' } else if (c === '\n') { out.at(-1).push(v.replace(/\r$/, '')); v = ''; out.push([]) } else v += c }
  out.at(-1).push(v); return out.filter((r) => r.some((x) => x !== ''))
}
const NUM = /^[\s(+\-−–]*[$€£¥]?\s*[\d.,\s]*\d[\d.,]*\s*(%|[a-zµ°/]{1,4})?\)?$/i
function grid(list) {
  const [head = [], ...body] = list, n = Math.max(0, ...list.map((r) => r.length)), t = el('table'), right = Array.from({ length: n }, (_, i) => { const c = body.map((r) => r[i]).filter(Boolean); return c.length > 0 && c.filter((x) => NUM.test(x)).length > c.length * .7 })
  const row = (r, tag) => { const tr = el('tr'); for (let i = 0; i < n; i++) tr.append(el(tag, right[i] ? 'r' : '', { textContent: r[i] ?? '' })); return tr }
  const a = el('thead'), b = el('tbody'); a.append(row(head, 'th')); b.append(...body.map((r) => row(r, 'td'))); t.append(a, b); return t
}

// Enough Markdown to read a report. It only ever makes text nodes and a few plain elements.
function words(node, s) {
  let i = 0; for (const m of s.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|__(.+?)__|(?<![\w*])\*([^*\s][^*]*)\*|!?\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) { node.append(s.slice(i, m.index)); i = m.index + m[0].length
    if (m[1]) node.append(el('code', '', { textContent: m[1] })); else if (m[2] ?? m[3]) { const b = el('strong'); words(b, m[2] ?? m[3]); node.append(b) } else if (m[4]) node.append(el('em', '', { textContent: m[4] })); else if (/^https:\/\//.test(m[6])) node.append(el('a', 'wk-own', { textContent: m[5], href: m[6], target: '_blank', rel: 'noopener noreferrer' })); else node.append(m[5]) }
  node.append(s.slice(i))
}
function prose(box, t) {
  const L = t.replace(/\r/g, '').replace(/^---\n[\s\S]*?\n---\n/, '').split('\n'); let i = 0
  while (i < L.length) { const l = L[i]; let m
    if (!l.trim()) { i++; continue }
    if ((m = /^\s*(```|~~~)/.exec(l))) { const pre = el('pre'); i++; while (i < L.length && !L[i].trim().startsWith(m[1])) { const d = el('div'); paint(d, L[i++]); pre.append(d) } i++; box.append(pre); continue }
    if ((m = /^(#{1,6})\s+(.*)/.exec(l))) { const h = el('h' + Math.min(3, m[1].length)); words(h, m[2].replace(/\s#+$/, '')); box.append(h); i++; continue }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { box.append(el('hr')); i++; continue }
    if (/^\s*\|.*\|/.test(l)) { const r = []; while (i < L.length && /^\s*\|/.test(L[i])) r.push(L[i++]); const d = el('div', 'wk-wide'); d.append(grid(rows(r.join('\n')))); box.append(d); continue }
    if ((m = /^(\s*)([-*+]|\d+[.)])\s+/.exec(l))) { const list = el(/\d/.test(m[2]) ? 'ol' : 'ul'); if (/\d/.test(m[2])) list.start = parseInt(m[2]); while (i < L.length && (m = /^(\s*)([-*+]|\d+[.)])\s+(.*)/.exec(L[i]))) { const li = el('li'); li.style.marginLeft = Math.min(4, m[1].length / 2) + 'em'; let s = m[3]; i++; while (i < L.length && /^\s{2,}\S/.test(L[i]) && !/^\s*([-*+]|\d+[.)])\s/.test(L[i])) s += ' ' + L[i++].trim(); const k = /^\[([ xX])\]\s+/.exec(s); if (k) { li.className = k[1] === ' ' ? 'todo' : 'done'; s = s.slice(k[0].length) } words(li, s); list.append(li) } box.append(list); continue }
    if (/^\s*>/.test(l)) { const q = el('blockquote'), s = []; while (i < L.length && /^\s*>/.test(L[i])) s.push(L[i++].replace(/^\s*>\s?/, '')); prose(q, s.join('\n')); box.append(q); continue }
    const p = el('p'), s = [l]; i++; while (i < L.length && L[i].trim() && !/^\s*(#{1,6}\s|```|~~~|>|\||[-*+]\s|\d+[.)]\s)/.test(L[i])) s.push(L[i++]); s.forEach((x, k) => { if (k) p.append(/ {2}$/.test(s[k - 1]) ? el('br') : ' '); words(p, x.trim()) }); box.append(p) }
}

// A glimpse of a piece, small enough to stand in a line of text.
export function glimpse(shot) {
  const src = dated(shot), name = () => el('span', '', { textContent: (shot.alt || shot.kind).split('/').at(-1) })
  if (!src || !/^(image|video)$/.test(shot.kind)) return name()
  const n = shot.kind === 'image' ? el('img', '', { alt: '', draggable: false, decoding: 'async', src }) : el('video', '', { muted: true, playsInline: true, preload: 'metadata', src: src + '#t=0.1' }); n.onerror = () => n.replaceWith(name()); return n
}

// ---------- quiet slabs
function file(face, shot) {
  const name = (shot.alt || shot.src || '').split('/').at(-1), ext = /\.([a-z0-9]{1,5})$/i.exec(name)?.[1]; const box = el('div', 'wk-file'); if (ext) box.append(el('b', '', { textContent: ext.toLowerCase() })); box.append(el('p', '', { textContent: ext ? name.slice(0, -ext.length - 1) : name })); face.append(box); return {}
}
function log(face, shot) {
  const box = el('div', 'wk-read wk-log'); box.append(el('h1', '', { textContent: shot.alt })); for (const l of shot.log) { const p = el('p', l.kind === 'you' ? 'you' : l.kind === 'fail' ? 'fail' : ''); if (l.who) p.append(el('b', '', { textContent: l.who })); p.append(l.say); box.append(p) } face.append(box); come(box); requestAnimationFrame(() => { box.scrollTop = 1e6 }); return { scroll(d) { box.scrollBy({ top: d * 90 }) } }
}
// Demo pieces that are painted by code rather than kept in a file.
function drawn(face, shot, { project }) {
  const cv = el('canvas', media), g = cv.getContext('2d'); face.append(cv); let on = true, raf = 0, t0 = performance.now(), paintIt = null
  import('../demo/draw.js').then((m) => { paintIt = m.painter(shot, project); come(cv); look() }).catch(() => { cv.remove(); file(face, shot) })
  const look = () => { if (!paintIt) return; paintIt(g, cv.width, cv.height, (performance.now() - t0) / 1000); raf = on ? requestAnimationFrame(look) : 0 }
  return { play(yes) { if (yes && !on) { on = true; look() } on = yes }, fit(w, h) { const d = Math.min(2, devicePixelRatio), s = Math.min(1, 1920 / (w * d)); cv.width = Math.round(w * d * s); cv.height = Math.round(h * d * s); if (!raf) look() }, end() { on = false; cancelAnimationFrame(raf) } }
}
// A finished piece that came with Wilds: its picture at once, and the thing itself as soon as the slab has settled.
function work(face, shot) {
  const cv = el('canvas', media), g = cv.getContext('2d'); face.append(cv); let it = null, box = null, piece = null, on = false, own = false, raf = 0, soon = 0, t0 = performance.now(), over = false
  import('../demo/works/index.js').then((m) => { it = m.works[shot.work]; return it.ready() }).then(() => { if (over) return; look(); come(cv); if (own) mount() }).catch(() => { if (over) return; cv.remove(); file(face, shot) })
  const look = () => { cancelAnimationFrame(raf); raf = 0; if (!it || over || !cv.width) return; it.still(g, cv.width, cv.height, (performance.now() - t0) / 1000); if (on && !box?.classList.contains('in')) raf = requestAnimationFrame(look) }
  const mount = () => { clearTimeout(soon); soon = setTimeout(() => { if (!own || piece || !it || over) return; box = el('div', 'wk-piece wk-own'); face.append(box); const mine = box; piece = it.open(box, { seed: .4 }); keys(box); (piece.alive || Promise.resolve()).then(() => mine === box && come(mine)) }, 620) }
  const leave = () => { clearTimeout(soon); piece?.close(); box?.remove(); piece = box = null }
  return { still: () => { it?.still(g, cv.width, cv.height, (performance.now() - t0) / 1000); return cv }, play(yes, me) { me = yes && me; if (yes !== on) { on = yes; if (on) look() } if (me !== own) { own = me; own ? mount() : (leave(), look()) } }, fit(w, h) { const d = Math.min(2, devicePixelRatio), s = Math.min(1, 1600 / (w * d)); cv.width = Math.round(w * d * s); cv.height = Math.round(h * d * s); look() }, end() { over = true; leave(); cancelAnimationFrame(raf) } }
}
// What the piece has no use for goes on to the viewer: a sideways swipe, Esc, a key.
function keys(box) {
  box.addEventListener('wheel', (e) => { if (!e.defaultPrevented && (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) return; e.stopPropagation() }, { passive: true })
}
const KINDS = { image, video, sound, page, text, table, code, diff, file, log, work }

// The slab's own stone: pale, fine grained, a few darker flecks. Drawn once, repeats without a seam.
let tile = null
export function stoneTile(n = 192) {
  if (tile) return tile
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), im = g.createImageData(n, n), R = (x, y, s) => { const v = Math.sin((((x % s) + s) % s) * 127.1 + (((y % s) + s) % s) * 311.7 + s) * 43758.5453; return v - Math.floor(v) }
  const noise = (x, y, s) => { const u = x / n * s, v = y / n * s, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (R(i, j, s) * (1 - p) + R(i + 1, j, s) * p) * (1 - q) + (R(i, j + 1, s) * (1 - p) + R(i + 1, j + 1, s) * p) * q }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = noise(x, y, 5) * .5 + noise(x, y, 13) * .3 + noise(x, y, 41) * .2, f = noise(x, y, 96), k = .92 + a * .08 + (f - .5) * .1 - (f > .93 ? .12 : 0), o = (y * n + x) * 4; im.data[o] = 214 * k; im.data[o + 1] = 200 * k; im.data[o + 2] = 176 * k; im.data[o + 3] = 255 }
  g.putImageData(im, 0, 0); return tile = c.toDataURL('image/png')
}
