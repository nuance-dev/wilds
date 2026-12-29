// Answering the work while looking at it. What you type, paste, drop or say goes to whoever made
// the piece, together with the exact moment of the film and the spots you touched on the picture.
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more)
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const SEND = icon('M12 19V6M6.5 11.5L12 6l5.5 5.5'), MIC = icon('M12 4a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0v-5A2.5 2.5 0 0 1 12 4zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3'), ADD = icon('M12 6v12M6 12h12')
export const TALK = icon('M5 6.5h14v9h-7.5L8 19v-3.5H5z')
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// Who hears it: the one who made the piece, else whoever is showing it, else the project's lead, else the chief.
export function hearer(w, shot, ref) {
  const project = ref.project ?? w.agent(ref.agent)?.project, crew = w.world.agents.filter((a) => a.project === project)
  const maker = shot.by ?? w.world.agents.find((a) => a.shots?.some((s) => s.id === shot.id))?.id
  for (const id of [maker, ref.agent, w.project(project)?.lead, ...crew.sort((a, b) => b.updated - a.updated).map((a) => a.id)]) { const a = id && w.agent(id); if (a && (!a.can || a.can.includes('say'))) return a }
  return null
}

// host: the viewer's box. now() gives { shot, ref, face, live }. lift(px) makes room above a phone keyboard.
export function mountReply({ w, host, now, lift = () => {}, talk = () => {}, sent = () => {}, means = () => false }) {
  const bar = el('form', 'wk-say wk-own', { hidden: true }), things = el('div', 'wk-things'), field = el('textarea', '', { rows: 1, enterKeyHint: 'send' }), said = el('output', ''), pick = el('input', '', { type: 'file', multiple: true, hidden: true })
  const key = (svg, label, type = 'button') => { const b = el('button', '', { type, innerHTML: svg }); b.setAttribute('aria-label', label); return b }
  const add = key(ADD, 'Add'), mic = key(MIC, 'Speak'), send = key(SEND, 'Send', 'submit'); mic.hidden = true; field.setAttribute('aria-label', 'Message')
  bar.append(add, things, field, said, mic, send, pick); host.append(bar)
  const drafts = new Map(); let on = false, draft = null, at = null, busy = false, ear = null

  const grow = () => { field.style.height = 'auto'; field.style.height = Math.min(132, field.scrollHeight) + 'px'; bar.classList.toggle('full', !!(field.value.trim() || draft?.files.length || draft?.spots.length)) }
  const draw = () => {
    things.replaceChildren(...(draft?.files ?? []).map((file) => { const b = el('button', 'wk-thing', { type: 'button' }); b.setAttribute('aria-label', 'Remove ' + file.name); if (/^image\//.test(file.type)) { const im = el('img', '', { alt: '' }), url = URL.createObjectURL(file); im.onload = () => URL.revokeObjectURL(url); im.src = url; b.append(im) } else b.append(file.name.split('.').at(-1).slice(0, 4)); b.onclick = () => { draft.files.splice(draft.files.indexOf(file), 1); draw(); field.focus() }; return b }))
    if (at) { at.face.querySelectorAll('.wk-spot').forEach((n) => n.remove()); for (const [x, y] of draft?.spots ?? []) { const n = el('i', 'wk-spot'); n.style.left = x * 100 + '%'; n.style.top = y * 100 + '%'; at.face.append(n) } }
    grow() }
  function open() {
    if (on || w.world.private) return; at = now(); const who = at && hearer(w, at.shot, at.ref); if (!at) return
    on = true; listens(); draft = drafts.get(at.shot.id) ?? { text: '', files: [], spots: [] }; drafts.set(at.shot.id, draft); field.value = draft.text; field.placeholder = who?.name ?? ''; said.textContent = ''; at.live?.rest?.(true)
    bar.classList.remove('told'); bar.hidden = false; host.classList.add('wk-talking'); draw(); field.focus({ preventScroll: true }); room(); talk(true) }
  function close() { if (!on) return; on = false; ear?.abort(); draft.text = field.value; if (at) { at.face.querySelectorAll('.wk-spot').forEach((n) => n.remove()); at.live?.rest?.(false) } bar.hidden = true; host.classList.remove('wk-talking'); lift(0); if (bar.contains(document.activeElement)) host.focus({ preventScroll: true }); at = null; talk(false) }
  // Touch the picture to point at something; touch the spot again to take it back.
  function point(x, y) { if (!on || !at.live?.still) return false; const r = at.face.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height; if (u < 0 || v < 0 || u > 1 || v > 1) return false
    const i = draft.spots.findIndex(([a, b]) => Math.hypot((a - u) * r.width, (b - v) * r.height) < 22); i >= 0 ? draft.spots.splice(i, 1) : draft.spots.length < 9 && draft.spots.push([u, v]); draw(); field.focus({ preventScroll: true }); return true }
  function take(files) { const list = [...files].filter((f) => f.size); if (!list.length) return; open(); if (!on) return; draft.files.push(...list.slice(0, 8 - draft.files.length)); draw() }

  // The picture as you saw it, with your spots on it.
  async function seen() {
    const src = at.live?.still?.(); if (!src || (at.shot.kind !== 'video' && !draft.spots.length)) return null
    try { const W = src.videoWidth || src.naturalWidth || src.width, H = src.videoHeight || src.naturalHeight || src.height, k = Math.min(1, 1600 / Math.max(W, H)), c = el('canvas', '', { width: Math.round(W * k), height: Math.round(H * k) }), g = c.getContext('2d'); g.drawImage(src, 0, 0, c.width, c.height)
      const R = Math.max(14, c.width * .022); for (const [x, y] of draft.spots) for (const [col, line] of [['#fff8ea', R * .42], ['#d2441a', R * .22]]) { g.strokeStyle = col; g.lineWidth = line; g.beginPath(); g.arc(x * c.width, y * c.height, R, 0, 7); g.stroke() }
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', .88)); return blob && new File([blob], `${(at.shot.alt || 'work').split('/').at(-1).replace(/\.\w+$/, '').slice(0, 40)}${at.live.time ? '-' + clock(at.live.time()).replace(':', 'm') + 's' : ''}.jpg`, { type: 'image/jpeg' }) } catch { return null } }
  async function go() {
    const text = field.value.trim(); if (busy || (!text && !draft.files.length && !draft.spots.length)) return; if (!draft.files.length && !draft.spots.length && means(text)) { drafts.delete(at?.shot.id); return } busy = true; bar.classList.add('busy')
    const { shot, ref, live } = at, mine = draft, who = hearer(w, shot, ref), name = /^(log|story)$/.test(shot.kind) ? '' : (shot.alt || '').trim(), when = live?.time ? ` at ${clock(live.time())}` : '', shown = await seen()
    const about = name || when ? `About ${name || 'this ' + shot.kind}${when}${mine.spots.length && shown ? ', where I circled' : ''}: ` : ''
    const files = [...(shown ? [shown] : []), ...mine.files], words = about + (text || 'look at this')
    const began = Date.now(); let r; try { r = who ? await w.act(who.id, 'say', { text: words, files }) : await w.tell(words, files) } catch { r = null }
    busy = false; bar.classList.remove('busy'); if (r?.ok) { drafts.delete(shot.id); sent(who ?? w.world.agents.find((a) => a.role === 'chief'), began) } if (!on || draft !== mine) return
    said.textContent = r?.say ?? 'Not sent'; bar.classList.add('told'); setTimeout(() => { if (!on || draft !== mine) return; if (r?.ok) { field.value = ''; close() } else { bar.classList.remove('told'); field.focus() } }, r?.ok ? 1100 : 1700) }

  // Speech only when this browser can turn it into words on this computer. Only Google Chrome can,
  // and other browsers built on it crash when asked, so nobody else is asked.
  const Ear = navigator.userAgentData?.brands?.some((b) => b.brand === 'Google Chrome') ? globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition : null; let asked = false
  const listens = () => { if (asked) return; asked = true; Ear?.available?.({ langs: [navigator.language], processLocally: true }).then((s) => { mic.hidden = s !== 'available' }).catch(() => {}) }
  mic.onclick = () => { if (ear) return ear.stop(); const start = field.value ? field.value.trimEnd() + ' ' : ''; ear = new Ear(); ear.processLocally = true; ear.lang = navigator.language; ear.continuous = ear.interimResults = true; ear.onresult = (e) => { field.value = start + [...e.results].map((r) => r[0].transcript).join(''); grow() }; ear.onend = ear.onerror = () => { ear = null; mic.classList.remove('on'); if (on) field.focus() }; mic.classList.add('on'); ear.start() }

  bar.onsubmit = (e) => { e.preventDefault(); go() }; field.oninput = grow; add.onclick = () => pick.click(); pick.onchange = () => { take(pick.files); pick.value = '' }
  field.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go() } }
  bar.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); close() } })
  host.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } })
  host.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); take(e.dataTransfer.files) })
  const paste = (e) => { if (host.hidden || (!on && host.classList.contains('wk-gone'))) return; if (e.clipboardData.files.length) { e.preventDefault(); take(e.clipboardData.files) } else if (!on) { const t = e.clipboardData.getData('text/plain'); if (t && now()) { e.preventDefault(); open(); field.value += t; grow() } } }
  addEventListener('paste', paste)
  const room = () => { const v = visualViewport, up = on && v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0; bar.style.setProperty('--up', up + 'px'); lift(on ? up : 0) }
  visualViewport?.addEventListener('resize', room); visualViewport?.addEventListener('scroll', room)
  return { open, close, point, get on() { return on }, get empty() { return !bar.classList.contains('full') }, end() { close(); removeEventListener('paste', paste); bar.remove() } }
}
