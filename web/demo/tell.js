// What the demo's chief makes of a plain order: "hire five for the flood map", "who is stuck?", "swarm it".
const NUM = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  twenty: 20,
  fifty: 50,
  'a dozen': 12,
  'a few': 3,
};
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const plain = (s) =>
  ` ${s
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')} `;
const SMALL = new Set('the a an of in to for and it on is my our night'.split(' '));

// the project or person whose name is closest to what was said
function meant(text, { projects, agents }) {
  const t = plain(text);
  let best = null,
    most = 0;
  for (const p of projects) {
    const words = plain(p.name).trim().split(' '),
      hit = words.filter((q) => !SMALL.has(q) && t.includes(` ${q}`)).join('').length,
      score = t.includes(plain(p.name)) ? 100 + p.name.length : (hit / words.join('').length) * 10 + (p.parent ? 0 : 1);
    if (hit > 2 && score > most) [best, most] = [p, score];
  }
  const who = agents.find((a) => a.name.length > 2 && new RegExp(`\\b${a.name}\\b`).test(text));
  return { project: best, agent: who };
}
export function obey(text, { world, any, arrive, chief, focus, wake, act }) {
  const { agents, projects } = world,
    t = plain(text),
    { project: p, agent: a } = meant(text, world),
    inside = (q) => agents.filter((b) => b !== chief && (!q || b.project === q.id || b.project?.startsWith(q.id + '.'))),
    state = (s, q) => inside(q).filter((b) => b.state === s),
    biggest = () => projects.reduce((x, y) => (y.size > x.size ? y : x)),
    num =
      +(t.match(/ (\d+) /)?.[1] || 0) || Object.entries(NUM).reduce((n, [k, v]) => (k.length > 2 && t.includes(` ${k} `) ? Math.max(n, v) : n), 0),
    came = (q, n, role) => Array.from({ length: Math.min(n, 60) }, () => arrive({ project: q.id, role }).id);

  if (/ swarm /.test(t)) {
    const q = p || biggest();
    focus(q.id.split('.')[0]);
    state('rest', q).slice(0, 20).forEach(wake);
    return { say: `Everyone on ${q.name}`, fx: 'swarm', project: q.id, agents: came(q, 8) };
  }
  if (/ mega ?cook /.test(t)) {
    const L = [...state('quiet', p), ...state('rest', p)].slice(0, 80);
    L.forEach(wake);
    return { say: `Cooking. Woke ${L.length} of them`, fx: 'megacook', project: p?.id, agents: L.map((b) => b.id) };
  }
  if (/ zerg /.test(t)) {
    const q = p || biggest();
    return { say: `Forty more for ${q.name}, now`, fx: 'zerg', project: q.id, agents: came(q, 40) };
  }
  if (/ (hire|add|more|bring|need|send) /.test(t) && (p || / (hire|people|agents) /.test(t)) && !/ who /.test(t)) {
    const q = p || biggest(),
      role = t.match(/ (scout|maker|painter|writer|judge|keeper)s? /)?.[1],
      n = Math.max(1, num);
    return {
      say: `${n === 1 ? 'One' : n} ${n === 1 ? role || 'more' : role ? role + 's' : 'more'} for ${q.name}`,
      project: q.id,
      agents: came(q, n, role),
    };
  }
  if (/ (stop|pause|halt) /.test(t)) {
    if (a) return (act(a, 'stop'), { say: `${a.name} has stopped`, agents: [a.id] });
    if (!p) return { say: 'Stop which one?' };
    const L = [...state('work', p), ...state('ask', p)];
    L.forEach((b) => act(b, 'stop'));
    return { say: `${p.name} stands still. ${many(L.length, 'agent')} saved their work`, project: p.id };
  }
  if (/ (start|resume|continue|wake) /.test(t) && (p || a)) {
    const L = a ? [a] : [...state('rest', p), ...state('quiet', p)];
    L.forEach(wake);
    return { say: `${a?.name || p.name} is back at work`, project: p?.id, agents: L.map((b) => b.id) };
  }
  if (/ (focus|prioriti|first) /.test(t.replace(/prioriti\w*/, 'prioriti')) && p) {
    focus(p.id.split('.')[0]);
    const L = state('rest', p).slice(0, 12);
    L.forEach(wake);
    return { say: `${p.name} comes first now`, project: p.id, agents: L.map((b) => b.id) };
  }
  if (/ (stuck|quiet|blocked|lazy) /.test(t)) {
    const L = state('quiet', p);
    return L.length
      ? { say: `${many(L.length, 'agent')} went quiet. ${any(L).name} the longest`, agents: L.map((b) => b.id), project: p?.id }
      : { say: 'Nobody is stuck', agents: [] };
  }
  if (/ (need|needs|waiting|asks?|asking|questions?) /.test(t)) {
    const L = state('ask', p);
    return {
      say: L.length ? `${many(L.length, 'agent needs', 'agents need')} you. Start with ${L[0].name}` : 'Nobody needs you',
      agents: L.map((b) => b.id),
      project: p?.id,
    };
  }
  if (/ (going on|status|how is|how are|report|news|happening|up) /.test(t)) {
    const n = inside(p).length,
      ok = state('proven', p).length,
      q = state('ask', p).length;
    return {
      say: `${p?.name || 'All of it'}: ${n.toLocaleString('en')} here, ${ok} proven, ${q ? `${q} asking you` : 'nobody asking'}`,
      project: p?.id,
      agents: state('ask', p).map((b) => b.id),
    };
  }
  if (/ (show|open|go|see|find) /.test(t) && (p || a))
    return { say: `Here is ${a?.name || p.name}`, project: p?.id ?? a?.project, agents: a ? [a.id] : [] };
  if (a) return (act(a, 'say', { text }), { say: `Told ${a.name}`, agents: [a.id] });
  // anything else is work: the lead who fits it best gets it
  const q = p || any(projects.filter((x) => !x.parent)),
    b = arrive({ project: q.id, role: undefined });
  b.task = text.length > 44 ? text.slice(0, 42).trimEnd() + '…' : text;
  return { say: `${b.name} is on it, in ${q.name}`, project: q.id, agents: [b.id] };
}
