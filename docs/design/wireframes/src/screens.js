// Every screen in the learner journey. One sheet of age-band frames and one sheet of states per screen.
import {
  avatar,
  bar,
  body,
  bones,
  btn,
  card,
  dialog,
  foot,
  frame,
  grid,
  head,
  icon,
  note,
  over,
  range,
  row,
  say,
  scene,
  tabs,
  tag,
  tile,
} from './kit.js'

const BANDS = { k2: 'K-2', g35: 'Grades 3-5', g68: 'Grades 6-8', g912: 'Grades 9-12', adult: 'Adult' }
const band = (id, caption, ...html) => frame(id, BANDS[id], caption, html.join(''))
const empty = (caption, ...html) => frame('g68', 'Empty', caption, html.join(''))
const loading = (caption, ...html) => frame('g68', 'Loading', caption, html.join(''))
const error = (caption, ...html) => frame('g68', 'Error', caption, html.join(''))
const extra = (id, title, caption, ...html) => frame(id, title, caption, html.join(''))

const p = (text) => `<p>${text}</p>`
const small = (text) => `<small>${text}</small>`
const h2 = (text) => `<h2>${text}</h2>`
const why = (text) => `<span class="why">Why: ${text}</span>`
const steps = (n, of) => `<small>Step ${n} of ${of}</small>${bar((n / of) * 100)}`

// ---------------------------------------------------------------- 1. Welcome

const welcome = [
  frame(
    'g68',
    'First visit',
    'Same for everyone, because the age band is not known yet. Narration is one tap away.',
    scene('nook', 190) +
      body(
        say('Learn in a way that fits you.') +
          p('Show what you know, build the basics, then follow your strengths.') +
          small('Free. No account. Your progress stays on this device.'),
      ) +
      foot(btn('Start', 'main') + btn('I have a progress file')),
  ),
  frame(
    'g68',
    'Returning visit',
    'One device can hold several learners. Names and avatars only.',
    head('Who is learning?', { left: null, right: ['listen', 'gear'] }) +
      body(
        grid(2, [
          tile('leaf', 'Otter'),
          tile('star', 'Comet'),
          tile('car', 'Maple'),
          tile('person', 'Add a learner'),
        ]) + small('Anyone using this device can open these. Do not use full names.'),
      ) +
      foot(btn('Open a progress file')),
  ),
  frame(
    'g68',
    'Open a progress file',
    'Preview before anything is saved. Never replaces a learner without asking.',
    head('Open a progress file') +
      body(
        card(
          `<div class="row">${avatar('star')}<div class="grow"><b>Comet</b><br>${small('Grades 6-8. Saved 3 Dec 2026.')}</div></div>`,
        ) + note('A learner called Comet is already on this device. The file is newer.', 'file'),
      ) +
      foot(btn('Keep both', 'main') + btn('Replace the one on this device') + btn('Cancel', 'quiet')),
  ),
]
const welcomeStates = [
  empty(
    'No learners saved: this is the first visit screen.',
    scene('nook', 190),
    body(
      say('Learn in a way that fits you.') + small('Free. No account. Your progress stays on this device.'),
    ),
    foot(btn('Start', 'main') + btn('I have a progress file')),
  ),
  loading(
    'Text and Start appear at once. The 3D room fades in behind them later.',
    `<div class="sk" style="height:190px;border-radius:0"></div>`,
    body(
      say('Learn in a way that fits you.') + small('Free. No account. Your progress stays on this device.'),
    ),
    foot(btn('Start', 'main') + btn('I have a progress file')),
  ),
  error(
    'Storage is blocked, for example in some private windows. Learning still works.',
    scene('nook', 150),
    body(
      say('Learn in a way that fits you.') +
        note(
          'This browser is not letting us save. You can still learn, but save a progress file before you close the page.',
        ),
    ),
    foot(btn('Start without saving', 'main') + btn('I have a progress file')),
  ),
  error(
    'The progress file cannot be read. Nothing on the device has changed.',
    head('Open a progress file'),
    body(
      note('That file is not an Adaptive Educator progress file, or it is damaged. Nothing was changed.'),
    ),
    foot(btn('Choose another file', 'main') + btn('Start fresh')),
  ),
]

// ---------------------------------------------------------------- 2. Profile

const grades = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']
const profile = [
  extra(
    'g68',
    'Everyone: grade first',
    'The first question, so every later screen can fit the learner. No age or birth date.',
    head('About you', { right: ['listen'] }),
    body(
      steps(1, 5) +
        say('What grade are you in?') +
        grid(
          4,
          grades.map((g) => tile('', g, `short ${g === '7' ? 'on' : ''}`)),
        ) +
        btn('I am an adult learner') +
        small('This sets how the app looks. Your check decides how hard the work is.'),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'k2',
    'Picks a picture and a ready-made name. No typing. Read aloud.',
    head('', { right: ['listen'] }),
    body(
      say('Pick your friend') +
        grid(2, [
          tile('leaf', 'Otter', 'on'),
          tile('star', 'Comet'),
          tile('car', 'Zoom'),
          tile('sun', 'Sunny'),
        ]),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'g35',
    'Ready-made names, with typing as an option.',
    head('About you', { right: ['listen'] }),
    body(
      steps(2, 4) +
        h2('Pick a picture and a nickname') +
        grid(
          4,
          ['leaf', 'star', 'car', 'sun'].map((i, n) => tile(i, '', `short ${n === 1 ? 'on' : ''}`)),
        ) +
        `<div class="field">Comet</div>` +
        btn('Give me another name') +
        small('Use a made-up name, not your real one.'),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'g68',
    'Same fields. Grades 9-12 and adult use this layout too.',
    head('About you', { right: ['listen'] }),
    body(
      steps(2, 5) +
        h2('Choose a nickname') +
        `<div class="field">Comet</div>` +
        btn('Suggest another', 'quiet') +
        grid(
          4,
          ['leaf', 'star', 'car', 'sun', 'bolt', 'music', 'globe', 'tool'].map((i, n) =>
            tile(i, '', `short ${n === 1 ? 'on' : ''}`),
          ),
        ) +
        small('Stays on this device. Use a made-up name.'),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'adult',
    'Adults also choose a goal. It weights the plan and never hides a course.',
    head('Your goal', { right: ['listen'] }),
    body(
      steps(3, 5) +
        h2('What brings you here?') +
        ['Refresh the basics', 'Prepare for a trade', 'Get ready for college or a test', 'Learn for myself']
          .map((t, i) => btn(t, `left ${i === 1 ? 'on' : ''}`))
          .join('') +
        small('Pick any that fit. You can change this later.'),
    ),
    foot(btn('Next', 'main') + btn('Skip', 'quiet')),
  ),
]
const profileStates = [
  empty(
    'Nothing chosen. Next explains what is missing instead of being greyed out.',
    head('About you', { right: ['listen'] }),
    body(
      steps(1, 5) +
        say('What grade are you in?') +
        grid(
          4,
          grades.map((g) => tile('', g, 'short')),
        ) +
        btn('I am an adult learner') +
        note('Pick a grade to go on.'),
    ),
    foot(btn('Next', 'main')),
  ),
  loading(
    'Only avatars can lag. The form is usable straight away.',
    head('About you', { right: ['listen'] }),
    body(
      steps(2, 5) +
        h2('Choose a nickname') +
        `<div class="field">Comet</div>` +
        btn('Suggest another', 'quiet') +
        grid(4, Array(8).fill('<div class="sk" style="height:48px"></div>')),
    ),
    foot(btn('Next', 'main')),
  ),
  error(
    'The name is already on this device. The fix sits next to the field.',
    head('About you', { right: ['listen'] }),
    body(
      steps(2, 5) +
        h2('Choose a nickname') +
        `<div class="field" style="border-color:var(--mark)">Comet</div>` +
        note('Comet is already on this device. Try Comet 2, or suggest another.') +
        btn('Use Comet 2') +
        btn('Suggest another', 'quiet'),
    ),
    foot(btn('Next', 'main')),
  ),
]

// ---------------------------------------------------------------- 3. Interests

const likes = [
  ['tool', 'Building'],
  ['leaf', 'Nature'],
  ['paint', 'Art'],
  ['car', 'Machines'],
  ['people', 'Helping'],
  ['globe', 'Places'],
]
const interests = [
  band(
    'k2',
    'Three pictures at most. Tapping one says its name.',
    head('', { right: ['listen'] }),
    body(
      say('What do you like?') +
        grid(
          2,
          likes.map(([i, t], n) => tile(i, t, n === 0 ? 'on' : '')),
        ),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'g35',
    'More choices, still pictures first.',
    head('What you like', { right: ['listen'] }),
    body(
      steps(3, 4) +
        h2('Pick what sounds fun') +
        grid(
          2,
          [...likes, ['music', 'Music'], ['flask', 'Experiments']].map(([i, t], n) =>
            tile(i, t, [0, 3].includes(n) ? 'on' : ''),
          ),
        ),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'g68',
    'Things to do, not job titles. Nobody picks a career here.',
    head('What you like', { right: ['listen'] }),
    body(
      steps(4, 5) +
        h2('What would you try?') +
        small('Pick up to five.') +
        grid(
          2,
          [
            ['bolt', 'Wire a light'],
            ['tool', 'Build a shelf'],
            ['flask', 'Test a theory'],
            ['globe', 'Dig up history'],
            ['people', 'Coach a team'],
            ['car', 'Fix an engine'],
          ].map(([i, t], n) => tile(i, t, [0, 5].includes(n) ? 'on' : '')),
        ),
    ),
    foot(btn('Next', 'main') + btn('Not sure yet', 'quiet')),
  ),
  band(
    'g912',
    'Same pattern, wider set. The full inventory comes later as a plan item.',
    head('Interests', { right: ['listen'] }),
    body(
      steps(4, 5) +
        h2('What would you try?') +
        small('Pick up to five. A longer interest survey is waiting in your plan.') +
        [
          'Join metal with a welder',
          'Write code that solves a problem',
          'Look after patients',
          'Argue a case',
          'Design a building',
        ]
          .map((t, n) => btn(t, `left ${n === 0 ? 'on' : ''}`))
          .join(''),
    ),
    foot(btn('Next', 'main') + btn('Not sure yet', 'quiet')),
  ),
  band(
    'adult',
    'Adds what they already do, so existing skill counts.',
    head('Interests', { right: ['listen'] }),
    body(
      steps(4, 5) +
        h2('What do you already do?') +
        small('At work, at home or for fun.') +
        grid(
          2,
          [
            ['tool', 'Repairs'],
            ['number', 'Budgets'],
            ['people', 'Care for others'],
            ['car', 'Drive or haul'],
            ['leaf', 'Grow or cook'],
            ['book', 'Read or write'],
          ].map(([i, t], n) => tile(i, t, n === 0 ? 'on' : '')),
        ) +
        small('Next: what would you like to try?'),
    ),
    foot(btn('Next', 'main') + btn('Not sure yet', 'quiet')),
  ),
]
const interestStates = [
  empty(
    'Nothing picked is a fair answer. The plan starts with a wider mix of try-outs.',
    head('What you like', { right: ['listen'] }),
    body(
      steps(4, 5) +
        h2('What would you try?') +
        note('No picks? That is fine. We will show you a bit of everything.', 'heart') +
        grid(
          2,
          [
            ['bolt', 'Wire a light'],
            ['tool', 'Build a shelf'],
            ['flask', 'Test a theory'],
            ['paint', 'Design a poster'],
          ].map(([i, t]) => tile(i, t)),
        ),
    ),
    foot(btn('Next', 'main')),
  ),
  loading(
    'Labels first, pictures after.',
    head('What you like', { right: ['listen'] }),
    body(
      steps(4, 5) +
        h2('What would you try?') +
        grid(
          2,
          ['Wire a light', 'Build a shelf', 'Test a theory', 'Design a poster'].map(
            (t) => `<div class="tile"><div class="sk" style="width:26px;height:26px"></div>${t}</div>`,
          ),
        ),
    ),
    foot(btn('Next', 'main') + btn('Not sure yet', 'quiet')),
  ),
  error(
    'The list did not load. The learner is never stuck in setup.',
    head('What you like', { right: ['listen'] }),
    body(
      steps(4, 5) +
        h2('What would you try?') +
        note('We could not load the choices. You can pick them later in Settings.'),
    ),
    foot(btn('Try again', 'main') + btn('Skip for now')),
  ),
]

// ---------------------------------------------------------------- 4. Learning space

const spaceCard = (name, title, text, on) =>
  `<div class="card pic ${on ? 'on' : ''}" style="padding:8px">${scene(name, 100)}<b>${title}</b>${text ? small(text) : ''}</div>`
const space = [
  band(
    'k2',
    'Two pictures, one question. No room is chosen in advance.',
    head('', { right: ['listen'] }),
    body(
      say('Where do you want to learn?') +
        spaceCard('classroom', 'With a class', '', true) +
        spaceCard('nook', 'My own spot', ''),
    ),
    foot(btn('Go', 'main')),
  ),
  band(
    'g35',
    'Says plainly that classmates are not real people.',
    head('Your space', { right: ['listen'] }),
    body(
      h2('Where do you want to learn?') +
        spaceCard('classroom', 'With a class', 'Classmates are computer characters.', false) +
        spaceCard('nook', 'My own spot', 'Quiet, just you.', true),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'g68',
    'The two cards have equal weight. This is about book work only.',
    head('Your space', { right: ['listen'] }),
    body(
      steps(5, 5) +
        h2('Where do you like to study?') +
        spaceCard('classroom', 'Shared classroom', 'Simulated classmates. No one can see you.', true) +
        spaceCard('nook', 'Private study', 'Your own room, set up your way.', false) +
        small('For book work. Labs have their own rooms.'),
    ),
    foot(btn('Next', 'main')),
  ),
  band(
    'g912',
    'Private study opens a short list of comforts.',
    head('Your space', { right: ['listen'] }),
    body(
      spaceCard('nook', 'Private study', '', true) +
        h2('Make it yours') +
        small('Light') +
        grid(3, [
          tile('', 'Morning', 'short'),
          tile('', 'Evening', 'short on'),
          tile('', 'Night', 'short'),
        ]) +
        small('Sound') +
        grid(3, [tile('', 'None', 'short on'), tile('', 'Rain', 'short'), tile('', 'Cafe', 'short')]),
    ),
    foot(btn('Next', 'main') + btn('Use the shared classroom', 'quiet')),
  ),
  band(
    'adult',
    'Workplace and library variants of the same two rooms.',
    head('Your space', { right: ['listen'] }),
    body(
      steps(5, 5) +
        h2('Where do you like to study?') +
        spaceCard('classroom', 'Training room', 'Simulated classmates. No one can see you.', false) +
        spaceCard('nook', 'Home study', 'Your own room, set up your way.', true) +
        small('For book work. Labs have their own rooms.'),
    ),
    foot(btn('Next', 'main')),
  ),
]
const spaceStates = [
  extra(
    'g68',
    'Change it any time',
    'Opened from the space button in a lesson. The lesson keeps its place.',
    scene('classroom', 300) +
      dialog(
        h2('Change your space') +
          grid(2, [tile('people', 'Shared classroom', 'on'), tile('person', 'Private study')]) +
          btn('Fewer classmates', 'left') +
          btn('Flat view, no 3D', 'left') +
          btn('Done', 'main'),
      ),
  ),
  empty(
    'Skipped: private study is used, because it has the least going on.',
    head('Your space', { right: ['listen'] }),
    body(
      h2('Where do you like to study?') +
        note('Not sure? Start in private study. You can move from any lesson.', 'heart') +
        grid(2, [tile('people', 'Shared classroom'), tile('person', 'Private study')]),
    ),
    foot(btn('Start in private study', 'main')),
  ),
  loading(
    'Flat pictures stand in for live rooms until the choice is made.',
    head('Your space', { right: ['listen'] }),
    body(
      steps(5, 5) +
        h2('Where do you like to study?') +
        card(bones(110) + '<b>Shared classroom</b>') +
        card(bones(110) + '<b>Private study</b>'),
    ),
    foot(btn('Next', 'main')),
  ),
  error(
    'No 3D on this device. The choice still changes the pictures and sound.',
    head('Your space', { right: ['listen'] }),
    body(
      steps(5, 5) +
        h2('Where do you like to study?') +
        note(
          'This device cannot show 3D rooms, so you will see pictures. Everything else works the same.',
        ) +
        grid(2, [tile('people', 'Shared classroom', 'on'), tile('person', 'Private study')]),
    ),
    foot(btn('Next', 'main')),
  ),
]

// ---------------------------------------------------------------- 5. Placement

const placement = [
  band(
    'k2',
    'Every question is spoken and answered by tapping pictures. A break every five.',
    head('', { left: 'pause', right: ['listen'] }),
    body(
      bar(40) +
        say('Which has more?') +
        grid(1, [
          tile('', '<b style="font-size:34px;letter-spacing:8px">●●●</b>'),
          tile('', '<b style="font-size:34px;letter-spacing:8px">●●●●●</b>', 'on'),
        ]),
    ),
    foot(btn('Next', 'main') + btn('I do not know yet', 'quiet')),
  ),
  band(
    'g35',
    'Says up front that some questions will be too hard.',
    head('Math check', { left: 'pause', right: ['listen'] }),
    body(
      bar(40) +
        h2('Which fraction is the same as 1/2?') +
        grid(
          2,
          ['2/4', '1/4', '2/3', '3/5'].map((t, n) => tile('', t, n === 0 ? 'on' : '')),
        ) +
        small('Some questions will be too hard. That helps us find your spot.'),
    ),
    foot(btn('Next', 'main') + btn('I have not learned this yet', 'quiet')),
  ),
  band(
    'g68',
    'A reasoning item that needs no reading, for spatial strength.',
    head('Shapes check', { left: 'pause', right: ['listen'] }),
    body(
      bar(60) +
        h2('Which box does this fold into?') +
        `<svg viewBox="0 0 200 90" height="120" fill="#eef0f3" stroke="#22262e" stroke-width="2"><path d="M55 32h30v30H55zM85 32h30v30H85zM115 32h30v30h-30zM85 2h30v30H85zM85 62h30v26H85z"/><circle cx="70" cy="47" r="5"/></svg>` +
        grid(
          2,
          ['A', 'B', 'C', 'D'].map((t, n) => tile('', t, n === 1 ? 'on' : '')),
        ),
    ),
    foot(btn('Next', 'main') + btn('I have not learned this yet', 'quiet')),
  ),
  band(
    'g912',
    'No timer and no score on screen. Progress is a rough guide.',
    head('Math check', { left: 'pause', right: ['listen'] }),
    body(
      bar(70) +
        h2('Solve for x') +
        p('3x − 7 = 2x + 5') +
        `<div class="field">12</div>` +
        small('About 4 minutes left. You can stop and come back.'),
    ),
    foot(btn('Next', 'main') + btn('I have not learned this yet', 'quiet')),
  ),
  band(
    'adult',
    'Real-life wording. Easy questions never use childish pictures.',
    head('Math check', { left: 'pause', right: ['listen'] }),
    body(
      bar(30) +
        h2('A board is 8 ft long. You cut it into 4 equal pieces. How long is each piece?') +
        grid(
          2,
          ['1 ft', '2 ft', '4 ft', '12 ft'].map((t, n) => tile('', t, n === 1 ? 'on' : '')),
        ) +
        small('Ignore the width of the saw cut.'),
    ),
    foot(btn('Next', 'main') + btn('I would rather skip this', 'quiet')),
  ),
]
const placementStates = [
  extra(
    'g68',
    'Before',
    'One subject now. The others become short checks in the first week.',
    head('Find your start'),
    body(
      say('Let us find your starting point') +
        p('A 10 minute check in one subject. You get a plan right after.') +
        grid(2, [
          tile('number', 'Math', 'on'),
          tile('book', 'Reading'),
          tile('flask', 'Science'),
          tile('tool', 'Shapes and machines'),
        ]) +
        small('It is not a grade. No one else sees it.'),
    ),
    foot(btn('Start', 'main') + btn('Skip and start at grade 7', 'quiet')),
  ),
  extra(
    'g68',
    'Break',
    'Offered after five questions, and whenever Pause is pressed.',
    head('Math check', { left: null }),
    body(`${icon('heart')}` + h2('Nice focus. Take a breath.') + p('Your answers are saved.'), 'center'),
    foot(btn('Keep going', 'main') + btn('Finish later')),
  ),
  extra(
    'g68',
    'Result',
    'Plain words, starting with what they can do. Says how sure it is.',
    head('Math: your start', { left: null }),
    body(
      h2('You are ready for ratios') +
        card(`<b>Solid</b>${small('Fractions, decimals, area')}`) +
        card(`<b>Next up</b>${small('Ratios and percent')}`) +
        card(`<b>Worth a refresh</b>${small('Dividing fractions')}`) +
        small('Fairly sure, from 13 questions. It will adjust as you learn.'),
    ),
    foot(btn('See my plan', 'main')),
  ),
  empty(
    'No question bank for this subject yet, so start at the chosen grade.',
    head('Reading check'),
    body(
      note(
        'We do not have a reading check for your grade yet. You will start with grade 7 lessons, and they will adjust to you.',
        'heart',
      ),
    ),
    foot(btn('See my plan', 'main') + btn('Check another subject')),
  ),
  loading(
    'The next question is ready before it is needed. This shows only on the first.',
    head('Math check', { left: 'pause', right: ['listen'] }),
    body(
      bar(0) +
        bones(28, 28) +
        grid(2, Array(4).fill('<div class="sk" style="height:74px"></div>')) +
        small('Getting your first question.'),
    ),
    foot(btn('Next', 'main')),
  ),
  error(
    'One question failed. It is swapped out and does not count.',
    head('Math check', { left: 'pause' }),
    body(bar(40) + note('That question did not load, so we skipped it. It does not count.')),
    foot(btn('Next question', 'main') + btn('Finish later')),
  ),
]

// ---------------------------------------------------------------- 6. Plan

const item = (i, title, meta, reason, kind) =>
  card(
    `${icon(i)}<div class="grow"><b>${title}</b><br>${small(meta)}${reason ? `<br>${why(reason)}` : ''}</div>${kind ? tag(kind) : ''}`,
    'row',
  )
const today = { left: null, right: ['listen', 'avatar'] }
const plan = [
  band(
    'k2',
    'One thing at a time, with a big picture. Two more wait below.',
    head('Hi, Otter', today),
    body(
      `<div class="card pic" style="padding:8px">${scene('blocks', 170)}<b>Measure with blocks</b></div>` +
        btn('Go', 'main') +
        grid(2, [tile('book', 'Story'), tile('tool', 'Try it')]),
    ),
    tabs('k2', 0),
  ),
  band(
    'g35',
    'Three items. Reasons are one short line.',
    head('Hi, Comet', today),
    body(
      h2('Today') +
        item('number', 'Same-size fractions', '10 min', 'you are close to this one') +
        item('globe', 'Find it on a map', '10 min', 'a new thing to try') +
        item('book', 'Read: river life', '8 min', 'keeps reading strong'),
    ) + foot(btn('Start fractions', 'main')),
    tabs('g35', 0),
  ),
  band(
    'g68',
    'Items are marked Core, Stretch or Try. Each has a reason.',
    head('Hi, Comet', today),
    body(
      h2('Today') +
        small('About 35 minutes') +
        item('number', 'Ratios', '12 min', 'next step in grade 7 math', 'Core') +
        item('bolt', 'Series circuits lab', '15 min', 'you are strong in hands-on science', 'Stretch') +
        item('tool', 'Read a tape measure', '8 min', 'you have not tried this yet', 'Try'),
    ) + foot(btn('Start ratios', 'main')),
    tabs('g68', 0),
  ),
  band(
    'g912',
    'Adds the week, and lets the learner swap an item.',
    head('Today', today),
    body(
      row(tag('Today'), small('This week: 3 of 9 done')) +
        item('number', 'Linear systems', '20 min', 'next step in algebra', 'Core') +
        item('bolt', 'Ohm’s law on the bench', '20 min', 'top-ranked: mechanical', 'Stretch') +
        item('tool', 'First weld bead', '15 min', 'matches your interests', 'Try') +
        btn('Swap or move something', 'quiet'),
    ) + foot(btn('Start linear systems', 'main')),
    tabs('g912', 0),
  ),
  band(
    'adult',
    'Leads with time available, since adults fit this around work.',
    head('Today', today),
    body(
      h2('How long do you have?') +
        grid(3, [
          tile('', '10 min', 'short'),
          tile('', '25 min', 'short on'),
          tile('', '45 min', 'short'),
        ]) +
        item('number', 'Fractions of an inch', '10 min', 'used in every cut you make', 'Core') +
        item('bolt', 'Wire a switch', '15 min', 'your goal: prepare for a trade', 'Stretch'),
    ) + foot(btn('Start', 'main')),
    tabs('adult', 0),
  ),
]
const planStates = [
  empty(
    'Before any check. One clear step, plus a way to look around.',
    head('Hi, Comet', today),
    body(
      h2('Let us build your plan') +
        p('A 10 minute check finds your starting point.') +
        btn('Start the math check', 'main') +
        btn('Skip and start at grade 7') +
        '<b>Or look around</b>' +
        grid(2, [tile('bolt', 'Circuits lab'), tile('globe', 'Ancient Egypt')]),
    ),
    tabs('g68', 0),
  ),
  extra(
    'g68',
    'All done',
    'A real stopping point. No streak pressure and no lost points.',
    head('Hi, Comet', today),
    body(
      icon('check') +
        h2('That is today’s plan done') +
        p('You worked out ratios and lit a series circuit.') +
        btn('Stop here', 'main') +
        btn('One more: read a tape measure'),
      'center',
    ),
    tabs('g68', 0),
  ),
  extra(
    'g68',
    'Plan changed',
    'The plan says what it changed and lets the learner undo it.',
    head('Hi, Comet', today),
    body(
      note('We added a short refresh on dividing fractions, because ratios lean on it.', 'path') +
        row(btn('OK', 'main'), btn('Put it back')) +
        item('number', 'Divide fractions', '6 min', 'helps with ratios', 'Core') +
        item('number', 'Ratios', '12 min', 'next step in grade 7 math', 'Core'),
    ),
    tabs('g68', 0),
  ),
  loading(
    'The last plan shows first if there is one. Bones only on first load.',
    head('Hi, Comet', today),
    body(h2('Today') + bones(86, 86, 86)),
    tabs('g68', 0),
  ),
  error(
    'A saved plan cannot be read. Progress is safe and the plan is rebuilt.',
    head('Hi, Comet', today),
    body(
      note('We could not open today’s plan. Your progress is safe.') +
        btn('Build a new plan', 'main') +
        btn('Choose a course myself') +
        btn('Save a progress file', 'quiet'),
    ),
    tabs('g68', 0),
  ),
]

// ---------------------------------------------------------------- 7. Course

const unit = (i, title, state, on) =>
  card(`${icon(i)}<div class="grow"><b>${title}</b><br>${small(state)}</div>`, `row ${on ? 'on' : ''}`)
const course = [
  band(
    'k2',
    'A path of pictures: learn, make, show. No text list.',
    scene('blocks', 200, over('<span class="pill light">Back</span>')),
    body(
      say('Measure with blocks') +
        grid(3, [tile('check', 'Learn'), tile('tool', 'Make', 'on'), tile('star', 'Show')]),
    ),
    foot(btn('Go', 'main')),
  ),
  band(
    'g35',
    'Three steps in every course, always in the same order.',
    scene('classroom', 140),
    body(
      h2('Same-size fractions') +
        unit('book', 'Lessons', '2 of 3 done', true) +
        unit('tool', 'Lab: share the pizza', 'Next') +
        unit('star', 'Show what you know', 'After the lab'),
    ),
    foot(btn('Keep going', 'main')),
  ),
  band(
    'g68',
    'Shows where the course happens and what it is good for.',
    head('Electric circuits'),
    scene('sciencelab', 120),
    body(
      small('Science lab. About 2 hours. Core for grade 7.') +
        unit('book', 'Lessons', '3 of 4 done', true) +
        unit('bolt', 'Lab: light two bulbs', 'Ready') +
        unit('star', 'Assessment', 'Ready when you are') +
        small('Leads to: residential wiring'),
    ),
    foot(btn('Continue lesson 4', 'main')),
  ),
  band(
    'g912',
    'Trades courses show the safety notice and real next steps.',
    head('Introduction to welding'),
    scene('weld', 120),
    body(
      small('Welding booth. About 3 hours.') +
        unit('book', 'Lessons', '1 of 5 done', true) +
        unit('tool', 'Lab: run a bead', 'After lesson 3') +
        unit('star', 'Assessment', 'After the lab') +
        note('Practice here teaches steps and safety. It does not replace hands-on training.'),
    ),
    foot(btn('Continue lesson 2', 'main')),
  ),
  band(
    'adult',
    'Can test out: take the assessment first and skip what is known.',
    head('Basic house wiring'),
    scene('wood', 110),
    body(
      small('Electrical bench. About 3 hours.') +
        unit('book', 'Lessons', 'Not started') +
        unit('bolt', 'Lab: wire a switch', 'After lesson 2') +
        unit('star', 'Assessment', 'Open now') +
        small('Already know this? Take the assessment first.'),
    ),
    foot(btn('Start lesson 1', 'main') + btn('Test out', 'quiet')),
  ),
]
const courseStates = [
  extra(
    'g68',
    'All courses',
    'The Courses tab. Everything is open. The plan is a suggestion.',
    head('Courses', { left: null, right: ['avatar'] }),
    body(
      `<div class="field">${icon('list')}&nbsp; Search courses</div>` +
        row(tag('All'), tag('Core'), tag('Trades'), tag('History')) +
        unit('bolt', 'Electric circuits', 'Science lab. In your plan') +
        unit('tool', 'Measuring and hand tools', 'Woodshop') +
        unit('globe', 'Ancient Egypt', 'Museum') +
        unit('number', 'Fractions', 'Your study space. Done'),
    ),
    tabs('g68', 1),
  ),
  empty(
    'No course matches. Offers the nearest thing that exists.',
    head('Courses', { left: null, right: ['avatar'] }),
    body(
      `<div class="field">${icon('list')}&nbsp; plumbing</div>` +
        note('No plumbing course yet. These use the same skills:', 'help') +
        unit('tool', 'Measuring and hand tools', 'Woodshop') +
        btn('See all courses'),
    ),
    tabs('g68', 1),
  ),
  loading(
    'Title and picture first, progress after.',
    head('Electric circuits'),
    `<div class="sk" style="height:120px;border-radius:0"></div>`,
    body(bones(20, 66, 66, 66)),
    foot('<div class="sk" style="height:48px"></div>'),
  ),
  error(
    'A course file is missing or invalid. The rest of the app is unaffected.',
    head('Electric circuits'),
    body(
      note('This course did not load. Your progress in it is safe.') +
        btn('Try again', 'main') +
        btn('Go to today’s plan'),
    ),
    tabs('g68', 1),
  ),
]

// ---------------------------------------------------------------- 8. Lesson

const lessonTools = over(
  `<span class="pill light">Pause</span><span class="grow"></span><span class="pill light">Space</span><span class="pill light">Flat view</span>`,
)
const lesson = [
  band(
    'k2',
    'One sentence at a time, always read aloud. The picture does the teaching.',
    scene('blocks', 270, over(`<span class="pill light">Pause</span>`)),
    body(
      bar(30) +
        say('The pencil is 6 blocks long.') +
        grid(3, [tile('', '4', 'short'), tile('', '5', 'short'), tile('', '6', 'short on')]),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  band(
    'g35',
    'Text sits on a panel in front of the room, never over the scene.',
    scene('classroom', 210, lessonTools),
    body(
      bar(45) +
        say('Half is the same as two quarters') +
        p('Cut each half in two. You now have 4 pieces, and 2 of them make the same amount.'),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  band(
    'g68',
    'Quick check inside the lesson. Feedback explains, then moves on.',
    scene('sciencelab', 150, lessonTools),
    body(
      bar(60) +
        h2('Quick check') +
        p('One bulb in a series circuit burns out. What happens to the other?') +
        btn('It goes out', 'left on') +
        btn('It gets brighter', 'left') +
        note('Right. There is only one path, so the current stops.', 'check'),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  band(
    'g912',
    'Denser text, a worked example, and a formula with a spoken form.',
    scene('sciencelab', 130, lessonTools),
    body(
      bar(50) +
        h2('Ohm’s law') +
        p('Voltage pushes, resistance pushes back. Current is what gets through.') +
        card('<b style="text-align:center;font-size:1.3em">I = V / R</b>') +
        p('A 9 V battery across 3 Ω gives 3 A.') +
        btn('Show the steps', 'quiet'),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  band(
    'adult',
    'Starts from the job. Narration is offered to adults too.',
    scene('wood', 150, lessonTools),
    body(
      bar(25) +
        say('Read the smallest mark') +
        p(
          'On most US tapes the smallest mark is 1/16 inch. Count the marks past the last full inch, then simplify.',
        ) +
        card('<b>Try it: what is 4/16 inch?</b>'),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
]
const lessonStates = [
  extra(
    'g68',
    'Struggling',
    'Two misses bring help or a different way in. Never a red cross.',
    scene('sciencelab', 150, lessonTools),
    body(
      bar(60) +
        h2('Let us look at it another way') +
        btn(`${icon('tool')} Build it and watch`, 'left') +
        btn(`${icon('listen')} Hear it explained`, 'left') +
        btn(`${icon('list')} See a worked example`, 'left'),
    ),
    foot(btn('Skip and come back later', 'quiet')),
  ),
  empty(
    'A lesson with nothing left to learn is offered as a short review.',
    head('Series circuits'),
    body(
      icon('check') +
        h2('You already know this one') +
        p('A two minute review keeps it fresh.') +
        btn('Quick review', 'main') +
        btn('Read the lesson anyway'),
      'center',
    ),
  ),
  loading(
    'The lesson is readable before the room arrives.',
    `<div class="scene" style="height:150px;display:grid;place-items:center"><small>Room loading. You can start.</small></div>`,
    body(
      bar(0) +
        say('What makes a circuit?') +
        p('A circuit is a loop. Electricity only flows if the loop is closed.'),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  error(
    '3D stopped working. The lesson carries on in flat view at the same step.',
    `<div class="scene" style="height:150px;display:grid;place-items:center">${icon('bolt')}</div>`,
    body(
      bar(60) +
        note('The 3D room stopped, so we switched to flat view. You have not lost your place.') +
        h2('Quick check') +
        p('One bulb in a series circuit burns out. What happens to the other?'),
    ),
    foot(row(btn('Try 3D again'), btn('Go on', 'main'))),
  ),
]

// ---------------------------------------------------------------- 9. Lab

const labTop = (safety = 'Safe') =>
  over(`<span class="pill light">Pause</span><span class="grow"></span><span class="pill">${safety}</span>`)
const lab = [
  band(
    'k2',
    'Drag or tap. Tap the block, then tap where it goes.',
    scene('blocks', 330, over(`<span class="pill light">Pause</span>`)),
    body(
      say('Put blocks along the pencil') +
        grid(3, [tile('', '■', 'short on'), tile('', '■ ■', 'short'), tile('', '■ ■ ■', 'short')]),
    ),
    foot(btn('Done', 'main')),
  ),
  band(
    'g35',
    'One step shown at a time, with its picture of done.',
    scene('wood', 280, labTop()),
    body(
      small('Step 2 of 5') +
        say('Mark the board at 6 inches') +
        grid(3, [tile('tool', 'Tape', 'on'), tile('paint', 'Pencil'), tile('list', 'Square')]),
    ),
    foot(row(btn('Hint'), btn('Check', 'main'))),
  ),
  band(
    'g68',
    'Tool tray, then target. The Actions button lists every move as text.',
    scene('sciencelab', 290, labTop()),
    body(
      small('Step 3 of 6') +
        '<b>Connect the second bulb in line with the first</b>' +
        grid(4, [
          tile('bolt', 'Wire', 'on'),
          tile('sun', 'Bulb'),
          tile('pause', 'Battery'),
          tile('number', 'Meter'),
        ]),
    ),
    foot(row(btn('Actions'), btn('Hint'), btn('Check', 'main'))),
  ),
  band(
    'g912',
    'Safety comes first. The arc cannot be struck until the gear is on.',
    scene('weld', 270, labTop('Gear: 3 of 4')),
    body(
      small('Step 1 of 7. Get ready') +
        '<b>Put on your gear</b>' +
        grid(4, [
          tile('check', 'Jacket'),
          tile('check', 'Gloves'),
          tile('check', 'Boots'),
          tile('person', 'Helmet', 'on'),
        ]),
    ),
    foot(row(btn('Actions'), btn('Hint'), btn('Next', 'main'))),
  ),
  band(
    'adult',
    'Independent level: the goal and rubric, without step prompts.',
    scene('wood', 230, labTop()),
    body(
      '<b>Wire the switch so the lamp turns on</b>' +
        small('No step list this time. Scored on accuracy, order and safety.') +
        grid(4, [
          tile('bolt', 'Wire'),
          tile('tool', 'Stripper'),
          tile('number', 'Tester', 'on'),
          tile('list', 'Diagram'),
        ]),
    ),
    foot(row(btn('Actions'), btn('Show steps'), btn('Finish', 'main'))),
  ),
]
const labStates = [
  extra(
    'g912',
    'Actions list',
    'Every move by keyboard, switch or screen reader. Also the flat view.',
    scene('weld', 170, labTop('Gear: 3 of 4')),
    body(
      '<b>Actions</b>' +
        small('You are at the locker. 1 piece of gear left.') +
        ['Put on the helmet', 'Look at the machine', 'Go to the bench', 'Read the safety card']
          .map((t, n) => btn(`${n + 1}. ${t}`, `left ${n === 0 ? 'on' : ''}`))
          .join(''),
    ),
    foot(btn('Back to the scene')),
  ),
  extra(
    'g912',
    'Unsafe step',
    'The scene pauses, teaches why, and lets the learner fix it.',
    scene('weld', 636, labTop('Stop')) +
      dialog(
        h2('Stop. The helmet is up.') +
          p('Arc light can burn your eyes in seconds. Drop the helmet before you strike.') +
          btn('Lower the helmet', 'main') +
          btn('Show me why', 'quiet'),
      ),
  ),
  extra(
    'g912',
    'Lab result',
    'What went well and one thing to try next. Time is shown, not scored.',
    head('Run a bead: result', { left: null }),
    body(
      ['Accuracy|80', 'Order|100', 'Safety|75']
        .map((s) => {
          const [t, v] = s.split('|')
          return `<div><div class="row"><b class="grow">${t}</b>${small(`${v} of 100`)}</div>${bar(+v)}</div>`
        })
        .join('') +
        small('Time: 14 minutes. Not part of the score.') +
        note('Next time: lower the helmet before you touch the trigger.', 'heart'),
    ),
    foot(btn('Try again') + btn('Continue', 'main')),
  ),
  empty(
    'Opened before its lessons. Allowed, with a warning, never locked.',
    head('Lab: light two bulbs'),
    scene('sciencelab', 160),
    body(p('This lab uses ideas from lessons 3 and 4, which you have not done.')),
    foot(btn('Do lesson 3 first', 'main') + btn('Try the lab anyway')),
  ),
  loading(
    'Goal, steps and safety card are readable while the room loads.',
    `<div class="scene" style="height:200px;display:grid;place-items:center"><small>Setting up the bench</small></div>`,
    body(
      h2('Light two bulbs') +
        p('Goal: make both bulbs glow from one battery.') +
        card('<b>Safety card</b>' + small('Never short a battery. Wires get hot.')),
    ),
    foot(bar(55) + btn('Use flat view')),
  ),
  error(
    'The scene failed. Work so far is kept and the lab goes on in flat view.',
    `<div class="scene" style="height:140px;display:grid;place-items:center">${icon('bolt')}</div>`,
    body(
      note('The 3D lab stopped at step 3. Steps 1 and 2 are saved.') +
        btn('Carry on in flat view', 'main') +
        btn('Try 3D again') +
        btn('Finish later', 'quiet'),
    ),
  ),
]

// ---------------------------------------------------------------- 10. Assessment

const assessTop = over('<span class="pill light">Pause</span>')
const assessment = [
  band(
    'k2',
    'Called Show. Three to five spoken questions, then done.',
    scene('blocks', 170, assessTop),
    body(
      say('How long is the leaf?') +
        grid(
          3,
          ['3', '4', '5'].map((t, n) => tile('', t, n === 1 ? 'on' : '')),
        ),
    ),
    foot(btn('Next', 'main') + btn('I do not know yet', 'quiet')),
  ),
  band(
    'g35',
    'The room quiets down: classmates still, sound off.',
    scene('classroom', 130, assessTop),
    body(
      small('Question 3 of 8') +
        say('Put these in order, smallest first') +
        ['1/4', '1/2', '3/4']
          .map((t) => card(`<b class="grow">${t}</b>${tag('Up')}${tag('Down')}`, 'row'))
          .join(''),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  band(
    'g68',
    'Can go back and change answers. No timer.',
    scene('sciencelab', 110, assessTop),
    body(
      small('Question 5 of 10') +
        h2('Tap the place where the circuit is broken') +
        `<svg viewBox="0 0 220 110" height="150" fill="none" stroke="#22262e" stroke-width="3"><path d="M20 55v-35h70M130 20h70v70h-80M100 90H20V70M10 55h20M15 70h10"/><circle cx="110" cy="20" r="14"/><circle cx="110" cy="90" r="13" stroke="#b65a00" stroke-dasharray="4 4"/></svg>` +
        btn('Pick from a list instead', 'quiet'),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
  band(
    'g912',
    'Practical task in the scene, scored from what the learner does.',
    scene('weld', 330, assessTop),
    body(
      small('Task 2 of 4. Practical') +
        '<b>Set the machine for 1/8 inch mild steel, then check your ground</b>' +
        small('Hints are off. The safety card stays open to you.'),
    ),
    foot(row(btn('Actions'), btn('I am done', 'main'))),
  ),
  band(
    'adult',
    'Same engine. Wording comes from the job.',
    scene('wood', 110, assessTop),
    body(
      small('Question 4 of 10') +
        h2('Which breaker do you switch off before replacing a kitchen outlet?') +
        ['The one marked Kitchen, then test the outlet', 'Any breaker', 'None if you are quick']
          .map((t, n) => btn(t, `left ${n === 0 ? 'on' : ''}`))
          .join(''),
    ),
    foot(row(btn('Back'), btn('Next', 'main'))),
  ),
]
const assessmentStates = [
  extra(
    'g68',
    'Result: passed',
    'What was shown, what changed, and one next step.',
    head('Circuits: result', { left: null }),
    body(
      h2('You can build and fix a circuit') +
        small('8 of 10') +
        card(`<b>Got it</b>${small('Series circuits, finding a break')}`) +
        card(`<b>Keep working on</b>${small('Parallel circuits')}`) +
        note('Your hands-on science estimate went up.', 'star'),
    ),
    foot(btn('Next: parallel circuits', 'main') + btn('Look over my answers')),
  ),
  extra(
    'g68',
    'Result: not yet',
    'Says not yet, never failed. Points at the exact gap.',
    head('Circuits: result', { left: null }),
    body(
      h2('Not there yet, and close') +
        small('5 of 10') +
        card(`<b>Got it</b>${small('What a circuit is')}`) +
        card(`<b>The sticking point</b>${small('What happens when one bulb goes out')}`) +
        p('A six minute lab is the quickest way to fix this.'),
    ),
    foot(btn('Do the short lab', 'main') + btn('Later', 'quiet')),
  ),
  empty(
    'Blank answers. Asks once before handing in.',
    scene('sciencelab', 636) +
      dialog(
        h2('2 questions are blank') +
          p('A blank counts as not yet, the same as a wrong answer.') +
          btn('Go to question 6', 'main') +
          btn('Hand in anyway'),
      ),
  ),
  loading(
    'All questions load before the start, so nothing stalls midway.',
    head('Circuits: assessment'),
    body(
      p('10 questions and 1 practical task. No timer. You can pause.') +
        small('Getting your questions ready') +
        bar(70),
    ),
    foot(btn('Not now', 'quiet')),
  ),
  error(
    'Page closed or crashed midway. Answers are saved one by one.',
    head('Circuits: assessment'),
    body(note('We stopped in the middle. Your first 4 answers are saved.')),
    foot(btn('Carry on at question 5', 'main') + btn('Start over')),
  ),
]

// ---------------------------------------------------------------- 11. Strengths

const strength = (n, title, r, evidence) =>
  `<div class="card"><div class="row"><b class="grow">${n ? `${n}. ` : ''}${title}</b></div>${range(...r)}${small(evidence)}</div>`
const strengths = [
  band(
    'k2',
    'No ranks or bars. Things done, in pictures. Grown-ups get the detail.',
    head('Me', today),
    body(
      say('Look what you can do!') +
        grid(2, [
          tile('tool', 'Build'),
          tile('number', 'Count to 100'),
          tile('leaf', 'Sort leaves'),
          tile('sun', 'New: maps'),
        ]) +
        btn('For grown-ups', 'quiet'),
    ),
    tabs('k2', 2),
  ),
  band(
    'g35',
    'Top three with a growing word, not a number.',
    head('Strengths', today),
    body(
      h2('You are growing in') +
        unit('tool', 'Making things', 'You fixed 3 labs without hints') +
        unit('number', 'Numbers', 'You are doing grade 5 work') +
        unit('globe', 'Finding places', 'New! Try one more') +
        btn('How do you know?', 'quiet'),
    ),
    tabs('g35', 2),
  ),
  band(
    'g68',
    'Ranked. The shaded band shows how sure the app is.',
    head('Strengths', today),
    body(
      small('A wider band means we are less sure.') +
        strength(1, 'Mechanical', [66, 78, 88], 'Fairly sure. 4 labs, 22 answers') +
        strength(2, 'Quantitative', [58, 66, 74], 'Sure. 61 answers') +
        strength(3, 'Spatial', [35, 62, 90], 'Not sure yet. 6 answers') +
        btn('See all 8', 'quiet'),
    ),
    tabs('g68', 2),
  ),
  band(
    'g912',
    'Opens any strength to its evidence, and lets the learner disagree.',
    head('Mechanical'),
    body(
      small('Ranked 1 of 8') +
        range(66, 78, 88) +
        small('Up since October. Fairly sure.') +
        '<b>What this comes from</b>' +
        unit('bolt', 'Circuits lab', '95 of 100, no hints') +
        unit('tool', 'Tape measure lab', 'Above grade') +
        btn('This does not sound like me', 'left') +
        btn('Show me harder work in this', 'left'),
    ),
    tabs('g912', 2),
  ),
  band(
    'adult',
    'Baseline progress sits next to strengths, with the target marked.',
    head('Strengths', today),
    body(
      '<b>Your basics</b>' +
        `<div>${small('Math')}${bar(62, 80)}</div><div>${small('Reading')}${bar(84, 80)}</div>` +
        small('The line marks the baseline.') +
        '<b>What you are strong in</b>' +
        strength(1, 'Procedural', [60, 74, 86], 'Fairly sure. 3 labs') +
        strength(2, 'Mechanical', [50, 66, 84], 'Not sure yet. 1 lab') +
        btn('Print my report', 'quiet'),
    ),
    tabs('adult', 2),
  ),
]
const strengthStates = [
  extra(
    'g68',
    'How you learn',
    'Behavior is described, never scored or ranked.',
    head('How you learn'),
    body(
      unit('tool', 'You learn by doing', 'You get more right after a lab than after reading') +
        unit('heart', 'You stick with it', 'You retried 7 of 9 hard questions') +
        unit('clock', 'You take your time', 'That is fine. Nothing here is timed') +
        small('This is only on this device. You can reset it in Settings.'),
    ),
    tabs('g68', 2),
  ),
  empty(
    'Too little evidence, so no ranking is shown. Says what would help.',
    head('Strengths', today),
    body(
      h2('Nothing to rank yet') +
        p('We need about 3 activities of different kinds before we can say anything fair.') +
        small('1 of 3 done') +
        bar(33) +
        btn('Try a hands-on lab', 'main') +
        btn('Go to today’s plan'),
    ),
    tabs('g68', 2),
  ),
  loading(
    'Worked out on the device from the event log. Usually too quick to see.',
    head('Strengths', today),
    body(small('A wider band means we are less sure.') + bones(84, 84, 84)),
    tabs('g68', 2),
  ),
  error(
    'Part of the history cannot be read. Uses what is left and says so.',
    head('Strengths', today),
    body(
      note('Some of your history could not be read, so this may be off. It will settle as you learn.') +
        strength(1, 'Quantitative', [40, 66, 90], 'Not sure. 9 answers') +
        btn('Open a progress file'),
    ),
    tabs('g68', 2),
  ),
]

// ---------------------------------------------------------------- 12. Pathway

const match = (i, title, reason, kind, on) =>
  card(
    `${icon(i)}<div class="grow"><b>${title}</b><br>${small(reason)}</div>${tag(kind)}`,
    `row ${on ? 'on' : ''}`,
  )
const pathway = [
  band(
    'k2',
    'Try-outs only: pretend jobs to play. No matching and no advice.',
    head('Try', today),
    body(
      say('What do you want to try?') +
        grid(1, [
          `<div class="card pic" style="padding:8px">${scene('wood', 130)}<b>Builder</b></div>`,
          `<div class="card pic" style="padding:8px">${scene('globe', 130)}<b>Explorer</b></div>`,
        ]),
    ),
    tabs('k2', 1),
  ),
  band(
    'g35',
    'Still try-outs. New ones first, so the choices stay wide.',
    head('Try-outs', today),
    body(
      h2('Try a job for 10 minutes') +
        unit('bolt', 'Electrician', 'Light up a room') +
        unit('leaf', 'Park ranger', 'Track an animal') +
        unit('paint', 'Designer', 'Make a sign') +
        small('Try as many as you like. You are not choosing for good.'),
    ),
    tabs('g35', 3),
  ),
  band(
    'g68',
    'First recommendations. Always a mix of trade, technical and advanced study.',
    head('Paths', today),
    body(
      h2('Paths worth a look') +
        match('bolt', 'Electrician', 'You are strong in hands-on science', 'Trade', true) +
        match('flask', 'Engineering tech', 'Mechanical and quantitative', 'Technical') +
        match('number', 'Physics', 'You asked for harder circuits', 'Study') +
        btn('See every path', 'quiet'),
    ),
    tabs('g68', 3),
  ),
  band(
    'g912',
    'Evidence for, evidence against, a taster, and real next steps.',
    head('Welder'),
    scene('weld', 90),
    body(
      tag('Trade') +
        '<b>Why it fits</b>' +
        small('Mechanical ranked 1. You chose welding 4 times.') +
        '<b>What to work on</b>' +
        small('Fractions of an inch. Two short lessons.') +
        '<b>In the real world</b>' +
        small('Apprenticeships, community college programs and AWS certification.'),
    ),
    foot(btn('Try a 10 minute taster', 'main') + row(btn('Follow'), btn('Not for me'))),
    tabs('g912', 3),
  ),
  band(
    'adult',
    'Compares paths by what matters to an adult: time and next step.',
    head('Compare paths'),
    body(
      row(
        card(
          '<b>Electrician</b>' +
            small('Paid apprenticeship, 4 to 5 years') +
            small('Basics ready: 70%') +
            bar(70),
          'grow',
        ),
        card(
          '<b>HVAC tech</b>' +
            small('Program of 6 months to 2 years') +
            small('Basics ready: 80%') +
            bar(80),
          'grow',
        ),
      ) +
        '<b>You already have</b>' +
        small('Safe use of hand tools, reading a diagram') +
        '<b>Still to build</b>' +
        small('Ohm’s law, load calculations') +
        small('Typical US figures. Check your state.'),
    ),
    foot(btn('Follow electrician', 'main') + btn('Keep both open', 'quiet')),
    tabs('adult', 3),
  ),
]
const pathwayStates = [
  empty(
    'Not enough evidence for a match, so offers tasters instead of guesses.',
    head('Paths', today),
    body(
      h2('Too soon to suggest a path') +
        p('Try a few different things first. Every path is open to look at now.') +
        unit('bolt', 'Taster: electrician', '10 min') +
        unit('globe', 'Taster: archaeologist', '10 min') +
        btn('See every path'),
    ),
    tabs('g68', 3),
  ),
  extra(
    'g68',
    'Not for me',
    'One tap changes the advice. The reason is optional.',
    scene('weld', 636) +
      dialog(
        h2('OK, we will stop suggesting this') +
          p('Want to say why? It helps the next suggestions.') +
          grid(2, [
            tile('', 'I tried it', 'short'),
            tile('', 'Not interested', 'short'),
            tile('', 'Seems unsafe', 'short'),
            tile('', 'Changed my mind', 'short'),
          ]) +
          btn('Done', 'main') +
          btn('Undo', 'quiet'),
      ),
  ),
  loading(
    'Names first, reasons after.',
    head('Paths', today),
    body(h2('Paths worth a look') + bones(78, 78, 78)),
    tabs('g68', 3),
  ),
  error(
    'Matching failed. The full list still works because it needs no matching.',
    head('Paths', today),
    body(
      note('We could not work out suggestions just now. You can still look at every path.') +
        btn('See every path', 'main') +
        btn('Try again'),
    ),
    tabs('g68', 3),
  ),
]

// ---------------------------------------------------------------- 13. Settings

const setting = (title, value) => card(`<b class="grow">${title}</b>${small(value)}`, 'row')
const settings = [
  band(
    'k2',
    'Four big switches a child can use. The rest is under For grown-ups.',
    head('', { right: ['listen'] }),
    body(
      say('Change how it feels') +
        grid(2, [
          tile('listen', 'Read to me', 'on'),
          tile('music', 'Sound'),
          tile('people', 'Class'),
          tile('sun', 'Bright'),
        ]) +
        btn('For grown-ups', 'quiet'),
    ),
    foot(btn('Done', 'main')),
  ),
  band(
    'g35',
    'Same list, larger. Colors can follow the device.',
    head('Settings'),
    body(
      setting('Read aloud', 'On') +
        setting('My space', 'My own spot') +
        setting('Colors', 'Light') +
        setting('Movement', 'Less') +
        btn('For grown-ups', 'quiet'),
    ),
    foot(btn('Switch learner')),
  ),
  band(
    'g68',
    'Comfort first, data second. The baseline cannot be switched off.',
    head('Settings'),
    body(
      setting('Read aloud', 'Off') +
        setting('My space', 'Shared classroom') +
        setting('View', '3D') +
        setting('Colors and movement', 'Match device') +
        setting('Text size', 'Normal') +
        setting('Look and wording', 'Grades 6-8') +
        setting('Privacy and feedback', ''),
    ),
    foot(btn('My data') + btn('Switch learner', 'quiet')),
  ),
  band(
    'g912',
    'My data: everything stored, in plain words. Adults see the same page.',
    head('My data'),
    body(
      p('All of this is on this device only. Nothing is sent anywhere.') +
        setting('Nickname and avatar', 'Comet') +
        setting('Age band', 'Grades 9-12') +
        setting('Answers and labs', '412') +
        btn('Save a progress file', 'left') +
        btn('Reset my strengths', 'left') +
        btn('Erase this learner', 'left') +
        small('If you clear your browser, this goes too. Save a file.'),
    ),
  ),
  extra(
    'adult',
    'For grown-ups',
    'Opened from any K-5 learner: progress, report and what the app does not claim.',
    head('For grown-ups'),
    body(
      h2('Otter, K-2') +
        unit('number', 'Math basics', 'On track') +
        unit('book', 'Reading basics', 'Needs practice: letter sounds') +
        unit('tool', 'Strengths so far', 'Building, sorting. Not sure yet') +
        btn('Print a report', 'left') +
        small('This is guidance from play and practice. It is not a diagnosis or a school grade.'),
    ),
    foot(btn('Back to Otter', 'main')),
  ),
]
const settingsStates = [
  empty(
    'No learner chosen: only device settings are listed.',
    head('Settings'),
    body(
      setting('Colors', 'Match device') +
        setting('Movement', 'Match device') +
        setting('View', '3D') +
        note('Add a learner to see the rest.', 'person'),
    ),
    foot(btn('Add a learner', 'main')),
  ),
  loading(
    'Settings are read before first paint, so this appears only for the data count.',
    head('My data'),
    body(
      p('All of this is on this device only. Nothing is sent anywhere.') +
        setting('Nickname and avatar', 'Comet') +
        setting('Age band', 'Grades 6-8') +
        bones(46) +
        btn('Save a progress file', 'left'),
    ),
  ),
  extra(
    'g68',
    'Erase',
    'The only action that cannot be undone, so it offers a file first.',
    scene('nook', 636) +
      dialog(
        h2('Erase Comet?') +
          p('This removes all of Comet’s progress from this device. It cannot be undone.') +
          btn('Save a progress file first', 'main') +
          btn('Erase Comet') +
          btn('Cancel', 'quiet'),
      ),
  ),
  error(
    'The file could not be saved. Offers another way to keep it.',
    head('My data'),
    body(
      note('The file did not save. Your progress is still on this device.') +
        btn('Try again', 'main') +
        btn('Copy it as text') +
        small('Check that downloads are allowed in this browser.'),
    ),
  ),
]

// ---------------------------------------------------------------- Wide screens

const wide = [
  frame(
    'g68',
    'Lesson, wide screen',
    'From 900 px the panel moves beside the scene. Same parts, same order.',
    head('Series circuits', { left: 'pause', right: ['listen'] }) +
      `<div class="split">${scene('sciencelab', 400)}<div class="panel">${body(bar(60) + h2('Quick check') + p('One bulb in a series circuit burns out. What happens to the other?') + btn('It goes out', 'left on') + btn('It gets brighter', 'left') + note('Right. There is only one path, so the current stops.', 'check'))}${foot(row(btn('Back'), btn('Next', 'main')))}</div></div>`,
    true,
  ),
  frame(
    'g912',
    'Lab, wide screen',
    'Step, tools and action list are all visible, so a keyboard user never opens a drawer.',
    head('Run a bead', { left: 'pause', right: ['listen'] }) +
      `<div class="split">${scene('weld', 400, labTop('Gear: 3 of 4'))}<div class="panel">${body(small('Step 1 of 7. Get ready') + '<b>Put on your gear</b>' + grid(4, [tile('check', 'Jacket'), tile('check', 'Gloves'), tile('check', 'Boots'), tile('person', 'Helmet', 'on')]) + '<b>Actions</b>' + btn('1. Put on the helmet', 'left on') + btn('2. Read the safety card', 'left'))}${foot(row(btn('Hint'), btn('Next', 'main')))}</div></div>`,
    true,
  ),
]

// ---------------------------------------------------------------- 15. State standards

// The counts are samples. The tests and credits of Texas were read on tea.texas.gov on 27 Dec 2026.
const pick = (label, value) =>
  `<div class="grow"><small>${label}</small><div class="field"><span class="grow">${value}</span>${icon('open')}</div></div>`
const MARKS = { Covered: 'full', Partly: 'half', 'Not covered yet': 'none', 'Not checked': 'help' }
const mark = (word) => `<span class="mark">${icon(MARKS[word])}${word}</span>`
const counted = (title, word, text) =>
  card(`<div class="row"><b class="grow">${title}</b>${mark(word)}</div>${small(text)}`)
const line = (title, word) => `<div class="row"><span class="grow">${title}</span>${mark(word)}</div>`
const out = (text) => `<div class="out">${icon('out')}<span>${text}</span></div>`
const inTexas = (grades = 'All') => row(pick('State', 'Texas'), pick('Grades', grades))
const TEXAS_MATH = 'Texas has its own math standards (TEKS).'
const states = [
  extra(
    'adult',
    'Choose a state',
    'A plain list that a keyboard and a screen reader can use. Nothing is picked in advance.',
    head('State standards'),
    body(
      h2('How our courses fit your state') +
        p('For parents and teachers. See what we cover, what is missing, and what your state tests.') +
        row(pick('State', 'Choose a state')) +
        small('We do not save your choice or send it anywhere.') +
        note('No state has approved or endorsed this app.') +
        btn('How we checked', 'left'),
    ),
  ),
  extra(
    'adult',
    'One state',
    'Results fill in below. Each has a word, not only a color. The counts here are samples.',
    head('State standards'),
    body(
      inTexas() +
        h2('Texas') +
        counted('Math', 'Partly', '61 of 140 state standards') +
        counted('English', 'Partly', '38 of 120 state standards') +
        counted('Science', 'Not covered yet', '0 of 96 state standards') +
        counted('Social studies', 'Not checked', 'We have not compared this yet') +
        small('Facts checked 27 Dec 2026'),
    ),
  ),
  extra(
    'adult',
    'One subject, opened',
    'Grade by grade, and then what is missing, with the codes of the state. The counts here are samples.',
    head('State standards'),
    body(
      inTexas('3-5') +
        card(
          `<div class="row"><b class="grow">Math</b>${mark('Partly')}</div>` +
            small(TEXAS_MATH) +
            line('Grade 3', 'Covered') +
            line('Grade 4', 'Partly') +
            line('Grade 5', 'Not covered yet') +
            '<b>Missing in grade 4</b>' +
            small('7 of 25 standards, each with its code') +
            btn('See all 7', 'left') +
            btn('Courses that cover the rest', 'left') +
            out('Read the state standards'),
        ),
    ),
  ),
  extra(
    'adult',
    'Tests and graduation',
    'Facts from the state, each with its source and the day it was read.',
    head('State standards'),
    body(
      inTexas() +
        h2('What Texas tests') +
        card(
          '<b>STAAR</b>' +
            small('Math and reading: grades 3-8') +
            small('Science: grades 5 and 8') +
            small('Social studies: grade 8') +
            small('<b>Changes in 2027-28:</b> a new test takes its place') +
            out('tea.texas.gov'),
        ) +
        h2('To graduate') +
        card(
          small('22 to 26 credits, depending on the plan') +
            small('5 tests: Algebra I, English I, English II, Biology, U.S. History') +
            out('tea.texas.gov'),
        ) +
        small('Checked 27 Dec 2026. Your school has the final word.'),
    ),
  ),
  extra(
    'adult',
    'How we checked',
    'Says who did the work and what it cannot tell. Same text for every state.',
    head('How we checked'),
    body(
      p('AI reviewers in four roles read each course. They are not licensed teachers.') +
        p('No teacher has checked these results yet.') +
        `<div>${mark('Covered')}<br>${small('Courses teach and test every state standard counted here.')}</div>` +
        `<div>${mark('Partly')}<br>${small('Some are missing, or only part of one is taught.')}</div>` +
        `<div>${mark('Not covered yet')}<br>${small('We checked, and no course teaches it.')}</div>` +
        `<div>${mark('Not checked')}<br>${small('We do not know yet.')}</div>` +
        note('This does not show that a child is ready for a state test.'),
    ),
    foot(btn('Back to Texas', 'main')),
  ),
]
const stateStates = [
  extra(
    'k2',
    'The way in',
    'On the page for grown-ups, and in Settings for everyone else. Never on Today, Try or Me.',
    head('For grown-ups'),
    body(
      p('This is how the app sees the work so far.') +
        btn('Make a progress report', 'left') +
        btn('How our courses fit your state', 'left on') +
        small('For parents and teachers'),
    ),
    tabs('k2', 2),
  ),
  extra(
    'adult',
    'Empty: not evaluated yet',
    'The state facts are ready before the courses are compared. No empty bars or zeros.',
    head('State standards'),
    body(
      row(pick('State', 'Vermont'), pick('Grades', 'All')) +
        h2('Vermont') +
        note('We have not compared our courses with this state yet.') +
        btn('What Vermont tests', 'left') +
        btn('To graduate', 'left') +
        out('State department of education'),
    ),
  ),
  extra(
    'adult',
    'A fact is missing',
    'Missing facts are named, never guessed. The official link is the next step.',
    head('State standards'),
    body(
      row(pick('State', 'Sample state'), pick('Grades', '9-12')) +
        h2('To graduate') +
        note('We did not find this on the state’s own pages. Ask your school.', 'help') +
        out('State department of education') +
        small('Looked for on 27 Dec 2026') +
        h2('What the state tests') +
        note('Read more than a year ago. It may have changed.', 'clock'),
    ),
  ),
  extra(
    'adult',
    'Loading',
    'The lists work at once. One file holds all states, so loading it does not give away the choice.',
    head('State standards'),
    body(inTexas() + h2('Texas') + bones(64, 64, 64, 64)),
  ),
  extra(
    'adult',
    'Error',
    'The facts did not load, for example when offline before the first visit.',
    head('State standards'),
    body(
      inTexas() +
        note('The state facts did not load. Check your connection and try again. Progress is safe.') +
        btn('Try again', 'main'),
    ),
  ),
]
const stateWide = [
  frame(
    'adult',
    'State standards, wide screen',
    'From 900 px the subjects become a table with real row and column headings. Same words, same order.',
    head('State standards', { right: [] }) +
      body(
        inTexas() +
          `<table><thead><tr><th>Subject</th><th>K-2</th><th>3-5</th><th>6-8</th><th>9-12</th></tr></thead><tbody>${[
            ['Math', 'Covered', 'Partly', 'Partly', 'Not covered yet'],
            ['English', 'Partly', 'Partly', 'Not covered yet', 'Not covered yet'],
            ['Science', 'Not covered yet', 'Not covered yet', 'Not covered yet', 'Not covered yet'],
            ['Social studies', 'Not checked', 'Not checked', 'Not checked', 'Not checked'],
          ]
            .map(
              ([name, ...words]) =>
                `<tr><th>${name}</th>${words.map((w) => `<td>${mark(w)}</td>`).join('')}</tr>`,
            )
            .join('')}</tbody></table>` +
          small('Facts checked 27 Dec 2026. No state has approved or endorsed this app.') +
          row(btn('What Texas tests'), btn('To graduate'), btn('How we checked')),
      ),
    true,
  ),
]

// ---------------------------------------------------------------- 16. Fields and industries

// Civil engineering and world energy use real figures (US Bureau of Labor Statistics and International Energy
// Agency, read 28 Dec 2026). Every other word, count and bar is a sample.
const seg = (names, on) =>
  `<div class="seg">${names.map((name, i) => `<span class="${i === on ? 'on' : ''}">${name}</span>`).join('')}</div>`
const WHAT = ['Fields', 'Industries']
const SHOW = ['Names', 'My progress', 'Need']
const WHEN = ['Now', '10 years', 'Later']
const WHERE = ['US', 'World']
const FIELDS = {
  Science: [
    ['flask', 'Chemistry', 40, 'level', 'Average'],
    ['bolt', 'Physics', 55, 'level', 'Average', true],
    ['leaf', 'Ecology', 10, 'slower', 'Slower'],
  ],
  'Build and power': [
    ['path', 'Civil engineering', 35, 'up', 'Faster', true],
    ['sun', 'Energy', 20, 'up', 'Faster'],
    ['tool', 'Building trades', 60, 'up', 'Faster', true],
  ],
  'People and money': [
    ['heart', 'Health', 5, 'up', 'Faster'],
    ['number', 'Economics', 15, 'help', 'No figure'],
    ['file', 'Office work', 25, 'down', 'Fewer jobs'],
  ],
}
const fits = `<em class="fits">${icon('star')}Fits you</em>`
const sign = (name, word) => `<em>${icon(name)}${word}</em>`
const fieldTile = ([i, name, done, way, word, fit], show, on) =>
  `<div class="tile field-tile ${name === on ? 'on' : ''}">${icon(i)}<span>${name}</span>${
    show === 1 ? bar(done) : show === 2 ? sign(way, word) : ''
  }${show && fit ? fits : ''}</div>`
const fieldMap = (show, { groups = Object.keys(FIELDS), on } = {}) =>
  groups
    .map(
      (group) =>
        `<b class="group">${group}</b>` +
        grid(
          3,
          FIELDS[group].map((entry) => fieldTile(entry, show, on)),
        ),
    )
    .join('')
const fact = (value, text, source) => card(`<b>${value}</b>${small(text)}<small><u>${source}</u></small>`)
/** The years someone may work, against how far the official numbers reach. Shares of the bar, from 0 to 100. */
const years = ({ start, counted, marks }) =>
  `<div class="years"><div class="track"><i style="width:${counted}%"></i><s style="left:${start}%"></s></div>${marks
    .map(
      ([at, year, age]) =>
        `<span style="${at === 100 ? 'right:0' : `left:${at}%`}"><b>${year}</b>${age}</span>`,
    )
    .join('')}</div>`
const TEEN = {
  start: 9,
  counted: 15,
  marks: [
    [0, '2026', 'age 13'],
    [15, '2034', 'age 21'],
    [100, '2080', 'age 67'],
  ],
}
const fields = [
  band(
    'g35',
    'Up to grade 5: places to look around. No progress, no advice and no job numbers.',
    head('Where people use it'),
    body(
      h2('What do people do with it?') +
        grid(2, [
          tile('flask', 'Chemistry'),
          tile('sun', 'Energy'),
          tile('path', 'Bridges and roads', 'on'),
          tile('heart', 'Health'),
          tile('leaf', 'Nature'),
          tile('tool', 'Building'),
        ]) +
        small('Tap one to see what people do there, and try it.'),
    ),
    tabs('g35', 3),
  ),
  band(
    'g68',
    'My progress. The bar is skills shown so far. A star and the words Fits you mark the strongest areas.',
    head('Fields and industries', { right: ['list'] }),
    body(
      seg(WHAT, 0) +
        seg(SHOW, 1) +
        fieldMap(1, { groups: ['Science', 'Build and power'] }) +
        small('Every field is open to you.'),
    ),
    tabs('g68', 3),
  ),
  band(
    'g912',
    'Need, as an arrow and a word. The star stays, so both can be read at once.',
    head('Fields and industries', { right: ['list'] }),
    body(
      seg(WHAT, 0) +
        seg(SHOW, 2) +
        row(seg(WHERE, 0), seg(WHEN, 1)) +
        small('Growth compared with all US jobs') +
        fieldMap(2, { groups: ['Build and power', 'People and money'] }),
    ),
    tabs('g912', 3),
  ),
  band(
    'adult',
    'The list. Same fields, same order, with the reason in words. Remembered once chosen.',
    head('Fields and industries', { right: ['grid'] }),
    body(
      seg(WHAT, 0) +
        seg(SHOW, 1) +
        '<b class="group">Build and power</b>' +
        card(
          `<div class="row"><b class="grow">Civil engineering</b><span class="field-tile">${fits}</span></div>${small('Strong in measuring and forces. 14 of 40 skills.')}`,
        ) +
        card(`<b>Energy</b>${small('8 of 40 skills. We need to see more.')}`) +
        card(
          `<div class="row"><b class="grow">Building trades</b><span class="field-tile">${fits}</span></div>${small('Strong in hands-on work. 24 of 40 skills.')}`,
        ),
    ),
    tabs('adult', 3),
  ),
]
const fieldDetails = [
  extra(
    'g68',
    'One field',
    'The learner first, then the work. Three levels of jobs side by side, none above another.',
    head('Civil engineering', { right: ['listen'] }),
    body(
      p('Plan and build bridges, roads and water systems.') +
        card(
          `<div class="row"><b class="grow">You</b><span class="field-tile">${fits}</span></div>${small('Strong in measuring and forces')}${bar(35)}${small('14 of 40 skills')}`,
        ) +
        '<b>Three ways to work in it</b>' +
        grid(3, [
          tile('tool', 'Survey technician', 'short'),
          tile('path', 'Civil engineer', 'short'),
          tile('flask', 'Bridge researcher', 'short'),
        ]) +
        btn('Is it needed?', 'left') +
        btn('Courses and examples', 'left'),
    ),
    foot(btn('Learn toward this', 'main')),
  ),
  extra(
    'g68',
    'Is it needed?',
    'Each number has its source and years. The bar shows how far the numbers reach.',
    head('Civil engineering'),
    body(
      row(seg(WHERE, 0)) +
        fact(
          'Faster than average',
          '+5.0% from 2024 to 2034. All jobs: +3.1%',
          'US Bureau of Labor Statistics',
        ) +
        fact('368,900 people', 'did this job in the US in 2024', 'US Bureau of Labor Statistics') +
        '<b>My working years</b>' +
        years(TEEN) +
        small(
          'Dark: official numbers. The line: age 18. Past the dark part there are no counts, only a direction.',
        ) +
        `<div class="row field-tile">${sign('up', 'Later: rising')}</div>` +
        small('Old bridges and pipes must be renewed.'),
    ),
    foot(btn('How sure is this?')),
  ),
  extra(
    'g68',
    'How sure is this?',
    'The same four labels everywhere. A forecast is never called a promise.',
    head('How sure is this?'),
    body(
      `<div><b>Official projection</b><br>${small('A statistics office worked it out for ten years.')}</div>` +
        `<div><b>Survey</b><br>${small('What employers say they expect. An opinion.')}</div>` +
        `<div><b>Industry study</b><br>${small('Paid for by the industry itself.')}</div>` +
        `<div><b>Direction only</b><br>${small('A cause we know, such as more older people. No count.')}</div>` +
        note('A projection can be wrong. New inventions change jobs.') +
        p('Pick what you care about. Need can change, and you can too.'),
    ),
    foot(btn('Back', 'main')),
  ),
  extra(
    'g912',
    'One industry',
    'Reached from a field or from Industries. A one-minute example comes before the numbers.',
    head('Energy', { right: ['listen'] }),
    body(
      p('Make power, move it, and use less of it.') +
        unit('bolt', 'Example: keep the lights on', '1 min. Change the wind and see') +
        '<b>Fields that lead here</b>' +
        row(tag('Physics'), tag('Building trades'), tag('Economics')) +
        row(seg(WHERE, 1)) +
        fact('78.2 million people', 'worked in energy worldwide in 2025', 'International Energy Agency') +
        note('No ten-year figure for the world.', 'help'),
    ),
    foot(btn('Learn toward this', 'main')),
  ),
  extra(
    'g68',
    'Learn toward this',
    'Says what changes in the plan before it does. The basics always stay.',
    scene('blocks', 636) +
      dialog(
        h2('Add civil engineering to your plan?') +
          p('You start with work at your level: forces and scale drawings. Your basics stay in the plan.') +
          btn('Add it', 'main') +
          btn('Not now') +
          small('You can follow more than one, and stop at any time.'),
      ),
  ),
]
const fieldStates = [
  extra(
    'adult',
    'Age, for adults',
    'Asked only here, and only when Need is open. Ten-year groups, no birth date. Skipping works.',
    head('Fields and industries'),
    body(
      h2('Show your working years?') +
        p('Then we can mark which numbers fall in them. Pick your age group.') +
        grid(3, [
          tile('', 'Under 20', 'short'),
          tile('', '20s', 'short'),
          tile('', '30s', 'short on'),
          tile('', '40s', 'short'),
          tile('', '50s', 'short'),
          tile('', '60 and up', 'short'),
        ]) +
        small('This stays on this device. You can remove it in My data.'),
    ),
    foot(btn('Show them', 'main') + btn('Skip', 'quiet')),
  ),
  empty(
    'Too little evidence. The map still works, and no star is given on a guess.',
    head('Fields and industries', { right: ['list'] }),
    body(
      seg(WHAT, 0) +
        seg(SHOW, 1) +
        note('Too soon to say what fits you. Try three different things first.', 'help') +
        btn('Go to Today', 'main') +
        `<b class="group">Science</b>` +
        grid(3, [
          `<div class="tile field-tile">${icon('flask')}<span>Chemistry</span>${bar(0)}</div>`,
          `<div class="tile field-tile">${icon('bolt')}<span>Physics</span>${bar(6)}</div>`,
          `<div class="tile field-tile">${icon('leaf')}<span>Ecology</span>${bar(0)}</div>`,
        ]),
    ),
    tabs('g68', 3),
  ),
  extra(
    'g68',
    'No figure, or a small field',
    'A missing number is named. It is never shown as low need.',
    head('Quantum computing'),
    body(
      row(seg(WHERE, 0)) +
        note('We found no official count of these jobs.', 'help') +
        '<b>What we do know</b>' +
        fact(
          'Small and uncertain',
          'More job ads ask for it each year, from a low start.',
          'MIT, a study',
        ) +
        `<div class="row field-tile">${sign('help', 'Later: not known')}</div>` +
        small('Skills from it also help in electronics and computing.'),
    ),
    foot(btn('Learn toward this', 'main')),
  ),
  loading(
    'Names come with the app. Progress and need fill in after.',
    head('Fields and industries', { right: ['list'] }),
    body(
      seg(WHAT, 0) +
        seg(SHOW, 1) +
        fieldMap(0, { groups: ['Science', 'Build and power'] }) +
        small('Adding your progress'),
    ),
    tabs('g68', 3),
  ),
  error(
    'The need file did not load. Names, progress and courses still work.',
    head('Fields and industries', { right: ['list'] }),
    body(
      seg(WHAT, 0) +
        seg(SHOW, 2) +
        note('The job numbers did not load. You can still open every field.') +
        btn('Try again') +
        fieldMap(0, { groups: ['Science'] }),
    ),
    tabs('g68', 3),
  ),
]
const fieldWide = [
  frame(
    'g912',
    'Fields and industries, wide screen',
    'The map stays on the left and the chosen field opens beside it. Same parts, same order.',
    head('Fields and industries', { right: ['list'] }) +
      `<div class="split"><div class="grow">${body(row(seg(WHAT, 0), seg(SHOW, 2)) + row(seg(WHERE, 0), seg(WHEN, 1)) + small('Growth compared with all US jobs') + fieldMap(2, { groups: ['Science', 'Build and power'], on: 'Civil engineering' }))}</div><div class="panel edge">${body(h2('Civil engineering') + small('Strong in measuring and forces. 14 of 40 skills.') + fact('Faster than average', '+5.0% from 2024 to 2034. All jobs: +3.1%', 'US Bureau of Labor Statistics') + '<b>My working years</b>' + years(TEEN) + small('Dark: official numbers. The line: age 18.') + '<b>Industries</b>' + row(tag('Construction'), tag('Water'), tag('Transport')))}${foot(btn('Learn toward this', 'main'))}</div></div>`,
    true,
  ),
]

export const sheets = Object.entries({
  '01-welcome': welcome,
  '01-welcome-states': welcomeStates,
  '02-profile': profile,
  '02-profile-states': profileStates,
  '03-interests': interests,
  '03-interests-states': interestStates,
  '04-space': space,
  '04-space-states': spaceStates,
  '05-placement': placement,
  '05-placement-states': placementStates,
  '06-plan': plan,
  '06-plan-states': planStates,
  '07-course': course,
  '07-course-states': courseStates,
  '08-lesson': lesson,
  '08-lesson-states': lessonStates,
  '09-lab': lab,
  '09-lab-states': labStates,
  '10-assessment': assessment,
  '10-assessment-states': assessmentStates,
  '11-strengths': strengths,
  '11-strengths-states': strengthStates,
  '12-pathway': pathway,
  '12-pathway-states': pathwayStates,
  '13-settings': settings,
  '13-settings-states': settingsStates,
  '14-wide': wide,
  '15-state-standards': states,
  '15-state-standards-states': stateStates,
  '15-state-standards-wide': stateWide,
  '16-fields': fields,
  '16-fields-detail': fieldDetails,
  '16-fields-states': fieldStates,
  '16-fields-wide': fieldWide,
})
