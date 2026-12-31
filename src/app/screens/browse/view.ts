// Looks through courses, or through their labs: by grade, and then by subject, industry or interest.
// Both pages use it (docs/design/flows.md, 7 and 16).
import type { ContentIndex, CourseCard, FieldList } from '../../../schema/content-index.ts'
import { button, choices, el, icon, textField, uniqueId, type Child, type IconName } from '../../../ui'
import { FIELD_GROUPS, type FieldGroup } from '../../../schema/field-names.ts'
import type { Content } from '../../content.ts'
import { hrefTo, type Route } from '../../router.ts'
import type { Learner } from '../../screen.ts'
import { GRADE_BANDS } from '../grade-bands.ts'
import { labCard, labPicture } from '../labs/card.ts'
import {
  bandsOf,
  createSearch,
  FIRST,
  firstOf,
  industriesFor,
  sectionsOf,
  startGrades,
  type Grades,
  type Group,
  type Sort,
} from './groups.ts'
import './browse.css'

/** How many found cards are shown before somebody asks for the rest. */
const MOST = 24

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
  /** For a card with a picture: what it is about, in Markdown, and the address of the picture. */
  about?: string
  picture?: string | undefined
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
  /**
   * Cards with pictures. Then the groups are open, and each shows its first few until somebody asks for the rest.
   * There is also a filter by interest, and sorting by interest shows a tile for each one first.
   */
  cards?: boolean
  /** Only the groups of their own grades, until somebody asks for more. */
  simple?: boolean
}

/** What was last on screen. It lasts as long as the visit and is never in the address. */
export interface Shown {
  learner: string | undefined
  grades: Grades
  sort: Sort
  words: string
  /** The page starts with this. */
  start: Sort
  /** The only interest that is shown, by the id of its field. Empty for all. */
  place: string
  /** Groups that are open, by sort and id. */
  open: Set<string>
}

/** Keeps what one page showed last. Another learner starts afresh. */
export function createMemory(start: Sort = 'subject'): (learner: Learner | undefined) => Shown {
  let kept: Shown | undefined
  return (learner) => {
    const id = learner?.profile.id
    if (!kept || kept.learner !== id)
      kept = {
        learner: id,
        grades: startGrades(learner?.profile.ageBand),
        sort: start,
        start,
        place: '',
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
  cards = false,
  simple = false,
}: BrowseOptions): Child[] {
  const counted = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
  const rows = new Map(index.courses.map((course) => [course, rowsOf(course)]))
  const courses = index.courses.filter((course) => rows.get(course)!.length)
  const countOf = (own: readonly CourseCard[]) =>
    own.reduce((sum, course) => sum + rows.get(course)!.length, 0)
  const bands = bandsOf(courses)
  if (shown.grades !== 'all' && !bands.includes(shown.grades)) shown.grades = 'all'
  // Without the file about fields there are subjects only. What was chosen comes back with the file.
  const hasFields = list.fields.length > 0
  const sortNow = () => (hasFields ? shown.sort : 'subject')
  const place = () => list.fields.find(({ id }) => cards && id === shown.place)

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
        row.about,
        ...nameOf(index.subjects, [course.subject]),
        ...nameOf(list.fields, course.fields ?? []),
        ...nameOf(list.industries, industriesFor(course, list)),
      ].join(' '),
    }),
  )

  const box = el('div', { class: 'browse-groups' })
  const status = el('p', { role: 'status', class: 'browse-count' })

  const listOf = (own: readonly Row[]) =>
    cards
      ? el('ul', { class: 'lab-cards' }, ...own.map((row) => labCard({ about: '', ...row })))
      : el('ul', { class: 'link-list' }, ...own.map(linkRow))
  const linksOf = (own: readonly CourseCard[]) => listOf(own.flatMap((course) => rows.get(course)!))
  /** A group of cards. */
  const cardGroup = ({ id, title, icon: name, courses: own }: Group) => {
    const key = `${sortNow()}.${shown.place}.${id}`
    const all = own.flatMap((course) => rows.get(course)!)
    // One interest alone has the page to itself.
    const first = id === shown.place ? MOST : FIRST
    const isWhole = shown.open.has(key) || all.length <= first
    const list = listOf(
      isWhole
        ? all
        : firstOf(
            own.map((course) => [course.gradeBand, rows.get(course)!]),
            first,
          ),
    )
    const group = el(
      'section',
      { class: 'lab-group' },
      el(
        'h3',
        { tabIndex: -1 },
        icon(name),
        el('span', {}, title, ' ', el('small', {}, counted(all.length))),
      ),
      list,
    )
    if (isWhole) return group
    const rest = button(`Show all ${counted(all.length)} in ${title}`, {
      onPress() {
        shown.open.add(key)
        const whole = cardGroup({ id, title, icon: name, courses: own })
        group.replaceWith(whole)
        // The button is gone, so the focus goes to the top of the list, which starts anew.
        whole.querySelector('a')?.focus()
      },
    })
    group.append(rest)
    return group
  }
  const groupElement = ({ id, title, icon: name, courses: own }: Group) => {
    const key = `${sortNow()}.${id}`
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

  const inGrades = (course: CourseCard) => shown.grades === 'all' || course.gradeBand === shown.grades

  /** The filter. It names only the interests that have something in these grades. */
  const filter = el('select', { id: uniqueId('filter') })
  filter.autocomplete = 'off'
  const fillFilter = () => {
    const among = courses.filter(inGrades)
    const options = (Object.keys(FIELD_GROUPS) as FieldGroup[]).flatMap((group) => {
      const own = list.fields
        .filter((field) => field.group === group)
        .map(({ id, title }) => ({
          id,
          title,
          count: countOf(among.filter(({ fields }) => fields?.includes(id))),
        }))
        .filter(({ id, count }) => count || id === shown.place)
      return own.length
        ? [
            el(
              'optgroup',
              { label: FIELD_GROUPS[group] },
              ...own.map(({ id, title, count }) => el('option', { value: id }, `${title} (${count})`)),
            ),
          ]
        : []
    })
    filter.replaceChildren(el('option', { value: '' }, 'All interests'), ...options)
    filter.value = shown.place
  }
  const setPlace = (id: string) => {
    shown.place = id
    fillFilter()
    draw()
  }
  filter.addEventListener('change', () => setPlace(filter.value))

  /** One tile for each interest, so that the page starts short. */
  const tiles = (groups: readonly Group[], used: Set<string>) =>
    el(
      'ul',
      { class: 'place-tiles' },
      ...groups.map(({ id, title, icon: name, courses: own }) => {
        const pictures = own.flatMap((course) => rows.get(course)!.flatMap(({ picture }) => picture ?? []))
        // A lab can belong to several interests. Each tile has a picture of its own when there is one.
        const picture = pictures.find((address) => !used.has(address)) ?? pictures[0]
        if (picture) used.add(picture)
        const tile = el(
          'button',
          { type: 'button', class: 'place-tile' },
          labPicture(picture, name),
          el('span', {}, el('b', {}, title), ' ', el('small', {}, counted(countOf(own)))),
        )
        tile.dataset.place = id
        tile.addEventListener('click', () => {
          setPlace(id)
          // The tile is gone, so the focus goes to what it opened.
          box.querySelector<HTMLElement>('.lab-group h3')?.focus()
        })
        return el('li', {}, tile)
      }),
    )
  /** The way back to all interests. It is there too when the filter is out of sight. */
  const allPlaces = (from: string) =>
    button('All interests', {
      icon: 'back',
      onPress() {
        setPlace('')
        const tile = box.querySelector<HTMLElement>(`[data-place="${from}"]`)
        ;(tile ?? box.querySelector<HTMLElement>('.lab-group h3'))?.focus()
      },
    })

  function draw() {
    const only = place()
    const where = `${only ? `in ${only.title} ` : ''}${shown.grades === 'all' ? (only ? 'for all grades' : 'in all grades') : `for ${gradeWords(shown.grades)}`}`
    const back = only && allPlaces(only.id)
    const isIn = (course: CourseCard) => inGrades(course) && (!only || !!course.fields?.includes(only.id))
    /** What else could be tried when nothing is there. */
    const wider = [only && 'all interests', shown.grades !== 'all' && 'all grades']
      .filter(Boolean)
      .join(' or ')
    if (shown.words.trim()) {
      const found = search(shown.words).filter(({ course }) => isIn(course))
      status.textContent = found.length
        ? `${counted(found.length)} found ${where}.`
        : `Nothing found ${where}. Try another word${wider && `${only && shown.grades !== 'all' ? ',' : ', or'} ${wider}`}.`
      const all = found.map(({ row }) => row)
      // A single letter finds nearly everything, and hundreds of cards at each key would be slow.
      const key = `search.${shown.grades}.${shown.place}.${shown.words.trim()}`
      const isLong = cards && all.length > MOST && !shown.open.has(key)
      box.replaceChildren(listOf(isLong ? all.slice(0, MOST) : all))
      if (isLong)
        box.append(
          button(`Show all ${counted(all.length)}`, {
            onPress() {
              shown.open.add(key)
              box.replaceChildren(listOf(all))
              box.querySelectorAll('a')[MOST]?.focus()
            },
          }),
        )
      return
    }
    const own = courses.filter(isIn)
    const sort = sortNow()
    status.textContent = own.length
      ? `${counted(countOf(own))} ${where}.`
      : `There are no ${noun[1]} ${where}. Try ${wider}.`
    // One interest alone is one group, not again every interest that its labs belong to.
    const fields = only && sort === 'interest' ? [only] : list.fields
    const sections = sectionsOf(own, sort, index, { ...list, fields })
    const asTiles = cards && sort === 'interest' && !only
    const used = new Set<string>()
    box.replaceChildren(
      ...(back ? [back] : []),
      ...sections.flatMap(({ title, groups }) => [
        el('h2', { class: (sort === 'subject' || fields !== list.fields) && 'only-read' }, title),
        ...(asTiles ? [tiles(groups, used)] : groups.map(cards ? cardGroup : groupElement)),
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
        fillFilter()
        draw()
      },
    },
  )
  const sorts = choices(
    'Sort by',
    (Object.keys(SORTS) as Sort[]).map((value) => ({ value, label: SORTS[value] })),
    {
      chosen: [sortNow()],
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
    hasFields &&
      cards &&
      el('div', { class: 'browse-filter' }, el('label', { for: filter.id }, 'Filter by interest'), filter),
    hasFields && sorts,
    words.element,
  )
  // Whoever changed something has to find the switches again.
  const changed = shown.words !== '' || (hasFields && shown.sort !== shown.start) || shown.grades !== 'k-2'
  controls.hidden = simple && !changed
  const more = button('Show more', {
    onPress() {
      controls.hidden = false
      more.remove()
      controls.querySelector('input')?.focus()
    },
  })
  fillFilter()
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
