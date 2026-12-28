// A made-up World to look at before any real agent is connected. Same shape and same calls as live.js (see docs/world.md).
import { makeTeam, LOGS } from './team.js';
import { PROJECTS } from './projects.js';
const KIND = { molecule: 'science', game: 'game', film: 'film', map: 'data', shop: 'shop', sky: 'science', house: 'design', fields: 'data', music: 'music', blocks: 'code', fruit: 'words', pages: 'words' };
export function createDemo() {
  const team = makeTeam(), now = Date.now(), A = (i) => 'a' + i, P = (i) => 'p' + i; let n = 0;
  const projects = team.groups.map((g) => { const p = PROJECTS[g.project]; return { id: P(g.id), name: g.name, parent: g.parent < 0 ? null : P(g.parent), lead: A(g.lead), size: g.size, kind: KIND[p.kind], tint: p.tint, seed: (g.id * 0.618) % 1, preview: { id: 's' + g.id, t: now, kind: 'video', demo: p.kind, alt: g.name }, updated: now }; });
  const agents = team.agents.map((a) => { const p = PROJECTS[Math.max(0, a.project)]; return { id: A(a.id), app: 'demo', name: a.name, seed: a.seed, role: a.role, rank: a.rank, project: a.group < 0 ? null : P(a.group), boss: a.boss < 0 ? null : A(a.boss), state: a.state, task: a.task, ask: a.ask ? { id: 'q' + a.id, kind: 'choice', q: a.ask[0], options: a.ask.slice(1) } : null, log: a.log.map((say, i) => ({ t: now - (6 - i) * 40000, say, kind: 'run' })), shots: [{ id: 'k' + a.id, t: now, kind: 'image', demo: a.screen, alt: a.task }], praise: a.praise, scold: 0, lessons: [], can: ['say', 'allow', 'stop', 'fire', 'replace', 'praise', 'scold'], since: now, updated: now }; });
  const world = { v: 1, mode: 'demo', apps: [], projects, agents }, byA = new Map(agents.map((a) => [a.id, a])), byP = new Map(projects.map((p) => [p.id, p])), subs = new Set();
  const emit = (a = [], p = []) => subs.forEach((f) => f({ agents: new Set(a), projects: new Set(p) })), log = (a, say, kind) => { a.log.push({ t: Date.now(), say, kind }); a.log.splice(0, a.log.length - 40); a.updated = Date.now(); };
  // A demo piece can carry its next version, `then: { src, say }`: tell its maker something and that version arrives.
  // Without one, the agent says honestly that it only listens.
  const answer = (a) => { const was = a.state, p = byP.get(a.project), piece = [...(p?.works || []), p?.preview, ...a.shots].find((s) => s?.then && (!s.by || s.by === a.id)); a.state = 'work'; setTimeout(() => { if (!byA.has(a.id)) return; if (piece) { const { say, ...next } = piece.then; Object.assign(piece, next, { t: Date.now(), then: next.then }); log(a, say || 'Changed it', 'done'); a.state = 'claims'; } else { log(a, 'In the demo I only listen', 'say'); a.state = was; } emit([a.id], p ? [p.id] : []); }, piece ? 3400 : 1500); };
  const w = { world, agent: (id) => byA.get(id), project: (id) => byP.get(id), on: (e, f) => (subs.add(f), () => subs.delete(f)),
    async act(id, verb, o = {}) { const a = byA.get(id); if (!a) return { ok: false, when: 'now', say: 'Gone' };
      if (verb === 'praise') { a.praise++; log(a, 'More like this', 'you'); } if (verb === 'scold') { a.scold++; log(a, 'Not like this', 'you'); } if (verb === 'say') { log(a, o.text || 'Sent a file', 'you'); answer(a); }
      if (verb === 'answer') { log(a, o.text || a.ask.options[o.option], 'you'); a.ask = null; a.state = 'work'; } if (verb === 'fire' || verb === 'replace') { const i = agents.indexOf(a); agents.splice(i, 1); byA.delete(id); if (verb === 'replace') await w.hire({ project: a.project, role: a.role, text: a.task }); }
      emit([id], a.project ? [a.project] : []); return { ok: true, when: 'now', say: 'Heard' }; },
    async hire({ project, role = 'maker', text = '' }) { const id = 'n' + ++n, p = byP.get(project) || projects[0], now = Date.now(), s = (n * 0.618) % 1; const a = { ...agents[1], id, name: ['Lumi', 'Taro', 'Brisa', 'Orsi', 'Vigo', 'Sanna'][n % 6], seed: s, role, rank: 0, project: p.id, boss: p.lead, state: 'work', task: text || 'Settling in', ask: null, log: [{ t: now, say: 'Just arrived', kind: 'say' }], praise: 0, scold: 0, lessons: [], since: now, updated: now }; agents.push(a); byA.set(id, a); emit([id], [p.id]); return { ok: true, when: 'now', say: 'On the way', id }; },
    async tell(text, files) { const c = agents.find((a) => a.role === 'chief'); log(c, text, 'you'); emit([c.id]); return { ok: true, when: 'now', say: 'Heard' }; } };
  return w;
}
