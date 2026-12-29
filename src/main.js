// Starts everything and ties it together.
import { command, writeCommand } from './chief.js'
import { connect, connectable, connections, disconnect, explain, freshen } from './connect.js'
import { at, folder, readJson, shown, version, writeJson } from './home.js'
import { Hub } from './hub.js'
import { askShell } from './run.js'
import { serve } from './server.js'
import { Sorter } from './sort.js'

export async function main({ port } = {}) {
  folder(at())
  writeCommand()
  const hub = new Hub()
  hub.world.reading = { done: 0, total: 0 }
  hub.describe()
  const settings = { tidy: false, met: false, ...readJson(at('settings.json'), {}) }
  const keep = () => writeJson(at('settings.json'), settings)
  const sorter = new Sorter(hub, () => settings.tidy)
  let server

  const quit = () => {
    hub.stop()
    sorter.stop()
    server?.close()
    setTimeout(() => process.exit(0), 150)
  }
  const tools = {
    fresh: () => !settings.met,
    look: async () => {
      hub.world.all()
      const on = connections()
      const count = (id) => [...hub.world.agents.values()].filter((agent) => agent.app === id).length
      return { version, reading: hub.world.reading, met: settings.met, tidy: settings.tidy, undo: `${shown(command())} disconnect`, apps: hub.describe().filter((app) => connectable.includes(app.id)).map((app) => ({ ...app, agents: count(app.id), says: explain(app.id), since: on[app.id]?.at })) }
    },
    // The page asks for one thing at a time: { connect }, { disconnect }, { tidy } or { met }.
    change: async (want) => {
      let result = { ok: true }
      if (connectable.includes(want.connect)) result = await connect(want.connect)
      if (connectable.includes(want.disconnect)) result = await disconnect(want.disconnect)
      if (typeof want.tidy === 'boolean') settings.tidy = want.tidy
      if (want.met) settings.met = true
      keep()
      hub.reconnect()
      return { ...result, ...(await tools.look()) }
    },
    again: () => { Object.assign(settings, readJson(at('settings.json'), {})); hub.reconnect() },
    sort: () => sorter.now(),
    // Private mode is written down first, so it is still on after a restart, whatever ends this one.
    private: () => !!settings.private,
    hide: (on) => { settings.private = !!on; keep() },
    quit,
  }
  server = await serve(hub, { port, tools })
  // The door opens first. Everything that takes time comes after.
  setImmediate(async () => {
    hub.start()
    // Starting another program can hold everything up, so the world opens before the first one.
    await hub.world.open
    await freshen().catch(() => {})
    await askShell()
    hub.reconnect()
  })
  process.on('SIGINT', quit)
  process.on('SIGTERM', quit)
  // One surprise from an app must not close the whole world.
  process.on('uncaughtException', (error) => console.error(error))
  process.on('unhandledRejection', (error) => console.error(error))
  return { hub, server, quit }
}
