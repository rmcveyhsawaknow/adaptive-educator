import './states.css'
import { button, card, el, icon, loading, note, uniqueId, type Child } from '../../../ui'
import { STATE_SUBJECTS, STATES, type StateCode, type StateSubject } from '../../../schema/state-names.ts'
import type { StateFacts } from '../../../schema/states.ts'
import type { StateList } from '../../../schema/content-index.ts'
import { OldVersionError } from '../../content.ts'
import type { ShowScreen } from '../../screen.ts'
import {
  aboutDocument,
  amountInWords,
  AREA_NAMES,
  dayInWords,
  fitsGrades,
  GRADE_BANDS,
  groupTests,
  isOld,
  listed,
  endOfTest,
  notFoundInWords,
  notSetInWords,
  testRule,
  whoGraduates,
  whoTakes,
  type Diploma,
  type GradeChoice,
  type StateDocument,
} from './words.ts'

const text = (words: string | undefined) => !!words && el('p', {}, words)
const small = (words: string | undefined) => !!words && el('small', {}, words)
const bullets = (items: readonly Child[]) =>
  items.length > 0 && el('ul', {}, ...items.map((item) => el('li', {}, item)))

/** `about` tells links with the same words apart for someone who hears them in a list. */
const officialLink = (href: string, label: string, about?: string) =>
  el(
    'a',
    { class: 'state-link', href, target: '_blank', rel: 'noopener noreferrer external' },
    `${label} (${new URL(href).hostname.replace(/^www\./, '')})`,
    !!about && el('span', { class: 'only-read' }, `, ${about}`),
  )

interface Read {
  source: string
  checked: string
  link?: string
}
/** The official page of a fact, the page that proves it when that is another one, and the day it was read. */
const proof = ({ link, source, checked }: Read, label: string, about?: string): Child[] => [
  officialLink(link ?? source, label, about),
  link !== undefined && link !== source && officialLink(source, 'Where we read this', about),
  small(
    `Read on ${dayInWords(checked)}.${isOld(checked) ? ' That is more than a year ago, so it may have changed.' : ''}`,
  ),
]

/** A heading that opens what is below it. On paper everything is open (states.css). */
function opening(title: string, detail: string, ...content: Child[]): HTMLElement {
  const id = uniqueId('state')
  const panel = el('div', { id, class: 'state-panel closed' }, ...content)
  const handle = el(
    'button',
    { type: 'button', 'aria-expanded': 'false', 'aria-controls': id },
    el('span', {}, title),
    icon('back'),
  )
  handle.addEventListener('click', () => {
    const closed = panel.classList.toggle('closed')
    handle.setAttribute('aria-expanded', String(!closed))
  })
  return el('div', { class: 'card state-opening' }, el('h3', {}, handle), small(detail), panel)
}

type NotFound = Extract<StateFacts['tests'], { status: 'not-found' }>
const notFound = (facts: NotFound): Child[] => [
  note('info', 'We did not find this on the state’s own pages. Ask your school.'),
  text(facts.note),
  ...facts.looked.map((page) => officialLink(page, 'Where we looked')),
  small(`Looked for on ${dayInWords(facts.checked)}.`),
]

const documentPart = (facts: StateDocument) =>
  el(
    'div',
    { class: 'state-part' },
    el('h4', {}, facts.title),
    bullets(aboutDocument(facts)),
    text(facts.note),
    text(notFoundInWords(facts.missing)),
    text(notSetInWords(facts.notSet)),
    ...proof(facts, 'Read the state standards', facts.title),
  )

function subjectCard(
  state: string,
  subject: StateSubject,
  facts: StateFacts,
  grades: GradeChoice,
): HTMLElement {
  const entry = facts.standards[subject]
  const title = AREA_NAMES[subject]
  if (entry.status === 'not-found') return opening(title, 'Not found', ...notFound(entry))
  if (entry.status === 'none')
    return opening(
      title,
      'No state standards',
      el('p', {}, `${state} says it has no standards of its own for this subject.`),
      text(entry.note),
      ...proof(entry, 'Where the state says so'),
    )
  const documents = entry.documents.filter((document) => fitsGrades(document.grades, grades))
  if (documents.length === 0)
    return opening(title, 'None for these grades', el('p', {}, 'We found standards for other grades only.'))
  return opening(
    title,
    documents.length === 1 ? documents[0].title : `${documents.length} documents`,
    ...documents.map(documentPart),
  )
}

function testCards({ tests: entry }: StateFacts, state: string, grades: GradeChoice): Child[] {
  if (entry.status === 'not-found') return notFound(entry)
  if (entry.status === 'none')
    return [
      el('p', {}, `${state} says it has no tests that all students of a grade take.`),
      text(entry.note),
      ...proof(entry, 'Where the state says so'),
    ]
  const tests = entry.tests.filter((test) => fitsGrades(test.courses ? undefined : test.grades, grades))
  return [
    tests.length === 0 && el('p', {}, 'We found no state test for these grades.'),
    ...groupTests(tests).map((group) => {
      const [first] = group
      return card(
        ...group.flatMap((test) => [el('h3', {}, test.name), el('p', {}, `${whoTakes(test)}.`)]),
        !!first.schoolYear && small(`School year ${first.schoolYear}.`),
        text(endOfTest(first) || undefined),
        text(first.note),
        text(notFoundInWords(first.missing)),
        ...proof(first, group.length > 1 ? 'About these tests' : 'About this test', first.name),
      )
    }),
    entry.notFound &&
      el(
        'p',
        {},
        `The state’s pages leave open whether there is a test in: ${listed(entry.notFound.map((subject) => AREA_NAMES[subject]))}.`,
      ),
  ]
}

const DECIDED = {
  state: 'The state sets these rules.',
  district: 'School districts set these rules.',
  both: 'The state sets the least that is asked. School districts may ask for more.',
}
const diplomaCard = (rules: Diploma) =>
  opening(
    rules.name,
    [rules.total !== undefined && `${amountInWords(rules.total, rules.unit)} in all.`, whoGraduates(rules)]
      .filter(Boolean)
      .join(' '),
    el('p', {}, DECIDED[rules.decidedBy]),
    bullets(
      (rules.subjects ?? []).map(({ areas, amount, note: more }) => {
        const names = listed(
          areas.map((area) => AREA_NAMES[area]),
          'or',
        )
        return `${names}: ${amountInWords(amount, rules.unit)}.${more ? ` ${more}` : ''}`
      }),
    ),
    text(testRule(rules)),
    rules.other && el('h4', {}, 'Also asked'),
    rules.other && bullets(rules.other),
    text(rules.note),
    text(notFoundInWords(rules.missing)),
    text(notSetInWords(rules.notSet)),
    ...proof(rules, 'Read the rules', rules.name),
  )

function graduation({ graduation: entry }: StateFacts, state: string): Child[] {
  if (entry.status === 'not-found') return notFound(entry)
  if (entry.status === 'none')
    return [
      el('p', {}, `${state} says it has no rules of its own. Ask your school district.`),
      text(entry.note),
      ...proof(entry, 'Where the state says so'),
    ]
  return entry.diplomas.map(diplomaCard)
}

const factsOf = (facts: StateFacts, grades: GradeChoice): Child[] => [
  el('h2', {}, facts.name),
  note(
    'info',
    'We have not compared our courses with this state yet. You can read what the state asks for.',
  ),
  grades !== 'all' &&
    el(
      'p',
      {},
      `Shown for grades ${grades}. Tests at the end of a course are always shown, because they have no fixed grade.`,
    ),
  el('h2', {}, `What ${facts.name} asks students to learn`),
  ...STATE_SUBJECTS.map((subject) => subjectCard(facts.name, subject, facts, grades)),
  el('h2', {}, `What ${facts.name} tests`),
  ...testCards(facts, facts.name, grades),
  el('h2', {}, 'To graduate'),
  ...graduation(facts, facts.name),
  el('p', {}, 'Your school has the final word.'),
  ...proof(facts.agency, facts.agency.name),
]

const howWeChecked = () =>
  opening(
    'How we checked',
    'Who read the pages, and what this cannot tell',
    bullets([
      'AI agents read the state’s own pages. They are not licensed teachers.',
      'Each fact has a link to its page and the day it was read. What we did not find is marked and not guessed.',
      'Some of the facts were compared a second time, not all of them.',
      'No teacher has checked these pages yet.',
      'Nothing here shows that a child is ready for a state test.',
    ]),
  )

/** A list with its label. `options` are pairs of a value and its words. */
function picker(label: string, options: readonly (readonly [string, string])[], onChange: () => void) {
  const id = uniqueId('pick')
  const select = el('select', { id }, ...options.map(([value, words]) => el('option', { value }, words)))
  // A page that comes back from the browser's memory, or a reload, must not bring the choice back.
  select.autocomplete = 'off'
  select.addEventListener('change', onChange)
  return { select, element: el('div', { class: 'state-pick' }, el('label', { for: id }, label), select) }
}

/**
 * What each state asks for (docs/design/flows.md, 14). The choice says where a child may live. So it stays in this
 * open page: not in the address, not in storage, and the facts of all states come in one file.
 */
export const states: ShowScreen = ({ content }) => {
  const results = el('div', { class: 'state-results' })
  const status = el('p', { role: 'status', class: 'only-read' })
  const handles = () => [...results.querySelectorAll<HTMLButtonElement>('.state-opening h3 button')]
  const isOpen = (handle: HTMLButtonElement) => handle.getAttribute('aria-expanded') === 'true'
  const codes = Object.keys(STATES) as StateCode[]
  let list: StateList | undefined
  let failed: 'connection' | 'old version' | undefined
  let shown: string | undefined

  const show = () => {
    const code = state.select.value as StateCode | ''
    if (!code) {
      results.replaceChildren()
      status.textContent = ''
      return
    }
    const name = STATES[code]
    if (failed) {
      const again = button('Try again', {
        kind: 'main',
        onPress: () => {
          load()
          state.select.focus()
        },
      })
      results.replaceChildren(
        note(
          'info',
          failed === 'old version'
            ? 'The app was updated while it was open. Press Update now at the top of the page when it appears. Progress is safe.'
            : 'The state facts did not load. Check your connection and try again. Progress is safe.',
        ),
        again,
      )
      status.textContent = 'The state facts did not load.'
    } else if (!list) {
      results.replaceChildren(loading(`Loading ${name}`, 4))
      status.textContent = ''
    } else {
      const facts = list[code]
      // Another choice of grades keeps open what was open.
      const open =
        shown === code
          ? handles()
              .filter(isOpen)
              .map(({ textContent }) => textContent)
          : []
      shown = code
      const children = facts
        ? factsOf(facts, grades.select.value as GradeChoice)
        : [el('h2', {}, name), note('info', `We have not read the pages of ${name} yet. Ask your school.`)]
      results.replaceChildren(...children.filter((child) => child != null && child !== false))
      for (const handle of handles()) if (open.includes(handle.textContent)) handle.click()
      const band = grades.select.value === 'all' ? '' : `, grades ${grades.select.value}`
      status.textContent = facts ? `${name}${band}: the facts are below.` : `${name}: we have no facts yet.`
    }
  }
  function load() {
    failed = undefined
    void content
      .states()
      .then((all) => void (list = all))
      .catch((error: unknown) => {
        console.error(error)
        failed = error instanceof OldVersionError ? 'old version' : 'connection'
      })
      .then(show)
    show()
  }

  const state = picker(
    'State',
    [['', 'Choose a state'], ...codes.map((code) => [code, STATES[code]] as const)],
    show,
  )
  const grades = picker(
    'Grades',
    [['all', 'All'], ...Object.keys(GRADE_BANDS).map((band) => [band, band] as const)],
    show,
  )
  load()
  return {
    title: 'State standards',
    content: [
      el(
        'p',
        {},
        'For parents and teachers. See what your state asks students to learn, what it tests, and what it takes to graduate.',
      ),
      el('div', { class: 'state-picks not-on-paper' }, state.element, grades.element),
      el('small', { class: 'not-on-paper' }, 'We do not save your choice or send it anywhere.'),
      status,
      results,
      note('info', 'No state has approved or endorsed this app.'),
      howWeChecked(),
    ],
    back: { name: 'settings' },
  }
}
