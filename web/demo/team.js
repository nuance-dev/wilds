// The people and the work. Demo only: a real install fills this same shape from the agent folders it finds.
import { PROJECTS, rng } from './projects.js';
export { rng };

export const ROLES = {
  chief:   { say: 'Chief',   does: 'runs everything' },      // one, above every project
  lead:    { say: 'Lead',    does: 'runs a team' },          // one for each project and each project inside it
  scout:   { say: 'Scout',   does: 'finds things out' },
  maker:   { say: 'Maker',   does: 'builds it' },
  painter: { say: 'Painter', does: 'decides how it looks' },
  writer:  { say: 'Writer',  does: 'puts it in words' },
  judge:   { say: 'Judge',   does: 'proves it works' },
  keeper:  { say: 'Keeper',  does: 'keeps it running' },
};
export const RANKS = ['New', 'Steady', 'Senior', 'Lead', 'Chief']; // rank 0..4, must show on the body

// state: work | ask (needs you) | quiet (stopped without saying so) | claims (says it is done, nobody checked) | proven (done and checked) | rest
const NAMES = 'Oska Bruna Tove Milo Ines Juno Piet Sable Wren Otto Luma Ravi Freya Kofi Nell Ansel Mika Dara Hugo Esme Tariq Lotte Bo Imani Sten Yuki Cleo Arlo Petra Niko Zadie Emil Suri Lars Opal Remy Tilda Ezra Noor Finn Greta Ike Maren Paz Rook Hedda Jonah Kaia Leif Mabel Nils Odette Pilar Quill Rosa Sven Thea Ugo Vera Wim Xenia Yara Zeno Alba Bram Cora Dov Elke Fyn Gia Hal Iris Jory Kit Lior Mina Nadia Orla Pim Runa Saul Tess Una Vito Wanda Yan Zola Anouk Basil Ciro Dag Edda Fabio Gwen Hana Igor Jade Klaus Lena Moss Nora Olin Pia Rafa Signe Teo Ursa Vik Willa Yves Zita Amos Birgit Cato Delia Ebbe Flora Gus Holly Ivo Joan Knut Lida Marlo Nera Osmo Perla Rufus Senna Tycho Ulla Viggo Wilma Ylva Zara Axel Bea Corin Dina Eino Fern Gil Heidi Isak June Kasper Lucia Magnus Nico Olga Paco Ria Silas Toril Umi Vida Walt Yosef Zelda Aldo Britt Casper Dora Enzo Faye Goran Hilde Ilya Jules Karin Leon Moa Ned Oona Paul Rhea Sami Tuva Ulf Viola Wout Yma Zack'.split(' ');
const LAST = 'Bell Moss Reed Stone Vale Holt Lund Marsh Frost Hale Birch Thorn'.split(' ');

// tree: [name, how many work here, inside]
const TREE = [
  { p: 0, n: 300, in: [['Protein', 120, [['Folding', 64], ['Binding', 40]]], ['Trials', 84, [['Doses', 40], ['Safety', 30]]], ['Papers', 58], ['Supply', 26]] },
  { p: 1, n: 100, in: [['Levels', 46, [['Night', 20]]], ['Phones', 28], ['Sound', 14]] },
  { p: 2, n: 20,  in: [['Edit', 9], ['Sound', 6]] },
  { p: 4, n: 5,   in: [] },
];
const MIX = { 0: 'scout scout maker judge writer scout keeper judge painter maker', 1: 'maker maker painter judge painter maker keeper scout writer judge', 2: 'painter maker painter writer judge scout keeper', 4: 'painter maker writer keeper' };
export const LOGS = {
  scout: ['read 212 papers', 'found 3 that disagree', 'asked the archive', 'kept 9', 'threw out 40', 'opened page 1,204'],
  maker: ['built it', 'broke it', 'fixed it', 'made it 2× faster', 'joined two parts', 'started again'],
  painter: ['tried 14 blues', 'moved the sun', 'made it calmer', 'cut the noise', 'drew it again', 'matched the light'],
  writer: ['cut 300 words', 'found the first line', 'said it simpler', 'checked a name', 'wrote the ending'],
  judge: ['ran it 1,000 times', 'found one mistake', 'sent it back', 'passed 88 of 90', 'tried to break it', 'proved it'],
  keeper: ['restarted two', 'freed 8 GB', 'saved a copy', 'kept the line moving', 'watched the clock'],
  lead: ['split it in six', 'moved two to Safety', 'joined the pieces', 'picked the better one', 'asked for proof'],
  chief: ['hired four', 'closed a team', 'moved the deadline up', 'has one question for you'],
};

export function makeTeam(seed = 11) {
  const r = rng(seed), agents = [], groups = []; let nm = 0;
  const name = () => { const i = nm++; return NAMES[i % NAMES.length] + (i < NAMES.length ? '' : ' ' + LAST[(i * 7 + Math.floor(i / NAMES.length)) % LAST.length]); };
  const hire = (o) => {
    const a = { id: agents.length, name: name(), seed: r(), rank: 1, state: 'work', mood: 0.6, praise: 0, scold: 0, log: [], lesson: [], ...o };
    const p = PROJECTS[a.project >= 0 ? a.project : 0]; a.task = o.role === 'chief' ? 'Watching everything' : o.role === 'lead' ? 'Joining the pieces' : p.tasks[Math.floor(r() * p.tasks.length)];
    a.screen = p.screens[Math.floor(r() * p.screens.length)];
    const L = LOGS[a.role]; let k = Math.floor(r() * L.length); for (let i = 0; i < 6; i++) a.log.push(L[(k + i) % L.length]);
    agents.push(a); return a;
  };
  const chief = hire({ role: 'chief', rank: 4, project: -1, group: -1, boss: -1 });
  const add = (label, n, kids, project, parent, depth, boss) => {
    const g = { id: groups.length, name: label, project, parent, depth, size: n, members: [], kids: [] }; groups.push(g); if (parent >= 0) groups[parent].kids.push(g.id);
    const lead = hire({ role: 'lead', rank: 3, project, group: g.id, boss }); g.lead = lead.id; g.members.push(lead.id);
    let inside = 0; for (const [l, m, k] of kids || []) { add(l, m, k, project, g.id, depth + 1, lead.id); inside += m; }
    const mix = MIX[project].split(' ');
    for (let i = 0; i < n - inside - 1; i++) { const x = r(); const a = hire({ role: mix[(i + depth) % mix.length], rank: x < 0.22 ? 0 : x < 0.78 ? 1 : 2, project, group: g.id, boss: lead.id }); const y = r(); a.state = y < 0.72 ? 'work' : y < 0.8 ? 'claims' : y < 0.94 ? 'proven' : y < 0.965 ? 'quiet' : 'rest'; a.praise = Math.floor(r() * r() * 9) + a.rank * 2; g.members.push(a.id); }
    return g;
  };
  const projects = TREE.map((t) => { const p = PROJECTS[t.p]; const g = add(p.name, t.n, t.in, t.p, -1, 0, chief.id); return { ...p, id: t.p, root: g.id, size: t.n }; });
  // the few who need you
  projects.forEach((p, i) => { const all = agents.filter((a) => a.project === p.id && a.rank < 4 && a.role !== 'lead'); const m = [3, 2, 1, 1][i]; for (let k = 0; k < m; k++) { const a = all[Math.floor(all.length * (0.15 + 0.3 * k))]; a.state = 'ask'; a.ask = p.asks[k % p.asks.length]; } });
  return { agents, groups, projects, chief };
}
