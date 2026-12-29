// The engine counts, the World (docs/world.md) has names. This turns one into the other and keeps them together while things change.
import { hash, tint } from './util.js';

export function toTeam(w) {
  const { world } = w,
    G = new Map(world.projects.map((p, i) => [p.id, i])),
    A = new Map(world.agents.map((a, i) => [a.id, i])),
    up = (p) => (p.parent && G.has(p.parent) ? world.projects[G.get(p.parent)] : null),
    root = (p) => (up(p) ? root(up(p)) : p),
    depth = (p) => (up(p) ? 1 + depth(up(p)) : 0);
  const groups = world.projects.map((p, id) => ({
    id,
    key: p.id,
    name: p.name,
    project: G.get(root(p).id),
    parent: up(p) ? G.get(p.parent) : -1,
    depth: depth(p),
    size: p.size,
    members: [],
    kids: [],
    lead: A.get(p.lead) ?? -1,
  }));
  for (const g of groups) if (g.parent >= 0) groups[g.parent].kids.push(g.id);
  const agents = world.agents.map((a, id) => {
    const g = G.get(a.project) ?? -1;
    if (g >= 0) groups[g].members.push(id);
    return { ...a, id, key: a.id, group: g, project: g < 0 ? -1 : groups[g].project, boss: A.get(a.boss) ?? -1, log: [] };
  });
  // an agent alone on its island is the star of it, and stands larger
  for (const a of agents) a.solo = a.group >= 0 && groups[a.group].members.length === 1 && groups[a.group].parent < 0 && !groups[a.group].kids.length;
  // whoever leads stands first, in the middle of the others
  for (const g of groups) g.members.sort((a, b) => (agents[b].role === 'lead') - (agents[a].role === 'lead'));
  const projects = groups
    .filter((g) => g.parent < 0)
    .map((g) => ({ id: g.id, key: g.key, salt: world.projects[g.id].salt ?? hash(g.key) % 9973, climate: world.projects[g.id].climate, root: g.id, size: g.size, tint: tint(world.projects[g.id].tint) }));
  return { w, agents, groups, projects, chief: agents.find((a) => a.role === 'chief') };
}
export function keyed(S, team, w) { // the engine speaks numbers, everyone else speaks ids
  const num = (k) => typeof k === 'number' ? k : team.agents.findIndex((a) => a.key === k), grp = (k) => team.groups.findIndex((g) => g.key === k), raw = { open: S.open.bind(S), go: S.go.bind(S), at: S.at, opened: S.opened, act: S.act.bind(S), hire: S.hire.bind(S), where: S.where.bind(S) };
  S.open = (k) => { const n = num(k); if (n >= 0) raw.open(n); }; S.where = (k) => raw.where(num(k)); S.go = (k) => raw.go(k == null ? -1 : grp(k)); S.at = () => team.groups[raw.at()]?.key ?? null; S.opened = () => team.agents[raw.opened()]?.key ?? null; S.act = (k, v, then) => raw.act(num(k), v, then);
  const seen = new Map(w.world.agents.map((a) => [a.id, a.state]));
  const join = (k, a) => { const g = team.groups.findIndex((q) => q.key === a.project); if (g < 0) return void (stale ||= !!a.project); const n = raw.hire(a.role, { group: g, agent: { key: k, app: a.app, name: a.name, seed: a.seed, role: a.role, rank: a.rank, state: a.state, praise: a.praise, scold: a.scold, screen: 'code', log: a.log.map((l) => l.say) } }); if (n == null) stale = true; seen.set(k, a.state); if (a.state !== 'work') setTimeout(() => S.act(k, w.agent(k)?.state ?? a.state), 3600); };
  w.on('change', ({ agents }) => { for (const k of agents) { const a = w.agent(k); if (!a) { if (seen.delete(k)) raw.act(num(k), 'fire'); } else if (!seen.has(k)) num(k) >= 0 && S.act(k, 'back', a.state) ? seen.set(k, a.state) : join(k, a); else if (seen.get(k) !== a.state) { seen.set(k, a.state); S.act(k, a.state); } } });
  // new work climbs to the giant from wherever its maker stands
  w.on('change', ({ agents, projects }) => { const ids = new Set(projects); for (const k of agents) for (let p = w.project(w.agent(k)?.project); p && !ids.has(p.id); p = w.project(p.parent)) ids.add(p.id); if (ids.size) S.shown?.changed(ids, (k) => S.actors.find((a) => a.agent.key === k && !a.gone)?.pos); });
  // a new project needs its island: the world is laid out again as soon as nobody is touching it, and opens where you were
  let stale = false, last = performance.now(); if (w.world.mode === 'live') { for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(e, () => (last = performance.now()), { passive: true }); const place = sessionStorage.getItem('at'); sessionStorage.removeItem('at'); if (place && grp(place) >= 0) S.go(place);
    setInterval(() => { if (!stale || S.hold || S.opened() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || (!document.hidden && performance.now() - last < 6000)) return; const k = S.at(); if (k) sessionStorage.setItem('at', k); location.reload(); }, 2000); }
  return S;
}
