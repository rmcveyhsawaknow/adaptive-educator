// Sorts courses into groups that a learner can look through. No DOM, so it runs in tests.
import type { ContentIndex, CourseCard, FieldList } from '../../../schema/content-index.ts'
import type { LearnerBand } from '../../../schema/content.ts'
import { FIELD_GROUPS, type FieldGroup } from '../../../schema/field-names.ts'
import type { IconName } from '../../../ui'
import { GRADE_BANDS } from '../grade-bands.ts'

export type Sort = 'subject' | 'industry' | 'interest'
export type Grades = CourseCard['gradeBand'] | 'all'

export interface Group {
  id: string
  title: string
  icon: IconName
  /** From the lowest grades up. */
  courses: CourseCard[]
}
export interface Section {
  title: string
  groups: Group[]
}

const BANDS = Object.keys(GRADE_BANDS) as CourseCard['gradeBand'][]
export const bandsOf = (courses: readonly CourseCard[]) =>
  BANDS.filter((band) => courses.some(({ gradeBand }) => gradeBand === band))

/** Where a learner starts to look. An adult may be after anything, so they start with everything. */
export const startGrades = (band: LearnerBand | undefined): Grades =>
  !band || band === 'adult' ? 'all' : band

const SUBJECT_ICONS: Record<string, IconName> = {
  arts: 'paint',
  computing: 'file',
  ela: 'book',
  engineering: 'gear',
  geography: 'globe',
  health: 'heart',
  math: 'number',
  practical: 'tool',
  science: 'flask',
  'social-studies': 'people',
}

type Fields = Pick<FieldList, 'fields' | 'industries'>

/** Industries where people use what a course teaches. Where the course names none, those its fields mainly lead to. */
export function industriesFor(
  { people = [], examples = [], fields: own = [] }: CourseCard,
  { fields }: Pick<Fields, 'fields'>,
): string[] {
  const named = [...people, ...examples].map(({ industry }) => industry)
  const led = fields
    .filter(({ id }) => own.includes(id))
    .flatMap(({ industries }) => industries.slice(0, 2))
  return [...new Set(named.length ? named : led)]
}

const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title, 'en')

export function sectionsOf(
  courses: readonly CourseCard[],
  sort: Sort,
  { subjects }: Pick<ContentIndex, 'subjects'>,
  list: Fields,
): Section[] {
  const inOrder = (own: readonly CourseCard[]) =>
    [...own].sort((a, b) => BANDS.indexOf(a.gradeBand) - BANDS.indexOf(b.gradeBand) || byTitle(a, b))
  const filled = (groups: Group[]) => groups.filter((group) => group.courses.length > 0).sort(byTitle)
  if (sort === 'subject') {
    const groups = filled(
      subjects.map(({ id, title }) => ({
        id,
        title,
        icon: SUBJECT_ICONS[id] ?? 'book',
        courses: inOrder(courses.filter(({ subject }) => subject === id)),
      })),
    )
    return groups.length ? [{ title: 'Subjects', groups }] : []
  }
  const placesOf = new Map(
    courses.map((course) => [
      course,
      sort === 'interest' ? (course.fields ?? []) : industriesFor(course, list),
    ]),
  )
  const places: readonly { id: string; title: string; icon: IconName; group: FieldGroup }[] =
    sort === 'interest' ? list.fields : list.industries
  return (Object.keys(FIELD_GROUPS) as FieldGroup[])
    .map((group) => ({
      title: FIELD_GROUPS[group],
      groups: filled(
        places
          .filter((place) => place.group === group)
          .map(({ id, title, icon }) => ({
            id,
            title,
            icon,
            courses: inOrder(courses.filter((course) => placesOf.get(course)!.includes(id))),
          })),
      ),
    }))
    .filter(({ groups }) => groups.length > 0)
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Finds what has every word that was typed. A match in the title comes first. */
export function createSearch<T>(
  items: readonly T[],
  wordsOf: (item: T) => { title: string; more: string },
) {
  const known = items.map((item) => {
    const { title, more } = wordsOf(item)
    return { item, title: plain(title), all: plain(`${title} ${more}`) }
  })
  return (typed: string): T[] => {
    const words = plain(typed).split(/\s+/).filter(Boolean)
    const inTitle = ({ title }: { title: string }) => Number(words.every((word) => title.includes(word)))
    return known
      .filter(({ all }) => words.every((word) => all.includes(word)))
      .sort((a, b) => inTitle(b) - inTitle(a))
      .map(({ item }) => item)
  }
}

/** How many cards a group shows at first. */
export const FIRST = 6

/** The first few, with every grade band in turn, so that a mixed list does not start with one age only. */
export function firstOf<T>(
  own: readonly (readonly [band: string, rows: readonly T[]])[],
  count = FIRST,
): T[] {
  const byBand = new Map<string, T[]>()
  for (const [band, rows] of own) byBand.set(band, [...(byBand.get(band) ?? []), ...rows])
  const turns = [...byBand.values()]
  const longest = Math.max(0, ...turns.map(({ length }) => length))
  return Array.from({ length: longest }, (_, i) => turns.flatMap((rows) => rows.slice(i, i + 1)))
    .flat()
    .slice(0, count)
}
