// Demo pieces that exist only as code: hands the viewer something that can paint them at any size.
import { drawScreen } from './screens.js'
import { PROJECTS } from './projects.js'
const LIKE = { music: 'wave', blocks: 'code', fruit: 'photo', pages: 'paper' }
export function painter(shot, project) {
  const name = LIKE[shot.demo] ?? shot.demo, p = PROJECTS.find((one) => one.name === project?.name) ?? PROJECTS.find((one) => one.kind === shot.demo || one.screens.includes(name)) ?? PROJECTS[0]
  const v = Math.max(0, p.screens.indexOf(name)); return (g, w, h, t) => drawScreen(g, w, h, p, v, t)
}
