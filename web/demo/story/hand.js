// A light hand, printed at home, that a child can choose the colour of. The format is the one of big.js.
export const hand = {
  id: 'hand',
  name: 'A new hand',
  kind: 'object',
  work: 'hand',
  tint: '#e0627a',
  words: {
    // a finger, and its number for the painter
    item: ['the index finger', 'the middle finger', 'the ring finger', 'the little finger', 'the thumb'],
    thing: ['0', '1', '2', '3', '4'],
    holds: ['pear', 'ball', 'pencil'],
    small: ['a door key', 'a cup of tea', 'a school bag', 'a zip', 'a wet spoon', 'a bicycle bell'],
    joint: ['knuckle', 'middle joint', 'tip'],
    like: [
      'like a leaf stem',
      'with nothing sticking out',
      'that packs flat',
      'that looks fast',
      'with a thumb that leads',
      'made of five sweeps',
      'a child would pick',
    ],
    col: ['Tangerine', 'Swimming pool', 'Frog', 'Lemon', 'Midnight'],
    stuff: ['oak', 'wool', 'wet glass', 'brick', 'corduroy', 'a tennis ball'],
    place: ['the wrist', 'the knuckles', 'the thumb joint', 'the dial'],
    day: ['at breakfast', 'on a school morning', 'in a rainy garden', 'on the swings', 'while baking', 'on a long car ride', 'at piano practice'],
    when: ['running', 'rain', 'one-handed mornings', 'hot days', 'climbing', 'sleeves'],
    ask: ['two softer pads', 'thinner layers', 'a quicker turn', 'ten spare pins', 'a warmer plate', 'one part in clear'],
    age: ['4', '6', '9', '12'],
    step: ['the first pin', 'threading the cord', 'the soft pads', 'the dial', 'the sleeve', 'closing the palm', 'trying it on'],
  },
  lead: [
    'Making it lighter than a shoe',
    'Holding it all day',
    'Sending two joints back',
    'Asking: would you wear it?',
    'Keeping the parts under 50',
  ],
  teams: [
    'Hand',
    24,
    ['sketch', 'build', 'grow', 'shop', 'guide'],
    [
      ['Fingers', 108, ['cord', 'joint', 'curl', 'sheets', 'bolt'], [['Printing', 36, ['bed', 'split', 'code']]]],
      ['Grip', 68, ['hold', 'press', 'pads', 'day', 'order']],
      ['Fit', 46, ['scan', 'air', 'palm', 'strap']],
      ['Colours', 26, ['vote', 'match', 'pose', 'naming']],
    ],
  ],
  topics: {
    sketch: [
      'painter',
      'Sketching a hand {like}',
      ['Drew my own first', 'Page {n:4-60}', 'The wrist is too thick', 'Thinner, and it got prettier', 'Asked Fingers if it bends', 'It bends'],
      [
        ['sketch', 'A hand {like}', { col: '{col}', notes: ['thinner here', 'the thumb leads', '{like}'] }],
        ['sketch', 'Page {n}', { col: '{col}', thing: '{holds}', notes: ['wraps, does not pinch', 'room for a {holds}', 'keep this line'] }],
        ['grasp', 'From page {n}', { col: '{col}', thing: 'none', say: ' ' }],
      ],
      ['Go with the thin wrist?', 'Thin', 'Show me both', 'It looks lighter than it is. It holds 60 N either way.'],
    ],
    build: [
      'maker',
      'Building hand number {n:4-29}',
      ['41 parts on a cloth', 'One pin missing', 'It was under the cloth', 'Threaded five cords', 'It waved at me', '19 minutes, start to end'],
      [
        ['laid', '41 parts, hand {n}', { col: '{col}' }],
        ['apart', 'Hand {n}, before the pins', { whole: 1, col: '{col}' }],
        ['grasp', 'Hand {n}', { col: '{col}', thing: '{holds}' }],
      ],
    ],
    grow: [
      'maker',
      'Fitting one design to age {age}',
      [
        'Scaled everything',
        'The pins got fat',
        'Pins keep their size now',
        'Only {k:9-14} parts change',
        'Old cords still fit',
        'It grows in an evening',
      ],
      [
        ['grow', 'One hand, four ages', { say: 'It grows, the pins do not', col: '{col}' }],
        ['code', 'grow.js', { snip: 'cord', say: 'pins stay 2 mm' }],
        ['sheet', 'Sizes', { cols: ['Age', 'Wide', 'Long', 'Parts new', 'Grams'], rows: [['4', '49 mm', '115 mm', 14, 96], ['6', '56 mm', '122 mm', 14, 118], ['9', '64 mm', '128 mm', 13, 149], ['12', '73 mm', '135 mm', 13, 187]], fx: '=B3*0.51+28' }], // prettier-ignore
        ['draft', 'Age {age}, all sides', { of: 'hand' }],
      ],
      ['Can we print a size between 6 and 9?', 'Yes, add it', 'Four is enough', 'Three children fall right between. It is one more file.'],
    ],
    shop: [
      'writer',
      'Asking the print shop for {ask}',
      ['Found their list', 'Asked for {ask}', 'Took out three thank-yous', 'Put one back', 'One page'],
      [
        [
          'heads',
          'First line',
          { list: ['Forty pads, softer please', 'A small order for a small hand', 'We are back, with better holes', 'About those layers'] },
        ],
        [
          'letter',
          'To the print shop',
          {
            date: 'Tuesday',
            body: [
              'Dear print shop,',
              'The last box was lovely. The layers are so thin that we had to look twice.',
              'For the next one we need {ask}. The drawing is on the back.',
              'There is no hurry before Friday.',
              'Thank you, from all of us at the small hand.',
            ],
          },
        ],
      ],
      ['Send this letter to the print shop?', 'Send it', 'Let me read it', 'It asks for {ask}, nothing else.'],
    ],
    guide: [
      'writer',
      'Writing the page about {step}',
      ['Built it from my own page', 'Got stuck at line 3', 'Moved the picture up', 'My “obviously” was not', 'A ten-year-old followed it'],
      [
        ['apart', 'The picture for {step}', { finger: '{thing}', col: '{col}', say: 'Click, click, pin' }],
        [
          'doc',
          'How to: {step}',
          {
            head: 'How to: {step}',
            by: 'Page {n:3-14} of 14',
            body: [
              'Lay the parts out as in the picture.',
              '-Obviously, the short side faces down.',
              '+The short side faces you.',
              'Push until it clicks. Then stop.',
            ],
          },
        ],
      ],
    ],
    cord: [
      'judge',
      'Pulling the cord of {item} {n:200-4000} times',
      ['Slack until 9 mm', 'It sticks at {f:11-16} N', 'Rounded the channel', 'Pulls smooth now', 'Waxed it anyway', 'Cord {k:2-9} did not break'],
      [
        [
          'lines',
          'Pull on {item}, first',
          { say: 'It sticks halfway', sub: '{item}, pull in newtons', lines: [{ name: 'pull', from: 2, to: 13, peak: 19, when: 0.52, wide: 0.08, wob: 0.012 }], unit: ' N', x: ['open', 'half', 'closed'], src: '{n} pulls' }, // prettier-ignore
        ],
        ['section', 'Where it rubbed', { col: '{col}', mark: 'It rubbed right here' }],
        [
          'lines',
          'Pull on {item}, now',
          {
            say: 'Round the channel, and it runs',
            sub: '{item}, pull in newtons',
            lines: [
              { name: 'now', from: 2, to: 11, bend: 1.3, wob: 0.008 },
              { name: 'before', from: 2, to: 13, peak: 19, when: 0.52, wide: 0.08, wob: 0.012 },
            ],
            unit: ' N',
            x: ['open', 'half', 'closed'],
            src: '{n} pulls',
          },
        ],
        ['curl', '{item}, closing', { finger: '{thing}', col: '{col}', say: 'One pull, three joints' }],
      ],
    ],
    joint: [
      'maker',
      'Shaping the {joint} of {item}',
      ['Clicks when it closes', 'Took off 0.{k:2-6} mm', 'Now it rattles', 'Put 0.1 back', 'Quiet', 'Bends to {f:78-95} degrees'],
      [
        ['section', 'The {joint}, cut open', { col: '{col}', mark: '0.{k} mm of room' }],
        ['apart', '{item}, apart', { finger: '{thing}', col: '{col}', say: '{item}, taken apart' }],
        ['draft', '{item}, version {v:3-22}', { finger: '{thing}', say: 'The {joint}: 0.{k} mm less' }],
      ],
      ['Use one joint for all five fingers?', 'One for all', 'Keep two kinds', 'Fewer parts to lose. The little finger gets a bit thick.'],
    ],
    curl: [
      'maker',
      'Teaching {item} to close from the {joint}',
      [
        'The tip went first',
        'It pinched the air',
        'Moved the cord 1 mm in',
        'Knuckle first now',
        'Looks alive',
        'Did it {n:20-90} more times. For fun',
      ],
      [
        ['curl', '{item}, too eager', { finger: '{thing}', col: '{col}', say: 'The tip goes first', num: '0.6 s', mark: 'too fast, and it pinches' }],
        ['draft', 'Cord, 1 mm further in', { finger: '{thing}' }],
        ['curl', '{item}, better', { finger: '{thing}', col: '{col}', say: 'Knuckle, middle, tip' }],
        ['grasp', 'Round a {holds}', { col: '{col}', thing: '{holds}', say: 'It wraps' }],
      ],
    ],
    sheets: [
      'painter',
      'Drawing sheet {n:1-24}: {item}',
      [
        'Three sides, one page',
        'Two numbers disagreed',
        'Measured the real one',
        'The real one was right',
        'Took out {k:4-19} numbers',
        'Anyone can build from it',
      ],
      [
        ['draft', '{item}, first', { finger: '{thing}', say: 'Too many numbers' }],
        ['draft', '{item}, sheet {n}', { finger: '{thing}', blue: 1 }],
        ['draft', 'The whole hand', { of: 'hand' }],
      ],
    ],
    bolt: [
      'keeper',
      'Fixing the bolt at {place}',
      ['It sticks out 2 mm', 'It caught my jumper', 'Asked for 10 mm bolts', 'Shop has {n:60-400}', 'Flush now'],
      [
        ['bolt', 'The bolt at {place}', { say: 'This bolt is too long', sub: 'At {place}', col: '{col}' }],
        ['sheet', 'Bolts we have', { cols: ['Bolt', 'Need', 'Have', 'Each'], rows: [['12 mm', 0, 64, '0.04'], ['10 mm', 6, 0, '0.05'], ['8 mm', 2, 31, '0.04'], ['Pin, 2 mm', 14, 220, '0.02'], ['Washer', 8, 90, '0.01']], fx: '=B3-C3' }], // prettier-ignore
        ['bolt', '{place}, 10 mm', { say: 'Flush, at last', sub: 'At {place}', col: '{col}', fixed: 1 }],
      ],
      ['Buy 40 shorter bolts?', 'Buy shorter ones', 'Cut the long ones', 'Two euros for all 40. Cutting takes an hour and leaves an edge.'],
    ],
    bed: [
      'keeper',
      'Printing {item}, try {n:2-17}',
      [
        'Standing up, it split',
        'Laid it on its back',
        'Twice as strong',
        'And an hour quicker',
        'Kept the plate at 60°',
        'Peeled off like a sticker',
      ],
      [
        ['bed', '{item}, standing', { lie: 0, col: '{col}', say: 'Try {n}, standing' }],
        [
          'bars',
          'When it breaks',
          {
            say: 'Lying down is twice as strong',
            sub: '{item}, pulled until it gave',
            rows: [
              ['lying down', 212],
              ['on its side', 164],
              ['standing', 97],
            ],
            unit: ' N',
            dp: 0,
          },
        ],
        ['bed', '{item}, lying down', { lie: 1, col: '{col}', say: 'Try {n}, lying down' }],
      ],
      ['Print {item} lying down?', 'Lying down', 'Standing', 'Twice as strong and an hour quicker. The back gets faint lines.'],
    ],
    split: [
      'judge',
      'Finding out why layer {n:40-290} splits',
      ['Bent {k:20-60} of them', 'Always the same layer', 'A fan was pointing at it', 'Turned the fan', 'No more splits', 'Kept the broken ones'],
      [
        ['bed', 'Up to layer {n}', { lie: 0, col: '{col}', say: 'It stops right here' }],
        ['heat', 'How warm each layer was', { say: 'One corner stays cold', at: [5, 1, 1.3, 1.6], cols: ['1', '2', '3', '4', '5', '6', '7'], rows: ['back', '', 'middle', '', 'front'], sub: 'The plate from above' }], // prettier-ignore
        [
          'term',
          'After turning the fan',
          {
            run: 'bend --all {k}',
            out: ['shells tried | {k}', '+none split at layer {n}', '+none split anywhere', 'one flew behind the shelf | found', '>none split'],
          },
        ],
      ],
    ],
    code: [
      'maker',
      'Making one file print age {age} in {col}',
      ['Four files before', 'One file, one number now', 'Holes stay 2.1 mm', 'Age 40 works too', 'Printed one to be sure'],
      [
        ['code', 'grow.js', { snip: 'cord' }],
        ['diff', 'Pins never grow', { snip: 'cord' }],
        ['bed', 'Age {age}, printing', { col: '{col}', say: 'Age {age}, from one file' }],
      ],
    ],
    hold: [
      'judge',
      'Holding a {holds} {n:40-600} times',
      ['Dropped it {k:3-19} times', 'It slips when wet', 'Softer pads', 'Did not drop it', 'Turned it upside down', 'Still there', 'Ate the pear'],
      [
        ['grasp', 'Round {k}', { col: '{col}', thing: '{holds}', way: 'side' }],
        ['touch', 'Where a {holds} touches', { thing: '{holds}', say: 'Where a {holds} touches' }],
        [
          'hump',
          'How hard it holds',
          { say: 'Firm, and nothing gets squashed', mark: 'too hard', x: ['0', '4', '8 N'], mid: 0.42, cut: 0.74, src: '{n} times, one {holds}' },
        ],
        ['grasp', 'The {holds}, upside down', { col: '{col}', thing: '{holds}', way: 'thumb', say: 'Not one drop' }],
      ],
    ],
    press: [
      'scout',
      'Finding where {small} presses',
      [
        'Paint on the pads',
        'Held it for a minute',
        'Only {k:3-9} spots touch',
        'The thumb does half',
        'Told Grip to widen it',
        'Wiped off the paint',
      ],
      [
        ['touch', '{small}, painted', { thing: 'key', say: 'Two pads do all the work', mark: 'too much for one spot' }],
        ['touch', '{small}, wider pads', { thing: 'mug', say: 'Now they all help' }],
        [
          'bars',
          'Who does the work',
          {
            say: 'The thumb does half of it',
            sub: 'Holding {small}',
            rows: [
              ['thumb', 48],
              ['index', 24],
              ['middle', 16],
              ['palm', 8],
              ['the rest', 4],
            ],
            unit: '%',
            dp: 0,
          },
        ],
      ],
    ],
    pads: [
      'maker',
      'Rubbing pads on {stuff}',
      [
        'Built a small machine',
        '{n:10-90},000 rubs so far',
        'It smells of rubber',
        'Ridges gone at 200,000',
        'Deeper ridges now',
        'They last a year of school',
      ],
      [
        ['worn', 'On {stuff}', { say: 'Ridges last 50,000 rubs', col: '{col}', note: 'Rubbed on {stuff}, wet and dry' }],
        ['lines', 'What is left on {stuff}', { say: 'Deeper ridges last twice as long', lines: [{ name: 'deep', from: 100, to: 71, bend: 1.4 }, { name: 'before', from: 100, to: 34, bend: 0.8 }], unit: '%', x: ['new', '100,000', '200,000 rubs'], src: 'On {stuff}' }], // prettier-ignore
        ['worn', 'On {stuff}, deeper ridges', { say: 'Twice as long', col: '{col}', lost: 0.3, note: 'On {stuff}, ridges 0.4 mm deeper' }],
      ],
      ['Make the pads a part you can swap?', 'Yes, swap', 'Glue them in', 'They wear out first. A new set costs less than a bun.'],
    ],
    day: [
      'scout',
      'Listing what hands do {day}',
      ['Watched my own', '{n:30-90} things before noon', 'Mostly holding, not lifting', 'Zips are the worst', 'Zips go first'],
      [
        [
          'heads',
          'Hardest {day}',
          { list: ['A zip, with a coat in it', 'The lid of a jar', 'One sock', 'A pencil, for long', 'Holding somebody’s hand'] },
        ],
        [
          'sheet',
          'Hands {day}',
          {
            cols: ['What', 'Times', 'Newtons', 'It can'],
            rows: [
              ['Hold a cup', 14, 5, 'yes'],
              ['Pull a zip', 6, 9, 'half'],
              ['Turn a page', 40, 1, 'yes'],
              ['Open a door', 11, 12, 'yes'],
              ['Tie a lace', 2, 4, 'no'],
              ['Carry a bag', 3, 26, 'yes'],
            ],
            warn: ['no', 'half'],
          },
        ],
        ['grasp', 'First on the list', { col: '{col}', thing: '{holds}' }],
      ],
    ],
    order: [
      'maker',
      'Letting {item} touch first on {small}',
      ['All five at once: no', 'One waits for the others', 'A bar shares the pull', 'Each stops when it touches', 'No motor, just the bar'],
      [
        ['curl', '{item}, waiting', { finger: '{thing}', col: '{col}', say: 'It waits for the others', num: '0.3 s' }],
        ['touch', '{small}, all five', { thing: 'ball', say: 'Each finger stops by itself' }],
        ['sketch', 'The bar', { col: '{col}', thing: 'ball', notes: ['this one stops', 'so that one goes on', 'one bar shares the pull'] }],
      ],
    ],
    scan: [
      'maker',
      'Turning wrist scan {n:3-48} into clean rings',
      ['{k:180-900},000 dots', 'Threw most away', '30 rings are enough', 'A sleeve got in the way', 'Rolled up the sleeve', 'Smooth as a cup'],
      [
        ['scan', 'Scan {n}, rings', { say: '30 rings are enough', gap: '2', round: '{r:112-146}' }],
        ['draft', 'Sleeve for scan {n}', { of: 'hand', wide: '{r}' }],
        ['scan', 'Scan {n}, with the sleeve', { say: 'The sleeve follows', gap: '3', round: '{r}' }],
      ],
    ],
    air: [
      'judge',
      'Leaving {g:2-4} mm of air for {when}',
      ['Too tight at the bone', 'Added a millimetre there', 'Wore it for {k:2-9} hours', 'Forgot I had it on', 'That is the test'],
      [
        ['scan', '{g} mm, all round', { gap: '{g}', say: 'Air for {when}' }],
        ['heat', 'Where it gets warm', { say: 'Warm at the inside of the wrist', sub: 'After {k} hours of {when}', at: [3, 4, 1.4, 1.2], cols: ['thumb side', '', 'top', '', 'far side'], rows: ['edge', '', 'middle', '', 'wrist'] }], // prettier-ignore
        ['scan', 'One more millimetre at the bone', { gap: '{g}', say: 'Nothing touches now', mark: 'one more at the bone' }],
      ],
      ['Is 3 mm of air enough?', 'Enough', 'Try 4', 'Nobody felt it for a day. In summer it may be tight.'],
    ],
    palm: [
      'maker',
      'Taking {n:9-31} g out of the palm',
      ['Solid: like a stone', 'Bars: it twisted', 'Copied a leaf', 'Stronger and lighter', 'Thank you, leaf'],
      [
        ['lattice', 'Four palms', { say: 'A leaf had the answer', col: '{col}' }],
        [
          'bars',
          'Weight of each part',
          {
            say: 'The palm is the heavy part',
            rows: [
              ['palm', 31],
              ['sleeve', 22],
              ['fingers', 18],
              ['thumb', 9],
              ['pins', 6],
              ['cords', 1],
            ],
            unit: ' g',
            dp: 0,
          },
        ],
        ['grasp', 'The light one, from behind', { col: '{col}', thing: 'none', way: 'back', say: '{n} g lighter' }],
      ],
    ],
    strap: [
      'scout',
      'Finding a strap for {when}',
      ['Tried {n:4-17} straps', 'Buckles need two hands', 'Of course they do', 'One pull, done', 'It dries in an hour'],
      [
        ['sketch', 'A strap for {when}', { col: '{col}', way: 'back', notes: ['no buckle', 'one pull closes it', 'good for {when}'] }],
        [
          'bars',
          'Seconds to put on',
          {
            say: 'One pull beats a buckle',
            sub: 'With one hand, {n} straps tried',
            rows: [
              ['one pull', 3],
              ['sticky strip', 7],
              ['snaps', 12],
              ['buckle', 41],
            ],
            unit: ' s',
            dp: 0,
          },
        ],
      ],
    ],
    vote: [
      'keeper',
      'Counting the votes for {col}',
      ['{n:26-44} votes in', 'Somebody voted twice', 'Somebody drew a frog', 'Counted the frog', 'It is close', 'Counted again'],
      [
        ['chips', 'The vote', { win: 2 }],
        ['grasp', 'In Frog', { col: 'Frog', thing: '{holds}' }],
      ],
      ['Frog won. Print it in Frog?', 'Frog', 'Ask again', 'By six votes. Tangerine came second.'],
    ],
    match: [
      'painter',
      'Matching {col} in plastic',
      ['Printed {n:6-24} chips', 'Too shiny', 'Looked at them outside', 'Outside is where it matters', 'This one'],
      [
        ['laid', '{col}, all parts', { col: '{col}' }],
        ['worn', 'Does {col} rub off?', { col: '{col}', say: 'The colour goes all the way through', note: '{col}, on wool' }],
        ['grasp', '{col}, outside', { col: '{col}', thing: '{holds}', way: 'side' }],
      ],
    ],
    pose: [
      'painter',
      'Taking the first picture of {col}',
      ['Light from the left', 'It looked cold', 'Gave it a {holds}', 'Now it looks alive', 'Shot {n:12-70}'],
      [
        ['grasp', '{col}, alone', { col: '{col}', thing: 'none' }],
        ['grasp', '{col} with a {holds}', { col: '{col}', thing: '{holds}', way: 'thumb', say: ' ' }],
        ['grow', 'All sizes, {col}', { col: '{col}', say: 'Four, six, nine, twelve' }],
      ],
    ],
    naming: [
      'writer',
      'Finding a better name than “{col}”',
      ['No numbers', 'No “ocean mist”', 'A name you can shout', 'Asked at lunch', 'Lunch said Frog'],
      [
        ['heads', 'Names for a colour', { list: ['Frog', 'Garden hose', 'Very green', 'Pond at noon', 'Pickle'], keep: 0 }],
        ['chips', 'Five names', { votes: false }],
      ],
    ],
  },
};
