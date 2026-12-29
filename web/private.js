// Private mode, the page's side. Wilds sends who is where, since when and in which state, and nothing else.
// The demo's stories lend them something to do, so the world stays alive. The same agent always gets the same work.
import { plan, shot } from './demo/crew.js'
import { hash, rng } from './demo/paint/pen.js'
import { STORIES } from './demo/story/index.js'

const says = { you: ['Good. Keep going', 'Show me when it is ready', 'Shorter, please'], done: ['Done, I think', 'Ready to look at'], fail: ['Not yet. Once more'] }
const from = (list, key) => list[hash(key) % list.length]

export function wardrobe() {
  const names = new Map(), plans = new Map()
  const storyOf = (id) => STORIES.find((story) => story.name === names.get(id)) ?? STORIES[hash(String(id)) % STORIES.length]
  const planOf = (id, project, role, key) => {
    const story = storyOf(project), known = `${id} ${story.id} ${role}`
    if (plans.has(known)) return plans.get(known)
    const all = Object.keys(story.topics ?? {}), fit = all.filter((one) => story.topics[one][0] === role)
    const made = plan(story, all.length ? from(fit.length ? fit : all, key ?? id) : 'solo', rng(hash(id)))
    if (role === 'lead' && story.lead) made.task = from(story.lead, id)
    plans.set(known, made)
    return made
  }

  return function dress({ projects = [], agents = [] }) {
    for (const p of projects) names.set(p.id, p.name)
    for (const p of projects) {
      const story = storyOf(p.id), pieces = (id) => planOf(id, p.id).shots
      const wear = (s) => ({ ...shot(s.id, s.t, from(pieces(s.id), s.id)), ...(s.by && { by: s.by }) })
      const big = p.preview && { ...wear(p.preview), alt: p.name, ...(story.work && { work: story.work }) }
      p.works = p.works.map((s) => (s.id === big?.id ? big : wear(s)))
      p.preview = big
    }
    for (const a of agents) {
      if (a.role === 'chief') { Object.assign(a, { task: 'Watching over everything', line: 'All quiet', log: [], shots: [] }); continue }
      const { task, log, shots } = planOf(a.id, a.project, a.role)
      for (const line of a.log) line.say = from(says[line.kind] ?? log, a.id + line.t)
      Object.assign(a, { task, line: a.log.findLast((line) => line.kind !== 'you')?.say ?? task, shots: a.shots.map((s) => shot(s.id, s.t, from(shots, s.id))) })
    }
  }
}
