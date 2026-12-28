// Three young companies and what they make in a day. Topics as in big.js; a shot without a brand belongs to its project.
export const sorrel = {
  id: 'sorrel',
  work: 'sorrel',
  name: 'Sorrel',
  kind: 'code',
  tint: '#0f6b3c',
  src: 'Sorrel, last 30 days',
  exact: true,
  words: {
    item: ['the home screen', 'the invoice screen', 'the tax screen', 'the card screen'],
    thing: ['home', 'invoice', 'tax', 'card'],
    trade: ['a photographer', 'a plumber', 'a translator', 'a florist', 'a piano teacher', 'an illustrator', 'a carpenter', 'a dog walker'],
    page: ['the pricing page', 'the first page', 'the page about tax', 'the sign-up page', 'the help page', 'the page for designers'],
    bug: ['a double tap on Pay', 'cents lost in rounding', 'late invoices in June', 'a card that stays frozen', 'the wrong day in New York', 'an empty name'],
  },
  lead: ['Shipping one thing a day', 'Deciding what waits', 'Reading every pull request', 'Keeping it to four screens'],
  teams: [
    'Sorrel',
    20,
    ['screen', 'growth', 'deck', 'numbers'],
    [
      [
        'App',
        90,
        ['pr', 'screen', 'twice', 'speed'],
        [
          ['Invoices', 30, ['invoice', 'remind', 'bug']],
          ['Tax', 24, ['tax', 'pot']],
        ],
      ],
      ['Website', 50, ['site', 'words', 'screen'], [['Dark mode', 12, ['dark', 'pr']]]],
      ['Support', 36, ['answer', 'why']],
      ['Growth', 24, ['growth', 'numbers', 'deck']],
    ],
  ],
  topics: {
    screen: [
      'painter',
      'Drawing {item}',
      ['One number, large', 'Four tabs, not six', 'Thumb reaches everything', 'Reads in the sun'],
      [
        ['mobile', '{item}', { screen: '{thing}' }],
        ['mobile', '{item}, by day and night', { screen: '{thing}', both: 1 }],
      ],
    ],
    pr: [
      'maker',
      'Dark mode for {item}',
      ['Two colours were fixed', 'Now they follow the phone', 'Looked at it at midnight', '14 checks passed'],
      [
        ['mobile', '{item}, dark', { screen: '{thing}', dark: 1 }],
        [
          'pr',
          'Dark mode for {item}',
          {
            screen: '{thing}',
            dark: 1,
            n: '{n:420-489}',
            file: 'theme.ts',
            lines: [
              ' export function theme(phone: Phone) {',
              '-  return day',
              '+  const night = phone.scheme === "dark"',
              '+  return night ? dark : day',
              ' }',
              ' ',
              '+export const dark = {',
              '+  page: "#0a0f0c",',
              '+  ink: "#eff6ee",',
              '+  main: "#8df0a6",',
              '+}',
            ],
          },
        ],
      ],
      ['Dark mode is ready. Merge it?', 'Merge', 'One more pass', 'Follows the phone. All 14 checks passed.'],
    ],
    dark: [
      'painter',
      'Choosing the dark colours for {item}',
      ['Black was too black', 'Green glows now', 'Orange a little warmer', 'Easy at midnight'],
      [['mobile', '{item}, both ways', { screen: '{thing}', both: 1 }]],
    ],
    bug: [
      'maker',
      'Fixing {bug}',
      ['Can repeat it', 'One line', 'Wrote a test first', 'Gone'],
      [
        [
          'term',
          'Tests',
          { run: 'npm test', out: ['money | 212 passed', 'invoices | 148 passed', 'cards | 96 passed', '+nothing failed', '>456 passed'] },
        ],
        ['mobile', 'Tried by hand', { screen: '{thing}' }],
      ],
    ],
    twice: [
      'maker',
      'Making sure nobody pays twice',
      ['Tapped it twice', 'It paid twice', 'Every payment has a key now', 'One payment, always'],
      [
        [
          'pr',
          'Stop paying twice',
          {
            screen: 'card',
            n: '{n:300-419}',
            file: 'pay.ts',
            checks: 'All 456 tests passed',
            lines: [
              ' async function pay(bill: Bill) {',
              '-  await bank.send(bill)',
              '+  const key = `${bill.id}:${bill.version}`',
              '+  await bank.send(bill, { key })',
              '   await books.add(bill)',
              ' }',
              ' ',
              '+test("two taps, one payment", async () => {',
              '+  await Promise.all([pay(bill), pay(bill)])',
              '+  expect(bank.sent).toHaveLength(1)',
              '+})',
            ],
          },
        ],
      ],
    ],
    speed: [
      'keeper',
      'Opening the app in under a second',
      ['Was 2.4 seconds', 'Fonts came last', 'Asked for less at once', '0.8 now'],
      [
        [
          'lines',
          'Time to open',
          {
            say: 'Three times faster since March',
            lines: [
              { name: 'open', from: 2.4, to: 0.8, wob: 0.02 },
              { name: 'goal', from: 1, to: 1, wob: 0 },
            ],
            unit: ' s',
            x: ['March', 'April', 'May'],
          },
        ],
      ],
    ],
    invoice: [
      'maker',
      'Sending an invoice in {n:2-4} taps',
      ['It was nine', 'It knows the client', 'It knows the price too', 'Sent before the coffee is cold'],
      [
        ['mobile', 'An invoice, start to paid', { screen: 'invoice' }],
        [
          'pr',
          'Fill in the last client',
          {
            screen: 'invoice',
            n: '{m:300-419}',
            file: 'invoice.ts',
            lines: [
              ' export function draft(me: Person) {',
              '-  return { client: null, lines: [] }',
              '+  const last = me.invoices.at(-1)',
              '+  return {',
              '+    client: last?.client ?? null,',
              '+    lines: last?.lines ?? [],',
              '+    due: addDays(today(), 14),',
              '+  }',
              ' }',
            ],
          },
        ],
      ],
    ],
    remind: [
      'writer',
      'Writing the reminder for day {n:3-30}',
      ['Friendly, then firm', 'No capital letters', 'One link, one amount', 'Half pay within a day'],
      [
        [
          'heads',
          'First line of the reminder',
          { list: ['Invoice 0142 is still open', 'A small reminder about May', 'URGENT: payment overdue!!', 'Did this one get lost?'], keep: 0 },
        ],
        [
          'bars',
          'Paid within a day',
          {
            say: 'The plain one works best',
            rows: [
              ['Still open', 52],
              ['Get lost?', 44],
              ['Small reminder', 38],
              ['URGENT', 19],
            ],
            unit: '%',
          },
        ],
      ],
    ],
    tax: [
      'judge',
      'Checking the tax sum for {trade}',
      ['Did it by hand too', 'Same to the penny', 'One odd case', 'Odd case explained'],
      [
        [
          'sheet',
          'Tax for {trade}',
          {
            cols: ['Step', 'Amount', 'Rate', 'Tax'],
            rows: [
              ['Earned', '€38,400', '', ''],
              ['Costs', '−€6,200', '', ''],
              ['Tax-free part', '−€12,000', '0%', '€0'],
              ['The rest', '€20,200', '20%', '€4,040'],
            ],
            sum: ['To set aside', '', '', '€4,040'],
            fx: '=(B2+B3+B4)*C5',
          },
        ],
        ['mobile', 'How it looks', { screen: 'tax' }],
      ],
      ['Set aside 24% for tax from now on?', 'Yes, 24%', 'Ask each time', 'At 24% nobody is short in January. A few get some back.'],
    ],
    pot: [
      'maker',
      'Moving tax aside for {trade}',
      ['The moment they are paid', 'Never below zero', 'Can be undone', 'It just happens'],
      [
        [
          'pr',
          'Set tax aside when paid',
          {
            screen: 'tax',
            n: '{n:300-419}',
            file: 'pot.ts',
            lines: [
              ' on("paid", async (sum: Money, me: Person) => {',
              '   await books.add(sum)',
              '+  const part = sum.times(me.taxRate)',
              '+  await me.pots.tax.add(part)',
              '+  await tell(me, "Tax set aside", part)',
              ' })',
            ],
          },
        ],
        ['mobile', 'The tax pot', { screen: 'tax' }],
      ],
    ],
    site: [
      'maker',
      'Building {page}',
      ['One sentence, one button', 'Took out the carousel', 'Works without a mouse', 'Loads in 0.6 s'],
      [
        ['deck', '{page}, first', { slide: 'title', say: 'Paid today. Tax already set aside', sub: 'The bank account for people who work for themselves', page: '' }],
        [
          'bars',
          'Who signs up',
          {
            say: 'The short page wins',
            rows: [
              ['one sentence', 8.4],
              ['three sentences', 6.1],
              ['with a film', 4.9],
              ['the old one', 3.2],
            ],
            unit: '%',
          },
        ],
      ],
    ],
    words: [
      'writer',
      'Writing {page}',
      ['No “seamless”', 'Said what it costs', 'Read it to my mother', 'She got it'],
      [
        [
          'heads',
          'The first line',
          { list: ['Banking, reimagined', 'The bank account that does your tax', 'Your money, but smarter', 'All-in-one finance'], keep: 1 },
        ],
        [
          'doc',
          '{page}, words',
          {
            head: 'The account is free. Here is how we earn',
            by: 'Page text, draft 3',
            body: [
              '-We leverage a sustainable freemium model.',
              '+Shops pay us a little each time you use the card.',
              '*You never pay us anything for the account.',
            ],
            notes: ['Say the number', 'Yes. Like this'],
          },
        ],
      ],
    ],
    answer: [
      'writer',
      'Answering {n:12-90} people',
      ['{r:8-60} done', 'Two asked the same thing', 'Wrote it on the page', 'Nobody waits over an hour'],
      [
        [
          'inbox',
          'Support',
          {
            who: ['Ana R.', 'Tom W.', 'Priya S.', 'Lukas B.', 'Mei C.', 'Joan F.'],
            asks: [
              'Can I use it abroad?',
              'My client paid twice',
              'How do I add a logo?',
              'When is tax due?',
              'Thank you, that was fast',
              'Can two of us share it?',
            ],
            chat: [
              '?My client paid invoice 0139 twice. What do I do?',
              '!I can see both. Shall I send the second one back to them?',
              '?Yes please!',
              '!Done. They have it tomorrow, and I told them why.',
            ],
          },
        ],
      ],
      ['Send this answer to 38 people?', 'Send', 'One more pass', 'They all asked when tax is due.'],
    ],
    why: [
      'scout',
      'Finding out why {n:20-90} people wrote',
      ['Read them all', 'Most ask about one date', 'Put the date on the screen', 'Half as many today'],
      [
        [
          'bars',
          'What people ask',
          {
            say: 'One date would answer a third',
            rows: [
              ['when is tax due', 34],
              ['paying abroad', 21],
              ['adding a logo', 17],
              ['sharing', 9],
              ['thank you', 8],
            ],
            unit: '%',
          },
        ],
      ],
    ],
    growth: [
      'scout',
      'Finding where {r:120-900} people stop',
      ['Step 3', 'We ask for a passport too early', 'Moved it to the end', '412 finished this week'],
      [
        [
          'bars',
          'Signing up',
          {
            say: 'We lose them at the passport',
            rows: [
              ['open the app', 1000],
              ['give a name', 840],
              ['show a passport', 460],
              ['finish', 412],
            ],
            best: 2,
          },
        ],
        [
          'dash',
          'Sign-ups',
          {
            kpi: [
              ['This week', '412', '+9%'],
              ['Finish', '41%', '+7%'],
              ['Minutes', '3.2', '−1.1'],
            ],
            lower: [2],
            chart: 'Finished a day',
            from: 38,
            to: 64,
            end: '64 today',
            list: 'Where they come from',
            rows: [
              ['A friend', '46%', 0.92],
              ['Search', '23%', 0.46],
              ['Podcasts', '17%', 0.34],
              ['Everything else', '14%', 0.28],
            ],
          },
        ],
      ],
    ],
    numbers: [
      'keeper',
      'Keeping the numbers right',
      ['Two counts did not agree', 'One counted tests', 'Now there is one', 'Updated every minute'],
      [
        [
          'dash',
          'Overview',
          {
            kpi: [
              ['Customers', '12,480', '+18%'],
              ['Paid on time', '91%', '+6%'],
              ['Set aside', '€9.4M', '+22%'],
              ['Left us', '1.4%', '−0.3%'],
            ],
            lower: [3],
            chart: 'Customers',
            from: 10580,
            to: 12480,
            end: '12,480',
            list: 'What they do',
            rows: [
              ['Design', '31%', 0.93],
              ['Building', '24%', 0.72],
              ['Teaching', '16%', 0.48],
              ['Writing', '12%', 0.36],
              ['Something else', '17%', 0.51],
            ],
          },
        ],
      ],
    ],
    deck: [
      'writer',
      'Making slide {n:2-12} for investors',
      ['One idea a slide', 'Took out the arrows', 'The number says it', 'Reads from the back row'],
      [
        [
          'deck',
          'How it works',
          {
            slide: 'steps',
            say: 'Paid today, taxed today',
            steps: [
              ['You send an invoice', 'Two taps'],
              ['You are paid', 'We tell you at once'],
              ['Tax is set aside', 'You do nothing'],
            ],
            page: '6',
          },
        ],
        ['deck', 'The problem', { slide: 'number', big: '11 hours', say: 'a month go into invoices and tax. We make it one.', page: '3' }],
      ],
      ['Send the deck to the investors?', 'Send', 'One more pass', '12 slides. They meet on Thursday.'],
    ],
  },
};

export const lintel = {
  id: 'lintel',
  work: 'lintel',
  name: 'Lintel',
  kind: 'code',
  tint: '#0068f5',
  src: 'Lintel, last 30 days',
  exact: true,
  words: {
    street: ['Canal Street', 'Weaver Lane', 'Mill Quay', 'Linden Square', 'Harbour Steps', 'Garden Row', 'North Quay', 'Bell Yard'],
    want: ['evening sun', 'room for a piano', 'a dog', 'a short walk to the train', 'two desks', 'a quiet street', 'a bath'],
    item: ['the list', 'the map', 'the page of a flat', 'booking a visit'],
    thing: ['list', 'map', 'flat', 'viewing'],
  },
  lead: ['Making it one search', 'Cutting a screen', 'Taking down what is gone', 'Choosing the first city'],
  teams: [
    'Lintel',
    20,
    ['screen', 'deck', 'numbers', 'map'],
    [
      ['Search', 52, ['find', 'screen', 'near'], [['Map', 18, ['map']]]],
      ['Listings', 34, ['listing', 'plans']],
      ['Viewings', 36, ['visit', 'noshow']],
      ['Launch', 18, ['launch', 'deck']],
    ],
  ],
  topics: {
    screen: [
      'painter',
      'Drawing {item}',
      ['Price first', 'The plan, not the sink', 'Bigger buttons', 'One hand is enough'],
      [['mobile', '{item}', { screen: '{thing}' }]],
    ],
    map: [
      'maker',
      'Putting {street} on the map',
      ['Prices, not pins', 'Close ones share a dot', 'Follows your thumb', '60 frames a second'],
      [
        ['mobile', 'Map, with prices', { screen: 'map' }],
        [
          'pr',
          'Show me a map',
          {
            screen: 'map',
            n: '{n:120-199}',
            file: 'results.tsx',
            checks: 'All 31 checks passed',
            lines: [
              ' export function Results({ flats, view }) {',
              '-  return <List flats={flats.free} />',
              '+  if (view === "map") {',
              '+    return (',
              '+      <Map fit={flats.free}>',
              '+        {flats.free.map((f) => (',
              '+          <Price key={f.id} at={f.place} />',
              '+        ))}',
              '+      </Map>',
              '+    )',
              '+  }',
              '+  return <List flats={flats.free} />',
              ' }',
            ],
          },
        ],
      ],
      ['The map is ready. Merge it?', 'Merge', 'One more pass', 'Every flat with its price. 31 checks passed.'],
    ],
    find: [
      'maker',
      'Finding flats with {want}',
      ['People type sentences', 'So we read sentences', '0.2 seconds', 'It finds the right six'],
      [
        [
          'pr',
          'Search in your own words',
          {
            screen: 'list',
            n: '{n:120-199}',
            file: 'search.ts',
            checks: 'All 31 checks passed',
            lines: [
              ' export async function search(words: string) {',
              '-  return db.where("beds", ">=", beds)',
              '+  const want = await understand(words)',
              '+  const flats = await db.near(want.place)',
              '+  return flats',
              '+    .filter((f) => f.free && fits(f, want))',
              '+    .sort((a, b) => score(b) - score(a))',
              ' }',
            ],
          },
        ],
        [
          'bars',
          'What people ask for',
          {
            say: 'Light comes before size',
            rows: [
              ['light', 61],
              ['near a train', 54],
              ['pets', 38],
              ['quiet', 33],
              ['size', 29],
            ],
            unit: '%',
          },
        ],
      ],
    ],
    near: [
      'scout',
      'Measuring the walk from {street}',
      ['Walked it with a watch', 'The bridge is closed', 'Nine minutes, not six', 'Said so'],
      [['reach', 'On foot from {street}', { say: '9 minutes to the train', sub: 'From {street}, on foot' }]],
    ],
    listing: [
      'judge',
      'Checking {n:14-60} new flats',
      ['Two were gone already', 'One plan is upside down', 'One is too cheap to be true', 'The rest are fine'],
      [
        [
          'sheet',
          'New today',
          {
            cols: ['Street', 'Rent', 'Rooms', 'Size', 'Check'],
            rows: [
              ['Canal Street 18', '€1,240', 4, '88 m²', 'good'],
              ['Weaver Lane 5', '€980', 3, '70 m²', 'good'],
              ['Mill Quay 41', '€1,560', 3, '84 m²', 'good'],
              ['Linden Square 7', '€1,120', 3, '72 m²', 'good'],
              ['Bell Yard 2', '€380', 4, '95 m²', 'fake?'],
              ['Garden Row 9', '€1,310', 3, '66 m²', 'gone'],
            ],
            warn: ['fake?', 'gone'],
            fx: '=COUNTIF(E2:E7, "good")',
          },
        ],
      ],
      ['Bell Yard looks fake. Take it down?', 'Yes, now', 'Ask them first', 'Four rooms for €380, and the plan is from another city.'],
    ],
    plans: [
      'painter',
      'Drawing the plan of {street}',
      ['Measured from the photos', 'The door opens inwards', 'The bed fits', 'You can see where the sofa goes'],
      [['plans', 'Three flats with {want}', { say: 'Three with {want}' }]],
    ],
    visit: [
      'maker',
      'Booking a visit to {street}',
      ['Six times to choose from', 'Nobody has to phone', 'Reminds you at noon', 'Somebody opens the door'],
      [
        ['mobile', 'Pick a time', { screen: 'viewing' }],
        [
          'pr',
          'Book a visit in one tap',
          {
            screen: 'viewing',
            n: '{n:120-199}',
            file: 'visit.ts',
            checks: 'All 31 checks passed',
            lines: [
              ' export async function book(flat, time, me) {',
              '+  const held = await flat.hold(time, "2m")',
              '+  if (!held) return next(flat, time)',
              '   const visit = await visits.add(flat, time, me)',
              '-  await phone(flat.owner, visit)',
              '+  await tell(flat.owner, visit)',
              '+  await remind(me, visit, "noon")',
              '   return visit',
              ' }',
            ],
          },
        ],
      ],
    ],
    noshow: [
      'scout',
      'Finding out why {n:12-40} people did not come',
      ['They forgot', 'A message at noon helps', 'Evenings are better', 'Down by half'],
      [
        [
          'lines',
          'Visits nobody came to',
          {
            say: 'One message at noon halves it',
            lines: [
              { name: 'with message', from: 22, to: 9, wob: 0.02 },
              { name: 'without', from: 22, to: 21, wob: 0.02 },
            ],
            unit: '%',
            x: ['week 1', 'week 3', 'week 6'],
          },
        ],
      ],
    ],
    numbers: [
      'keeper',
      'Watching the first city',
      ['1,204 flats', 'Nine days to a key', 'Weekends are quiet', 'Same numbers twice'],
      [
        [
          'dash',
          'Overview',
          {
            kpi: [
              ['Flats', '1,204', '+31%'],
              ['Visits', '3,870', '+44%'],
              ['Days to a key', '9', '−4'],
              ['Fakes caught', '27', '+6'],
            ],
            lower: [2],
            chart: 'Visits a day',
            from: 74,
            to: 168,
            end: '168 today',
            list: 'Most looked at',
            rows: [
              ['Canal Street 18', '412', 0.95],
              ['Mill Quay 41', '388', 0.89],
              ['Weaver Lane 5', '301', 0.69],
              ['Linden Square 7', '214', 0.49],
              ['Garden Row 9', '96', 0.22],
            ],
          },
        ],
      ],
    ],
    deck: [
      'writer',
      'Making slide {n:2-12} of the pitch',
      ['One idea a slide', 'The plan is the picture', 'Took out nine words', 'Reads from the back row'],
      [
        [
          'deck',
          'How it works',
          {
            slide: 'steps',
            say: 'From search to keys in nine days',
            steps: [
              ['Say what matters', 'Light, a train, a dog'],
              ['See it on a map', 'Only what is still free'],
              ['Book the visit', 'One tap, no phone calls'],
            ],
            page: '5',
          },
        ],
        ['deck', 'First slide', { slide: 'title', say: 'Find a flat before it is gone', sub: 'Seed round, May 2026', screen: 'flat', page: '1' }],
      ],
      ['Is the pitch ready to send?', 'Send', 'One more pass', '10 slides, 4 minutes. The first call is at three.'],
    ],
    launch: [
      'writer',
      'Writing the store page',
      ['First line is the whole thing', 'Three pictures', 'No “revolutionary”', 'Goes live on Tuesday'],
      [
        [
          'heads',
          'The first line',
          { list: ['The future of renting', 'Find a flat before it is gone', 'Renting, reinvented', 'Homes for humans'], keep: 1 },
        ],
        ['mobile', 'Pictures for the store', { screen: 'flat' }],
      ],
    ],
  },
};

export const tansy = {
  id: 'tansy',
  work: 'tansy',
  name: 'Tansy',
  kind: 'code',
  tint: '#e8175d',
  src: 'Tansy, last 30 days',
  exact: true,
  words: {
    clinic: ['Elm Street', 'Harbour Family', 'Northgate', 'St Clare’s', 'Riverside', 'Old Mill', 'Park Lane'],
    ask: ['a sore knee', 'moving a visit', 'opening hours', 'a repeat prescription', 'test results', 'a child with a fever'],
  },
  lead: ['Listening to ten calls', 'Keeping it honest', 'Deciding what it must not say', 'Asking a nurse'],
  teams: [
    'Tansy',
    12,
    ['call', 'numbers', 'rule', 'deck'],
    [
      ['Calls', 48, ['call', 'listen', 'handover', 'rule']],
      ['Booking', 34, ['book', 'week']],
      ['Clinics', 16, ['clinic', 'deck']],
    ],
  ],
  topics: {
    call: [
      'maker',
      'Answering calls about {ask}',
      ['Says it is not a person', 'Asks one thing at a time', 'Repeats the time back', '48 seconds'],
      [['mobile', 'A call about {ask}', { screen: 'talk' }]],
    ],
    listen: [
      'judge',
      'Listening to {n:40-200} calls',
      ['Most are fine', 'It talked over someone', 'Now it waits', 'Sent three to a nurse'],
      [
        [
          'bars',
          'How calls end',
          {
            say: 'Nine in ten end well on the first try',
            rows: [
              ['booked or moved', 62],
              ['answered', 28],
              ['put through', 8],
              ['hung up', 2],
            ],
            unit: '%',
          },
        ],
        [
          'sheet',
          'Calls, listened to',
          {
            cols: ['Time', 'About', 'Length', 'Ended', 'Good?'],
            rows: [
              ['09:02', 'Sore knee', '48 s', 'booked', 'yes'],
              ['09:06', 'Moving a visit', '31 s', 'moved', 'yes'],
              ['09:11', 'Chest pain', '9 s', 'put through', 'yes'],
              ['09:14', 'Opening hours', '17 s', 'answered', 'yes'],
              ['09:21', 'Asked for a person', '22 s', 'waited', 'too slow'],
            ],
            warn: ['too slow'],
            fx: '=COUNTIF(E2:E6, "yes")',
          },
        ],
      ],
    ],
    handover: [
      'maker',
      'Putting urgent calls through at {clinic}',
      ['Two words are enough', 'Never asks twice', 'A person in 6 seconds', 'Tested with a nurse'],
      [
        [
          'pr',
          'Urgent calls go to a person',
          {
            screen: 'calls',
            n: '{n:60-99}',
            file: 'call.ts',
            checks: 'All 212 calls passed',
            lines: [
              ' on("heard", async (words, call) => {',
              '+  if (urgent(words)) {',
              '+    await call.say("I am getting a person.")',
              '+    return call.to(clinic.nurse)',
              '+  }',
              '   const want = await understand(words)',
              '-  if (want.unsure) return call.ask(want)',
              '+  if (want.unsure) return call.to(clinic.desk)',
              '   return handle(want, call)',
              ' })',
            ],
          },
        ],
      ],
    ],
    rule: [
      'writer',
      'Writing down what it never says about {ask}',
      ['Asked two nurses', 'No advice, ever', 'Shorter', 'They signed it'],
      [
        [
          'doc',
          'What Tansy never does',
          {
            head: 'Tansy books. It does not give advice',
            by: 'Read by two nurses, version 4',
            body: [
              '-Tansy avoids medical statements where possible.',
              '+Tansy never says what an illness is or what to take.',
              '*Asked for advice, it offers a person or a visit.',
              'It always says that it is not a person.',
            ],
            notes: ['“Where possible” is not a rule', 'I would sign this'],
            who: ['Nurse', 'Lead'],
          },
        ],
      ],
      ['Use these rules from tomorrow?', 'Yes, start', 'One more pass', 'Two nurses read them. 212 test calls passed.'],
    ],
    book: [
      'maker',
      'Never booking twice at {clinic}',
      ['Two people, one slot', 'Holds it for a minute', 'The second gets the next one', '1,000 tries, no doubles'],
      [
        ['mobile', 'The day at {clinic}', { screen: 'week' }],
        [
          'pr',
          'Hold the slot while talking',
          {
            screen: 'week',
            n: '{n:60-99}',
            file: 'slots.ts',
            checks: 'All 212 calls passed',
            lines: [
              ' export async function offer(day: Day) {',
              '-  return day.slots.find((s) => s.free)',
              '+  for (const slot of day.slots) {',
              '+    if (await slot.hold("60s")) return slot',
              '+  }',
              '+  return offer(day.next())',
              ' }',
            ],
          },
        ],
      ],
      ['Let it move visits by itself?', 'Yes, allow it', 'Ask each time', 'It would only move people who asked for it.'],
    ],
    week: [
      'keeper',
      'Filling empty slots at {clinic}',
      ['11 empty on Friday', 'Asked who is waiting', '9 said yes', 'Two left'],
      [
        [
          'heat',
          'When the phone rings',
          { at: [0, 1, 2, 1.4], say: 'Eight to nine is the rush', cols: ['8', '9', '10', '11', '12', '13', '14', '15', '16'], rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
        ],
        [
          'lines',
          'Empty slots a week',
          {
            say: 'From 31 empty slots to 6',
            lines: [
              { name: 'with Tansy', from: 31, to: 6, wob: 0.02 },
              { name: 'before', from: 31, to: 29, wob: 0.03 },
            ],
            x: ['week 1', 'week 4', 'week 8'],
          },
        ],
      ],
    ],
    clinic: [
      'writer',
      'Writing to {clinic}',
      ['Their name, their numbers', 'One page', 'No “AI-powered”', 'They called back'],
      [
        [
          'doc',
          'Offer, {clinic}',
          {
            head: '47 minutes on hold. Then 4',
            by: 'To {clinic}, draft 2',
            body: [
              'Last month 340 people hung up before anyone answered.',
              '-We would love to explore synergies.',
              '+Try it for 30 days. If nothing changes, you pay nothing.',
            ],
            notes: ['Start with their number', 'Good. Send it'],
          },
        ],
      ],
    ],
    numbers: [
      'keeper',
      'Counting what it saves',
      ['41 calls by ten', '47 minutes became 4', 'Two put through', 'Same count as the clinic'],
      [
        [
          'dash',
          'Overview',
          {
            kpi: [
              ['Calls', '18,206', '+27%'],
              ['On hold', '4 min', '−43'],
              ['Booked', '62%', '+5%'],
              ['Hung up', '2%', '−19%'],
            ],
            lower: [1, 3],
            chart: 'Calls a day',
            from: 470,
            to: 712,
            end: '712 today',
            list: 'What they are about',
            rows: [
              ['Booking', '44%', 0.96],
              ['Moving a visit', '18%', 0.39],
              ['Prescriptions', '15%', 0.33],
              ['Opening hours', '13%', 0.28],
              ['Something else', '10%', 0.22],
            ],
          },
        ],
      ],
    ],
    deck: [
      'writer',
      'Making slide {n:2-12} shorter',
      ['Seven bullets', 'Two bullets', 'No bullets', 'One comparison'],
      [
        ['deck', 'First slide', { slide: 'title', say: 'The clinic that always picks up', sub: 'Seed round, May 2026', screen: 'talk', page: '1' }],
        [
          'deck',
          'What changes',
          {
            slide: 'compare',
            say: 'From 47 minutes on hold to 4',
            rows: [
              ['Before', 47, '47 min'],
              ['With Tansy', 4, '4 min'],
            ],
            page: '4',
          },
        ],
      ],
    ],
  },
};
