// Talking to the god: the one who hears you wherever you are, and helps you run all of it.
// It has no mouth. The clouds close, the sun falls on what it means, and a few words lie on the water.
// What the world already knows it answers at once. Everything else is the Chief's, and goes to it word for word.

const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more);
const typing = (e) => !!(e.composedPath?.()[0] ?? e.target)?.matches?.('input,textarea,select,[contenteditable]');
const HOUR = 3600e3;
const plain = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();

// ---------- what it can answer by looking. Whole sentences only: anything with more in it is the Chief's to think about
const NEEDS = /^(so )?(who|what|whats|anyone|anybody|anything|does anyone|does anything|is anyone|is anything)( all)?( else)?( is| are)? ?(need|needs|needing|waiting|stuck|blocked|asking|asks)( on| for)?( me| my help| help| us)?( now| right now| today)?$/;
const DONE = /^(so )?(what|whats|who|which)( all)?( has| have| is| was| got| did)?( been| get| got)? ?(finished|done|completed|ready|finish)( with work)?( tonight| today| now| overnight| last night| this morning| this week| since yesterday| while i slept| while i was away)?$/;
const LEAD = /^(please )?(take me|bring me|fly me|fly|go|show me|find|where is|wheres|open)( to| over to)? (the )?(.+?)( please)?$/;

/** where a time word begins, for someone living in this time zone */
export function since(text, now = Date.now()) {
  const d = new Date(now), at = (h, back = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - back, h).getTime();
  if (/tonight|last night|overnight|slept/.test(text)) return d.getHours() < 18 ? at(18, 1) : at(18);
  if (/morning/.test(text)) return at(5);
  if (/yesterday/.test(text)) return at(0, 1);
  if (/week/.test(text)) return at(0, 6);
  if (/today/.test(text)) return at(0);
  return now - 24 * HOUR;
}
/** the one whose name was said, and nobody when it could be two */
export function named(text, { projects, agents }) {
  const t = plain(text).replace(/ (island|project)$/, ''), all = [...projects.map((p) => ({ project: p.id, name: plain(p.name) })), ...agents.filter((a) => a.project).map((a) => ({ agent: a.id, name: plain(a.name) }))].filter((x) => x.name);
  for (const fits of [(n) => n === t, (n) => t.length > 2 && n.startsWith(t), (n) => t.length > 3 && ` ${n} `.includes(` ${t} `)]) { const L = all.filter((x) => fits(x.name)); if (L.length === 1 || (L[0]?.name === t && L[0].project)) return L[0]; if (L.length) return null; }
  return null;
}
/** the islands these spirits stand on, once each, in the order they came */
const isles = (L, projects) => { const by = new Map(projects.map((p) => [p.id, p])), out = new Map(); for (const a of L) { let p = by.get(a.project); while (p?.parent && by.has(p.parent)) p = by.get(p.parent); if (p) out.set(p.id, p); } return [...out.values()]; };
const told = (L, projects, one, more, none) => { const I = isles(L, projects); return !L.length ? none : I.length === 1 ? `${I[0].name} ${one}` : I.length ? `${I.length.toLocaleString('en')} projects ${more}` : `1 ${one}`; };
export function look(text, world, now = Date.now()) {
  const t = plain(text);
  if (NEEDS.test(t)) { const L = world.agents.filter((a) => a.state === 'ask').sort((a, b) => b.rank - a.rank || a.updated - b.updated); return { say: told(L, world.projects, 'needs you', 'need you', 'Nobody needs you'), agents: L.map((a) => a.id) }; }
  if (DONE.test(t)) { const from = since(t, now), end = (a) => a.log.findLast?.((l) => l.kind === 'done')?.t ?? a.updated, L = world.agents.filter((a) => a.project && /claims|proven/.test(a.state) && end(a) >= from).sort((a, b) => end(b) - end(a)); return { say: told(L, world.projects, 'has finished work', 'have finished work', 'Nothing finished yet'), agents: L.map((a) => a.id) }; }
  const m = t.match(LEAD), who = m && named(m[5], world);
  return who ? { say: '', ...(who.agent ? { agents: [who.agent] } : { projects: [who.project] }), go: who } : null;
}
/** every project and agent a sentence names, exactly as they are called, longest names first */
export function mentions(text, { projects, agents }) {
  const all = [...projects.map((p) => ({ project: p.id, name: p.name })), ...agents.filter((a) => a.project).map((a) => ({ agent: a.id, name: a.name }))].filter((x) => x.name?.length > 1).sort((a, b) => b.name.length - a.name.length), out = [], taken = [];
  for (const x of all) { let i = -1; while ((i = text.indexOf(x.name, i + 1)) >= 0) { const j = i + x.name.length, letter = /[\p{L}\p{N}]/u; if (letter.test(text[i - 1] ?? '') || letter.test(text[j] ?? '') || taken.some(([a, b]) => i < b && j > a)) continue; taken.push([i, j]); out.push({ ...x, i, j }); break; } }
  return out.sort((a, b) => a.i - b.i);
}

export function mountGod({ S, w, work, root, whisper }) {
  const words = el('div', 'godsay', { hidden: true }), line = el('p'), places = el('nav'), picks = el('div', 'picks'); line.setAttribute('role', 'status'); words.append(line, places, picks); root.append(words);
  let turn = 0, shown = '', god = null, coming = null, on = false, L = [], at = -1, away = 0, wait = null, asked = '';
  const chief = () => w.world.agents.find((a) => a.role === 'chief');
  // your words lie on the open water before the first island, wherever the eye is by now
  const ear = { id: 'chief', name: 'Chief', hears: heard }, water = () => S.water(.5, innerWidth < innerHeight ? .84 : .82);
  const reply = { get on() { return whisper.ear === ear; }, open(files) { if (!on || work.on) return; hush(); whisper.to(ear, water() ?? S.ink.at, files); }, close() { if (reply.on) whisper.close(); } };
  const hush = () => { words.classList.remove('in'); words.hidden = true; };

  // ---------- light: an island for each project, or the very place when it is about one spirit
  const rootOf = (id) => { let p = w.project(id); while (p?.parent && w.project(p.parent)) p = w.project(p.parent); return p?.id; };
  function spots({ agents = [], projects = [] }) {
    const M = new Map(), add = (key, who) => { const k = rootOf(key); if (!k) return; if (!M.has(k)) M.set(k, { project: k, agents: [] }); if (who) M.get(k).agents.push(who); };
    for (const id of agents) add(w.agent(id)?.project, id); for (const id of projects) add(id);
    return [...M.values()].map((p) => { const I = S.map.isles.find((i) => S.team.groups[i.root].key === p.project); if (!I) return null; let C = I.cells.filter((c) => !c.court); const near = new Set(p.agents.map((id) => S.actors.find((a) => a.agent.key === id && !a.gone)?.cellAt)); if (near.size === 1 && [...near][0]) C = [...near]; const x0 = Math.min(...C.map((c) => c.x - c.r)), x1 = Math.max(...C.map((c) => c.x + c.r)), z0 = Math.min(...C.map((c) => c.z - c.r)), z1 = Math.max(...C.map((c) => c.z + c.r)); return { ...p, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(6, Math.hypot(x1 - x0, z1 - z0) * .42) }; }).filter(Boolean);
  }
  const visit = (p) => { at = L.indexOf(p); away = 0; if (p.agents.length === 1) S.open(p.agents[0]); else S.go(p.project); };
  const link = (name, run) => { const b = el('button', '', { type: 'button', textContent: name }); b.onclick = run; return b; };

  function answer({ say = '', agents = [], projects = [], go }, again) {
    if (!on) return; shown = say; const M = say ? mentions(say, w.world) : []; if (!agents.length && !projects.length) { agents = M.filter((m) => m.agent).map((m) => m.agent); projects = M.filter((m) => m.project).map((m) => m.project); }
    L = spots({ agents, projects }); at = -1; god.light(L.length ? L.slice(0, 12) : null); if (!again) god.nod();
    if (go) { const p = L[0]; setTimeout(() => on && p && visit(p), 1500); return hush(); }
    // its own words, with every name in them a way there
    line.replaceChildren(); let i = 0; for (const m of M) { line.append(say.slice(i, m.i), link(m.name, () => (m.agent ? S.open(m.agent) : S.go(m.project)))); i = m.j; } line.append(say.slice(i));
    places.replaceChildren(...(M.length ? [] : [...L.slice(0, L.length > 5 ? 4 : 5).map((p) => link(w.project(p.project).name, () => visit(p))), ...(L.length > 5 ? [link(`+${L.length - 4}`, () => visit(L[4]))] : [])])); const c = chief(), q = c?.state === 'ask' && c.ask; const O = !q ? [] : q.options?.length ? q.options : q.kind === 'allow' ? ['Allow', 'Refuse'] : [];
    picks.replaceChildren(...O.slice(0, 4).map((s, k) => { const b = el('button', k ? '' : 'yes', { type: 'button', textContent: s }); b.onclick = async () => { hush(); await w.act(c.id, q.kind === 'allow' ? (k ? 'deny' : 'allow') : 'answer', { ask: q.id, option: k }); think(Date.now()); }; return b; }));
    words.hidden = false; void words.offsetWidth; words.classList.add('in'); away = 0;
    if (/\?\s*$/.test(say) && !O.length && c && !q) reply.open();
  }
  // ---------- the Chief thinks. the clouds stay shut over everything until it has an answer
  const think = (began) => { wait = { began, c: chief()?.id }; god.light([]); };
  async function heard(text, files) {
    await coming; const mine = ++turn;
    asked = text; const seen = files?.length ? null : look(text, w.world); if (seen) { setTimeout(() => mine === turn && answer(seen), 1100); return { ok: true, when: 'now', say: '' }; }
    const began = Date.now(), r = await w.tell(text, files); if (!r?.ok) return r;
    if (w.world.mode !== 'live') setTimeout(() => { think(began); setTimeout(() => mine === turn && (wait = null, answer(r)), 1500); }, 60); else setTimeout(() => (think(began), listen()), 60);
    return { ...r, say: '' };
  }
  const listen = () => { const c = wait && w.world.mode === 'live' && chief(); if (!c) return; if (c.state === 'ask') { wait = null; return answer({ say: c.ask?.q ?? '' }); } if (c.state === 'work') return; const last = c.log.findLast((l) => l.t >= wait.began && /^(say|done|fail)$/.test(l.kind)); if (!last) return; const mine = wait; Promise.resolve(w.history?.(c.id)).then((H) => { if (wait !== mine) return; const full = H?.findLast?.((l) => l.t >= mine.began && /^(say|done|fail)$/.test(l.kind)); wait = null; answer({ say: short(full?.text ?? full?.say ?? last.say) }); }); };
  const short = (s) => { s = s.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim(); if (s.length <= 170) return s; const cut = s.slice(0, 170), dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? ')); return dot > 60 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '…'; };
  // what it said stays true while it stands there
  const still = () => { if (!on || wait || !S.court || words.hidden || reply.on) return; const n = look(asked, w.world); if (n?.say && shown && n.say !== shown) answer(n, true); };
  const stop = w.on('change', ({ agents }) => { still(); if (wait && agents.has(wait.c)) listen(); });

  // ---------- calling and letting go
  async function call(then) { if (work.on) return; const first = !on; on = true; away = 0; S.audience(); if (first) reply.open(); coming = S.call().catch((e) => (console.error(e), { rise() {}, light() {}, nod() {} })); god = await coming; if (!on) return god.rise(false); god.rise(); if (typeof then === 'string') heard(then); else reply.open(); }
  function leave() { if (!on) return; on = false; wait = null; L = []; hush(); reply.close(); god?.rise(false); }
  const keys = (e) => {
    if (work.on || reply.on || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
    if (on && S.court) { if (k === 'Enter' && L.length && !e.target.closest?.('button')) visit(L[(at + 1) % L.length]); else if (k.length === 1 && k !== ' ') reply.open(); else return; if (k !== 'Enter' && k !== '/') return e.stopImmediatePropagation(); }
    else if (k === '/' && !S.opened()) call(); else return;
    e.preventDefault(); e.stopImmediatePropagation(); };
  addEventListener('keydown', keys, true);
  S.onGod = () => (on ? reply.open() : call());
  S.onSea ??= () => call();
  const file = (e) => { if (!on || !S.court || reply.on || ![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'drop') reply.open(e.dataTransfer.files); }; addEventListener('dragover', file, true); addEventListener('drop', file, true);
  const paste = (e) => { if (!on || !S.court || reply.on || typing(e)) return; const text = e.clipboardData.getData('text'); reply.open(e.clipboardData.files); if (text) document.execCommand('insertText', false, text); e.preventDefault(); }; addEventListener('paste', paste);

  return { call, leave, look: (t) => look(t, w.world), get on() { return on; }, get answered() { return L; }, step(dt) { if (!on) return; if (S.court) { away = 0; const p = reply.on && water(); if (p) S.ink.at.copy(p); return; } if (reply.on) reply.close(); hush(); if ((away += dt) > (L.length ? 5 : .1)) leave(); }, end() { stop(); leave(); words.remove(); removeEventListener('keydown', keys, true); removeEventListener('dragover', file, true); removeEventListener('drop', file, true); removeEventListener('paste', paste); } };
}
