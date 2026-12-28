// The first page, and later the settings: which apps Wilds works with, one button to connect.
const $ = (id) => document.getElementById(id)
const make = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text ?? '' }, more)
const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((reply) => { if (!reply.ok) throw new Error(); return reply.json() })
// Going in: the words leave, the eye lifts to the horizon, and the world's page goes on with the same sea.
const enter = (to = '/index.html') => {
  if (window.sea?.still !== false) { location.href = to; return }
  document.documentElement.classList.add('in')
  sea.rise()
  setTimeout(() => { location.href = to }, 420)
}
const tidy = $('tidy').querySelector('input')
const off = new Set()       // apps the person switched off before connecting
let setup

const count = (n) => (n ? `${n} ${n === 1 ? 'agent' : 'agents'}` : 'No agents yet')
const names = (list) => new Intl.ListFormat('en', { type: 'conjunction' }).format(list)

function draw() {
  const here = setup.apps.filter((app) => app.state !== 'missing')
  const fresh = here.filter((app) => app.state === 'off')
  const total = here.reduce((sum, app) => sum + app.agents, 0)
  $('lead').textContent = !here.length ? 'No agent app on this computer yet. Wilds works with Claude Code, Codex and OpenCode.'
    : setup.met ? 'Your apps' : setup.reading && !total ? 'Looking for your agents.' : total ? `${count(total)} found on this computer.` : `${names(here.map((app) => app.name))} found.`
  $('apps').hidden = $('tidy').hidden = $('what').hidden = !here.length
  $('apps').replaceChildren(...here.map((app) => {
    const row = make('li')
    if (app.state === 'on') {
      const leave = make('button', 'Disconnect', { type: 'button' })
      leave.onclick = () => change({ disconnect: app.id }, `${app.name} is as it was before.`)
      row.append(make('b', app.name), make('small', count(app.agents)), leave)
      return row
    }
    const pick = make('input', '', { type: 'checkbox', checked: !off.has(app.id) })
    pick.setAttribute('role', 'switch')
    pick.onchange = () => { pick.checked ? off.delete(app.id) : off.add(app.id); label() }
    const line = make('label')
    line.append(pick, make('b', app.name), make('small', count(app.agents)))
    row.append(line)
    return row
  }))
  const undo = make('p', 'To undo it all: ')
  undo.append(make('code', setup.undo))
  $('what').querySelector('div').replaceChildren(...here.map((app) => { const line = make('p'); line.append(make('b', app.name), app.says); return line }), undo)
  const label = () => {
    const joins = fresh.some((app) => !off.has(app.id))
    $('go').textContent = !here.length ? 'See the demo' : joins ? 'Bring them in' : setup.met ? 'Back to the islands' : 'Just look'
    $('look').textContent = setup.met ? 'Back to the islands' : 'Just look'
    $('look').hidden = !joins
  }
  label()
}

async function change(want, words) {
  $('note').textContent = ''
  try {
    const { ok, say, ...next } = await post('/api/setup', want)
    setup = { ...setup, ...next }
    draw()
    $('note').textContent = ok ? words ?? '' : say
    return ok
  } catch { $('note').textContent = 'Wilds is closed. Open it again.'; return false }
}

// In without connecting anything: the agents are there to see, and no app is changed.
$('look').onclick = async () => {
  $('go').disabled = $('look').disabled = true
  if (setup.met || await change({ met: true, tidy: false })) return enter()
  $('go').disabled = $('look').disabled = false
}

$('go').onclick = async () => {
  const here = setup.apps.filter((app) => app.state !== 'missing')
  if (!here.length) { enter('/index.html?demo'); return }
  $('go').disabled = $('look').disabled = true
  const trouble = []
  for (const app of here.filter((one) => one.state === 'off' && !off.has(one.id))) {
    $('go').textContent = `Connecting ${app.name}`
    if (!await change({ connect: app.id })) { trouble.push(`${app.name}: ${$('note').textContent}`); off.add(app.id) }
    $('go').disabled = true
  }
  await change({ met: true, tidy: tidy.checked })
  // Tidying takes a while. The names change in front of them.
  if (tidy.checked) post('/api/sort', {}).catch(() => {})
  $('go').disabled = $('look').disabled = false
  if (!trouble.length) return enter()
  $('note').textContent = trouble.join(' ')
  $('go').textContent = 'Enter'
  $('go').onclick = () => enter()
}

try {
  const reply = await fetch('/api/setup')
  if (!reply.ok) throw new Error()
  setup = await reply.json()
  // People appear in the count while Wilds is still reading.
  const more = async () => {
    if (!setup.reading) return
    await new Promise((done) => setTimeout(done, 250))
    try { const { ok, ...next } = await fetch('/api/setup').then((one) => one.json()); setup = { ...setup, ...next }; if (!$('go').disabled) draw() } catch {}
    more()
  }
  more()
  if (setup.met) tidy.checked = setup.tidy
  tidy.onchange = () => { if (setup.met) change({ tidy: tidy.checked }) }
  draw()
} catch { $('lead').textContent = 'Wilds is closed. Open it from its icon.'; $('apps').hidden = $('tidy').hidden = $('go').hidden = $('look').hidden = $('what').hidden = true }
document.querySelector('main').hidden = false
