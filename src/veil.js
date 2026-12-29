// Private mode. The page gets a World in which nothing says who or what it is about: no names, words,
// pictures, files or folders. Everything here is written anew, field by field, so whatever an app
// adds later stays out too. The page fills the gaps with made-up work (web/private.js).
import { hash } from './text.js'
import { ownNames, nameFor } from './people.js'

// Made-up projects. The first ones are those of the demo, so their islands show its work.
const islands = ['A new hand', 'Sorrel', 'Lintel', 'Flood map', 'Tansy', 'Night bus', 'The Morning Paper', 'Corner shop', 'Soft Parts', 'Tiny compiler', 'The Long Tide', 'Dune Runner', 'House in the pines', 'Bring back a river', 'Album three', 'Harbour market', 'Tenant case', 'Slow Oven', 'A letter to the landlord']
const first = 'Amber Blue Copper Early Far Gentle Green Hollow Little North Open Paper Quiet Red Salt Silver Slow Small Tin Winter'.split(' ')
const second = 'anchor bakery bridge clock field garden harbour kite lantern map meadow orchard piano post radio river school station theatre window'.split(' ')
const pairs = first.flatMap((one, i) => second.map((_, k) => `${one} ${second[(i + k * 7) % second.length]}`))

const states = new Set(['work', 'ask', 'quiet', 'claims', 'proven', 'rest'])
const kinds = new Set(['image', 'video', 'sound', 'page', 'file', 'code', 'text', 'diff', 'table'])
const says = new Set(['read', 'make', 'run', 'look', 'say', 'you', 'fail', 'done'])
const roles = new Set(['chief', 'lead', 'scout', 'maker', 'painter', 'writer', 'judge', 'keeper'])
const about = new Set(['code', 'game', 'film', 'science', 'words', 'design', 'data', 'shop', 'music', 'other'])
const one = (set, value, other) => (set.has(value) ? value : other)
const time = (t) => Number(t) || 0
const count = (n) => Math.max(0, Math.floor(Number(n) || 0))

export class Veil {
  constructor(world) { this.world = world }

  // A name given once stays, also after a restart. The largest projects choose first.
  island(project) {
    const given = (this.world.kept.hidden ??= {}), used = new Set(Object.values(given))
    if (!given[project.id]) {
      const start = parseInt(hash(project.id).slice(0, 6), 16)
      given[project.id] = islands.find((name) => !used.has(name))
        ?? pairs.map((_, i) => pairs[(start + i) % pairs.length]).find((name) => !used.has(name)) ?? `Island ${used.size + 1}`
      this.world.save()
    }
    return given[project.id]
  }

  // Names that Wilds made up itself say nothing, so you still know who is who. Any other gets a new one.
  person(agent) {
    if (agent.role === 'chief') return 'Chief'
    const { kept } = this.world, raw = this.world.get(agent.id)
    const own = kept.agents[agent.id]?.name ?? this.world.nameOf(raw ?? { id: agent.id })
    if (ownNames.has(own) && own !== raw?.nick) return own
    const given = (kept.hidden ??= {})
    if (!given[agent.id]) {
      const taken = { ...kept.names, ...Object.fromEntries(Object.entries(given).map(([id, name]) => [name, id])) }
      given[agent.id] = nameFor(agent.id, Object.fromEntries(Object.entries(taken).filter(([, id]) => id !== agent.id)))
      this.world.save()
    }
    return given[agent.id]
  }

  shot({ id, t, kind, by }) { return { id: String(id), t: time(t), kind: one(kinds, kind, 'file'), alt: '', ...(by && { by }) } }

  project(p) {
    return {
      id: p.id, name: this.island(p), parent: p.parent, lead: p.lead, size: p.size, kind: one(about, p.kind, 'other'), tint: /^#[\da-f]{6}$/i.test(p.tint) ? p.tint : '#6b7b4c', seed: p.seed,
      preview: p.preview && this.shot(p.preview), works: p.works.map((shot) => this.shot(shot)), updated: time(p.updated), ...(p.earlier && { earlier: p.earlier }),
    }
  }

  agent(a) {
    const state = one(states, a.state, 'rest')
    return {
      id: a.id, app: a.app, name: this.person(a), seed: a.seed, role: one(roles, a.role, 'maker'), rank: a.rank, project: a.project, boss: a.boss,
      state, why: '', task: '', line: '', ask: state === 'ask' ? { id: 'private', kind: 'text', q: '', options: [], t: time(a.ask?.t) } : null,
      log: a.log.map(({ t, kind }) => ({ t: time(t), say: '', kind: one(says, kind, 'say') })), shots: a.shots.map((shot) => this.shot(shot)),
      praise: count(a.praise), scold: count(a.scold), can: [], since: time(a.since), updated: time(a.updated), ...(a.busy && { busy: time(a.busy) }),
    }
  }

  projects(list) { return [...list].sort((a, b) => b.size - a.size).map((one) => this.project(one)) }

  all(world) {
    return {
      v: 1, mode: 'live', private: true, map: world.map, everyone: world.everyone, reading: world.reading, apps: world.apps,
      projects: this.projects(world.projects), agents: world.agents.map((one) => this.agent(one)),
    }
  }

  news({ reading, agents, projects, gone }) {
    return { ...(reading !== undefined && { reading }), agents: agents.map((one) => this.agent(one)), projects: this.projects(projects), gone }
  }
}
