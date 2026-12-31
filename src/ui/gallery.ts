// Every component on one page, at #kit. The browser tests run against it.
import {
  applyLook,
  button,
  card,
  choices,
  DEFAULT_LOOK,
  el,
  hud,
  icon,
  ICON_NAMES,
  iconButton,
  kindTag,
  loading,
  mainNav,
  note,
  openDialog,
  progress,
  reach,
  sceneLayout,
  strength,
  tabs,
  textField,
  toast,
  type Band,
  type Child,
  type Look,
} from '.'
import './gallery.css'

const section = (title: string, ...children: Child[]) => el('section', {}, el('h2', {}, title), ...children)
const row = (...children: Child[]) => el('div', { class: 'kit-row' }, ...children)

const THEMES = ['auto', 'light', 'dark'] as const
const BANDS: { value: Band; label: string }[] = [
  { value: 'k-2', label: 'K-2' },
  { value: '3-5', label: '3-5' },
  { value: '6-8', label: '6-8' },
  { value: '9-12', label: '9-12' },
  { value: 'adult', label: 'Adult' },
]

const SWATCHES = [
  'ground',
  'surface',
  'sunken',
  'ink',
  'ink-soft',
  'edge',
  'primary',
  'focus',
  'chosen',
  'chosen-edge',
  'good',
  'good-edge',
  'stop',
  'stop-edge',
  'core',
  'stretch',
  'try',
]

export function showGallery(root: HTMLElement): void {
  const look: Look = { ...DEFAULT_LOOK }
  const set = (change: Partial<Look>) => applyLook(Object.assign(look, change))
  set({})

  const nickname = textField('Nickname', {
    value: 'Comet',
    hint: 'Use a made-up name, not your real one.',
    maxLength: 24,
    check: (value) => (value.trim() ? undefined : 'Type a nickname, or pick a ready-made one.'),
  })

  const scene = hud({
    onPause: () => toast('Paused. Your place is saved.'),
    options: [{ label: 'Flat view', onPress: () => toast('Flat view is on.') }],
    onPickTool: (id) => showTools(id),
  })
  const showTools = (held?: string) =>
    scene.setTools(
      [
        { id: 'wire', label: 'Wire', icon: 'bolt' },
        { id: 'bulb', label: 'Bulb', icon: 'sun' },
        { id: 'meter', label: 'Meter', icon: 'number' },
      ],
      held,
    )
  showTools('wire')
  scene.setStatus('Step 3 of 6')
  scene.setActions([
    { label: 'Connect the wire', suggested: true, onPress: () => scene.setStatus('Step 4 of 6') },
    { label: 'Look at the battery', onPress: () => toast('A 9 volt battery.') },
    { label: 'Short the battery', onPress: () => scene.setStatus('Stop. Wires get hot.', 'stop') },
  ])

  root.classList.add('kit')
  root.replaceChildren(
    el('h1', {}, 'Component kit'),
    el('p', {}, 'Every shared part of the interface. Change the settings to see how each one adapts.'),
    el(
      'div',
      { class: 'kit-settings' },
      choices('Age band', BANDS, { chosen: [look.band], columns: 5, onChange: ([band]) => set({ band }) }),
      choices(
        'Theme',
        THEMES.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })),
        { chosen: [look.theme], columns: 3, onChange: ([theme]) => set({ theme }) },
      ),
      choices(
        'Comfort',
        [
          { value: 'contrast', label: 'High contrast' },
          { value: 'motion', label: 'Less motion' },
        ],
        {
          several: true,
          onChange: (on) =>
            set({
              contrast: on.includes('contrast') ? 'more' : 'auto',
              motion: on.includes('motion') ? 'less' : 'auto',
            }),
        },
      ),
    ),
    section(
      'Buttons',
      row(
        button('Start ratios', { kind: 'main' }),
        button('Hint', { icon: 'help' }),
        button('Skip', { kind: 'quiet' }),
        iconButton('listen', 'Read this aloud'),
      ),
    ),
    section(
      'Cards and tags',
      el(
        'div',
        { class: 'kit-cards' },
        card(
          row(kindTag('core'), el('small', {}, '12 min')),
          el('h3', {}, 'Ratios'),
          el('small', {}, 'Why: next step in grade 7 math'),
        ),
        card(
          row(kindTag('stretch'), el('small', {}, '15 min')),
          el('h3', {}, 'Series circuits lab'),
          el('small', {}, 'Why: you are strong in hands-on science'),
        ),
        card(
          row(kindTag('try'), el('small', {}, '8 min')),
          el('h3', {}, 'Read a tape measure'),
          el('small', {}, 'Why: you have not tried this yet'),
        ),
      ),
    ),
    section(
      'Choices',
      choices(
        'What would you try? Pick up to two.',
        [
          { value: 'wire', label: 'Wire a light', icon: 'bolt' },
          { value: 'shelf', label: 'Build a shelf', icon: 'tool' },
          { value: 'history', label: 'Dig up history', icon: 'globe' },
          { value: 'engine', label: 'Fix an engine', icon: 'car' },
        ],
        { several: true, most: 2, chosen: ['wire'] },
      ),
    ),
    section('Text field', nickname.element, button('Check', { onPress: () => nickname.validate() })),
    section(
      'Notes',
      note('info', 'We added a short refresh on dividing fractions, because ratios lean on it.'),
      note('good', 'Right. There is only one path, so the current stops.'),
      note('stop', 'Stop. The helmet is up. Arc light can burn your eyes in seconds.'),
    ),
    section(
      'Progress and strengths',
      progress('Math basics', 0.62, { baseline: 0.8 }),
      progress('Circuits check', 0.375, { text: 'Question 3 of 8' }),
      reach({ full: 217, helper: 60, part: 180, total: 509 }),
      el('small', {}, '217 in full, 60 with a helper and 180 in part, of 509'),
      strength('Quantitative', { low: 0.58, value: 0.66, high: 0.74 }, '61 answers'),
      strength('Mechanical', { low: 0.6, value: 0.76, high: 0.88 }, '4 labs, 22 answers'),
      strength('Spatial', { low: 0.35, value: 0.62, high: 0.9 }, '6 answers'),
    ),
    section(
      'Tabs',
      tabs('Course parts', [
        { label: 'Lessons', content: el('p', {}, 'Four lessons, about 40 minutes.') },
        { label: 'Lab', content: el('p', {}, 'Light two bulbs from one battery.') },
        { label: 'Assessment', content: el('p', {}, 'Ten questions and one practical task.') },
      ]),
    ),
    section('Loading', loading('Loading your plan')),
    section(
      'Dialog and toast',
      row(
        button('Erase learner', {
          onPress: () =>
            openDialog({
              title: 'Erase Comet?',
              content: [
                el('p', {}, 'This removes all of Comet’s progress from this device. It cannot be undone.'),
              ],
              actions: [
                { label: 'Save a progress file first', kind: 'main' },
                { label: 'Erase Comet', onPress: () => toast('Comet was erased.') },
                { label: 'Cancel', kind: 'quiet' },
              ],
            }),
        }),
        button('Show a toast', { onPress: () => toast('Saved to this device.') }),
        button('Toast with undo', {
          onPress: () =>
            toast('Welder will not be suggested.', {
              action: { label: 'Undo', onPress: () => toast('Put back.') },
            }),
        }),
      ),
    ),
    section(
      'Scene, controls and panel',
      el(
        'div',
        { class: 'kit-scene' },
        sceneLayout(
          [el('canvas', { 'aria-hidden': 'true' }), scene.element],
          [
            el('small', {}, 'Step 3 of 6'),
            el('h3', {}, 'Connect the second bulb in line with the first'),
            row(button('Hint'), button('Check', { kind: 'main' })),
          ],
        ).element,
      ),
    ),
    section(
      'Main navigation',
      mainNav(
        [
          { label: 'Today', href: '#kit', icon: 'sun' },
          { label: 'Courses', href: '#kit-courses', icon: 'book' },
          { label: 'Strengths', href: '#kit-strengths', icon: 'star' },
          { label: 'Paths', href: '#kit-paths', icon: 'path' },
        ],
        '#kit',
      ),
    ),
    section(
      'Icons',
      el(
        'ul',
        { class: 'kit-icons' },
        ...ICON_NAMES.map((name) => el('li', {}, icon(name), el('small', {}, name))),
      ),
    ),
    section(
      'Colors',
      el(
        'ul',
        { class: 'kit-swatches' },
        ...SWATCHES.map((name) =>
          el('li', {}, el('span', { style: `background: var(--${name})` }), el('small', {}, name)),
        ),
      ),
    ),
  )
}
