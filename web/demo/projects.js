// Demo projects and agents. Everything here is invented; a real install fills the same shape from the agent folders it finds.

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// kind: which live preview it has. screens: what its agents look at. tint: the project's own colour.
export const PROJECTS = [
  { name: 'Malaria vaccine', kind: 'molecule', tint: '#1f8f7a', screens: ['molecule', 'plate', 'chart', 'paper', 'table'], weight: 9,
    tasks: ['Folding the new protein', 'Reading 4,100 papers', 'Comparing the 12 candidates', 'Checking the dose curve', 'Writing the trial plan', 'Hunting for side effects'],
    asks: [['Start the trial with 5 or 10 µg?', '5 µg', '10 µg'], ['Candidate 7 is stable but slow. Keep it?', 'Keep', 'Drop'], ['Two papers disagree. Which do I trust?', 'Lagos 2025', 'Basel 2024']] },
  { name: 'Dune Runner', kind: 'game', tint: '#e07a3f', screens: ['game', 'code', 'sprites', 'terminal', 'game'], weight: 8,
    tasks: ['Tuning the glide', 'Painting the night level', 'Fixing the landing', 'Playing it 1,000 times', 'Writing the wind', 'Making it run on old phones'],
    asks: [['Is the jump too floaty?', 'Heavier', 'Leave it'], ['Players quit at the third dune. Make it easier?', 'Easier', 'Keep it hard'], ['Ship the night level today?', 'Ship', 'Wait']] },
  { name: 'The Long Tide', kind: 'film', tint: '#34597c', screens: ['film', 'timeline', 'script', 'film', 'wave'], weight: 7,
    tasks: ['Cutting scene 12', 'Grading the storm', 'Matching the sound of the sea', 'Lighting the pier', 'Finding a shorter ending', 'Checking every subtitle'],
    asks: [['End on the sea or on her face?', 'The sea', 'Her face'], ['Scene 12 is 20 seconds too long. Cut it?', 'Cut', 'Keep'], ['Rain or silence under the last line?', 'Rain', 'Silence']] },
  { name: 'Flood map', kind: 'map', tint: '#2f7fb5', screens: ['map', 'table', 'chart', 'map', 'terminal'], weight: 6,
    tasks: ['Measuring 900 rivers', 'Drawing the safe roads', 'Checking last night’s rain', 'Warning the low streets', 'Comparing with 1998'],
    asks: [['The bridge data is a year old. Use it?', 'Use it', 'Find newer'], ['Warn the whole valley or only the banks?', 'Whole valley', 'Only the banks']] },
  { name: 'Corner shop', kind: 'shop', tint: '#d9543f', screens: ['shop', 'code', 'table', 'chat', 'shop'], weight: 6,
    tasks: ['Photographing the new lamp', 'Answering 38 customers', 'Making checkout one tap', 'Counting the stock', 'Writing the sale page'],
    asks: [['A customer wants a refund after 40 days. Give it?', 'Give it', 'Say no'], ['Lamp at 48 or 55?', '48', '55']] },
  { name: 'Night sky', kind: 'sky', tint: '#4b4f8c', screens: ['sky', 'chart', 'terminal', 'sky', 'table'], weight: 5,
    tasks: ['Looking for moving dots', 'Cleaning 60,000 photos', 'Naming what we found', 'Pointing the telescope'],
    asks: [['One dot moved. Look again tonight?', 'Look again', 'Skip it'], ['Clouds at 2. Move the plan to 4?', 'Move it', 'Keep 2']] },
  { name: 'House in the pines', kind: 'house', tint: '#6b7b4c', screens: ['plan', 'house', 'table', 'plan', 'paper'], weight: 5,
    tasks: ['Drawing the stairs', 'Following the winter sun', 'Pricing the timber', 'Moving the kitchen', 'Checking the rules'],
    asks: [['Kitchen to the east for morning light?', 'East', 'Leave it'], ['Oak costs twice as much as pine. Oak?', 'Oak', 'Pine']] },
  { name: 'Wheat forecast', kind: 'fields', tint: '#b98a1f', screens: ['fields', 'chart', 'table', 'chart', 'paper'], weight: 5,
    tasks: ['Reading 30 years of rain', 'Flying over the north fields', 'Guessing the harvest', 'Testing last year’s guess'],
    asks: [['Harvest early before the storm?', 'Early', 'Wait'], ['Trust the drone or the farmer?', 'Drone', 'Farmer']] },
  { name: 'Album three', kind: 'music', tint: '#a8324a', screens: ['wave', 'mixer', 'wave', 'cover', 'chat'], weight: 4,
    tasks: ['Mixing the slow song', 'Cleaning the vocals', 'Trying 40 drum sounds', 'Ordering the songs'],
    asks: [['Real drums or the machine?', 'Real', 'Machine'], ['Open with the slow song?', 'Yes', 'No']] },
  { name: 'Tiny compiler', kind: 'blocks', tint: '#3d3f45', screens: ['code', 'terminal', 'code', 'tree', 'terminal'], weight: 4,
    tasks: ['Making it 3 times faster', 'Fixing the last 6 tests', 'Explaining the errors better', 'Reading old bug reports'],
    asks: [['Break old files to make it faster?', 'Break them', 'Never'], ['All tests pass. Merge?', 'Merge', 'Let me look']] },
  { name: 'Sunday recipes', kind: 'fruit', tint: '#e3a21a', screens: ['book', 'photo', 'script', 'photo', 'table'], weight: 3,
    tasks: ['Testing the lemon cake', 'Drawing the cover', 'Turning cups into grams', 'Writing the index'],
    asks: [['Lemons or oranges on the cover?', 'Lemons', 'Oranges'], ['This cake failed twice. Leave it out?', 'Leave it out', 'Try again']] },
  { name: 'Tenant case', kind: 'pages', tint: '#7a6a58', screens: ['paper', 'table', 'paper', 'chat', 'script'], weight: 3,
    tasks: ['Reading 2,300 pages', 'Finding the broken promise', 'Building the timeline', 'Preparing the questions'],
    asks: [['The landlord offers half. Take it?', 'Take it', 'Fight'], ['Use the 2019 letter?', 'Use it', 'Hold it back']] },
];

PROJECTS.forEach((p, i) => (p.id = i));
export const CELLS_PER_PROJECT = 5; // each project has five live screens in the atlas

export function makeData(total, seed = 7) {
  const r = rng(seed + total);
  const want = total <= 14 ? 3 : PROJECTS.length;
  const src = PROJECTS.slice(0, want);
  const sum = src.reduce((a, p) => a + p.weight, 0);
  const projects = [], agents = [];
  src.forEach((p, i) => {
    let n = Math.max(2, Math.round((p.weight / sum) * total));
    const pr = { ...p, id: i, agents: [], size: n };
    projects.push(pr);
    for (let k = 0; k < n; k++) {
      const x = r();
      const a = {
        id: agents.length, project: i, index: k,
        lead: k === 0,                                   // the project's coordinator
        parent: k === 0 ? -1 : k % 5 === 1 || k < 5 ? 0 : k - ((k - 1) % 5 || 1), // helpers sit next to whoever called them
        task: p.tasks[k % p.tasks.length],
        cell: i * CELLS_PER_PROJECT + ((k * 7 + Math.floor(k / 5) * 2) % CELLS_PER_PROJECT),
        state: x < 0.2 && k > 0 ? 'done' : 'work',       // work, need, done
        ask: null, notes: [], images: [], since: r() * 600,
      };
      agents.push(a); pr.agents.push(a.id);
    }
  });
  // a few of them need you
  const need = total <= 14 ? 2 : total < 400 ? 5 : 9;
  for (let i = 0; i < need; i++) {
    const p = projects[(i * 5 + 1) % projects.length];
    const a = agents[p.agents[Math.min(p.agents.length - 1, 1 + ((i * 7) % Math.max(1, p.agents.length - 1)))]];
    setNeed(a, p, i);
  }
  return { projects, agents, total: agents.length, rand: r };
}

export function setNeed(a, p, i = 0) {
  const q = p.asks[i % p.asks.length];
  a.state = 'need'; a.ask = { q: q[0], a: q[1], b: q[2] };
}
