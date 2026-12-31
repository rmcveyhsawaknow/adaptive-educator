import './states.css'
import {
  button,
  card,
  el,
  icon,
  loading,
  note,
  reach,
  uniqueId,
  type Child,
  type IconName,
} from '../../../ui'
import { STATE_SUBJECTS, STATES, type StateCode, type StateSubject } from '../../../schema/state-names.ts'
import type { StateFacts } from '../../../schema/states.ts'
import type { CoverageCount, StateCoverage, StateList } from '../../../schema/content-index.ts'
import { OldVersionError, type Content } from '../../content.ts'
import { hrefTo } from '../../router.ts'
import type { ShowScreen } from '../../screen.ts'
import {
  aboutDocument,
  amountInWords,
  AREA_NAMES,
  capital,
  comparedOnly,
  COVERAGE_WORDS,
  coverageInWords,
  coverageWord,
  dayInWords,
  fitsGrades,
  GRADE_BANDS,
  gradesInWords,
  gradesNotCompared,
  groupTests,
  isOld,
  leftFor,
  oldestDay,
  listed,
  endOfTest,
  notFoundInWords,
  notSetInWords,
  reachesBeyond,
  sumCoverage,
  testRule,
  whoGraduates,
  whoTakes,
  type CoverageWord,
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

const WORD_ICONS: Record<CoverageWord, IconName> = {
  covered: 'check',
  part: 'half',
  missing: 'minus',
  unchecked: 'help',
}
const wordOf = (entries: readonly CoverageCount[], complete = true) => {
  const word = coverageWord(sumCoverage(entries), complete)
  return el('span', { class: 'state-word' }, icon(WORD_ICONS[word]), COVERAGE_WORDS[word])
}
/** The way to everything a state asks for. The words below it carry the same numbers. */
const reachOf = (entries: readonly CoverageCount[]) => {
  const { total, covered, helper, part } = sumCoverage(entries)
  return total > 0 && reach({ full: covered, helper, part, total })
}
const fitting = (entries: readonly CoverageCount[] | undefined, grades: GradeChoice) =>
  (entries ?? []).filter((entry) => fitsGrades(entry.grades, grades))

/** How one subject is covered: grade by grade with what is missing, then the courses, then what was compared. */
function coveragePart(entries: readonly CoverageCount[]): Child[] {
  if (entries.length === 0) return []
  const byId = new Map(entries.flatMap(({ courses }) => courses).map((course) => [course.id, course.title]))
  const documents = new Map(entries.map(({ document }) => [document.title + document.link, document]))
  const isOlder = (title: string) =>
    entries.some(({ document, older }) => older && document.title === title)
  return [
    ...entries.map((entry) =>
      el(
        'div',
        { class: 'state-grade' },
        el('h4', {}, capital(gradesInWords(entry.grades))),
        wordOf([entry]),
        el('p', {}, coverageInWords(sumCoverage([entry]))),
        entry.missing.length > 0 &&
          el(
            'p',
            {},
            `Not covered yet: ${entry.missing.join(', ')}${entry.untaught ? `, and ${entry.untaught} more` : ''}`,
          ),
        text(entry.note),
      ),
    ),
    byId.size > 0 && el('h4', {}, 'Courses that cover these'),
    bullets(
      [...byId].map(([id, title]) => el('a', { href: hrefTo({ name: 'course', course: id }) }, title)),
    ),
    el('h4', {}, 'What we compared with'),
    ...[...documents.values()].flatMap(({ title, link }) => [
      link ? officialLink(link, title) : el('p', {}, title),
      isOlder(title) &&
        el('p', {}, 'The state has a newer version of this document. We have not compared with it yet.'),
    ]),
  ]
}

/** A state without standards for some grades has nothing to compare there, which is not the same as not checked. */
function tableWord(
  entry: StateFacts['standards'][StateSubject],
  entries: readonly CoverageCount[] | undefined,
  band: GradeChoice,
): Child {
  const counts = fitting(entries, band)
  if (entry.status === 'not-found') return 'Not found'
  const documents =
    entry.status === 'found' ? entry.documents.filter(({ grades }) => fitsGrades(grades, band)) : []
  if (documents.length + counts.length === 0) return 'No state standards'
  return wordOf(counts, gradesNotCompared(documents, comparedOnly(counts), band).length === 0)
}

/** Something in the state's standards was not compared with our courses yet. */
const isUnfinished = ({ subjects }: StateCoverage, facts: StateFacts, grades: GradeChoice) =>
  STATE_SUBJECTS.some((subject) => {
    const entry = facts.standards[subject]
    if (entry.status !== 'found') return false
    const counts = fitting(subjects[subject], grades)
    const { total, covered, part, missing } = sumCoverage(counts)
    const documents = entry.documents.filter((document) => fitsGrades(document.grades, grades))
    return (
      total > covered + part + missing ||
      gradesNotCompared(documents, comparedOnly(counts), grades).length > 0
    )
  })

/** All subjects by grade band, for wide screens. The cards below it say the same, with more. */
function coverageTable({ subjects }: StateCoverage, facts: StateFacts): HTMLElement {
  const bands = Object.keys(GRADE_BANDS) as (keyof typeof GRADE_BANDS)[]
  const head = (words: string, scope: 'col' | 'row') => el('th', { scope }, words)
  return el(
    'table',
    { class: 'state-table' },
    el('caption', { class: 'only-read' }, `How our courses fit ${facts.name}, by subject and grades`),
    el('thead', {}, el('tr', {}, head('Subject', 'col'), ...bands.map((band) => head(band, 'col')))),
    el(
      'tbody',
      {},
      ...STATE_SUBJECTS.map((subject) =>
        el(
          'tr',
          {},
          head(AREA_NAMES[subject], 'row'),
          ...bands.map((band) =>
            el('td', {}, tableWord(facts.standards[subject], subjects[subject], band)),
          ),
        ),
      ),
    ),
  )
}

const whatWordsMean = () =>
  opening(
    'What the four words mean',
    'And who compared the courses',
    bullets([
      'Covered: our courses teach, practice and test every state standard counted here.',
      'Partly: some are not covered yet or not checked, or only part of a standard is taught.',
      'Not covered yet: we compared, and no course teaches it.',
      'Not checked: we do not know yet.',
      'The bar runs to every standard the state has. The solid part is covered in full, the striped part in part, and the empty part is not covered or not checked. Upright bars mean covered with a helper.',
      'AI reviewers in four roles read the courses. They are not licensed teachers.',
    ]),
  )

/** A heading that opens what is below it. On paper everything is open (states.css). */
function opening(title: string, detail: string | Child[], ...content: Child[]): HTMLElement {
  return openingWith(title, detail, content)
}

/** `onOpen` gets the empty panel each time a person opens it. */
function openingWith(
  title: string,
  detail: string | Child[],
  content: Child[],
  onOpen?: (panel: HTMLElement) => void,
): HTMLElement {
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
    if (!closed) onOpen?.(panel)
  })
  return el(
    'div',
    { class: 'card state-opening' },
    el('h3', {}, handle),
    ...(typeof detail === 'string' ? [small(detail)] : detail),
    panel,
  )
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
  coverage: StateCoverage | undefined,
): HTMLElement {
  const entry = facts.standards[subject]
  const title = AREA_NAMES[subject]
  const counts = fitting(coverage?.subjects[subject], grades)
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
  if (documents.length + counts.length === 0)
    return opening(title, 'None for these grades', el('p', {}, 'We found standards for other grades only.'))
  const left = gradesNotCompared(documents, comparedOnly(counts), grades)
  return opening(
    title,
    coverage
      ? [
          wordOf(counts, left.length === 0),
          reachOf(counts),
          small(coverageInWords(sumCoverage(counts))),
          counts.length > 0 && left.length > 0 && small(`Not compared yet: ${gradesInWords(left)}.`),
          counts.some(({ older }) => older) &&
            small('Compared with an older version of the state standards.'),
          reachesBeyond(counts, grades) && small('Some of these standards are for other grades as well.'),
        ]
      : documents.length === 1
        ? documents[0].title
        : `${documents.length} documents`,
    ...coveragePart(counts),
    counts.length > 0 && documents.length > 0 && el('h4', {}, 'What the state says'),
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

function oldNote(facts: StateFacts): Child {
  const day = oldestDay(facts)
  return (
    day &&
    note(
      'info',
      `We read some of these facts more than a year ago, the oldest on ${dayInWords(day)}. States change their standards and tests, so open the official page before you rely on one.`,
    )
  )
}

const kept = (children: Child[]) => children.filter((child) => child != null && child !== false)

/** What each subject still needs, grade by grade. It is loaded only when somebody opens it. */
const whatIsLeft = ({ id, name }: StateFacts, grades: GradeChoice, content: Content) =>
  openingWith(
    'What is left',
    `How many standards of ${name} are not covered in full, and what they need`,
    // On paper every panel is open, so this can be read when nobody opened it before.
    [el('p', {}, 'Open this part before you print, to have it on paper.')],
    (panel) => {
      panel.replaceChildren(loading('Loading what is left', 3))
      void content
        .standardsLeft()
        .then((all) => {
          const subjects = all[id] ?? {}
          const parts = STATE_SUBJECTS.flatMap((subject): Child[] => {
            const groups = subjects[subject]?.filter((group) => fitsGrades(group.grades, grades))
            if (!groups?.length) return []
            const { total, left, needs } = leftFor(groups, 'all', name)
            return [
              el('h4', {}, AREA_NAMES[subject]),
              el('p', {}, left > 0 ? `${left} of ${total} are left:` : `All ${total} are covered.`),
              bullets(needs),
              groups.length > 1 &&
                left > 0 &&
                bullets(
                  groups.map((group) => {
                    const mine = leftFor([group], 'all', name)
                    const words = capital(gradesInWords(group.grades))
                    return mine.left > 0
                      ? `${words}: ${mine.left} of ${mine.total} left. ${listed(mine.needs)}.`
                      : `${words}: all ${mine.total} are covered.`
                  }),
                ),
            ]
          })
          panel.replaceChildren(
            ...(kept(
              parts.length > 0
                ? [
                    ...parts,
                    small(
                      'States cut their standards into pieces of different size, so do not rank states by these numbers.',
                    ),
                  ]
                : [el('p', {}, 'We have no count for these grades.')],
            ) as Node[]),
          )
        })
        .catch((error: unknown) => {
          console.error(error)
          panel.replaceChildren(
            note(
              'info',
              'This list did not load. Check your connection, then close and open this part again.',
            ),
          )
        })
    },
  )

const factsOf = (
  facts: StateFacts & { coverage?: StateCoverage },
  grades: GradeChoice,
  content: Content,
): Child[] => [
  el('h2', {}, facts.name),
  oldNote(facts),
  !facts.coverage &&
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
  el(
    'h2',
    {},
    facts.coverage ? `How our courses fit ${facts.name}` : `What ${facts.name} asks students to learn`,
  ),
  !!facts.coverage &&
    isUnfinished(facts.coverage, facts, grades) &&
    el(
      'p',
      {},
      'We are still comparing our courses, one after another. Not checked means that we have not looked yet. It does not mean that a course is missing.',
    ),
  !!facts.coverage && grades === 'all' && coverageTable(facts.coverage, facts),
  ...STATE_SUBJECTS.map((subject) => subjectCard(facts.name, subject, facts, grades, facts.coverage)),
  !!facts.coverage && whatIsLeft(facts, grades, content),
  !!facts.coverage && whatWordsMean(),
  !!facts.coverage?.unproven &&
    note(
      'info',
      `Our list of the standards of ${facts.name} comes from a public data set. We could not open the state’s own documents to check it, so something may be missing.`,
    ),
  !!facts.coverage &&
    small(
      `The oldest of these comparisons is from ${dayInWords(facts.coverage.compared)}.${isOld(facts.coverage.compared) ? ' Standards or courses may have changed since.' : ''}`,
    ),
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
        ? factsOf(facts, grades.select.value as GradeChoice, content)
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
        'For parents and teachers. See what your state asks students to learn, how our courses fit, what the state tests, and what it takes to graduate.',
      ),
      el('div', { class: 'state-picks not-on-paper' }, state.element, grades.element),
      el('small', { class: 'not-on-paper' }, 'We do not save your choice or send it anywhere.'),
      status,
      results,
      note('info', 'No state has approved or endorsed this app.'),
      howWeChecked(),
      el('a', { href: hrefTo({ name: 'standards' }) }, 'Standards and alignment for all states'),
    ],
    back: { name: 'settings' },
  }
}
