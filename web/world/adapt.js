// TEMPORARY: turns a World (docs/world.md) into the numbered team the engine still uses. The engine should read the World itself.
import { PROJECTS } from '../demo/projects.js';
export function toTeam({ world }) {
  const G = new Map(world.projects.map((p, i) => [p.id, i])), A = new Map(world.agents.map((a, i) => [a.id, i])); const root = (p) => { while (p.parent) p = world.projects[G.get(p.parent)]; return p; };
  const kind = (p) => Math.max(0, PROJECTS.findIndex((q) => q.kind === root(p).preview?.demo));
  const depth = (p) => (p.parent ? 1 + depth(world.projects[G.get(p.parent)]) : 0);
  const groups = world.projects.map((p, id) => ({ id, key: p.id, name: p.name, project: kind(p), parent: p.parent ? G.get(p.parent) : -1, depth: depth(p), size: p.size, members: [], kids: [], lead: A.get(p.lead) ?? -1 })); groups.forEach((g) => g.parent >= 0 && groups[g.parent].kids.push(g.id));
  const agents = world.agents.map((a, id) => { const g = a.project ? G.get(a.project) : -1; if (g >= 0) groups[g].members.push(id); return { ...a, id, key: a.id, group: g, project: g < 0 ? -1 : groups[g].project, boss: a.boss ? A.get(a.boss) : -1, screen: a.shots.at(-1)?.demo || 'code', log: a.log.map((l) => l.say) }; });
  return { agents, groups, projects: groups.filter((g) => g.parent < 0).map((g) => ({ ...PROJECTS[g.project], id: g.project, root: g.id, size: g.size })), chief: agents.find((a) => a.role === 'chief') };
}
export function keyed(S, team, w) { // the engine speaks numbers, everyone else speaks ids
  const num = (k) => typeof k === 'number' ? k : team.agents.findIndex((a) => a.key === k), grp = (k) => team.groups.findIndex((g) => g.key === k), raw = { open: S.open.bind(S), go: S.go.bind(S), at: S.at, opened: S.opened, act: S.act.bind(S), hire: S.hire.bind(S) };
  S.open = (k) => { const n = num(k); if (n >= 0) raw.open(n); }; S.go = (k) => raw.go(k == null ? -1 : grp(k)); S.at = () => team.groups[raw.at()]?.key ?? null; S.opened = () => team.agents[raw.opened()]?.key ?? null; S.act = (k, v) => raw.act(num(k), v);
  const seen = new Map(w.world.agents.map((a) => [a.id, a.state]));
  const join = (k, a) => { const g = team.groups.findIndex((q) => q.key === a.project); if (g < 0) return void (stale ||= !!a.project); raw.hire(a.role, { group: g, agent: { key: k, app: a.app, name: a.name, seed: a.seed, role: a.role, rank: a.rank, state: a.state, praise: a.praise, scold: a.scold, screen: 'code', log: a.log.map((l) => l.say) } }); seen.set(k, a.state); if (a.state !== 'work') setTimeout(() => S.act(k, w.agent(k)?.state ?? a.state), 3600); };
  w.on('change', ({ agents }) => { for (const k of agents) { const a = w.agent(k); if (!a) { if (seen.delete(k)) raw.act(num(k), 'fire'); } else if (!seen.has(k)) join(k, a); else if (seen.get(k) !== a.state) { seen.set(k, a.state); S.act(k, a.state); } } });
  // a new project needs its island: the world is laid out again as soon as nobody is touching it, and opens where you were
  let stale = false, last = performance.now(); if (w.world.mode === 'live') { for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => (last = performance.now()), { passive: true }); const place = sessionStorage.getItem('at'); sessionStorage.removeItem('at'); if (place && grp(place) >= 0) S.go(place);
    setInterval(() => { if (!stale || S.hold || S.opened() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || (!document.hidden && performance.now() - last < 6000)) return; const k = S.at(); if (k) sessionStorage.setItem('at', k); location.reload(); }, 2000); }
  return S;
}
