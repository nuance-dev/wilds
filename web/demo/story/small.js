// The twelve smaller projects, in the same shape as big.js.
export const paper = {
  id: 'paper',
  name: 'The Morning Paper',
  kind: 'words',
  look: 'press',
  tint: '#8c3b32',
  words: {
    tale: [
      'the bicycle in the river',
      'the missing bench',
      'the baker’s strike',
      'the school with one pupil',
      'the painted bus stop',
      'the swan on the tram line',
      'the late ferry',
      'the clock that runs fast',
    ],
    who: ['two fishermen', 'the bus driver', 'the council', 'a neighbour', 'the baker', 'the night guard'],
  },
  lead: ['Choosing the first page', 'Asking "says who?"', 'Holding a story back', 'Cutting the long one'],
  teams: [
    'Paper',
    20,
    ['write', 'head', 'ask'],
    [
      ['Front page', 22, ['front', 'head', 'photo']],
      ['Checking', 18, ['check', 'ask', 'number']],
    ],
  ],
  topics: {
    write: [
      'writer',
      'Writing up {tale}',
      ['Started at the end', 'Cut the first 3 lines', '{who} said it best', '{n:320-900} words', 'One adjective left'],
      [
        [
          'doc',
          '{tale}',
          {
            body: [
              'It came up on Tuesday, with the mud still on it.',
              '-In what can only be described as a remarkable turn of events,',
              '+Nobody on Mill Lane had seen it for forty years.',
              '*“I knew the bell at once,” said a neighbour.',
            ],
            notes: ['Who is the neighbour?', 'She said yes to her name, not yet to print'],
          },
        ],
        ['heads', 'What to call it', {}],
        ['front', 'If it runs tomorrow', { head: 'The river gives back a bicycle' }],
      ],
      ['Run {tale} without a second source?', 'Hold it', 'Run it', '{who} saw it. Nobody else will say so.'],
    ],
    front: [
      'painter',
      'Laying out page one, version {v:2-14}',
      ['Photo goes left', 'Photo goes big', 'Headline on two lines', 'Moved the bakers down', 'It breathes'],
      [
        ['front', 'Page one, {v}', { head: 'The river gives back a bicycle', note: 'photo bigger?' }],
        ['front', 'Page one, {v}b', { head: 'Bakers and town agree on bread', second: 'The river gives back a bicycle' }],
        ['front', 'Page one, tonight', { head: 'One swan stops line 9 for two hours' }],
      ],
      ['Lead with the bakers or the bicycle?', 'The bakers', 'The bicycle', 'The bakers matter more. The bicycle will be read.'],
    ],
    head: [
      'writer',
      'Finding a headline for {tale}',
      ['Wrote 30', 'Threw out 26', 'No puns', 'One pun'],
      [
        ['heads', '{tale}', {}],
        [
          'heads',
          'Last four',
          {
            list: [
              'Gone 40 years, still has its bell',
              'River returns bicycle',
              'Mill Lane gets its bicycle back',
              'It was under the bridge all along',
            ],
          },
        ],
      ],
    ],
    photo: [
      'scout',
      'Finding the picture for {tale}',
      ['Looked at {n:80-600}', 'Too posed', 'This one has weather', 'Asked before printing'],
      [
        ['takes', 'All of them', { scene: 'pier' }],
        ['still', 'The one with weather', { scene: 'shore', light: 'noon', say: '' }],
      ],
    ],
    check: [
      'judge',
      'Checking {tale}',
      ['5 claims', '3 hold', 'One is a rumour', 'Called {who}', 'Took the rumour out'],
      [
        ['sources', '{tale}: does it hold?', {}],
        [
          'story',
          'What happened when',
          {
            say: 'One night at the gate',
            sub: 'All from logs and people who were there',
            events: [
              ['03:40', 'Rain is heaviest'],
              ['04:10', 'Gate opens', 1],
              ['04:51', 'Pump stops'],
              ['05:20', 'First call'],
              ['06:00', 'Council says “no gate”', 1],
            ],
          },
        ],
        [
          'doc',
          'For the editor',
          {
            head: 'Safe to print, with one change',
            body: [
              'Four of five claims hold.',
              '-The council lied about the gate.',
              '+The council says the gate stayed shut. Three records say it opened.',
            ],
          },
        ],
      ],
      ['The council wants to answer first. Give them a day?', 'Give it', 'Print now', 'Three records say one thing, they say another.'],
    ],
    ask: [
      'scout',
      'Asking {who} about {tale}',
      ['No answer', 'Called again', 'She laughed, then talked', 'Sent her the quotes'],
      [
        [
          'doc',
          'Notes, {who}',
          {
            by: 'Read back and agreed',
            body: ['“I heard the bell. You do not forget that bell.”', '“No, I did not touch it.”', '*“Well. I touched it once.”'],
          },
        ],
        [
          'inbox',
          'Letters about it',
          { chat: ['?Is it red? Ours was red.', '!It is red. Does it have your initials?', '?Under the seat', '!Then I think it is yours.'] },
        ],
      ],
    ],
    number: [
      'judge',
      'Checking every number in {tale}',
      ['12 numbers', '“Thousands” was 340', 'Fixed a percent', 'Found the real table'],
      [
        [
          'sheet',
          'Numbers in {tale}',
          {
            cols: ['Claim', 'Said', 'Really', 'Fix'],
            rows: [
              ['People there', '“thousands”', 340, 'yes'],
              ['Years lost', 40, 41, 'yes'],
              ['Cost', '£900', '£900', 'no'],
              ['Loaves a day', '2,000', '2,040', 'no'],
            ],
            warn: ['yes'],
          },
        ],
        [
          'bars',
          'Bread, per day',
          {
            say: 'Bakers bake less than they did, and sell more',
            rows: [
              ['1998', 3100],
              ['2010', 2600],
              ['2018', 2200],
              ['now', 2040],
            ],
            best: 3,
          },
        ],
      ],
    ],
  },
};
export const shop = {
  id: 'shop',
  name: 'Corner shop',
  kind: 'shop',
  work: 'website',
  look: 'shop',
  src: 'From the shop’s own books',
  exact: true,
  tint: '#d9543f',
  words: {
    item: [
      ...['the hat lamp', 'the slow kettle', 'the rim cup', 'the kitchen chair', 'the belly vase'],
      ...['the reading lamp', 'the travel kettle', 'the soup cup', 'the desk chair', 'the tall vase'],
    ],
    thing: ['lamp', 'kettle', 'cup', 'chair', 'vase', 'lamp', 'kettle', 'cup', 'chair', 'vase'],
    month: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October'],
  },
  lead: ['Deciding what goes in the window', 'Reading every complaint', 'Setting one price for all'],
  teams: [
    'Shop',
    20,
    ['price', 'sale', 'orders', 'books'],
    [
      [
        'Orders',
        90,
        ['orders', 'late', 'supplier'],
        [
          ['Packing', 30, ['stock', 'orders']],
          ['Returns', 24, ['answer', 'back']],
        ],
      ],
      ['Pages', 50, ['shoot', 'page', 'pay'], [['Photos', 12, ['shoot']]]],
      ['Customers', 36, ['answer', 'mail', 'late']],
      ['Stock', 24, ['supplier', 'stock']],
    ],
  ],
  topics: {
    orders: [
      'keeper',
      'Sending out {n:24-96} orders',
      ['{n} labels printed', 'Two go to one address', 'One box for both', 'The van leaves at four'],
      [
        [
          'bars',
          'Orders this week',
          {
            say: 'Monday is the big day',
            rows: [
              ['Monday', 212],
              ['Tuesday', 148],
              ['Wednesday', 131],
              ['Thursday', 126],
              ['Friday', 97],
            ],
          },
        ],
        [
          'sheet',
          'Orders today',
          {
            cols: ['Order', 'What', 'To', 'Paid', 'Status'],
            fx: '=COUNTIF(E2:E8, "packed")',
            rows: [
              ['1213', 'Hat lamp', 'Leeds', 48, 'sent'],
              ['1214', 'Rim cup, 6', 'Bristol', 72, 'sent'],
              ['1215', 'Kitchen chair', 'Cardiff', 129, 'packed'],
              ['1216', 'Slow kettle', 'York', 64, 'packed'],
              ['1217', 'Belly vase', 'Glasgow', 55, 'to check'],
              ['1218', 'Hat lamp, 2', 'Leeds', 96, 'packed'],
              ['1219', 'Rim cup, 4', 'Norwich', 48, 'new'],
            ],
            warn: ['to check'],
          },
        ],
      ],
      ['Hold the van for 20 minutes?', 'Hold it', 'Let it go', 'Six orders came in after three.'],
    ],
    late: [
      'scout',
      'Looking for parcel {o:1160-1212}',
      ['Left us on Monday', 'Sat in Leeds for a day', 'On the van now', 'Told the customer first'],
      [
        [
          'story',
          'Parcel {o}',
          {
            say: 'Parcel {o}, a day late',
            sub: 'The customer knows, and has a new time',
            events: [
              ['Mon 16:00', 'Left the shop'],
              ['Tue 02:10', 'Leeds, sorted'],
              ['Wed 02:10', 'Leeds, sorted again', 1],
              ['Thu 07:40', 'On the van'],
              ['Thu 14:00', 'At the door'],
            ],
          },
        ],
        [
          'lines',
          'Parcels that come late',
          {
            say: 'The new carrier is late half as often',
            lines: [
              { name: 'new carrier', from: 9, to: 4 },
              { name: 'old carrier', from: 8, to: 8 },
            ],
            unit: '%',
            x: ['week 1', 'week 4', 'week 8'],
          },
        ],
      ],
    ],
    supplier: [
      'writer',
      'Writing an offer to the maker of {item}',
      ['One price, once', 'Took out “hopefully”', 'Added the boxes', 'Fits one page'],
      [
        [
          'sheet',
          'Three makers, {item}',
          {
            cols: ['Maker', 'Each', 'Weeks', 'Broken'],
            fx: '=MIN(B2:B4)',
            rows: [
              ['Alder & Son', '21.40', 3, '1%'],
              ['Northlight', '19.90', 7, '4%'],
              ['Casa Piro', '24.00', 2, '1%'],
            ],
            warn: ['4%'],
          },
        ],
        [
          'doc',
          'Offer, {item}',
          {
            head: '600 pieces in twelve weeks',
            by: 'Offer to Alder & Son, draft 3',
            body: [
              'We would like 50 pieces of {item} a week, for twelve weeks.',
              '-We hope you can do something about the price.',
              '+At that number we pay 21.40 each, within 14 days.',
              '*A stronger box is part of it. Nine of the last 200 came back broken.',
            ],
            notes: ['Say the price once', 'Good. Send it'],
            who: ['Judge', 'Lead'],
          },
        ],
      ],
      ['Send the offer for {item}?', 'Send', 'One more pass', '21.40 each, 600 pieces, paid in 14 days.'],
    ],
    books: [
      'keeper',
      'Closing the books for {month}',
      ['Off by 12', 'It was a refund', 'Adds up', 'A good month'],
      [
        [
          'lines',
          'Sales and costs',
          {
            say: 'Sales grow faster than costs',
            lines: [
              { name: 'sales', from: 29, to: 41.3, wob: 0.03 },
              { name: 'costs', from: 27, to: 35, wob: 0.02 },
            ],
            unit: 'k',
            x: ['6 months ago', '3 months ago', '{month}'],
          },
        ],
        [
          'sheet',
          '{month}, closed',
          {
            cols: ['What', '{month}', 'Before', 'Change'],
            rows: [
              ['Sales', '41,280', '38,110', '+8%'],
              ['Goods', '-17,900', '-16,700', '+7%'],
              ['Boxes and post', '-5,140', '-4,930', '+4%'],
              ['Wages', '-9,600', '-9,600', '0%'],
              ['Rent', '-2,400', '-2,400', '0%'],
            ],
            sum: ['Left', '6,240', '4,480', '+39%'],
            fx: '=SUM(B2:B6)',
          },
        ],
      ],
    ],
    mail: [
      'writer',
      'Writing to {r:1800-4200} customers about {item}',
      ['Shorter first line', 'One picture, one link', 'Read it on a phone', 'Goes out at nine'],
      [
        [
          'heads',
          'First line of the mail',
          { list: ['It is back, and there are 200', 'Good news about {item}', 'You asked. It is here again', 'Our biggest sale ever!!'], keep: 0 },
        ],
        [
          'bars',
          'Who opened it',
          {
            say: 'The short one wins',
            rows: [
              ['It is back', 47],
              ['You asked', 41],
              ['Good news', 29],
              ['Biggest sale', 12],
            ],
            unit: '%',
          },
        ],
      ],
      ['Send it to {r} people?', 'Send', 'One more pass', 'Sent to 200 first. Nobody left.'],
    ],
    shoot: [
      'painter',
      'Photographing {item}',
      ['Light from the left', 'Took out the plant', 'Shadow is too long', 'Shot {n:9-60} is the one'],
      [
        ['packshot', '{item}, first', { thing: '{thing}' }],
        ['packshot', '{item}, warmer', { thing: '{thing}' }],
        ['product', 'On the page', { thing: '{thing}', name: '{item}' }],
      ],
    ],
    page: [
      'maker',
      'Building the page for {item}',
      ['One photo, one price', 'Cut 6 icons', 'Loads in 0.4 s', 'The button is where thumbs are'],
      [
        ['product', '{item}', { thing: '{thing}', name: '{item}' }],
        [
          'screen',
          '{item}, on a phone',
          { screen: 'shop', thing: '{thing}', say: 'Price first, then why', points: ['Loads in 0.4 s', 'One button', 'Says when it arrives'] },
        ],
        ['before', 'Paying for it', {}],
      ],
      ['Ask 15% more for {item}?', 'Yes, more', 'Leave it', 'We would sell a third fewer and earn the same.'],
    ],
    pay: [
      'maker',
      'Making {item} one tap to buy',
      ['7 fields gone', 'Worked twice by mistake', 'Fixed: never twice', '31% more finish'],
      [
        ['code', 'pay.js', { snip: 'pay' }],
        ['before', 'The old form', {}],
        ['diff', 'Never charge twice', { snip: 'pay' }],
        [
          'lines',
          'People who finish paying',
          {
            say: 'One tap: a third more people finish',
            lines: [
              { name: 'one tap', from: 52, to: 81, bend: 0.6 },
              { name: 'form', from: 51, to: 53 },
            ],
            unit: '%',
            x: ['Mon', 'Wed', 'today'],
          },
        ],
      ],
      ['Good enough to ship?', 'Ship', 'One more pass', 'Paid 1,000 times in test. Charged 1,000 times.'],
    ],
    answer: [
      'writer',
      'Answering {n:12-90} customers',
      ['{r:8-60} done', 'One sent a poem', 'Sent a poem back', 'Nobody waits over an hour'],
      [
        ['inbox', 'Today', {}],
        [
          'bars',
          'What they ask',
          {
            say: 'Half of them ask where it is',
            rows: [
              ['where is it', 48],
              ['which bulb', 21],
              ['bring it back', 14],
              ['thank you', 12],
              ['poems', 2],
            ],
            unit: '%',
          },
        ],
      ],
      ['Refund after 40 days for {item}?', 'Give it', 'Say no', 'Our page says 30. She was away.'],
    ],
    back: [
      'scout',
      'Finding out why {item} comes back',
      ['9 came back', '7 for the same reason', 'It is the box', 'Asked for a better box'],
      [
        [
          'sheet',
          'Returns, {item}',
          {
            cols: ['Order', 'Day', 'Why', 'Kept?'],
            fx: '=COUNTIF(C2:C6, "broken")',
            rows: [
              ['1187', 2, 'broken', 'no'],
              ['1190', 3, 'broken', 'no'],
              ['1165', 9, 'colour', 'no'],
              ['1211', 2, 'broken', 'no'],
              ['1204', 30, 'moved away', 'yes'],
            ],
            warn: [],
          },
        ],
        [
          'bars',
          'Why it comes back',
          {
            say: 'It is the box, not {item}',
            rows: [
              ['broken on the way', 7],
              ['colour', 1],
              ['moved away', 1],
            ],
          },
        ],
      ],
      ['Buy stronger boxes for {item}?', 'Spend it', 'Not now', '0.80 more each. Broken ones cost us 6.'],
    ],
    sale: [
      'painter',
      'Drawing the sale window for {item}',
      ['Bigger words', 'One thing only', 'Red was too loud', 'Red is fine'],
      [
        ['sale', 'Window, first', { thing: '{thing}', say: 'Half price, all week' }],
        ['sale', 'Window, louder', { thing: '{thing}', say: 'Half off, whole {thing}' }],
        ['sale', 'Window, last', { thing: '{thing}', say: 'The last forty' }],
      ],
      ['Put the sale in the window?', 'Ship', 'One more pass', 'It starts at eight tomorrow.'],
    ],
    stock: [
      'keeper',
      'Counting {item}',
      ['{n:20-400} left', 'Found 12 behind the door', 'Two weeks at this pace', 'Ordered more'],
      [
        [
          'sheet',
          'Stock',
          {
            chart: 'Weeks left',
            by: 3,
            cols: ['Thing', 'Left', 'A week', 'Weeks'],
            rows: [
              ['Hat lamp', 84, 31, 2.7],
              ['Slow kettle', 210, 24, 8.8],
              ['Rim cup', 402, 66, 6.1],
              ['Kitchen chair', 19, 9, 2.1],
              ['Belly vase', 57, 8, 7.1],
            ],
            warn: ['2.1', '2.7'],
          },
        ],
        [
          'lines',
          '{item}, sold and left',
          {
            say: 'We run out on the 14th',
            lines: [
              { name: 'left', from: 210, to: 0, bend: 0.9 },
              { name: 'sold', from: 0, to: 210 },
            ],
            x: ['1st', '7th', '14th'],
          },
        ],
      ],
    ],
    price: [
      'scout',
      'Looking at what others ask for a lamp',
      ['11 shops', 'We are in the middle', 'Theirs has plastic inside', 'Said so on the page'],
      [
        [
          'bars',
          'Price of the same thing',
          {
            say: 'We ask less than most',
            rows: [
              ['shop A', 89],
              ['shop B', 74],
              ['shop C', 61],
              ['ours', 48],
              ['shop D', 39],
            ],
            best: 3,
          },
        ],
        ['product', 'Said it plainly', { thing: 'lamp', words: 'No plastic inside. We opened three others to check.' }],
      ],
    ],
  },
};
export const river = {
  id: 'river',
  name: 'Bring back a river',
  kind: 'words',
  work: 'document',
  tint: '#3f7d74',
  words: {
    chapter: [
      'Old maps',
      'Room to bend',
      'Stones and roots',
      'Who owns the bank',
      'The first flood',
      'Eels',
      'What it costs',
      'Asking the neighbours',
    ],
  },
  lead: ['Making it a book people carry', 'Moving chapter 3 to the front'],
  teams: ['Book', 16, ['chapter', 'fact', 'figure']],
  topics: {
    chapter: [
      'writer',
      'Writing "{chapter}"',
      ['Began with a story', 'Cut two pages', 'One idea a page', 'A farmer read it', 'He kept it'],
      [
        [
          'doc',
          '{chapter}',
          {
            body: [
              'Start with old maps, then with old people.',
              '-Residents are able to provide valuable insights.',
              '+An old neighbour will tell you where it flooded.',
              'Write all of it down. You will need the stories later.',
            ],
            notes: ['Could this come first?', 'It needs the maps before it'],
          },
        ],
        ['heads', 'Chapter title', { list: ['{chapter}', 'Leave one bank low', 'Smooth water is fast water', 'Ask before you dig'] }],
        [
          'doc',
          '{chapter}, second pass',
          {
            by: 'Read by one farmer',
            body: [
              'Make the bed wider than you think and rougher than you like.',
              '*Smooth water is fast water.*',
              'Stones slow it down. Roots hold what the stones let go.',
              '+Leave one bank low. That is where the flood goes.',
            ],
          },
        ],
      ],
      ['Start with maps or with the flood?', 'Maps', 'The flood', 'The flood is stronger. The maps make sense of it.'],
    ],
    fact: [
      'judge',
      'Checking "{chapter}"',
      ['14 claims', 'One was a guess', 'Asked an engineer', 'Said how sure we are'],
      [
        [
          'sources',
          '{chapter}: what holds',
          {
            say: '{chapter}: four things hold, one does not',
            list: [
              ['Wider beds slow floods', 'Nine rivers, measured', 'yes'],
              ['Eels came back in 3 years', 'Two rivers of five', 'part'],
              ['It pays for itself', 'Nobody has shown it', 'no'],
              ['Banks need willow', 'Every engineer we asked', 'yes'],
            ],
          },
        ],
        [
          'lines',
          'After the bends came back',
          {
            say: 'Floods are a third lower with bends',
            lines: [
              { name: 'straight', from: 1, to: 1.4, peak: 3.4, wob: 0.01 },
              { name: 'with bends', from: 1, to: 1.6, peak: 2.3, when: 0.6, wide: 0.24, wob: 0.01 },
            ],
            unit: ' m',
            x: ['rain', '6 h', '12 h'],
          },
        ],
      ],
    ],
    figure: [
      'painter',
      'Drawing the river for "{chapter}"',
      ['Too tidy', 'Added a fallen tree', 'Shows the low bank', 'Prints well in grey'],
      [
        ['flood', 'Before and after', { say: 'Room to bend', sub: 'The low bank takes the flood', level: 0.44 }],
        ['paper', '{chapter}, laid out', { by: 'Page 31', say: 'tree goes here' }],
        ['still', 'The photo it opens with', { scene: 'above', light: 'dawn', say: '' }],
      ],
    ],
  },
};
export const parts = {
  id: 'parts',
  name: 'Soft Parts',
  kind: 'design',
  work: 'design',
  tint: '#2f6f55',
  words: {
    part: ['the button', 'the date picker', 'the switch', 'the search field', 'the slider', 'the menu', 'the card', 'the empty state'],
    face: ['the text face', 'the headline', 'the numbers', 'the small print'],
  },
  lead: ['Removing one more button', 'Keeping it all one hand', 'Saying no to a new grey'],
  teams: ['Parts', 16, ['colour', 'type', 'icons'], [['Components', 20, ['part', 'touch', 'css']]]],
  topics: {
    part: [
      'painter',
      'Drawing {part}',
      ['Too round', 'Less round', 'Works at night', 'Feels like the others now'],
      [
        ['parts', '{part}, among the others', {}],
        ['before', '{part}', { a: 'Save it', b: 'One shape, three moods', say: 'Pressed right first time, 98 of 100' }],
        ['parts', '{part}, by night', {}],
      ],
      ['Round corners: 8 or 12?', '8', '12', 'Twelve is friendlier. Eight fits more on a phone.'],
    ],
    touch: [
      'judge',
      'Pressing {part} with gloves on',
      ['38 was too small', '48 works', 'Thumb covers the word', 'Moved the word up'],
      [
        [
          'heat',
          'Where thumbs land',
          {
            at: [3.5, 3.4, 2, 1],
            say: 'People press lower than they look',
            cols: ['1', '2', '3', '4', '5', '6', '7', '8'],
            rows: ['top', '', 'middle', '', 'foot'],
          },
        ],
        ['parts', '{part} at 48', {}],
        [
          'term',
          'Everyone can use it',
          {
            run: 'check {part}',
            out: ['+read aloud correctly', '+works with keys only', '+enough contrast, 7.2', '!ring hidden at night', '>1 to fix'],
          },
        ],
      ],
    ],
    css: [
      'maker',
      'Building {part}',
      ['Half the code', 'No library', 'Moves in 180 ms', 'Works in old browsers'],
      [
        ['code', 'theme.css', { snip: 'tokens' }],
        ['diff', '{part}, touchable', { snip: 'tokens' }],
        ['parts', '{part}, alive', {}],
      ],
      ['Merge {part}?', 'Merge', 'Let me look', 'All checks pass. It replaces four old ones.'],
    ],
    colour: [
      'painter',
      'Mixing colour {n:2-12}',
      ['Clay was too pink', 'Readable on all of them', 'Printed it to be sure', 'Night set done'],
      [
        ['ramps', 'Set {n}', {}],
        ['ramps', 'Set {n}, checked', { say: 'text is safe from here on' }],
        ['parts', 'In use', {}],
      ],
    ],
    type: [
      'painter',
      'Choosing {face}',
      ['Tried 14', 'This g is honest', 'Numbers line up', 'Reads on a moving bus'],
      [
        ['type', '{face}, first', {}],
        ['type', '{face}, kept', { say: 'Numbers that line up: 1,204.50' }],
      ],
      ['One typeface or two?', 'One', 'Two', 'Two looks richer. One loads faster and never clashes.'],
    ],
    icons: [
      'painter',
      'Drawing {n:12-24} icons',
      ['All on one grid', 'Bell looked like a hat', 'Now it is a bell', 'Same line everywhere'],
      [
        ['icons', 'Set {n}', {}],
        ['icons', 'Set {n}, thinner', {}],
        ['app', 'In a real app', {}],
      ],
    ],
  },
};
export const compiler = {
  id: 'compiler',
  name: 'Tiny compiler',
  kind: 'code',
  look: 'blocks',
  tint: '#d98a4b',
  words: {
    file: ['parse.rs', 'check.rs', 'emit.rs', 'lex.rs', 'say.rs'],
    bug: ['the empty loop', 'names with accents', 'very long lines', 'a missing bracket', 'minus minus one'],
  },
  lead: ['Keeping it under 6,000 lines', 'Saying no to a feature', 'Reading every change'],
  teams: ['Compiler', 18, ['bug', 'old', 'tree'], [['Speed', 12, ['fast', 'fastcode']]]],
  topics: {
    fast: [
      'maker',
      'Making {file} {x:2-5} times faster',
      ['Copied every name twice', 'Copies none now', 'Broke accents', 'Accents are back', '41 ms'],
      [
        ['flame', 'Where the time goes', {}],
        ['diff', 'Stop copying names', { snip: 'parse' }],
        [
          'bars',
          '100,000 lines',
          {
            say: 'Faster than opening the file',
            rows: [
              ['last month', 214],
              ['last week', 120],
              ['now', 41],
            ],
            best: 2,
            unit: ' ms',
          },
        ],
      ],
      ['Break old files to make it faster?', 'Break them', 'Never', 'Twice as fast. 3 of 900 old files stop working.'],
    ],
    fastcode: [
      'maker',
      'Rewriting the hot loop in {file}',
      ['Smaller by 80 lines', 'Same answers', 'Easier to read', 'Judge likes it'],
      [
        ['code', '{file}', { snip: 'parse' }],
        ['term', 'Speed', { run: 'bench {file}', out: ['before | 214 ms', 'after | 88 ms', '+same output, 900 files', '>2.4× faster'] }],
      ],
      ['Merge {file}?', 'Merge', 'Let me look', 'All 412 tests pass. 80 lines fewer.'],
    ],
    bug: [
      'maker',
      'Fixing {bug}',
      ['Made it fail', 'Made it fail smaller', 'Found it in {file}', 'Fixed in one line', 'Added a test'],
      [
        ['term', 'Before', { run: 'test', out: ['+reads old files', '+keeps comments', '!{bug}', '+says what is wrong', '>411 of 412'] }],
        ['diff', 'Fix {bug}', { snip: 'parse' }],
        ['term', 'After', { run: 'test', out: ['+reads old files', '+keeps comments', '+{bug}', '+says what is wrong', '>412 of 412'] }],
      ],
      ['Merge the fix for {bug}?', 'Merge', 'Let me look', 'One line, one test, everything passes.'],
    ],
    old: [
      'writer',
      'Explaining {bug} better',
      ['Says what to do next', 'No numbers', 'Suggests the right name', 'My aunt understood it'],
      [
        ['code', 'say.rs', { snip: 'say', say: 'say what to do next' }],
        ['diff', 'Speak like a person', { snip: 'say' }],
        ['term', 'What you see now', { run: 'build shop', out: ['!No totl here. Did you mean total?', 'line 14 |  pay(totl)', '>1 to fix'] }],
      ],
    ],
    tree: [
      'scout',
      'Drawing what it makes of {bug}',
      ['It reads left to right', 'Wrong about minus', 'Right about minus'],
      [
        ['tree', 'One line, understood', {}],
        ['tree', 'Minus, the right way', { src: 'let lift = wind * cos(slope) + 2', say: 'an angle' }],
      ],
    ],
  },
};
export const market = {
  id: 'market',
  name: 'Harbour market',
  kind: 'data',
  work: 'sheet',
  src: 'From the season’s sheet',
  exact: true,
  tint: '#3f8f5c',
  words: {
    stall: ['the noodle stall', 'the book table', 'the pottery wheel', 'the band corner', 'the soap maker', 'the second-hand rail'],
    thing: ['chairs', 'cables', 'tents', 'lamps', 'cups', 'buckets'],
    seller: [
      ...['Smoke & Salt', 'Bao Bao', 'Two Pans', 'The Pickle Man', 'Oyster Row', 'Little Fire'],
      ...['Cold Front', 'Green Hour', 'Pepper Street', 'Lantern Tea', 'Crust', 'Sugar Smith'],
    ],
    night: ['opening night', 'the first Friday', 'the first Saturday', 'the long weekend', 'the last Friday', 'the last night', 'a rainy night'],
  },
  lead: ['Making the sums agree', 'Leaving room for rain', 'Asking who pays for the tent'],
  teams: [
    'Market',
    20,
    ['offer', 'day', 'money', 'takings'],
    [
      ['Stalls', 52, ['offer', 'place', 'permit'], [['Permits', 18, ['permit']]]],
      ['Takings', 34, ['money', 'takings']],
      ['Nights', 36, ['need', 'crew', 'day']],
      ['Poster', 18, ['need', 'tell']],
    ],
  ],
  topics: {
    takings: [
      'keeper',
      'Checking the takings of {seller}',
      ['Counted twice', 'Off by one bun', 'Same as the bank says', 'Better than last year'],
      [
        [
          'bars',
          'Takings by stall',
          {
            say: 'Pepper Street leads by a fifth',
            rows: [
              ['Pepper Street', 29521],
              ['Smoke & Salt', 24662],
              ['Bao Bao', 23616],
              ['Little Fire', 19800],
              ['Two Pans', 13959],
              ['Oyster Row', 12432],
            ],
            pre: '£',
          },
        ],
        [
          'sheet',
          'Takings, this season',
          {
            chart: 'Takings',
            by: 3,
            cols: ['Stall', 'Nights', 'A night', 'Takings'],
            rows: [
              ['Pepper Street', 23, 151, '£29,521'],
              ['Smoke & Salt', 22, 118, '£24,662'],
              ['Bao Bao', 24, 164, '£23,616'],
              ['Little Fire', 20, 132, '£19,800'],
              ['Two Pans', 18, 141, '£13,959'],
              ['Oyster Row', 12, 74, '£12,432'],
            ],
            sum: ['Together', 119, '', '£123,990'],
          },
        ],
      ],
    ],
    offer: [
      'writer',
      'Writing the offer for {seller}',
      ['Rent on the first line', 'One page', 'Took out “synergy”', 'They can sign it standing up'],
      [
        [
          'bars',
          'What a stall keeps',
          {
            say: 'After rent and fee, most of it stays',
            rows: [
              ['Pepper Street', 21838],
              ['Smoke & Salt', 17743],
              ['Bao Bao', 16462],
              ['Little Fire', 13824],
              ['Two Pans', 9044],
            ],
            pre: '£',
          },
        ],
        [
          'doc',
          'Offer, {seller}',
          {
            head: 'A stall by the harbour, for the season',
            by: 'Offer to {seller}, draft 2',
            body: [
              'You get pitch {n:2-24}, with water, light and power.',
              '-Terms are subject to further discussion.',
              '+Rent is £180 a night, and 12% of what you sell.',
              '*If it rains out, you pay nothing for that night.',
            ],
            notes: ['Rent first, then the view', 'Ready to send'],
            who: ['Judge', 'Lead'],
          },
        ],
      ],
      ['Send the offer to {seller}?', 'Send', 'One more pass', '£180 a night and 12%. Same as the others.'],
    ],
    permit: [
      'writer',
      'Filling in the permit for {seller}',
      ['Page 2 wants a map', 'Drew the map', 'Gas is six metres away', 'Signed'],
      [
        [
          'sheet',
          'Permits',
          {
            cols: ['Stall', 'Sent', 'Answer', 'Status'],
            fx: '=COUNTIF(D2:D7, "waiting")',
            rows: [
              ['Smoke & Salt', '2 May', '9 May', 'yes'],
              ['Bao Bao', '2 May', '9 May', 'yes'],
              ['Oyster Row', '4 May', '12 May', 'yes'],
              ['Little Fire', '4 May', '', 'waiting'],
              ['Crust', '6 May', '', 'waiting'],
              ['Lantern Tea', '6 May', '11 May', 'yes'],
            ],
            warn: ['waiting'],
          },
        ],
        [
          'doc',
          'Permit, {seller}',
          {
            head: 'Permit to sell food outdoors',
            by: '{seller}, page 1 of 3',
            body: [
              'Pitch {n:2-24}, on the harbour wall, 3 by 3 metres.',
              'Two gas bottles, fixed, six metres from the crowd.',
              '-We will try to close on time.',
              '+Last order at 22:30. Lights out at 23:00.',
            ],
            notes: ['They ask for a time, so give one', 'All three pages match'],
          },
        ],
      ],
      ['Send the permit for {seller}?', 'Send', 'One more pass', 'All three pages checked. Answers take a week.'],
    ],
    crew: [
      'keeper',
      'Finding the crew for {night}',
      ['Nine said yes', 'One can only pack up', 'Swapped two', 'Everyone has a break'],
      [
        [
          'sheet',
          'Crew, {night}',
          {
            cols: ['Who', 'From', 'To', 'Does', 'Said yes?'],
            fx: '=COUNTIF(E2:E7, "yes")',
            rows: [
              ['Ines', '14:00', '20:00', 'tents', 'yes'],
              ['Tomas', '14:00', '20:00', 'power', 'yes'],
              ['Ruth', '16:30', '23:00', 'gate', 'yes'],
              ['Dele', '16:30', '23:00', 'gate', 'not yet'],
              ['Mina', '17:00', '23:30', 'money', 'yes'],
              ['Oskar', '22:00', '00:30', 'pack up', 'yes'],
            ],
            warn: ['not yet'],
          },
        ],
      ],
    ],
    money: [
      'keeper',
      'Making the money add up for {stall}',
      ['Off by £40', 'It was the ice', 'Adds up', 'Found £120 more'],
      [
        [
          'sheet',
          'Opening night, money',
          {
            cols: ['What', 'Plan', 'Real', 'Left'],
            rows: [
              ['Tents', '£900', '£860', '£40'],
              ['Music', '£600', '£640', '-£40'],
              ['Power', '£310', '£288', '£22'],
              ['Food permits', '£180', '£180', '£0'],
              ['Toilets', '£420', '£510', '-£90'],
              ['Posters', '£90', '£74', '£16'],
            ],
            sum: ['All', '£2,500', '£2,552', '-£52'],
            warn: ['-£40', '-£90'],
          },
        ],
        [
          'bars',
          'Where it goes',
          {
            say: 'Tents are a third of it',
            rows: [
              ['tents', 860],
              ['music', 640],
              ['toilets', 510],
              ['power', 288],
              ['permits', 180],
              ['posters', 74],
            ],
            pre: '£',
          },
        ],
        [
          'sheet',
          'Money, with a chart',
          {
            chart: 'Real cost',
            by: 2,
            cols: ['What', 'Plan', 'Real'],
            rows: [
              ['Tents', '£900', '£860'],
              ['Music', '£600', '£640'],
              ['Power', '£310', '£288'],
              ['Toilets', '£420', '£510'],
              ['Posters', '£90', '£74'],
            ],
          },
        ],
      ],
      ['We are £52 over. Fewer tents or no posters?', 'Fewer tents', 'No posters', 'One tent less covers it. It may rain.'],
    ],
    need: [
      'scout',
      'Finding {n:20-300} {thing}',
      ['School lends 80', 'Church lends 40', 'Need a van', 'Van found'],
      [
        [
          'sheet',
          'Things to find',
          {
            cols: ['Thing', 'Need', 'Have', 'From'],
            fx: '=B2-C2',
            rows: [
              ['Chairs', 160, 120, 'school'],
              ['Cables', 24, 24, 'theatre'],
              ['Tents', 9, 6, 'rent'],
              ['Lamps', 40, 11, 'us'],
              ['Cups', 600, 600, 'café'],
              ['Buckets', 12, 3, 'anyone'],
            ],
            warn: ['rent', 'anyone'],
          },
        ],
        [
          'bars',
          'Still missing',
          {
            say: 'Chairs are nearly there. Lamps are not',
            rows: [
              ['chairs', 40],
              ['lamps', 29],
              ['buckets', 9],
              ['tents', 3],
            ],
            best: 1,
          },
        ],
      ],
      ['Rent 40 {thing} for the day?', 'Spend it', 'Not now', '£64. Or ask the choir, who say yes to everything.'],
    ],
    place: [
      'maker',
      'Finding a place for {stall}',
      ['Not beside the band', 'Needs water', 'Moved to the shade', 'Pram fits through'],
      [
        ['reach', 'Who can walk here', { say: '2,100 homes in 10 minutes', sub: 'Along the harbour wall' }],
        [
          'heat',
          'How busy, by hour',
          {
            at: [3, 1.5, 1.3, 2.2],
            say: 'Supper is the crush, and {stall} needs two people',
            cols: ['16', '17', '18', '19', '20', '21', '22', '23'],
            rows: ['north end', 'fountain', 'band', 'south end'],
          },
        ],
      ],
    ],
    tell: [
      'painter',
      'Drawing the poster for {night}',
      ['One word: tonight', 'Bigger', 'Reads from a bike'],
      [
        ['sale', 'Poster, first', { say: 'Bring a chair', sub: 'By the harbour, from five', thing: 'chair' }],
        ['sale', 'Poster, second', { say: 'Supper by the water', sub: 'From five until eleven. Rain or not.', thing: 'vase' }],
      ],
      ['Print 300 posters?', 'Print it', 'One more pass', '£74, ready tomorrow at nine.'],
    ],
    day: [
      'writer',
      'Writing the plan for {night}',
      ['Band at eight', 'No band at eight', 'Children first', 'Fits one page'],
      [
        [
          'sheet',
          'Hour by hour',
          {
            cols: ['Hour', 'What', 'Who', 'Ready?'],
            fx: '=COUNTIF(D2:D6, "no")',
            rows: [
              ['14:00', 'Tents up', '9 people', 'yes'],
              ['17:00', 'Open', 'everyone', 'yes'],
              ['18:30', 'Soup', 'the café', 'yes'],
              ['20:30', 'Band', 'they say so', 'no'],
              ['23:00', 'Chairs back', '6 people', 'no'],
            ],
            warn: ['no'],
          },
        ],
        [
          'story',
          'The night',
          {
            say: 'One night, start to finish',
            sub: 'Two things still open',
            events: [
              ['14:00', 'Tents'],
              ['17:00', 'Open'],
              ['18:30', 'Soup'],
              ['20:30', 'Band?', 1],
              ['23:00', 'Chairs back?', 1],
            ],
          },
        ],
      ],
    ],
  },
};
export const wheat = {
  id: 'wheat',
  name: 'Wheat forecast',
  kind: 'data',
  src: 'Farm records and the drone',
  exact: true,
  tint: '#b98a1f',
  words: {
    field: [
      ...['the north field', 'Long Acre', 'the wet corner', 'the hill field', 'Twelve Oaks', 'the railway strip'],
      ...['the mill field', 'Church Piece', 'the river field', 'Top Forty', 'the long bank', 'Nine Elms'],
    ],
  },
  lead: ['Guessing the harvest', 'Asking the farmer too', 'Choosing the day'],
  teams: [
    'Wheat',
    12,
    ['test', 'sell', 'trucks', 'guess'],
    [
      ['Fields', 48, ['fly', 'soil', 'guess']],
      ['Harvest', 34, ['guess', 'test', 'trucks']],
      ['Buyers', 16, ['contract', 'sell']],
    ],
  ],
  topics: {
    trucks: [
      'keeper',
      'Booking the combine for {field}',
      ['Dry enough by nine', 'Two trucks, not three', 'Rain on the twelfth', 'Moved it a day'],
      [
        [
          'sheet',
          'Harvest days',
          {
            cols: ['Field', 'Day', 'Combine', 'Trucks', 'Weather'],
            fx: '=SUM(D2:D6)',
            rows: [
              ['Hill field', '6 Aug', 'ours', 2, 'dry'],
              ['Twelve Oaks', '8 Aug', 'ours', 3, 'dry'],
              ['North', '9 Aug', 'ours', 3, 'dry'],
              ['Long Acre', '11 Aug', 'rented', 3, 'rain near'],
              ['Wet corner', '20 Aug', 'ours', 1, 'dry'],
            ],
            warn: ['rain near'],
          },
        ],
      ],
      ['Rent a second combine for {field}?', 'Spend it', 'Not now', '£1,900 for a day. It beats the rain by one.'],
    ],
    sell: [
      'scout',
      'Comparing buyers for {n:40-320} tonnes',
      ['Asked four mills', 'The nearest pays less', 'It also pays sooner', 'Two are worth a call'],
      [
        [
          'lines',
          'Price of a tonne',
          {
            say: 'Up 9% since June',
            lines: [
              { name: 'milling', from: 201, to: 219, wob: 0.02 },
              { name: 'feed', from: 178, to: 183, wob: 0.02 },
            ],
            x: ['June', 'July', 'August'],
          },
        ],
        [
          'sheet',
          'Four buyers',
          {
            chart: 'A tonne',
            by: 1,
            cols: ['Buyer', 'A tonne', 'Pays in', 'Collects'],
            fx: '=MAX(B2:B5)',
            rows: [
              ['Weir Mill', '£219', '30 days', 'yes'],
              ['Holt', '£214', '7 days', 'yes'],
              ['Eastport', '£221', '60 days', 'no'],
              ['Barrow', '£208', '14 days', 'yes'],
            ],
            warn: ['no'],
          },
        ],
      ],
      ['Sell half of it now?', 'Yes, half', 'Wait', '£219 today. It was £201 in June.'],
    ],
    contract: [
      'writer',
      'Writing the contract for {n:40-320} tonnes',
      ['Two pages, not nine', 'Put the date in', 'What if it is wet?', 'Now it says'],
      [
        [
          'doc',
          'Contract, {n} tonnes',
          {
            about: 'contract',
            head: 'Sale of {n} tonnes of milling wheat',
            by: 'To Weir Mill, draft 4',
            body: [
              'The price is £219 a tonne, collected from the farm.',
              '-Payment shall be made in due course.',
              '+Weir Mill pays within 30 days of the last load.',
              '*Above 15% moisture, the price falls by £2 for each point.',
            ],
            notes: ['Give the day, not “in due course”', 'Clear now'],
            who: ['Judge', 'Lead'],
          },
        ],
      ],
      ['Send the contract to Weir Mill?', 'Send', 'One more pass', '{n} tonnes at £219, paid in 30 days.'],
    ],
    fly: [
      'scout',
      'Flying over {field}',
      ['Took {n:200-900} photos', 'Dry on the east side', 'A fox looked up', 'Ready in 9 days'],
      [
        ['fields', '{field}', { say: '{field}', num: 'ready in {d:4-16} days' }],
        [
          'heat',
          '{field}, how green',
          {
            at: [8, 2.5, 2.6, 3],
            say: 'The east side is thirsty',
            cols: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
            rows: ['A', 'B', 'C', 'D', 'E', 'F'],
          },
        ],
        ['fields', '{field}, a week on', { say: '{field}, today', num: '{t:6-7}.{u:0-9} t a hectare' }],
      ],
      ['Harvest {field} before the storm?', 'Early', 'Wait', 'Early loses 4%. A storm would lose a third.'],
    ],
    guess: [
      'maker',
      'Guessing the harvest of {field}',
      ['30 years of rain', 'May decides it', 'Within 3% last year', '7.4 tonnes'],
      [
        [
          'lines',
          '{field}, tonnes a hectare',
          {
            say: 'A good year for {field}',
            lines: [
              { name: 'this year', from: 3, to: 7.4, wob: 0.03 },
              { name: '30 years', from: 3, to: 6.1, wob: 0.02 },
            ],
            unit: ' t',
            band: 1,
            x: ['April', 'June', 'August'],
          },
        ],
        ['code', 'harvest.sql', { snip: 'crop' }],
        [
          'sheet',
          'All fields',
          {
            cols: ['Field', 'Hectares', 'Tonnes', 'Cut on'],
            fx: '=SUM(C2:C6)',
            rows: [
              ['North', 42, 311, '9 Aug'],
              ['Long Acre', 31, 220, '11 Aug'],
              ['Wet corner', 9, 41, '20 Aug'],
              ['Hill field', 27, 170, '6 Aug'],
              ['Twelve Oaks', 36, 263, '8 Aug'],
            ],
            sum: ['All', 145, '1,005', ''],
          },
        ],
      ],
      ['Trust the drone or the farmer?', 'Drone', 'Farmer', 'They differ by 3 days on {field}.'],
    ],
    soil: [
      'scout',
      'Measuring the soil in {field}',
      ['Dug 12 holes', 'Clay below 40 cm', 'Worms, plenty', 'Water it on Tuesday'],
      [
        [
          'bars',
          'Water in the soil',
          {
            say: '{field} needs water first',
            rows: [
              ['the orchard', 34],
              ['the paddock', 21],
              ['the low meadow', 19],
              ['the lane', 14],
              ['{field}', 9],
            ],
            best: 4,
            unit: '%',
          },
        ],
        ['rain', 'Rain this week', { say: 'Rain on Tuesday', sub: '46 mm, then dry until the weekend' }],
      ],
    ],
    test: [
      'judge',
      'Testing last year’s guess for {field}',
      ['Off by 11%', 'It forgot the hail', 'Off by 3%', 'Told the farmer'],
      [
        [
          'bars',
          'How far off we were',
          {
            say: 'Close, except in the year of the hail',
            rows: [
              ['2021', 4],
              ['2022', 3],
              ['2023, hail', 11],
              ['2024', 4],
              ['2025', 3],
            ],
            best: 2,
            unit: '%',
          },
        ],
        [
          'doc',
          'What we got wrong',
          {
            head: 'We were off by 3%, and hail was most of it',
            body: ['We guessed 7.1 tonnes. It was 6.9.', '+The hill field lost a strip to hail on 2 July.', 'Without hail we were off by 1%.'],
          },
        ],
      ],
    ],
  },
};
export const pines = {
  id: 'pines',
  name: 'House in the pines',
  kind: 'design',
  work: 'house',
  tint: '#6b7b4c',
  words: {
    room: ['the kitchen', 'the stairs', 'the small room', 'the workshop', 'the long window', 'the porch'],
    hour: ['morning', 'noon', 'evening', 'snow'],
  },
  lead: ['Keeping it small', 'Asking them where they drink coffee', 'Saying no to a second bath'],
  teams: ['House', 18, ['plan', 'sun', 'look', 'join', 'price']],
  topics: {
    plan: [
      'maker',
      'Moving {room}, version {v:2-19}',
      ['Turned the stairs', 'Gained 40 cm', 'Door hit the oven', 'Door slides now'],
      [
        ['plan', '{room}, version {v}', { say: 'Door slides now', note: 'Version {v}' }],
        ['cut', 'Cut through {room}', {}],
        ['plan', '{room}, version {v}b', { say: '40 cm more for {room}' }],
      ],
      ['{room} to the east for morning light?', 'East', 'Leave it', 'It costs one tree and gains two hours of sun.'],
    ],
    sun: [
      'scout',
      'Following the sun through {room}',
      ['None in December', 'Moved the window up', 'Reaches the table at 11', 'Good place for a cat'],
      [
        ['cut', 'Winter noon', { say: 'Sun reaches the back wall in January' }],
        [
          'heat',
          'Hours of sun in {room}',
          {
            at: [5.5, 0.5, 2.6, 2],
            say: 'Sun at breakfast, from March',
            cols: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
            rows: ['08', '10', '12', '14', '16', '18'],
          },
        ],
        ['view', 'At {hour}', { hour: '{hour}' }],
      ],
    ],
    look: [
      'painter',
      'Showing it at {hour}',
      ['Fewer trees', 'Lit one window', 'Roof is quieter', 'They want to move in'],
      [
        ['view', 'First idea', { hour: 'noon' }],
        ['stuff', 'What it is made of', {}],
        ['view', 'At {hour}', { hour: '{hour}' }],
      ],
    ],
    join: [
      'maker',
      'Drawing how {room} is held up',
      ['No steel', 'One peg', 'Peg split', 'Oak peg'],
      [
        ['joint', 'Beam over {room}', {}],
        ['joint', 'With a longer tongue', { say: 'Longer by 20, twice as strong' }],
        ['cut', 'Where it sits', { say: 'Two beams carry {room}' }],
      ],
      ['Oak costs twice as much as pine. Oak?', 'Oak', 'Pine', 'Only for the pegs and the stairs: 640 more.'],
    ],
    price: [
      'keeper',
      'Pricing {room}',
      ['Three quotes', 'One forgot the roof', 'Saved on tiles', 'Within budget by 900'],
      [
        [
          'sheet',
          'Costs',
          {
            cols: ['Part', 'Plan', 'Quote', 'Over'],
            rows: [
              ['Timber', '18,000', '17,200', '-800'],
              ['Roof', '9,500', '11,100', '+1,600'],
              ['Windows', '12,000', '11,400', '-600'],
              ['Stairs', '3,200', '2,900', '-300'],
              ['Stove', '2,400', '1,600', '-800'],
            ],
            sum: ['All', '45,100', '44,200', '-900'],
            warn: ['+1,600'],
          },
        ],
        ['stuff', 'The cheaper three', { say: 'Same pine, thinner boards' }],
      ],
    ],
  },
};
export const album = {
  id: 'album',
  name: 'Album three',
  kind: 'music',
  work: 'music',
  look: 'music',
  tint: '#a8324a',
  words: { song: ['Late, and Lovely', 'Nine Lamps', 'Slow Ferry', 'The Good Chair', 'Rain on Tin', 'Not Yet Sunday'] },
  lead: ['Ordering the songs', 'Listening in a car', 'Cutting the ninth song'],
  teams: ['Album', 14, ['mix', 'voice', 'drum', 'cover']],
  topics: {
    mix: [
      'maker',
      'Mixing "{song}"',
      ['Piano too loud', 'Voice up a hair', 'Took out the reverb', 'Sounds good in a car', 'Sounds good in a kitchen'],
      [
        ['tracks', '{song}', {}],
        ['eq', '{song}, piano', {}],
        ['wavef', '{song}, mix {n:2-20}', { say: 'Quieter, and closer' }],
      ],
      ['Open the album with "{song}"?', 'Yes', 'No', 'It is slow, and nobody skipped it.'],
    ],
    voice: [
      'keeper',
      'Cleaning the voice on "{song}"',
      ['One chair creak', 'Kept the breath', 'Took out the bus', 'She sounds close'],
      [
        ['heard', '{song}, voice', {}],
        ['wavef', '{song}, cleaned', {}],
      ],
      ['Keep the breath before "{song}"?', 'Keep', 'Drop', 'It is human. It is also loud.'],
    ],
    drum: [
      'maker',
      'Trying drum {n:3-40} on "{song}"',
      ['Real drums', 'Brushes', 'A suitcase', 'The suitcase wins'],
      [
        ['tracks', '{song}, with a suitcase', {}],
        ['score', '{song}', { how: 'Like walking home', say: 'later here' }],
        ['code', 'tape.js', { snip: 'synth' }],
      ],
      ['Real drums or the suitcase?', 'Real', 'Suitcase', 'Eight of ten picked the suitcase without knowing.'],
    ],
    cover: [
      'painter',
      'Drawing cover {n:2-40}',
      ['Too loud', 'No photo', 'Works as a thumbnail', 'Would buy it for the cover'],
      [
        ['cover', 'Cover {n}', { name: '{song}' }],
        ['cover', 'Cover {n}, again', { name: 'Album three' }],
        ['cover', 'Cover {n}, last', { name: '{song}' }],
      ],
      ['Print cover {n}?', 'Print it', 'One more pass', '500 sleeves, ready in a week.'],
    ],
  },
};
export const recipes = {
  id: 'recipes',
  name: 'Sunday recipes',
  kind: 'words',
  look: 'fruit',
  tint: '#e3a21a',
  words: { dish: ['the lemon cake', 'the orange soup', 'three-day bread', 'salt lemons', 'the garden salad'] },
  lead: ['Cooking it myself', 'Leaving out the fish', 'Making it 60 recipes, not 80'],
  teams: ['Recipes', 12, ['test', 'draw', 'units', 'jacket']],
  topics: {
    test: [
      'judge',
      'Cooking {dish}, try {n:2-9}',
      ['Sank in the middle', 'Less sugar', 'Oven runs hot', 'It rose', 'Ate all of it'],
      [
        ['dish', '{dish}, try {n}', {}],
        [
          'lines',
          'Middle of the cake',
          {
            say: 'Done at 35 minutes, not 45',
            lines: [
              { name: 'new', from: 20, to: 96, bend: 0.6 },
              { name: 'old', from: 20, to: 91, bend: 1.1 },
            ],
            unit: '°',
            limit: 94,
            limitSay: 'done',
            x: ['0', '20', '45 min'],
          },
        ],
        ['spread', 'As it will print', {}],
      ],
      ['{dish} failed twice. Leave it out?', 'Leave it out', 'Try again', 'It works in my oven and in nobody else’s.'],
    ],
    draw: [
      'painter',
      'Drawing the steps of {dish}',
      ['4 steps', 'Lost the oven glove', 'A child could follow it', 'A child did'],
      [
        ['steps', '{dish}', {}],
        ['spread', 'Beside the photo', {}],
      ],
    ],
    units: [
      'keeper',
      'Turning the cups in {dish} into grams',
      ['A cup is not a cup', '60 recipes done', 'One had 9 eggs', 'It was 3 eggs'],
      [
        [
          'sheet',
          'Cups to grams',
          {
            cols: ['What', 'Cups', 'Grams', 'Checked'],
            rows: [
              ['Flour', 2, 250, 'yes'],
              ['Sugar', 1, 200, 'yes'],
              ['Butter', '½', 113, 'yes'],
              ['Oats', 3, 270, 'no'],
              ['Honey', '⅓', 115, 'yes'],
              ['Eggs', '–', '3, not 9', 'yes'],
            ],
            warn: ['no'],
          },
        ],
        ['spread', 'In grams now', {}],
      ],
    ],
    jacket: [
      'painter',
      'Drawing the jacket, try {n:2-22}',
      ['Lemons', 'Oranges', 'Lemons again', 'Title is bigger'],
      [
        ['jacket', 'Jacket {n}', {}],
        ['jacket', 'Jacket {n}, second', {}],
        ['jacket', 'Jacket {n}, kept', {}],
      ],
      ['Lemons or cake on the jacket?', 'Lemons', 'Cake', 'Lemons read from across a shop.'],
    ],
  },
};
export const tenant = {
  id: 'tenant',
  name: 'Tenant case',
  kind: 'words',
  look: 'pages',
  tint: '#7a6a58',
  words: { box: ['box 1', 'box 2', 'box 4', 'the blue folder', 'the emails'] },
  lead: ['Deciding what a judge needs'],
  teams: ['Case', 9, ['read', 'line', 'ask', 'sum']],
  topics: {
    read: [
      'scout',
      'Reading {box}, {n:200-900} pages',
      ['Page 214 matters', 'Page 215 matters more', 'Half are menus', 'Found the promise'],
      [
        ['scan', '{box}, page 214', { say: 'they promised!' }],
        [
          'scan',
          '{box}, page 215',
          {
            from: 'The Lettings Office',
            date: '2 May 2019',
            body: ['Dear Tenant,', 'The repair has been completed', '*on a day when nobody was at home.*', 'We consider the matter closed.'],
            stamp: 'COPY',
            say: 'no. see photo 9',
          },
        ],
      ],
      ['Use the letter from March 2019?', 'Use it', 'Hold it back', 'It helps us. It also shows we answered late.'],
    ],
    line: [
      'maker',
      'Building the timeline from {box}',
      ['61 days without heat', 'Two dates disagree', 'The stamp decides it'],
      [
        ['story', '61 days without heat', { pages: true }],
        [
          'lines',
          'Warmth in the flat',
          {
            say: 'Never above 14 degrees',
            lines: [
              { name: 'inside', from: 17, to: 13 },
              { name: 'promised', from: 20, to: 20, wob: 0 },
            ],
            unit: '°',
            x: ['4 Mar', '1 Apr', '4 May'],
          },
        ],
      ],
    ],
    ask: [
      'writer',
      'Preparing the questions',
      ['12 questions', 'Only 5', 'Start with the photo'],
      [
        [
          'doc',
          'Five questions',
          {
            head: 'Five questions, in this order',
            body: [
              '1. Who read the letter of 4 March?',
              '2. What did they do the next day?',
              '-3. Would you agree that this was unreasonable?',
              '+3. Where were you warm that month?',
            ],
            notes: ['Yes. Short.', 'Save the photo for last'],
          },
        ],
      ],
      ['They offer half. Take it?', 'Take it', 'Fight', 'Half is 2,100. A judge may give all of it, in a year.'],
    ],
    sum: [
      'writer',
      'Writing the first page',
      ['One page', 'The date comes first', 'Read it to a stranger'],
      [
        ['doc', 'First page', { head: 'Sixty-one days without heat' }],
        [
          'sources',
          'What each claim rests on',
          {
            say: 'Every claim has a page behind it',
            list: [
              ['No heat for 61 days', 'p. 214, p. 301, meter', 'yes'],
              ['They knew', 'Letter of 14 March', 'yes'],
              ['Rent went up anyway', 'Bank record, May', 'yes'],
              ['He slept in the kitchen', 'Two photos of the bed', 'part'],
            ],
          },
        ],
      ],
    ],
  },
};
export const bakery = {
  id: 'bakery',
  name: 'Slow Oven',
  kind: 'design',
  look: 'bread',
  tint: '#d94f30',
  words: { page: ['the first page', 'the order page', 'the page about flour', 'the opening hours'] },
  lead: ['Making the site smell of bread'],
  teams: ['Site', 7, ['site', 'words', 'fast']],
  topics: {
    site: [
      'painter',
      'Drawing {page}',
      ['Bigger bread', 'Red like the oven', 'Only one button', 'Looks good at 5 am'],
      [
        ['site', '{page}, first', { site: 3, brand: 'Slow Oven', head: 'Bread, when it is ready', sub: 'Order tonight. Collect at seven.' }],
        ['dish', 'Photo for it', { dish: 'bread' }],
        ['site', '{page}, louder', { site: 2, brand: 'Slow Oven', head: 'Bread, when it is ready', sub: 'Order tonight. Collect at seven.' }],
      ],
      ['Put the site online?', 'Put it online', 'One more pass', 'It works on every phone we have. Hours are right.'],
    ],
    words: [
      'writer',
      'Writing {page}',
      ['Took out "artisan"', 'Took out "passion"', 'Says when it opens'],
      [
        [
          'heads',
          'First line',
          { list: ['Bread that takes three days', 'Gone by nine', 'We start on Thursday for Sunday', 'Flour, water, salt, patience'] },
        ],
        ['site', 'In place', { site: 2, head: 'Gone by nine. Come at seven.' }],
      ],
    ],
    fast: [
      'keeper',
      'Making it open in half a second',
      ['Photo was 9 MB', 'Now 90 KB', 'Still looks warm'],
      [
        ['term', 'Opening it', { run: 'open slow-oven', out: ['page | 0.1 s', 'letters | 0.1 s', 'bread | 0.3 s', '>0.5 s'] }],
        ['site', 'On a slow phone', { site: 2 }],
      ],
    ],
  },
};
export const letter = {
  id: 'letter',
  name: 'A letter to the landlord',
  kind: 'words',
  shot: 'letter',
  tint: '#54664f',
  words: {},
  lead: ['Writing one good letter'],
  teams: ['Letter', 1, []],
  solo: [
    'writer',
    'Writing one good letter',
    ['Read the old letters', 'Found his promise', 'Took out the angry part', 'Put back one angry word', 'Asks for one thing: Friday'],
    [
      [
        'scan',
        'What he wrote in March',
        {
          from: 'From the landlord',
          date: '3 March',
          body: ['Hello,', 'yes yes the ceiling.', '*I will send a plumber this month.*', 'Do not worry about it.'],
          stamp: 'KEPT',
          say: 'nine months ago',
        },
      ],
      [
        'letter',
        'First try',
        {
          body: [
            'Dear landlord,',
            'I am writing to you AGAIN about the ceiling, which you know very well about.',
            'This is not acceptable. I have had enough of this.',
            'I expect an answer.',
          ],
        },
      ],
      [
        'letter',
        'The letter',
        {
          body: [
            'Dear landlord,',
            'The ceiling in the small room has been dripping since the third. I have put a pot under it. The pot is full.',
            'You promised a plumber in writing, on 3 March. Please send one by Friday.',
            'Yours, and damp,',
          ],
        },
      ],
    ],
    ['Send the letter now?', 'Send it', 'Let me read it', 'It asks for one thing, politely, with a date.'],
  ],
};
