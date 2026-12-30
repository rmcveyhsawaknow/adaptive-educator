// Looks through courses, or through their labs: by grade, and then by subject, industry or interest.
// Both pages use it (docs/design/flows.md, 7 and 16).
import type { ContentIndex, CourseCard, FieldList } from '../../../schema/content-index.ts'
import { button, choices, el, icon, textField, type Child, type IconName } from '../../../ui'
import type { Content } from '../../content.ts'
import { hrefTo, type Route } from '../../router.ts'
import type { Learner } from '../../screen.ts'
import { GRADE_BANDS } from '../grade-bands.ts'
import {
  bandsOf,
  createSearch,
  industriesFor,
  sectionsOf,
  startGrades,
  type Grades,
  type Group,
  type Sort,
} from './groups.ts'
import './browse.css'

const SORTS: Record<Sort, string> = { subject: 'Subject', industry: 'Industry', interest: 'Interest' }

/** One link in the list. */
export interface Row {
  route: Route
  icon: IconName
  title: string
  detail: string
  /** Such as "Done". */
  mark?: string | undefined
  /** Other words to find it by. */
  more?: string
  onOpen?: () => void
}

export interface BrowseOptions {
  index: ContentIndex
  /** Empty when the file could not be read. Then there are subjects only. */
  list: Pick<FieldList, 'fields' | 'industries'>
  /** One and many of them, such as "lab" and "labs". */
  noun: readonly [string, string]
  /** What a course puts in the list. */
  rowsOf: (course: CourseCard) => Row[]
  shown: Shown
  /** Only the groups of their own grades, until somebody asks for more. */
  simple?: boolean
}

/** What was last on screen. It lasts as long as the visit and is never in the address. */
export interface Shown {
  learner: string | undefined
  grades: Grades
  sort: Sort
  words: string
  /** Groups that are open, by sort and id. */
  open: Set<string>
}

/** Keeps what one page showed last. Another learner starts afresh. */
export function createMemory(): (learner: Learner | undefined) => Shown {
  let kept: Shown | undefined
  return (learner) => {
    const id = learner?.profile.id
    if (!kept || kept.learner !== id)
      kept = {
        learner: id,
        grades: startGrades(learner?.profile.ageBand),
        sort: 'subject',
        words: '',
        open: new Set(),
      }
    return kept
  }
}

/** Fields and industries only sort the list, so the page works without them. */
export async function loadPlaces(content: Content): Promise<Pick<FieldList, 'fields' | 'industries'>> {
  try {
    return await content.fields()
  } catch (error) {
    console.warn('Fields and industries did not load, so the list is sorted by subject only.', error)
    return { fields: [], industries: [] }
  }
}

export const linkRow = ({ route, icon: name, title, detail, mark, onOpen }: Row) => {
  const link = el(
    'a',
    { href: hrefTo(route) },
    icon(name),
    el('span', {}, el('b', {}, title), el('small', {}, detail)),
    mark && el('span', { class: 'row-mark' }, icon(mark === 'Done' ? 'check' : 'path'), mark),
  )
  if (onOpen) link.addEventListener('click', onOpen)
  return el('li', {}, link)
}

export function createBrowser({
  index,
  list,
  noun,
  rowsOf,
  shown,
  simple = false,
}: BrowseOptions): Child[] {
  const counted = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
  const rows = new Map(index.courses.map((course) => [course, rowsOf(course)]))
  const courses = index.courses.filter((course) => rows.get(course)!.length)
  const countOf = (own: readonly CourseCard[]) =>
    own.reduce((sum, course) => sum + rows.get(course)!.length, 0)
  const bands = bandsOf(courses)
  if (shown.grades !== 'all' && !bands.includes(shown.grades)) shown.grades = 'all'
  if (!list.fields.length) shown.sort = 'subject'

  const nameOf = (among: readonly { id: string; title: string }[], ids: readonly string[]) =>
    among.filter(({ id }) => ids.includes(id)).map(({ title }) => title)
  const search = createSearch(
    courses.flatMap((course) => rows.get(course)!.map((row) => ({ course, row }))),
    ({ course, row }) => ({
      title: row.title,
      more: [
        course.title,
        course.summary,
        row.more,
        ...nameOf(index.subjects, [course.subject]),
        ...nameOf(list.fields, course.fields ?? []),
        ...nameOf(list.industries, industriesFor(course, list)),
      ].join(' '),
    }),
  )

  const box = el('div', { class: 'browse-groups' })
  const status = el('p', { role: 'status', class: 'browse-count' })

  const linksOf = (own: readonly CourseCard[]) =>
    el('ul', { class: 'link-list' }, ...own.flatMap((course) => rows.get(course)!).map(linkRow))
  const groupElement = ({ id, title, icon: name, courses: own }: Group) => {
    const key = `${shown.sort}.${id}`
    const body = el('div', { class: 'browse-body' })
    const summary = el(
      'summary',
      {},
      icon(name),
      el('span', {}, el('b', {}, title), ' ', el('small', {}, counted(countOf(own)))),
    )
    const element = el('details', { class: 'browse-group' }, summary, body)
    // Hundreds of links are made only when somebody wants to see them.
    const fill = () => {
      if (body.childElementCount) return
      const inside = bandsOf(own)
      body.append(
        ...(inside.length > 1
          ? inside.flatMap((band) => [
              el('h3', {}, GRADE_BANDS[band]),
              linksOf(own.filter(({ gradeBand }) => gradeBand === band)),
            ])
          : [linksOf(own)]),
      )
    }
    if (shown.open.has(key)) {
      fill()
      element.open = true
    }
    element.addEventListener('toggle', () => {
      if (element.open) fill()
      shown.open[element.open ? 'add' : 'delete'](key)
    })
    return element
  }

  const draw = () => {
    const inGrades = (course: CourseCard) => shown.grades === 'all' || course.gradeBand === shown.grades
    const where = shown.grades === 'all' ? 'in all grades' : `for ${gradeWords(shown.grades)}`
    if (shown.words.trim()) {
      const found = search(shown.words).filter(({ course }) => inGrades(course))
      status.textContent = found.length
        ? `${counted(found.length)} found ${where}.`
        : `Nothing found ${where}. Try another word${shown.grades === 'all' ? '' : ', or all grades'}.`
      box.replaceChildren(el('ul', { class: 'link-list' }, ...found.map(({ row }) => linkRow(row))))
      return
    }
    const own = courses.filter(inGrades)
    status.textContent = `${counted(countOf(own))} ${where}.`
    box.replaceChildren(
      ...sectionsOf(own, shown.sort, index, list).flatMap(({ title, groups }) => [
        el('h2', { class: shown.sort === 'subject' && 'only-read' }, title),
        ...groups.map(groupElement),
      ]),
    )
  }

  const grades = choices(
    'Grades',
    (['all', ...bands] as const).map((value) => ({ value, label: value === 'all' ? 'All' : SHORT[value] })),
    {
      chosen: [shown.grades],
      columns: 3,
      onChange([value]) {
        shown.grades = value!
        draw()
      },
    },
  )
  const sorts = choices(
    'Sort by',
    (Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: SORTS[value] })),
    {
      chosen: [shown.sort],
      columns: 3,
      onChange([value]) {
        shown.sort = value!
        draw()
      },
    },
  )
  const words = textField(`Search ${noun[1]}`, { value: shown.words, maxLength: 60 })
  words.input.type = 'search'
  words.input.addEventListener('input', () => {
    shown.words = words.input.value
    draw()
  })
  const controls = el(
    'div',
    { class: 'browse-controls' },
    bands.length > 1 && grades,
    list.fields.length > 0 && sorts,
    words.element,
  )
  // Whoever changed something has to find the switches again.
  const changed = shown.words !== '' || shown.sort !== 'subject' || shown.grades !== 'k-2'
  controls.hidden = simple && !changed
  const more = button('Show more', {
    onPress() {
      controls.hidden = false
      more.remove()
      controls.querySelector('input')?.focus()
    },
  })
  draw()
  return [controls, status, box, controls.hidden && more]
}

const SHORT: Record<CourseCard['gradeBand'], string> = {
  'k-2': 'K-2',
  '3-5': '3-5',
  '6-8': '6-8',
  '9-12': '9-12',
  adult: 'Adults',
  'college-career': 'After 12',
}
/** Inside a sentence. */
const gradeWords = (band: CourseCard['gradeBand']) =>
  GRADE_BANDS[band].replace(/^./, (first) => first.toLowerCase())
