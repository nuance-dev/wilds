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
  w.on('change', ({ agents }) => { for (const k of agents) { const a = w.agent(k); if (!a) { raw.act(num(k), 'fire'); seen.delete(k); } else if (!seen.has(k)) { const n = raw.hire(a.role); if (typeof n === 'number') team.agents.find((x) => x.id === n).key = k; seen.set(k, a.state); } else if (seen.get(k) !== a.state) { seen.set(k, a.state); S.act(k, a.state); } } });
  return S;
}
