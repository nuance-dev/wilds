// The six largest projects. A topic is [role, task, log, shots, ask?]; {name} picks from `words`, {n:3-40} a number that
// stays the same for that one agent. A shot is [kind, title, words and numbers for the painter].
export const vaccine = {
  id: 'vaccine',
  name: 'Malaria vaccine',
  kind: 'science',
  work: 'science',
  tint: '#1f8f7a',
  words: {
    part: ['the loop', 'the long arm', 'the hinge', 'the pocket', 'the tail', 'the outer ring'],
    place: ['the coast', 'the lake towns', 'the hill clinics', 'the north', 'the river villages', 'the islands'],
    effect: ['headache', 'fever on day 2', 'a sore arm', 'tiredness', 'a rash', 'dizziness'],
    paper: ['the 2019 lake study', 'the island trial', 'the mouse paper', 'the twin study', 'the ten-year follow-up', 'the camp survey'],
    cold: ['the ferry', 'the night truck', 'the clinic fridge', 'the last 12 km', 'the airport hour'],
  },
  lead: ['Picking the 3 best folds', 'Asking for proof on 7', 'Splitting the work in six', 'Joining what we know'],
  teams: [
    'Vaccine',
    10,
    ['dose', 'forest', 'read'],
    [
      [
        'Protein',
        122,
        ['fold', 'cells', 'align'],
        [
          ['Folding', 54, ['fold', 'hinge', 'foldcode', 'align']],
          ['Binding', 36, ['dock', 'gel', 'plate']],
        ],
      ],
      [
        'Trials',
        82,
        ['plan', 'forest', 'dose'],
        [
          ['Doses', 34, ['dose', 'plate', 'fade']],
          ['Safety', 28, ['safe', 'forest', 'heart']],
        ],
      ],
      ['Papers', 56, ['read', 'clash', 'forest']],
      ['Supply', 30, ['cold', 'vials', 'route']],
    ],
  ],
  topics: {
    fold: [
      'maker',
      'Folding candidate {c:12-880}',
      ['Folded it 400 times', 'Kept the 10 calmest', '{part} will not sit still', 'Swapped one letter', 'Holds at 40 degrees', 'Threw out 31 shapes'],
      [
        [
          'term',
          'Fold run {c}',
          { run: 'fold candidate {c}', out: ['+400 shapes tried', '+31 thrown out', '+10 kept', '!one still moves', '>+10 calm shapes'] },
        ],
        [
          'lines',
          'Energy of {c}',
          {
            say: 'It settles after {s:40-90} steps',
            sub: 'Lower is calmer',
            a: 'swapped',
            b: 'first try',
            lines: [
              { name: 'swapped', from: 90, to: 18, bend: 0.35 },
              { name: 'first try', from: 92, to: 41, bend: 0.4 },
            ],
            x: ['0', '100', '200 steps'],
          },
        ],
        ['protein', 'Candidate {c}', { say: '{part}', num: 'moves {m:2-9} Å', note: 'Fold {f:20-400} of 400' }],
      ],
      ['Candidate {c} is stable but slow to make. Keep it?', 'Keep', 'Drop', 'It would add three weeks for each batch.'],
    ],
    hinge: [
      'maker',
      'Stiffening {part} of {c:12-880}',
      ['Added a bridge', 'Bridge broke', 'Moved it one turn down', 'It holds', 'Still opens when warm'],
      [
        ['protein', '{c}, loose', { say: 'opens here', num: 'at 38 degrees', guest: false }],
        ['align', 'What others have there', { say: 'nobody has a bridge here' }],
        [
          'lines',
          'How far it opens',
          {
            say: 'The bridge holds {part} shut',
            lines: [
              { name: 'bridge', from: 12, to: 16 },
              { name: 'none', from: 14, to: 71, bend: 1.8 },
            ],
            unit: '%',
            x: ['20°', '30°', '40°'],
          },
        ],
        ['protein', '{c}, with a bridge', { say: 'the bridge', num: 'holds to 44 degrees' }],
      ],
    ],
    foldcode: [
      'keeper',
      'Making {part} fold {x:2-6} times faster',
      ['Found the slow part', 'Skips bad shapes early', 'Same answers, checked twice', 'Broke on long chains', 'Fixed long chains'],
      [
        [
          'flame',
          'One fold, by function',
          {
            say: '{p:38-61}% goes on shapes we throw away',
            names: ['main', 'fold', 'relax', 'score', 'clash', 'dist', 'sort', 'load'],
            hot: 'clash',
          },
        ],
        ['code', 'fold.py', { snip: 'fold', say: 'skip the bad ones first' }],
        ['diff', 'Skip shapes that clash', { snip: 'fold' }],
        [
          'bars',
          'Seconds for one candidate',
          {
            say: 'One fold now takes a coffee, not a night',
            rows: [
              ['before', 412],
              ['skip early', 161],
              ['and sorted', 74],
            ],
            best: 2,
            unit: ' s',
          },
        ],
      ],
      ['Rent 40 more machines tonight?', 'Spend it', 'Not now', '212 for the night. Done by 7 instead of Thursday.'],
    ],
    align: [
      'scout',
      'Comparing {n:40-900} relatives of {part}',
      ['Lined them all up', 'Five letters are ours alone', 'Two were the same twice', 'Asked Binding to look'],
      [
        ['align', '{part}, seven relatives', {}],
        [
          'heat',
          'How alike they are',
          {
            at: [5, 3, 0.7, 2],
            say: 'Only ours differs at {part}',
            cols: ['Falci', 'Vivax', 'Ovale', 'Knowl', 'Lab 3', 'Ours'],
            rows: ['1', '20', '40', '60', '80', '100'],
          },
        ],
        ['protein', 'Where they differ', { say: 'five new letters' }],
      ],
    ],
    dock: [
      'maker',
      'Fitting {c:12-880} into {part}',
      ['Turned it over', 'Fits upside down, oddly', 'Lost the grip', 'Grip is back', 'Tighter than last week'],
      [
        ['protein', '{c} in {part}', { say: 'sits here', num: 'grip {g:71-97}' }],
        [
          'bars',
          'Grip by candidate',
          {
            say: '{c} holds on best',
            rows: [
              ['{c}', 96],
              ['No. 214', 82],
              ['No. 31', 77],
              ['No. 508', 60],
              ['No. 7', 42],
            ],
          },
        ],
        ['gel', 'Does it hold in a tube?', { say: 'It holds', num: 'lanes 6 to 10' }],
      ],
      ['Candidate {c} fits, but only cold. Go on?', 'Keep', 'Drop', 'Grip falls by half above 30 degrees.'],
    ],
    gel: [
      'judge',
      'Checking {c:12-880} on a gel',
      ['Loaded 10 lanes', 'Lane 4 leaked', 'Ran it again', 'The band is there', 'Right size'],
      [
        ['gel', 'First try', { say: 'Lane 4 leaked', num: 'again tomorrow' }],
        ['gel', 'Second try, {c}', { say: 'There it is' }],
        [
          'doc',
          'What the gel shows',
          {
            body: [
              'Candidate {c} runs at 61 kDa in lanes 6 to 10.',
              '-This may suggest the presence of the protein.',
              '+The protein is there and it is whole.',
              'Lanes 1 to 5 had none, as they should.',
            ],
            notes: ['Good. Add the first gel too', 'Lane 4?'],
          },
        ],
      ],
    ],
    plate: [
      'judge',
      'Reading plate {pl:3-96}',
      ['88 wells clear', 'Row F was dry', 'Repeated row F', 'Wells agree with Folding', 'Sent 3 back'],
      [
        ['plate', 'Plate {pl}, first hour', { say: 'Row F was dry. Pipette, not science.' }],
        ['plate', 'Plate {pl}, again', {}],
        [
          'heat',
          'Plate {pl} in numbers',
          {
            at: [0, 3.5, 2.6, 9],
            say: 'Strong down to a tenth of the dose',
            cols: ['100', '30', '10', '3', '1', '0.3', '0'],
            rows: 'ABCDEFGH'.split(''),
          },
        ],
      ],
    ],
    cells: [
      'judge',
      'Counting sick cells in slide {s:100-990}',
      ['Counted 74', 'Counted again, 75', 'One was dust', 'Fewer than Tuesday'],
      [
        ['cells', 'Slide {s}', {}],
        ['cells', 'Slide {s}, stained', {}],
        ['hump', 'All {k:20-60} slides', { say: 'Most blood is clear by day 9', mark: 'still sick', x: ['0', '9', '28 days'], cut: 0.7 }],
      ],
    ],
    dose: [
      'judge',
      'Checking {d:3-30} µg in {place}',
      ['412 people so far', 'Curve bends at 10', 'Two sites disagree', 'Took out a double entry', 'Still 10'],
      [
        [
          'sheet',
          'Doses, {place}',
          {
            cols: ['Group', 'People', 'Fever', 'Clear'],
            rows: [
              ['1 µg', 104, 61, '41%'],
              ['3 µg', 98, 38, '61%'],
              ['10 µg', 110, 12, '89%'],
              ['30 µg', 100, 11, '89%'],
            ],
            sum: ['All', 412, 122, '70%'],
            warn: ['41%'],
          },
        ],
        ['dose', 'Answer by dose', { say: '10 µg is enough. 30 adds nothing' }],
        [
          'doc',
          'Which dose',
          {
            head: 'We should use 10 µg',
            body: [
              'Ten micrograms cleared fever in 89 of 100 people.',
              'Thirty did no better and hurt more arms.',
              '-Further research may be warranted.',
              '+Ask again only if {place} disagrees.',
            ],
          },
        ],
      ],
      ['Start {place} with 5 or 10 µg?', '5 µg', '10 µg', 'Ten works better, five is easier on children.'],
    ],
    fade: [
      'scout',
      'Timing when it wears off in {place}',
      ['Six months of blood tests', 'Drops slowly, then not at all', '14 people moved away', 'Asked for month 9'],
      [
        [
          'lines',
          'Protection over a year',
          {
            say: 'It still works after 12 months',
            sub: '{place}, {n:180-900} people',
            lines: [
              { name: 'two shots', from: 92, to: 74, bend: 0.7 },
              { name: 'one shot', from: 81, to: 38 },
            ],
            unit: '%',
            limit: 50,
            limitSay: 'worth it',
            x: ['now', '6', '12 months'],
          },
        ],
        [
          'heat',
          'Clinic visits',
          {
            at: [4.5, 0, 1.6, 2.6],
            say: 'Fever returns with the rain',
            cols: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
            rows: ['0–4', '5–9', '10–19', '20+'],
          },
        ],
      ],
    ],
    plan: [
      'writer',
      'Writing the trial plan for {place}',
      ['Cut it to 9 pages', 'A nurse read it aloud', 'Fixed the consent page', 'Added what happens if it rains'],
      [
        [
          'doc',
          'Trial plan, {place}',
          {
            body: [
              'We will ask 400 families in {place}.',
              '-Participants will be enrolled on a rolling basis.',
              '+Anyone can stop at any time, without a reason.',
              'A nurse visits on days 1, 7 and 28.',
            ],
            notes: ['A mother should understand this page', 'Yes. Read it to one'],
          },
        ],
        ['reach', 'Who can walk to a clinic', { say: '8 in 10 are within 15 minutes', sub: '{place}' }],
        [
          'sheet',
          'Visits',
          {
            cols: ['Village', 'Families', 'Nurses', 'Days'],
            rows: [
              ['Mill side', 84, 2, 6],
              ['Upper wells', 61, 2, 5],
              ['Ferry stop', 112, 3, 6],
              ['Old market', 96, 3, 5],
              ['The bend', 47, 1, 7],
            ],
            sum: ['All', 400, 11, 29],
          },
        ],
      ],
      ['Send the plan to the ethics board?', 'Send it', 'Let me read it', 'Nine pages. They meet on Thursday.'],
    ],
    safe: [
      'judge',
      'Hunting for {effect}',
      ['Read 1,204 diaries', '3 cases, all mild', 'Same in the salt group', 'Called back one clinic', 'Nothing new'],
      [
        [
          'bars',
          'What people felt',
          {
            say: 'A sore arm, and little else',
            rows: [
              ['sore arm', 31],
              ['tired', 12],
              ['headache', 9],
              ['fever', 4],
              ['rash', 0.4],
            ],
            unit: '%',
          },
        ],
        ['hump', 'When {effect} starts', { say: '{effect} comes early and leaves by day 3', mark: 'ask why', x: ['day 0', 'day 3', 'day 7'] }],
        [
          'sheet',
          'Diaries, {effect}',
          {
            cols: ['Case', 'Day', 'Dose', 'Gone after'],
            rows: [
              ['A-114', 1, '10 µg', '9 h'],
              ['A-131', 2, '10 µg', '14 h'],
              ['C-020', 1, 'salt', '11 h'],
              ['C-077', 2, '30 µg', '26 h'],
              ['D-009', 1, 'salt', '8 h'],
            ],
            warn: ['26 h'],
          },
        ],
      ],
      ['One bad case at 30 µg. Stop that group?', 'Stop it', 'Watch closer', 'Lasted 26 hours. Others ended within 14.'],
    ],
    heart: [
      'judge',
      'Checking {n:200-900} heartbeats',
      ['All in range', 'One odd trace', 'It was a loose wire', 'Checked by hand'],
      [
        [
          'lines',
          'Longest beat, by day',
          {
            say: 'Hearts do not notice it',
            lines: [
              { name: 'vaccine', from: 402, to: 404 },
              { name: 'salt', from: 400, to: 405 },
            ],
            min: 340,
            max: 470,
            limit: 450,
            limitSay: 'worry',
            unit: ' ms',
            x: ['day 0', '14', '28'],
          },
        ],
        ['forest', 'By clinic', { say: 'No clinic stands out', left: 'shorter', right: 'longer' }],
      ],
    ],
    forest: [
      'scout',
      'Joining {n:6-14} trials from {place}',
      ['Asked for raw data', 'Four sent it', 'One counted people twice', 'The answer did not move'],
      [
        [
          'sources',
          'Which trials hold up',
          {
            say: 'Five trials we can use, one we cannot',
            list: [
              ['Coast, 2021', '1,900 people, all followed', 'yes'],
              ['Lake, 2019', 'Lost a third of them', 'part'],
              ['Hills, 2022', 'Same answer as Coast', 'yes'],
              ['Camp, 2018', 'Counted 40 people twice', 'no'],
              ['City, 2023', 'Small but careful', 'yes'],
            ],
          },
        ],
        ['forest', 'All trials together', { say: 'It prevents 3 in 4 fevers' }],
      ],
    ],
    read: [
      'scout',
      'Reading {n:80-900} papers on {part}',
      ['{r:20-79} read', 'Kept 9', 'Two say the opposite', 'Best one is from 1987', 'Asked the archive'],
      [
        ['paper', 'Kept: {paper}', {}],
        [
          'sources',
          'What nine papers say',
          {
            say: 'Most agree about {part}. One does not',
            list: [
              ['{paper}', 'Works above 10 µg', 'yes'],
              ['The 1987 paper', 'Saw it first, by hand', 'yes'],
              ['A short letter', 'Says it was the mice', 'no'],
              ['The follow-up', 'True for adults only', 'part'],
            ],
          },
        ],
        [
          'doc',
          'Notes on {part}',
          {
            by: 'For Folding, one page',
            body: ['*{part} moves more than anyone wrote down.', 'Three groups saw it and called it noise.', '+Look at it again before you fold.'],
          },
        ],
      ],
    ],
    clash: [
      'scout',
      'Finding why two papers on {part} disagree',
      ['Same drug, other water', 'Asked both for notebooks', 'One wrote back', 'It was the temperature'],
      [
        ['paper', '{paper}', { say: 'they kept it at 4°!' }],
        ['paper', 'The other one', { say: 'and they did not' }],
        [
          'lines',
          'Both, on one page',
          {
            say: 'They agree once you count the heat',
            lines: [
              { name: 'at 4°', from: 20, to: 88, bend: 0.5 },
              { name: 'at 30°', from: 18, to: 47, bend: 0.6 },
            ],
            unit: '%',
            x: ['1', '10', '100 µg'],
          },
        ],
      ],
      ['Two papers disagree. Which do we follow?', 'The colder one', 'The newer one', 'The cold one matches our own plate 14.'],
    ],
    cold: [
      'keeper',
      'Keeping it cold on {cold}',
      ['Lost 4 degrees at noon', 'Second ice pack', 'Driver suggested straw', 'Straw works', '71 hours cold'],
      [
        [
          'lines',
          'Inside the box, {cold}',
          {
            say: 'Straw buys us 19 more hours',
            lines: [
              { name: 'straw', from: 3, to: 6.8, wob: 0.03 },
              { name: 'foam', from: 3, to: 15, bend: 1.6 },
            ],
            limit: 8,
            limitSay: 'too warm',
            unit: '°',
            x: ['packed', '24 h', '48 h', '71 h'],
          },
        ],
        ['packshot', 'The box', { thing: 'kettle', say: 'Could it also be nice to look at?' }],
        ['reach', 'What one box reaches', { say: '{n:21-64} clinics on one box', sub: 'Colours show hours from the store' }],
      ],
      ['Buy 200 straw boxes?', 'Spend it', 'Not now', '1,840 in all. Foam costs the same and fails at noon.'],
    ],
    vials: [
      'keeper',
      'Counting vials for {place}',
      ['Counted 14,200', 'Box 9 was empty', 'Ordered 2,000 more', 'Labels were upside down'],
      [
        [
          'sheet',
          'Vials, {place}',
          {
            chart: 'Weeks left',
            by: 3,
            cols: ['Store', 'Vials', 'A week', 'Weeks'],
            rows: [
              ['Harbour', 5200, 610, 8.5],
              ['Hill road', 1900, 420, 4.5],
              ['Lake', 3100, 390, 7.9],
              ['Airport', 800, 380, 2.1],
              ['Old mill', 3200, 360, 8.8],
            ],
            warn: ['2.1'],
          },
        ],
        [
          'bars',
          'Who runs out first',
          {
            say: 'The airport store has two weeks left',
            rows: [
              ['Airport', 2.1],
              ['Hill road', 4.5],
              ['Lake', 7.9],
              ['Harbour', 8.5],
              ['Old mill', 8.8],
            ],
            unit: ' weeks',
          },
        ],
      ],
    ],
    route: [
      'maker',
      'Planning the road to {place}',
      ['Bridge is out', 'Ferry at 6 instead', 'Saved 40 minutes', 'Asked a driver, she laughed'],
      [
        ['flood', 'Road to {place}', { say: 'Ferry road stays dry', sub: '{k:40-190} km, 2 stops, no bridge', level: 0.4 }],
        [
          'sheet',
          'Trips',
          {
            cols: ['Stop', 'Arrive', 'Boxes', 'Cold for'],
            rows: [
              ['Store', '04:30', 40, '71 h'],
              ['Ferry', '06:00', 40, '69 h'],
              ['Mill clinic', '08:15', 28, '67 h'],
              ['Upper wells', '11:40', 12, '63 h'],
              ['The bend', '14:05', 0, '61 h'],
            ],
          },
        ],
      ],
    ],
  },
};

export const game = {
  id: 'dunes',
  name: 'Dune Runner',
  kind: 'game',
  work: 'game',
  tint: '#e07a3f',
  words: {
    dune: [
      'the first dune',
      'the third dune',
      'the broken arch',
      'the long slope',
      'the twin towers',
      'the last climb',
      'the salt flat',
      'the ruins',
    ],
    day: ['dusk', 'dawn', 'night', 'noon', 'storm'],
    phone: ['a 4-year-old phone', 'the cheapest phone we have', 'a cracked tablet', 'a phone with 9% battery', 'a very big phone'],
    sound: ['sand', 'the scarf', 'landing', 'distant bells', 'the big gust', 'sliding'],
  },
  lead: ['Playing everyone’s build', 'Choosing what to cut', 'Making it one game', 'Sending three back'],
  teams: [
    'Game',
    20,
    ['glide', 'play', 'story'],
    [
      [
        'Levels',
        90,
        ['level', 'falls', 'things'],
        [
          ['Night', 30, ['night', 'nightfind']],
          ['Storm', 24, ['storm', 'wind']],
        ],
      ],
      ['Look', 50, ['sand', 'sky', 'level'], [['Scarf', 12, ['scarf']]]],
      ['Phones', 36, ['phone', 'load']],
      ['Sound', 24, ['noise', 'tune']],
    ],
  ],
  topics: {
    glide: [
      'maker',
      'Tuning the glide over {dune}',
      [
        'Lowered drag to 0.{d:71-89}',
        'Played {n:120-900} runs',
        'Still floaty at night',
        'Holding now feels heavy',
        'Clean landings pay off',
        'My thumb hurts',
      ],
      [
        [
          'lines',
          'Height of one jump',
          {
            say: 'It falls {p:9-24}% sooner, and feels right',
            lines: [
              { name: 'now', from: 4, to: 6, peak: 88, when: 0.42, wide: 0.2, wob: 0.01 },
              { name: 'before', from: 4, to: 14, peak: 80, when: 0.55, wide: 0.3, wob: 0.01 },
            ],
            unit: ' m',
            x: ['jump', 'land'],
          },
        ],
        ['code', 'glide.js', { snip: 'glide', say: 'drag, 0.{d}' }],
        ['diff', 'Clean landings pay off', { snip: 'glide' }],
        ['frame', 'Over {dune}', { where: '{dune}', say: 'Clean landing' }],
      ],
      ['Is the jump too floaty?', 'Heavier', 'Leave it', '{n} runs: half of the players say yes.'],
    ],
    level: [
      'maker',
      'Shaping {dune}',
      ['Moved the gap left', 'Nobody saw the gap', 'Put a light behind it', 'Now everybody jumps', 'Smoothed 14 bumps'],
      [
        ['level', '{dune}, first shape', { day: '{day}' }],
        ['falls', 'Where they fall', { title: 'They fall just after {dune}', sub: '{p:41-78}% of falls, {r:300-2900} runs' }],
        ['level', '{dune}, version {v:3-19}', { day: '{day}' }],
        ['frame', '{dune}', { day: '{day}', where: '{dune}' }],
      ],
      ['Players quit at {dune}. Make it easier?', 'Easier', 'Keep it hard', '{p}% stop there. Those who pass play twice as long.'],
    ],
    falls: [
      'judge',
      'Finding out why they fall at {dune}',
      ['Watched {n:90-400} runs', 'They look at the sun', 'Moved the sun', 'Falls down by a third', 'One player just likes falling'],
      [
        ['falls', 'All falls', { title: 'They fall at {dune}', sub: '{n} runs, last night' }],
        ['hump', 'How long a run lasts', { say: 'Most runs end at {dune}', mark: 'finished', x: ['0', '2', '4 min'], tail: 1, cut: 0.78 }],
        ['falls', 'After moving the sun', { title: 'A third fewer now', mark: 'better, not gone' }],
      ],
    ],
    play: [
      'judge',
      'Playing it {n:400-2000} times',
      ['Run {r:80-390}: stuck in a wall', 'Wall fixed', 'Best run 4 min 12', 'Bored at minute 3', 'Not bored anymore'],
      [
        ['frame', 'Run {r}', { say: 'New best' }],
        [
          'bars',
          'Where runs end',
          {
            say: 'The arch is unfair',
            rows: [
              ['broken arch', 41],
              ['third dune', 22],
              ['last climb', 17],
              ['salt flat', 8],
              ['finished', 12],
            ],
            unit: '%',
          },
        ],
        [
          'term',
          'A night of playing',
          {
            run: 'play --runs {n}',
            out: ['+finishes with one thumb', '+never falls through land', '!stuck in the arch, twice', '+saves the best run', '>{n} runs, 2 stuck'],
          },
        ],
      ],
    ],
    things: [
      'painter',
      'Hiding {n:5-40} lights in {dune}',
      ['Too easy', 'Put 3 in the air', 'One is a secret', 'Someone found the secret'],
      [
        ['level', 'Lights in {dune}', { day: '{day}' }],
        [
          'heat',
          'Which are found',
          { at: [2, 3, 3, 1.1], say: 'Nobody looks up', cols: ['start', '1 min', '2 min', '3 min', 'end'], rows: ['sky', 'high', 'low', 'sand'] },
        ],
        ['frame', 'A trail to follow', { day: '{day}', where: '{dune}', fly: 210 }],
      ],
    ],
    story: [
      'writer',
      'Writing the {n:3-9} words between levels',
      ['Cut 40 words', 'Read them aloud', 'Only 5 are needed', 'Kept the one about home'],
      [
        ['heads', 'Before {dune}', { list: ['The wind remembers', 'Run until the sand sings', 'Home is the other way', 'Do not look down yet'] }],
        ['frame', 'On the screen', { say: 'The wind remembers', where: '{dune}' }],
      ],
      ['Say anything at all between levels?', 'Five words', 'Nothing', 'Players skip it, but the ones who read it stay.'],
    ],
    night: [
      'painter',
      'Painting {dune} by night',
      ['Tried 14 blues', 'Moon was too big', 'Made it bigger', 'You can see the edge now', 'Matched the dusk level'],
      [
        ['ramps', 'Night colours', { tint: '#39406f', say: 'nothing darker than this' }],
        ['level', '{dune} at night', { day: 'night' }],
        ['frame', '{dune}, night', { day: 'night', where: '{dune}' }],
      ],
      ['Ship the night level today?', 'Ship', 'One more pass', 'It runs well. The towers are still plain.'],
    ],
    nightfind: [
      'judge',
      'Checking you can see {dune} at night',
      ['Dimmed my screen', 'Lost the edge twice', 'Asked for a rim of light', 'Now I can'],
      [
        ['frame', 'In sunlight, on a bus', { day: 'night', where: 'Screen at 20%' }],
        ['before', 'Edge of the dune', { a: 'Rim light', b: 'One pixel, warm', say: 'Falls at night down by half' }],
        [
          'lines',
          'Falls each night',
          {
            say: 'The rim light halved the falls',
            lines: [
              { name: 'night', from: 61, to: 29, bend: 0.6 },
              { name: 'day', from: 27, to: 25 },
            ],
            unit: '%',
            x: ['Mon', 'Thu', 'Sun'],
          },
        ],
      ],
    ],
    storm: [
      'painter',
      'Making the storm at {dune}',
      ['Too much sand', 'Half as much', 'It comes from the left', 'You hear it first'],
      [
        ['frame', 'Storm, too thick', { day: 'storm', where: '{dune}' }],
        ['code', 'wind.js', { snip: 'wind', say: 'the third is the big one' }],
        ['frame', 'Storm, {dune}', { day: 'storm', where: '{dune}', say: 'Hold on' }],
      ],
    ],
    wind: [
      'maker',
      'Writing the wind for {dune}',
      ['Gusts come in threes', 'Players learned it in 2 min', 'Nobody was told', 'Smoothed the ends'],
      [
        ['code', 'wind.js', { snip: 'wind' }],
        [
          'lines',
          'One minute of wind',
          { say: 'Two small, then a big one', lines: [{ name: 'wind', from: 30, to: 40, wob: 0.3 }], x: ['0', '30', '60 s'] },
        ],
        ['diff', 'Gusts in threes', { snip: 'wind' }],
      ],
    ],
    sand: [
      'painter',
      'Making the sand of {dune} glow at {day}',
      ['Added ripples', 'Too much like cloth', 'A few grains shine', 'Shadow is warm now'],
      [
        ['code', 'sand.glsl', { snip: 'sand', say: 'a few grains catch the sun' }],
        ['diff', 'Light on the sand', { snip: 'sand' }],
        ['frame', 'Sand at {day}', { day: '{day}', fly: 20 }],
      ],
    ],
    sky: [
      'painter',
      'Choosing the sky over {dune} at {day}',
      ['Tried 9 skies', 'Kept the quiet one', 'Sun sits lower', 'Matches the poster'],
      [
        ['ramps', 'Sky at {day}', { tint: '#d9694f', say: 'this one, for {dune}' }],
        ['frame', 'Sky at {day}', { day: '{day}', where: '{dune}' }],
      ],
    ],
    scarf: [
      'painter',
      'Drawing the scarf, turn {n:2-18}',
      ['18 frames', 'It leads the turn', 'Longer by a hand', 'It settles late'],
      [
        ['sprites', 'Turn {n}', { note: 'Too stiff' }],
        ['sprites', 'Turn {n}, looser', { note: 'It leads the turn' }],
        ['frame', 'In the game', { fly: 170 }],
      ],
      ['Can players choose their scarf colour?', 'Yes', 'Always red', 'Red reads best at night. Everyone asks for green.'],
    ],
    phone: [
      'keeper',
      'Making it run on {phone}',
      ['Was {f:21-39} frames a second', 'Fewer shadows', 'Nobody noticed', 'Now a steady 60', 'Stays cool in the hand'],
      [
        ['phone', '{phone}, before', { fps: 31, phone: '{dune}, dusk', note: 'Every gust drops frames' }],
        [
          'flame',
          'One frame',
          { say: 'Shadows cost half of each frame', names: ['frame', 'draw', 'land', 'shadow', 'sky', 'scarf', 'step', 'wind'], hot: 'shadow' },
        ],
        ['phone', '{phone}, now', { fps: 60, phone: '{dune}, dusk', note: 'Shadow drawn once, not 12 times' }],
      ],
    ],
    load: [
      'keeper',
      'Starting {dune} in 1.{n:1-9} seconds',
      ['It took 11', 'Loads the first dune only', 'The rest while you run', 'You never wait'],
      [
        [
          'bars',
          'What you wait for',
          {
            say: 'The sounds were most of the wait',
            rows: [
              ['sounds', 6.1],
              ['levels', 2.7],
              ['pictures', 1.4],
              ['code', 0.6],
            ],
            unit: ' s',
          },
        ],
        [
          'term',
          'Start, cold',
          { run: 'start --cold', out: ['first dune | 0.4 s', 'scarf | 0.1 s', 'play | 1.3 s', '+rest while running', '>1.3 s'] },
        ],
      ],
    ],
    noise: [
      'maker',
      'Recording {sound}',
      ['Used a bag of rice', 'Used real sand', 'Rice was better', 'Lower by a fifth'],
      [
        ['heard', '{sound}, take {n:2-30}', { say: 'the crunch' }],
        ['wavef', '{sound}', { say: 'Take {n}, rice' }],
        ['eq', '{sound}', { say: 'Softer at the top' }],
      ],
    ],
    tune: [
      'maker',
      'Writing music for {dune}',
      ['Three notes', 'Drums only when you fly', 'Took the drums out', 'Put them back quietly'],
      [
        ['score', 'For {dune}', { how: 'As if from far away', say: 'only when flying' }],
        ['tracks', '{dune}, layers', {}],
        ['wavef', '{dune}', { say: 'It follows your speed' }],
      ],
    ],
  },
};

export const film = {
  id: 'tide',
  name: 'The Long Tide',
  kind: 'film',
  work: 'film',
  tint: '#34597c',
  words: {
    scene: ['pier', 'storm', 'window', 'above', 'lighthouse', 'road', 'table', 'shore'],
    light: ['dawn', 'dusk', 'noon', 'night'],
    sound: ['rain on tin', 'the empty mooring', 'a kettle, far off', 'the bell buoy', 'wind in wire', 'her breathing'],
    lang: ['Portuguese', 'Finnish', 'Korean', 'Arabic', 'Polish', 'Welsh', 'Hindi'],
  },
  lead: ['Watching it from the start', 'Choosing the better ending', 'Asking for 4 minutes less', 'Keeping it quiet'],
  teams: [
    'Film',
    20,
    ['cut', 'script', 'boards'],
    [
      ['Edit', 52, ['cut', 'takes', 'ending'], [['Storm scene', 18, ['stormcut', 'takes']]]],
      ['Grade', 34, ['grade', 'match']],
      ['Sound', 36, ['sea', 'music', 'subs']],
      ['Poster', 18, ['poster', 'trailer']],
    ],
  ],
  topics: {
    cut: [
      'maker',
      'Cutting scene {no:3-94}',
      ['{s:4-31} seconds shorter', 'Tried it backwards', 'Kept the look away', 'Lost the door', 'Found the door again', 'It breathes now'],
      [
        ['takes', 'Scene {no}, all takes', { scene: '{scene}', no: '{no}' }],
        ['edit', 'Scene {no}', { scene: '{scene}', light: '{light}', no: '{no}', note: '{s} s shorter than yesterday' }],
        ['still', 'Scene {no}, the frame we end on', { scene: '{scene}', light: '{light}' }],
      ],
      ['Scene {no} is {s} seconds too long. Cut it?', 'Cut', 'Keep', 'It is beautiful, and it stops the story.'],
    ],
    takes: [
      'scout',
      'Choosing the take for scene {no:3-94}',
      ['Watched {n:14-60} takes', 'Take 9 has the wind', 'Take 11 has her hands', 'Go with 11'],
      [
        ['takes', 'Scene {no}', { scene: '{scene}', no: '{no}' }],
        ['still', 'Take 11', { scene: '{scene}', light: '{light}', say: '' }],
        ['script', 'What the page says', { note: 'take 11 is kinder' }],
      ],
    ],
    ending: [
      'maker',
      'Trying ending {n:2-9}',
      ['End on the sea', 'End on the lamp', 'Without music', 'Two people cried', 'One laughed'],
      [
        ['board', 'Ending {n}', { sub: 'Ending {n} of 9', no: 94 }],
        ['still', 'Last frame, ending {n}', { scene: 'shore', light: '{light}', say: '' }],
        ['edit', 'Ending {n}', { scene: 'shore', light: '{light}', no: 94, note: 'Without music' }],
      ],
      ['End on the sea or on the lamp?', 'The sea', 'The lamp', 'People stayed in their seats longer with the lamp.'],
    ],
    script: [
      'writer',
      'Rewriting page {pg:8-110}',
      ['Cut 3 lines', 'She says less now', 'He says nothing', 'Better'],
      [
        ['script', 'Page {pg}', {}],
        ['script', 'Page {pg}, shorter', { note: 'he should not answer' }],
        ['still', 'How it plays', { scene: '{scene}', light: '{light}' }],
      ],
    ],
    boards: [
      'painter',
      'Drawing scene {no:3-94}',
      ['6 frames', 'Too many boats', 'One boat', 'The camera waits'],
      [
        ['board', 'Scene {no}', { no: '{no}' }],
        ['board', 'Scene {no}, calmer', { no: '{no}', sub: 'Boards, third pass' }],
        ['still', 'As shot', { scene: '{scene}', light: '{light}' }],
      ],
    ],
    stormcut: [
      'maker',
      'Cutting wave {n:2-30} of the storm',
      ['Shorter shots', 'Now I am seasick', 'Held one for 9 seconds', 'That is the one'],
      [
        ['takes', 'Storm, wave {n}', { scene: 'storm', no: 41 }],
        ['edit', 'Storm', { scene: 'storm', light: 'storm', no: 41, note: 'One long shot in the middle' }],
        ['still', 'Wave {n}', { scene: 'storm', light: 'storm' }],
      ],
    ],
    grade: [
      'painter',
      'Grading scene {no:3-94}',
      ['Less green', 'Warmed the lamp', 'Black is black again', 'Skin looked ill, fixed'],
      [
        ['still', 'From the camera', { scene: '{scene}', light: 'noon', say: '' }],
        ['grade', 'Scene {no}', { scene: '{scene}', light: '{light}', look: 'Look {l:2-12}' }],
        ['still', 'Scene {no}, graded', { scene: '{scene}', light: '{light}', say: '' }],
      ],
      ['Darker or as it is for scene {no}?', 'Darker', 'Leave it', 'In a bright room the pier nearly disappears.'],
    ],
    match: [
      'judge',
      'Matching scene {no:3-94} to the one before',
      ['Sea was two colours', 'Same sea now', 'Clouds jump, slightly', 'Nobody will see it'],
      [
        ['grade', 'Scene {no}, matched', { scene: '{scene}', light: '{light}', look: 'Same sea' }],
        [
          'heat',
          'Light through the film',
          {
            at: [7, 1.5, 3, 3],
            say: 'It gets darker until minute 70',
            cols: ['0', '10', '20', '30', '40', '50', '60', '70', '80', '90'],
            rows: ['sky', 'sea', 'rooms', 'skin'],
          },
        ],
        ['takes', 'All neighbours', { scene: '{scene}', no: '{no}' }],
      ],
    ],
    sea: [
      'maker',
      'Placing {sound}',
      ['Came in too early', 'Moved it 8 frames', 'Now you feel it', 'Under the voice'],
      [
        ['heard', '{sound}', { say: 'here, before the cut' }],
        ['wavef', '{sound}', { say: 'Recorded on the real pier' }],
        ['edit', 'Scene {no:3-94}, sound', { scene: '{scene}', light: '{light}', note: '{sound}, 8 frames later' }],
      ],
      ['Rain or silence under the last line?', 'Rain', 'Silence', 'I tried both on six people. They split.'],
    ],
    music: [
      'maker',
      'Scoring scene {no:3-94}',
      ['One cello', 'No cello', 'One note of cello', 'It is enough'],
      [
        ['score', 'Scene {no}', { how: 'Barely', say: 'only one note' }],
        ['tracks', 'Scene {no}', {}],
        ['still', 'Where it starts', { scene: '{scene}', light: '{light}' }],
      ],
    ],
    subs: [
      'writer',
      'Subtitling it in {lang}',
      ['{n:200-990} lines', 'The joke does not travel', 'Found another joke', 'Two lines are too fast'],
      [
        [
          'sheet',
          'Lines in {lang}',
          {
            cols: ['Line', 'In', 'Out', 'A second'],
            rows: [
              ['Then listen.', '01:02', '01:04', '6'],
              ['Count them again.', '01:09', '01:11', '9'],
              ['You said an hour.', '01:15', '01:16', '17'],
              ['He left the lamp on.', '01:21', '01:24', '7'],
              ['It was never the storm.', '01:30', '01:33', '8'],
            ],
            warn: ['17'],
          },
        ],
        ['still', 'On screen', { scene: '{scene}', light: '{light}' }],
      ],
    ],
    poster: [
      'painter',
      'Drawing poster {n:2-40}',
      ['Smaller title', 'Bigger title', 'No faces', 'You can read it from the bus'],
      [
        ['poster', 'Poster {n}', { scene: '{scene}', light: '{light}' }],
        ['poster', 'Poster {n}, quieter', { scene: '{scene}', light: 'dusk' }],
        [
          'heads',
          'The line under the title',
          { list: ['It comes back for everyone', 'Six hours, then it changes its mind', 'Count the boats', 'The sea keeps what you say'] },
        ],
      ],
      ['Print poster {n}?', 'Print it', 'One more pass', '400 copies, ready on Friday.'],
    ],
    trailer: [
      'maker',
      'Making the {n:15-60} second trailer',
      ['Starts with the bell', 'No voice', 'Shows too much', 'Took out the ending'],
      [
        ['board', 'Trailer, {n} s', { sub: '{n} seconds, no voice' }],
        ['edit', 'Trailer', { scene: '{scene}', light: 'dusk', note: '{n} s exactly' }],
        ['still', 'Last frame', { scene: 'lighthouse', light: 'night', say: 'This winter' }],
      ],
      ['Put the trailer online?', 'Ship', 'One more pass', 'Everyone who saw it asked what happens to the boat.'],
    ],
  },
};

export const flood = {
  id: 'flood',
  name: 'Flood map',
  kind: 'data',
  work: 'map',
  look: 'map',
  tint: '#2f7fb5',
  words: {
    river: ['the Alder', 'the Mill beck', 'the Long Water', 'the Tannery cut', 'the Otter', 'the Upper Wend', 'the Black burn', 'the Low Wend'],
    street: ['Mill Lane', 'Lowgate', 'Tanner Row', 'Bridge End', 'Duck Street', 'the school road', 'Weir Close', 'Chapel Steps'],
  },
  lead: ['Agreeing on one map', 'Asking what if it rains twice', 'Sending two back to the gauges', 'Reading every warning'],
  teams: [
    'Flood',
    18,
    ['map', 'old', 'rain'],
    [
      ['Rivers', 56, ['gauge', 'model', 'rain'], [['Upper valley', 24, ['gauge', 'gate']]]],
      ['Streets', 40, ['road', 'homes', 'map']],
      ['Warnings', 26, ['warn', 'walk']],
    ],
  ],
  topics: {
    map: [
      'maker',
      'Drawing the water on {street}',
      ['Raised it 10 cm', '{n:12-90} more homes wet', 'The school stays dry', 'Checked with a photo', 'Photo agrees'],
      [
        ['flood', '{street} at 3 m', { say: '{street}', sub: 'Water at 3.0 m, {n} homes wet', level: 0.4 }],
        ['flood', '{street} at 5 m', { say: '{street}, worst case', sub: 'Water at 5.0 m, 312 homes wet', level: 0.52 }],
        [
          'sheet',
          'Homes that get wet',
          {
            cols: ['Street', 'Homes', 'At 3 m', 'At 5 m'],
            rows: [
              ['{street}', 88, 12, 71],
              ['Canal Side', 64, 31, 64],
              ['Orchard Rise', 51, 0, 4],
              ['Ferry Yard', 37, 22, 37],
              ['Hill Foot', 72, 0, 19],
            ],
            sum: ['All', 312, 65, 195],
            warn: ['64', '37'],
          },
        ],
      ],
      ['Warn the whole valley or only the banks?', 'Whole valley', 'Only the banks', 'Two streets sit between the two answers.'],
    ],
    gauge: [
      'scout',
      'Measuring {river}',
      ['Reads every 5 minutes', 'Gauge {g:3-90} was stuck', 'A duck was on it', 'Up {c:4-38} cm since noon', 'Matches the old mark'],
      [
        [
          'lines',
          '{river} today',
          {
            say: '{river} is up {c} cm since noon',
            lines: [
              { name: 'today', from: 1.1, to: 2.7, bend: 2, wob: 0.02 },
              { name: 'usual', from: 1.1, to: 1.2, wob: 0.02 },
            ],
            unit: ' m',
            max: 3.4,
            limit: 3,
            limitSay: 'over the bank',
            x: ['06:00', '12:00', '18:00'],
          },
        ],
        [
          'sheet',
          'Gauges on {river}',
          {
            cols: ['Gauge', 'Now', 'Noon', 'Change'],
            rows: [
              ['Weir top', '2.71', '2.40', '+0.31'],
              ['Mill', '2.12', '1.98', '+0.14'],
              ['Footbridge', '1.88', '1.71', '+0.17'],
              ['Old pump', '0.40', '0.40', '0.00'],
              ['Mouth', '1.32', '1.20', '+0.12'],
            ],
            warn: ['0.00', '+0.31'],
          },
        ],
        [
          'term',
          'Reading {river}',
          { run: 'read {river}', out: ['+gauge 12 | 2.71 m', '+gauge 13 | 2.12 m', '!gauge {g} | stuck', '+gauge 15 | 1.88 m', '>1 stuck'] },
        ],
      ],
      ['The bridge gauge is a year old. Use it?', 'Use it', 'Find newer', 'It reads 6 cm lower than its neighbours.'],
    ],
    model: [
      'maker',
      'Teaching the model {river}',
      ['Off by 40 cm', 'It forgot the weir', 'Off by 9 cm', 'Off by {e:2-7} cm', 'Good enough to warn'],
      [
        ['code', 'river.py', { snip: 'river', say: 'spill sooner' }],
        [
          'lines',
          'Model and real, {river}',
          {
            say: 'The model is off by {e} cm now',
            lines: [
              { name: 'real', from: 1, to: 2.9, peak: 3.3, when: 0.7, wob: 0.03 },
              { name: 'model', from: 1.05, to: 2.8, peak: 3.2, when: 0.71, wob: 0.03 },
            ],
            unit: ' m',
            x: ['Mon', 'Wed', 'Fri'],
          },
        ],
        ['diff', 'Warn at 15 cm, not 50', { snip: 'river' }],
      ],
    ],
    rain: [
      'scout',
      'Watching the rain over {river}',
      ['46 mm in 2 hours', 'Moves east', 'It turned back', 'Heaviest at 03:40'],
      [
        ['rain', 'Rain at 02:00', { say: 'Heaviest at 02:10' }],
        ['rain', 'Rain at 03:40', {}],
        [
          'heat',
          'Rain by hour',
          {
            at: [4, 5, 0.9, 1.6],
            say: 'Friday night is the one to watch',
            cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            rows: ['00', '04', '08', '12', '16', '20'],
          },
        ],
      ],
    ],
    gate: [
      'keeper',
      'Checking the gate on {river}',
      ['Opens in 4 minutes', 'Stuck at half', 'Someone oiled it', 'Opens in 90 seconds'],
      [
        [
          'lines',
          'Water behind the gate',
          {
            say: 'Opening at 04:00 saves 60 cm',
            lines: [
              { name: 'open at 4', from: 2.1, to: 2.4, wob: 0.02 },
              { name: 'stay shut', from: 2.1, to: 3.5, bend: 1.6, wob: 0.02 },
            ],
            unit: ' m',
            limit: 3.1,
            limitSay: 'over the top',
            x: ['00:00', '04:00', '08:00'],
          },
        ],
        ['sources', 'Did it open last time?', {}],
      ],
      ['Open the gate on {river} at 04:00?', 'Open it', 'Wait', 'Lowgate loses its cellars. Mill Lane stays dry.'],
    ],
    road: [
      'maker',
      'Finding a dry way out of {street}',
      ['Two roads stay dry', 'One has a locked gate', 'Asked for the key', 'Bus fits, truck does not'],
      [
        ['flood', 'Way out of {street}', { say: 'Out of {street}, dry', sub: '1.4 km, room for a bus', level: 0.46 }],
        ['reach', 'On foot', { say: 'Hall reached in 15 min', sub: 'From {street}, with a pushchair' }],
      ],
    ],
    homes: [
      'scout',
      'Counting the ground floors on {street}',
      ['{n:20-90} doors', '11 have steps', '3 people cannot use stairs', 'Told Warnings'],
      [
        [
          'sheet',
          '{street}, door by door',
          {
            cols: ['Door', 'Step', 'People', 'Needs help'],
            rows: [
              ['No. 1', '40 cm', 2, 'no'],
              ['No. 3', 'none', 4, 'yes'],
              ['No. 5', '15 cm', 1, 'yes'],
              ['No. 7', 'none', 3, 'no'],
              ['No. 9', '60 cm', 2, 'no'],
              ['No. 11', 'none', 1, 'yes'],
            ],
            warn: ['yes'],
          },
        ],
        [
          'bars',
          'Lowest doors',
          {
            say: 'Three doors go under first',
            rows: [
              ['No. 11', 41],
              ['No. 3', 38],
              ['No. 7', 30],
              ['No. 5', 12],
              ['No. 1', 4],
            ],
            unit: ' cm of water',
          },
        ],
      ],
    ],
    warn: [
      'writer',
      'Writing the warning for {street}',
      ['Cut it to 12 words', 'No "please be advised"', 'Read it to a ten-year-old', 'She knew what to do'],
      [
        [
          'heads',
          'For {street}',
          {
            list: [
              'Water by 6. Move upstairs now.',
              'Take the hill road. Not the bridge.',
              'It will pass by noon.',
              'Knock on your neighbour’s door',
            ],
          },
        ],
        [
          'screen',
          'On the phone',
          { screen: 'late', say: 'It says what to do first', points: ['12 words', 'Works without signal', 'Reads itself aloud'] },
        ],
        [
          'doc',
          'Warning, {street}',
          {
            head: 'Water reaches {street} by six',
            body: [
              'Move people and medicine upstairs now.',
              '-Residents are advised to exercise caution.',
              '+Leave by the hill road. The bridge will be under water.',
              'It should drop by noon.',
            ],
          },
        ],
      ],
      ['Send this warning to {street}?', 'Send it', 'Let me read it', 'It reaches {n:120-900} phones at once.'],
    ],
    walk: [
      'judge',
      'Walking the way out from {street}',
      ['14 minutes', 'Dark by the wall', 'Asked for one lamp', '12 minutes with the lamp'],
      [
        ['reach', 'From {street}', { say: 'Everyone is dry in 15 min' }],
        [
          'story',
          'What we tried',
          {
            say: 'Four walks from {street}',
            sub: 'Each one a little faster',
            events: [
              ['Walk 1', '21 min, wrong turn'],
              ['Walk 2', '17 min, gate locked', 1],
              ['Walk 3', '14 min, too dark'],
              ['Walk 4', '12 min, with a lamp'],
            ],
          },
        ],
      ],
    ],
    old: [
      'scout',
      'Comparing {street} with the flood of 1998',
      ['Found the photos', 'Marks on the church wall', 'Water was higher then', 'By 22 cm'],
      [
        [
          'scan',
          'Letter from 1998',
          {
            from: 'Valley Water Board',
            date: '4 November 1998',
            body: [
              'To all houses on {street},',
              'The water reached the third step',
              '*at ten minutes past four in the morning.*',
              'We thank everyone who carried the piano.',
            ],
            stamp: 'FILED',
            say: '3rd step = 71 cm!',
          },
        ],
        [
          'lines',
          '1998 and now',
          {
            say: 'We are 22 cm below 1998, so far',
            lines: [
              { name: 'now', from: 1.2, to: 2.9, bend: 1.4 },
              { name: '1998', from: 1.3, to: 3.1, bend: 1.3 },
            ],
            unit: ' m',
            x: ['1 Nov', '3 Nov', '5 Nov'],
          },
        ],
      ],
    ],
  },
};

export const sky = {
  id: 'sky',
  name: 'Night sky',
  kind: 'science',
  look: 'sky',
  tint: '#4b4f8c',
  words: {
    field: ['field 2210', 'field 1874', 'field 3051', 'field 4419', 'field 907', 'field 5120', 'field 6033', 'field 1188'],
    thing: ['a slow dot', 'a faint pair', 'something orange', 'a dot with a tail', 'a quick one', 'two dots, or one'],
  },
  lead: ['Deciding what is worth a night', 'Throwing out satellites', 'Comparing three nights', 'Asking for one more look'],
  teams: [
    'Sky',
    12,
    ['orbit', 'report'],
    [
      ['Moving dots', 48, ['dot', 'path', 'skycode']],
      ['Cleaning', 34, ['clean', 'planet']],
      ['Names', 16, ['name', 'orbit']],
    ],
  ],
  topics: {
    dot: [
      'scout',
      'Following {thing} in {field}',
      ['Moved 4″ in an hour', 'Not a satellite', 'Lost it in cloud', 'There it is again', 'Not in any list'],
      [
        ['stars', '{field}, 22:10', { say: 'here', num: '{thing}' }],
        ['stars', '{field}, 23:10', { trail: 1 }],
        [
          'lines',
          'Where it went',
          {
            say: 'It moves like something close',
            lines: [
              { name: 'the dot', from: 0, to: 16, wob: 0.01 },
              { name: 'stars', from: 0, to: 0.4, wob: 0.01 },
            ],
            unit: '″',
            max: 20,
            x: ['22:00', '00:00', '02:00'],
          },
        ],
        ['orbit', 'If it goes round the sun', {}],
      ],
      ['One dot moved in {field}. Look again tonight?', 'Look again', 'Skip it', 'It costs 40 minutes of the plan.'],
    ],
    path: [
      'maker',
      'Working out the path of dot {n:3-90}',
      ['3 nights are enough', '6.2 years a turn', 'It misses us', 'By a lot', 'Checked it by hand'],
      [
        ['orbit', 'Dot {n}', { say: '{y:3-9} years a turn', note: 'Misses us by {m:8-40} moons' }],
        [
          'term',
          'Path of dot {n}',
          { run: 'path {n} --nights 3', out: ['+night 1 fits', '+night 2 fits', '+night 3 fits', 'closest | {m} moons', '>it misses us'] },
        ],
      ],
    ],
    skycode: [
      'maker',
      'Finding dots in {field} {x:2-9} times faster',
      ['Compares 4 photos at once', 'Birds are not planets', 'Fixed the birds', '60,000 photos a night'],
      [
        ['code', 'moving.py', { snip: 'sky' }],
        ['diff', 'Ask all four photos', { snip: 'sky' }],
        [
          'bars',
          'What it found last night',
          {
            say: 'Mostly satellites. Two that are not',
            rows: [
              ['satellites', 611],
              ['planes', 84],
              ['known rocks', 40],
              ['birds', 9],
              ['new', 2],
            ],
            best: 4,
          },
        ],
      ],
    ],
    clean: [
      'keeper',
      'Cleaning {n:900-9000} photos of {field}',
      ['Took out the moon', 'One hot pixel', 'Dust on the mirror', 'Sent a photo of the dust'],
      [
        ['stars', '{field}, as it came', { say: 'dust, not a star', num: 'top left' }],
        ['stars', '{field}, clean', { say: 'now you see it', num: 'as faint as a candle on the moon' }],
        ['hump', 'How sharp each photo is', { say: 'Cloud ruined 1 in 6', mark: 'thrown away', x: ['sharp', '', 'soft'] }],
      ],
      ['Delete 40 GB of cloudy photos?', 'Allow', 'Keep them', 'Nobody has opened them since March.', 'allow'],
    ],
    planet: [
      'judge',
      'Checking a dip in star {n:100-990}',
      ['Dims every 9 days', 'Not a spot', 'Not a second star', 'Looks like a planet'],
      [
        ['dip', 'Star {n}', {}],
        ['spectrum', 'Its light', { say: 'There is water in its light' }],
        [
          'sources',
          'Could it be something else?',
          {
            say: 'Four other stories, none fit',
            list: [
              ['A dark spot', 'Would drift. It does not', 'no'],
              ['A second star', 'Dip is too shallow', 'no'],
              ['Our own camera', 'Neighbours stay bright', 'no'],
              ['A planet', 'Every 9.1 days, always the same', 'yes'],
            ],
          },
        ],
      ],
      ['Star {n} may have a planet. Tell other telescopes?', 'Send it', 'Wait', 'If we wait, someone else may see it on Thursday.'],
    ],
    name: [
      'writer',
      'Naming what we found in {field}',
      ['No heroes', 'No more swans', 'Asked a school', 'They chose "Button"'],
      [
        ['heads', 'Names for {thing}', { list: ['Button', 'Little Lantern', 'Gravel', 'The Late One'] }],
        ['stars', 'Button', { say: 'Button', num: 'named by a school' }],
      ],
      ['Call it "Button"?', 'Yes', 'Ask again', 'A class of nine-year-olds voted, 21 to 4.'],
    ],
    orbit: [
      'maker',
      'Planning tonight for {field}',
      ['Moon sets at 1', 'Clouds at 2', 'Moved it to 4', 'Room for one more'],
      [
        [
          'heat',
          'Tonight',
          {
            at: [7.5, 2, 1.6, 3],
            say: 'Best sky from 03 to 05',
            cols: ['21', '22', '23', '00', '01', '02', '03', '04', '05'],
            rows: ['north', 'east', 'south', 'west', 'above'],
          },
        ],
        [
          'sheet',
          'Tonight, by the hour',
          {
            cols: ['Field', 'Start', 'Photos', 'Why'],
            rows: [
              ['2210', '21:40', 60, 'the dot'],
              ['907', '22:50', 40, 'new'],
              ['4419', '01:10', 90, 'the dip'],
              ['1188', '03:00', 120, 'dark sky'],
              ['3051', '04:40', 60, 'last look'],
            ],
          },
        ],
      ],
      ['Clouds at 2. Move the plan to 4?', 'Move it', 'Keep 2', 'At 4 the dot is low, but the sky is clear.'],
    ],
    report: [
      'writer',
      'Writing up what night {n:12-190} found',
      ['One page', 'Started with the dot', 'Took out "novel"', 'Added how sure we are'],
      [
        ['paper', 'A slow dot, seen three times', { by: 'Draft for the others', say: 'say how sure we are' }],
        [
          'doc',
          'Last night',
          {
            head: 'Two new things, one of them odd',
            body: [
              'We took 60,214 photos and kept 51,002.',
              '*Two dots are in no list.*',
              'One goes round the sun every six years. We are not sure of the other.',
            ],
          },
        ],
      ],
    ],
  },
};

export const bus = {
  id: 'bus',
  name: 'Night bus',
  kind: 'code',
  work: 'app',
  tint: '#2f8fc4',
  words: {
    line: ['line 4', 'line 9', 'line 12', 'line 17', 'line 31'],
    stop: ['Fairground', 'Mill Lane', 'Hospital', 'Harbour', 'Old Baths', 'Glassworks', 'Linden Sq', 'Quarry', 'Eastgate'],
  },
  lead: ['Trying it at a real stop', 'Taking out two buttons', 'Asking drivers', 'Choosing one map'],
  teams: [
    'Bus',
    16,
    ['network', 'late'],
    [
      ['Rider app', 48, ['next', 'way', 'nextcode', 'reader'], [['Tickets', 16, ['ticket']]]],
      ['Do they pay?', 26, ['late', 'times', 'network'], [], 'research'],
    ],
  ],
  topics: {
    next: [
      'painter',
      'Drawing the screen for {stop}',
      ['Bigger minutes', 'Works with gloves', 'Reads in the rain', 'Took out the logo', 'One thumb is enough'],
      [
        ['screen', '{stop}, first try', { screen: 'next', stop: '{stop}', say: 'You can read it while running' }],
        ['app', '{stop}, three ways', { screen: 'next', stop: '{stop}' }],
        ['before', 'Old and new', { a: '4 min', b: 'North Pier, from {stop}', say: 'Found in 2 seconds, was 11' }],
      ],
      ['Show minutes or the clock time?', 'Minutes', 'Clock', 'At night people trust the clock. By day, minutes.'],
    ],
    way: [
      'maker',
      'Building "take me home" from {stop}',
      ['One button', 'It asks nothing', 'Knows the last bus', 'Walks you past lights'],
      [
        [
          'screen',
          'Home from {stop}',
          {
            screen: 'way',
            stop: '{stop}',
            say: 'One button. It asks nothing.',
            points: ['Prefers lit streets', 'Knows the last bus', 'Tells you when to get off'],
          },
        ],
        ['reach', 'Lit streets round {stop}', { say: 'Prefers streets with lamps', sub: '{stop}, after 23:00' }],
        ['app', 'Going home', { screen: 'way', stop: '{stop}' }],
      ],
      ['Good enough to ship?', 'Ship', 'One more pass', '"Take me home" worked on 47 of 50 trips.'],
    ],
    nextcode: [
      'maker',
      'Making the minutes true for {line}',
      ['Counts the lights', 'Counts the crowd', 'Off by {e:10-50} seconds', 'Never says "now" and lies'],
      [
        ['code', 'next.ts', { snip: 'route' }],
        ['hump', 'How wrong we are', { say: 'Now off by {e} seconds, not minutes', mark: 'people give up', x: ['0', '1', '2 min'] }],
        ['diff', 'Count lights and people', { snip: 'route' }],
      ],
    ],
    reader: [
      'judge',
      'Using it without looking, {line}',
      ['Eyes closed', 'It says too much', 'It says the stop first', 'I got home'],
      [
        [
          'screen',
          'Heard, not seen',
          { screen: 'late', say: 'It says the stop first', points: ['Under 2 seconds', 'No "button, button"', 'Works in a pocket'] },
        ],
        [
          'term',
          'Read aloud',
          {
            run: 'say {line}',
            out: ['+stop first | 0.4 s', '+then minutes | 0.9 s', '!says "icon" once', '+says when to stand up | 60 s before', '>1 left'],
          },
        ],
      ],
    ],
    ticket: [
      'maker',
      'Making tickets for {line} open in 0.{n:3-9} seconds',
      ['Works with no signal', 'Brighter by itself', 'Broke at midnight', 'Midnight is fixed'],
      [
        [
          'screen',
          'Day ticket',
          { screen: 'ticket', say: 'Opens by itself at the door', points: ['No signal needed', 'Full brightness', 'Counts down softly'] },
        ],
        [
          'term',
          'Tickets at midnight',
          {
            run: 'test tickets --at 23:59',
            out: ['+opens with no signal', '+same after midnight', '+cannot be used twice', '+survives a cracked screen', '>all 48 pass'],
          },
        ],
        ['app', 'All tickets', { screen: 'ticket' }],
      ],
      ['Good enough to ship?', 'Ship', 'One more pass', 'Tickets passed 48 of 48, also at midnight.'],
    ],
    late: [
      'scout',
      'Finding why {line} is late',
      ['Late on Tuesdays', 'The ferry empties at 5', 'Waits at {stop}', 'It is one traffic light'],
      [
        [
          'heat',
          '{line}, minutes late',
          {
            at: [1.5, 5.5, 1.1, 1.1],
            say: 'Late on market days, from four to six',
            cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            rows: ['06', '08', '10', '12', '14', '16', '18', '20'],
          },
        ],
        ['network', '{line}', { say: 'It waits at {stop}', sub: '{m:3-9} minutes, one traffic light', only: 1 }],
        [
          'doc',
          'Why {line} is late',
          {
            head: '{line} is late because of one light',
            body: [
              'The light at {stop} stays red for 94 seconds.',
              'Six buses an hour wait there.',
              '+Give buses 20 seconds more, from four to six.',
            ],
          },
        ],
      ],
      ['Ask the city to change one light?', 'Send it', 'Let me read it', '{line} would gain {m} minutes at {stop}.'],
    ],
    times: [
      'maker',
      'Setting the night times for {line}',
      ['Every 12 minutes', 'Last one at 01:40', 'Waits for the cinema', 'Nobody stands alone'],
      [
        ['times', '{stop}', { stop: '{stop}' }],
        [
          'sheet',
          '{line}, night',
          {
            cols: ['Stop', 'First', 'Every', 'Last'],
            rows: [
              ['North Pier', '22:04', '12 min', '01:28'],
              ['{stop}', '22:11', '12 min', '01:35'],
              ['Hospital', '22:19', '12 min', '01:43'],
              ['Quarry', '22:30', '20 min', '01:50'],
              ['Depot', '22:41', '20 min', '02:02'],
            ],
          },
        ],
        ['network', 'At one in the morning', { say: 'Three lines still run', sub: 'All meet at Linden Sq' }],
      ],
      ['One more bus at 02:00 for {line}?', 'Spend it', 'Not now', '38 a night. {n:6-20} people walk home without it.'],
    ],
    network: [
      'painter',
      'Redrawing the map around {stop}',
      ['Fewer bends', '{stop} moved left', 'Names never cross a line', 'Drivers like it'],
      [
        ['network', 'Map, version {v:2-30}', {}],
        ['network', 'Map, version {v}b', { say: 'Straighter past {stop}', sub: '9 bends fewer' }],
      ],
    ],
  },
};
