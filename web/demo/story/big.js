// Four projects. A topic is [role, task, log, shots, ask?]; {name} picks from `words`, {n:3-40} a number that
// stays the same for that one agent. A shot is [kind, title, words and numbers for the painter].
export const game = {
  id: 'dunes',
  name: 'Dune Runner',
  kind: 'game',
  work: 'game',
  tint: '#e07a3f',
  words: {
    dune: ['the first dune', 'the third dune', 'the dry well', 'the long slope', 'the old arch', 'the last climb', 'the salt flat', 'the ruins'],
    day: ['dusk', 'dawn', 'night', 'noon', 'storm'],
    phone: ['a 4-year-old phone', 'the cheapest phone we have', 'a cracked tablet', 'a phone with 9% battery', 'a very big phone'],
    sound: ['sand', 'the scarf', 'landing', 'distant bells', 'the big gust', 'sliding'],
  },
  lead: ['Playing everyone’s build', 'Choosing what to cut', 'Making it one game', 'Sending three back'],
  teams: ['Game', 20, ['glide', 'play', 'level', 'phone', 'storm', 'noise', 'sand']],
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
  teams: ['Film', 24, ['cut', 'grade', 'sea', 'poster', 'script', 'boards', 'music', 'trailer']],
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
    grade: [
      'painter',
      'Grading scene {no:3-94}',
      ['Less green', 'Warmed the lamp', 'Black is black again', 'Skin looked green, fixed'],
      [
        ['still', 'From the camera', { scene: '{scene}', light: 'noon', say: '' }],
        ['grade', 'Scene {no}', { scene: '{scene}', light: '{light}', look: 'Look {l:2-12}' }],
        ['still', 'Scene {no}, graded', { scene: '{scene}', light: '{light}', say: '' }],
      ],
      ['Darker or as it is for scene {no}?', 'Darker', 'Leave it', 'In a bright room the pier nearly disappears.'],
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
    river: ['the Alder', 'the Mill beck', 'the Long Water', 'the Tannery cut', 'the Otter', 'the Upper Wend', 'the Black beck', 'the Low Wend'],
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
      'Comparing {street} with the great flood',
      ['Found the photos', 'Marks on the church wall', 'Water was higher then', 'By 22 cm'],
      [
        [
          'scan',
          'A letter from then',
          {
            from: 'Valley Water Board',
            date: '4 November',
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
          'Then and now',
          {
            say: 'We are 22 cm below that one, so far',
            lines: [
              { name: 'now', from: 1.2, to: 2.9, bend: 1.4 },
              { name: 'then', from: 1.3, to: 3.1, bend: 1.3 },
            ],
            unit: ' m',
            x: ['1 Nov', '3 Nov', '5 Nov'],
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
