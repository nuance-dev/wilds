// The world's line to real agents. connect() gives back a live World when Wilds is running
// on this computer with someone in it, and otherwise the demo, untouched.
// The shape is described in docs/world.md.

const post = async (path, body, headers = { 'content-type': 'application/json' }) => {
  const reply = await fetch(path, { method: 'POST', headers, body: headers['content-type'] === 'application/json' ? JSON.stringify(body) : body })
  if (!reply.ok) throw new Error(String(reply.status))
  return reply.json()
}
const lost = { ok: false, when: 'now', say: 'Wilds is closed. Open it again.' }

const send = async (path, body) => { try { return await post(path, body) } catch { return lost } }

// Files go first, then the words that mention them.
async function upload(files = []) {
  const ids = []
  for (const file of files) {
    const { id } = await post('/api/file', file, { 'content-type': file.type || 'application/octet-stream', 'x-name': encodeURIComponent(file.name ?? '') })
    ids.push(id)
  }
  return ids
}

// While the history is read, `reading` hears { done, total, agents, projects } and the World
// comes once it is complete.
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

export async function connect({ demo, reading } = {}) {
  let first
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !new URLSearchParams(location.search).has('demo')) {
    try {
      for (;;) {
        const reply = await fetch('/api/world', { signal: AbortSignal.timeout(60_000) })
        if (!reply.ok) break
        first = await reply.json()
        if (!first.reading) break
        reading?.({ ...first.reading, agents: first.agents.length - 1, projects: first.projects.length })
        await pause(120)
      }
    } catch {}
  }
  if (first?.mode !== 'live') return demo
  if (demo && first.agents.length < 2) return demo

  // In private mode Wilds sends no names, words or pictures. Made-up ones take their place.
  const dress = first.private ? await import('./private.js').then((m) => m.wardrobe(), () => (news) => news) : (news) => news
  dress(first)
  // Goes dark at once, then opens again on what may be seen.
  const dark = () => { document.body.style.display = 'none' }
  const again = () => { dark(); location.reload() }
  // The browser may keep a page to go back to. That one could be from before.
  addEventListener('pageshow', (e) => { if (e.persisted) again() })

  const world = first
  const agents = new Map(), projects = new Map(), listeners = new Set()
  const fill = () => {
    agents.clear(); projects.clear()
    for (const agent of world.agents) agents.set(agent.id, agent)
    for (const project of world.projects) projects.set(project.id, project)
  }
  fill()
  const tell = (a, p) => { const news = { agents: new Set(a), projects: new Set(p) }; for (const listen of listeners) listen(news) }

  // Objects keep their identity, so the page can hold on to them.
  const merge = (list, map, incoming) => {
    for (const next of incoming) {
      const known = map.get(next.id)
      if (known) { for (const key of Object.keys(known)) if (!(key in next)) delete known[key]; Object.assign(known, next) }
      else { map.set(next.id, next); list.push(next) }
    }
  }
  const drop = (list, map, ids) => {
    for (const id of ids) if (map.delete(id)) list.splice(list.findIndex((one) => one.id === id), 1)
  }

  // News starts once someone listens, with the full picture, so nothing that changed while the
  // world was being built is missed.
  let line
  const hear = ({ data }) => {
    const news = JSON.parse(data)
    if (news.world) {
      // The full picture, on opening and after every lost connection.
      const next = news.world
      if (!next.private !== !world.private) return again()
      dress(next)
      const now = new Set([...next.agents, ...next.projects].map((one) => one.id))
      const goneAgents = [...agents.keys()].filter((id) => !now.has(id)), goneProjects = [...projects.keys()].filter((id) => !now.has(id))
      drop(world.agents, agents, goneAgents); drop(world.projects, projects, goneProjects)
      merge(world.projects, projects, next.projects); merge(world.agents, agents, next.agents)
      world.apps = next.apps
      return tell([...goneAgents, ...next.agents.map((a) => a.id)], [...goneProjects, ...next.projects.map((p) => p.id)])
    }
    dress(news)
    drop(world.agents, agents, news.gone); drop(world.projects, projects, news.gone)
    merge(world.projects, projects, news.projects); merge(world.agents, agents, news.agents)
    tell([...news.gone, ...news.agents.map((a) => a.id)], [...news.gone, ...news.projects.map((p) => p.id)])
  }

  const live = {
    world,
    agent: (id) => agents.get(id),
    project: (id) => projects.get(id),
    on: (event, listen) => {
      listeners.add(listen)
      if (!line) { line = new EventSource('/api/news'); line.onmessage = hear }
      return () => listeners.delete(listen)
    },
    // What an action really does in the app this agent lives in, in one sentence.
    means: (id, verb) => world.apps.find((app) => app.id === agents.get(id)?.app)?.means?.[verb],
    async act(id, verb, { files, ...more } = {}) {
      try { return await post('/api/act', { ...more, agent: id, do: verb, files: await upload(files) }) } catch { return lost }
    },
    async hire({ files, ...more }) {
      try { return await post('/api/hire', { ...more, files: await upload(files) }) } catch { return lost }
    },
    async tell(text, files) {
      try { return await post('/api/tell', { text, files: await upload(files) }) } catch { return lost }
    },
    // The person's own name for an agent or a project. An empty one brings the old name back.
    rename: (id, name) => send('/api/rename', { id, name }),
    // Brings back those who finished long ago (project.earlier counts them), or hides them again.
    everyone: (on = true) => send('/api/everyone', { on }),
    // Where every island stands. Kept by Wilds, so no browser lays them out anew.
    place: (map) => send('/api/map', { map }),
    // Brings back the newest few of them, for one project and whatever is inside it.
    wake: (project) => send('/api/wake', { project }),
    // Everything an agent did, oldest first. Read only when asked for.
    history: (id) => fetch(`/api/history?id=${encodeURIComponent(id)}`).then((r) => r.json()).catch(() => []),
    // Opens a piece of work, a project's folder, or an agent's conversation (its folder if its app has no link for that).
    open: (id) => send('/api/open', { id }),
    // How long this visit took to open goes into Wilds' own log on this computer, and nowhere else.
    opened: (times) => send('/api/opened', times),
    setup: (change) => (change ? send('/api/setup', change) : fetch('/api/setup').then((r) => r.json()).catch(() => lost)),
    tidy: () => send('/api/sort', {}),
    quit: () => send('/api/quit', {}),
    // Private mode: the page goes dark before anyone hears of it, and stays dark if Wilds did not.
    async hide(on = true) {
      if (on) dark()
      const { ok } = await send('/api/private', { on })
      if (ok) again()
      else if (on) document.documentElement.append(Object.assign(document.createElement('p'), { id: 'wait', textContent: lost.say, style: 'animation:none;opacity:1' }))
      return { ok, when: 'now', say: ok ? '' : lost.say }
    },
  }
  // What it shows is made up, so there is nothing to rename, open or read back.
  if (world.private) for (const real of ['rename', 'open', 'history']) delete live[real]
  return live
}
