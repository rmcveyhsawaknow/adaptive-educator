import './standards.css'
import { button, card, el, note, reach, type Child } from '../../ui'
import type { StandardsCount } from '../../schema/content-index.ts'
import { STATES } from '../../schema/state-names.ts'
import { openContribute, openReviewOffer } from '../feedback.ts'
import { hrefTo } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { AREA_NAMES, dayInWords } from './states/words.ts'

/** The released version, which is the one that this page belongs to. */
const DOCS = 'https://github.com/rmcveyhsawaknow/adaptive-educator/blob/main/docs/quality/'
const onGitHub = (file: string, ...words: Child[]) =>
  el('a', { href: DOCS + file, target: '_blank', rel: 'noopener noreferrer external' }, ...words)
const list = (...items: Child[]) => el('ul', {}, ...items.map((item) => el('li', {}, item)))
const words = (...text: Child[]) => el('p', {}, ...text)

/** The frameworks that courses name by code, by what they are for. */
const FRAMEWORKS: [area: string, names: string][] = [
  ['Math and English', 'Common Core State Standards'],
  ['Science', 'Next Generation Science Standards (NGSS)'],
  ['Social studies', 'College, Career, and Civic Life (C3) Framework'],
  ['Arts', 'National Core Arts Standards'],
  ['Computing', 'CSTA PK-12 Computer Science Standards'],
  ['Work and study after school', 'O*NET occupations, CIP programs and ABET student outcomes'],
]

const count = (value: StandardsCount | null | undefined) =>
  value
    ? [
        reach({ full: value[0], helper: value[3], part: value[1], total: value[2] }),
        `${value[0]} + ${value[1]} of ${value[2]}${value[3] ? `, and ${value[3]} with a helper` : ''}`,
      ]
    : ['Not compared']

/** A table that scrolls by itself on a small screen, also with the keyboard. */
function table(
  caption: string,
  head: string[],
  rows: [first: Child, ...rest: (string | Child[])[]][],
): HTMLElement {
  return el(
    'div',
    { class: 'standards-scroll', role: 'region', 'aria-label': caption, tabindex: 0 },
    el(
      'table',
      { class: 'standards-table' },
      el('caption', { class: 'only-read' }, caption),
      el('thead', {}, el('tr', {}, ...head.map((title) => el('th', { scope: 'col' }, title)))),
      el(
        'tbody',
        {},
        ...rows.map(([first, ...rest]) =>
          el(
            'tr',
            {},
            el('th', { scope: 'row' }, first),
            ...rest.map((cell) => el('td', {}, ...[cell].flat())),
          ),
        ),
      ),
    ),
  )
}

/**
 * How the courses fit the standards of all states, for educators (docs/design/flows.md, 17). Its address can be shared.
 * The numbers come from the report in docs/quality/state-alignment/, never from here.
 */
export const standards: ShowScreen = async ({ content, learner }) => {
  const [{ written, published, programs, groups, middle, states }, { courses }] = await Promise.all([
    content.alignment(),
    content.index(),
  ])
  const all = courses.filter(({ status }) => status === 'published').length
  const codes = groups.reduce((sum, group) => sum + group.codes, 0)
  const full = groups.reduce((sum, group) => sum + group.full, 0)
  const compared = groups.reduce((sum, group) => sum + group.courses, 0)
  const subjects = middle.map(({ subject }) => AREA_NAMES[subject])
  return {
    title: 'Standards and alignment',
    content: [
      words(
        'For teachers, schools and everyone who works in education. This page says which standards our courses use, how well they fit the standards of each state, and what still needs a person to check.',
      ),
      note(
        'info',
        'No state has approved or endorsed this app. AI reviewers made this comparison. No teacher has checked it yet.',
      ),
      el(
        'a',
        { class: 'button main', href: hrefTo({ name: 'settings', id: 'states' }) },
        'Look up one state',
      ),
      words(
        'You see its standards, its tests, what it takes to graduate, and which courses cover what. We do not save or send your choice.',
      ),

      el('h2', {}, 'In short'),
      list(
        `We compared ${compared} courses with state standards. ${published} of them are among the ${all} courses in the app. Most of the other courses there are for work and study after high school, which state school standards do not cover.`,
        `These courses name ${codes} standards or parts of one. ${full} of them are taught, practiced and tested in full. Most others are covered in part: a course teaches, practices and tests some of what the standard asks, but not all of it.`,
        `The trades courses were also compared with ${programs} career programs of four states.`,
        'Use the app next to a full curriculum, not in place of it.',
      ),

      el('h2', {}, 'How much is covered'),
      words(
        'This is the state in the middle: half of the states have a higher share and half a lower one. In part means that a course teaches some of the standard, and other teaching has to add the rest.',
      ),
      table(
        'Share of state standards covered, in the state in the middle',
        ['Subject', 'In full', 'In part'],
        middle.map(({ subject, full, helper, part }) => [
          AREA_NAMES[subject],
          `${full}%${helper > 0 ? `, and ${helper}% with a helper` : ''}`,
          `${part}%`,
        ]),
      ),

      el('h2', {}, 'Which standards we use'),
      words('Each course names its standards by code. These are the main sets.'),
      el(
        'dl',
        { class: 'data-list' },
        ...FRAMEWORKS.map(([area, names]) => el('div', {}, el('dt', {}, area), el('dd', {}, names))),
      ),

      el('h2', {}, 'By grade'),
      table(
        'Courses compared and standards they cover, by grade',
        ['Courses for', 'Compared', 'Standards covered in full'],
        groups.map((group) => [group.name, `${group.courses}`, `${group.full} of ${group.codes}`]),
      ),

      el('h2', {}, 'How we compared'),
      list(
        'Four AI reviewers judged each course: a subject expert, a teacher, a reviewer of standards and a test specialist. These are roles. None of them is a licensed teacher.',
        'We read each state’s own pages for its standards, tests and graduation rules. Each fact has its source and date.',
        'A standard counts as covered in full only when a course teaches it, lets learners practice it and tests it.',
        'We count every standard for math, English, science and social studies, from kindergarten to grade 12, in the document each state uses. A standard may leave the count only for a reason that we show, such as “the state withdrew it”.',
        'Some standards need another person, such as giving a talk. They count only when a course teaches them and ends in a task that a helper checks against a list. We count these separately.',
        'When a course changes, it no longer counts until it is compared again.',
      ),
      words(onGitHub('state-alignment.md', 'Read the full method (on GitHub)')),

      el('h2', {}, 'What this cannot tell you'),
      list(
        'Whether a course works in a real classroom. That takes teachers and students.',
        'Whether a child is ready for a state test.',
        'Which state is better. States cut their standards into pieces of different size, so do not rank them by these numbers.',
        'How exact the lists of every state are. They come from a public data set. We compared samples with the official documents, but could not read those of Arizona, Kentucky, Maine, Michigan, New York, Virginia and Nevada.',
        'How computing fits. We could not read all of its new standards. Arts and career programs were not compared for every state.',
      ),

      card(
        el('h2', {}, 'Help us check'),
        words(
          'Do you teach, or work in a trade, health care, engineering or another field? Please review one course and its labs in the area you know. Tell us what is wrong, what is missing and what would not work with real learners.',
        ),
        button('Offer to review a course', { onPress: openReviewOffer }),
        button('Ask or discuss', { kind: 'quiet', onPress: openContribute }),
      ),

      el('h2', {}, 'Every state'),
      words(
        'The first number counts standards covered in full, the second those covered in part. The rest is not covered or was not checked. The bar shows the same: solid for covered in full, striped for in part, and empty for what is left on the way to every standard. A state’s name opens its full page on GitHub.',
      ),
      table(
        'Standards covered by our courses, by state and subject',
        ['State', ...subjects],
        states.map(({ id, counts }) => [
          onGitHub(`state-alignment/states/${id}.md`, STATES[id]),
          ...counts.map(count),
        ]),
      ),
      words(onGitHub('state-alignment/report.md', 'Read the full report (on GitHub)')),
      el('small', {}, `The report is from ${dayInWords(written)}. Standards and courses change.`),
      button('Print or save as PDF', { onPress: () => window.print() }),
    ],
    back: { name: learner ? 'plan' : 'home' },
  }
}
