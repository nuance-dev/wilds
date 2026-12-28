// Everything one agent was asked, made and was told, oldest first. It waits past the agent's last piece
// of work, and nothing in the world points at it. Agents wrote most of this, so words only become text.
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more)
const APPS = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode' }

// Your words, what was made, how it ended, and the last thing said before you spoke again. Not each step between.
export function chapters(lines) {
  const out = []; let said = null
  const flush = () => { if (said) out.push(said); said = null }
  for (const l of lines) {
    if (l.kind === 'say' && !l.shots?.length) { said = l; continue }
    if (l.kind === 'you') flush(); else if (l.kind === 'done' || l.kind === 'fail') said = null; else if (!l.shots?.length) continue
    out.push(l)
  }
  flush(); return out
}

const day = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export function story(face, { agent: a, w, thumb, open }) {
  const box = el('div', 'wk-read wk-log wk-story'), body = el('div'); box.append(el('h1', '', { textContent: a.name }), body); face.append(box)
  const seen = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { seen.unobserve(e.target); e.target.append(thumb(e.target.shot)) } }, { root: box, rootMargin: '300px' })
  const draw = (lines) => {
    let last = ''
    for (const l of chapters(lines)) {
      const d = day(l.t); if (d !== last) body.append(el('time', '', { textContent: last = d }))
      if (l.say && (l.kind !== 'make' || !l.shots?.length)) {
        const p = el('p', l.kind === 'you' || l.kind === 'fail' ? l.kind : '', { textContent: l.say }), more = l.text && l.text !== l.say
        if (more) { p.classList.add('more'); p.onclick = () => { if (String(getSelection())) return; p.textContent = p.classList.toggle('all') ? l.text : l.say } }
        body.append(p)
      }
      if (l.shots?.length) { const row = el('div', 'wk-made'); for (const s of l.shots) { const b = el('button', 'wk-own', { type: 'button', shot: s, onclick: () => open(s) }); b.setAttribute('aria-label', s.alt || s.kind); row.append(b); seen.observe(b) } body.append(row) }
    }
    const foot = el('footer'); if (w.open && w.world.mode === 'live') for (const [name, id] of [[APPS[a.app], a.id], [w.project(a.project)?.name, a.project]]) if (name && id) {
      const b = el('button', 'wk-own', { type: 'button', textContent: name }); b.onclick = async () => { const r = await w.open(id).catch(() => null); b.classList.toggle('no', !r?.ok); setTimeout(() => b.classList.remove('no'), 700) }; foot.append(b) }
    if (foot.childNodes.length) box.append(foot)
    box.scrollTop = 1e7; requestAnimationFrame(() => { box.scrollTop = 1e7; box.classList.add('in') })
  }
  Promise.resolve(w.history?.(a.id)).catch(() => null).then((lines) => { if (box.isConnected) draw(lines?.length ? lines : a.log ?? []) })
  return { scroll(d, far) { box.scrollBy({ top: d * (far ? box.clientHeight * .9 : 90), behavior: 'smooth' }) }, end() { seen.disconnect() } }
}
