import type { CourseCard } from '../../schema/content-index.ts'
import { el, icon, note, type IconName } from '../../ui'
import { NotFoundError } from '../content.ts'
import { hrefTo, type Route } from '../router.ts'
import type { Screen, ShowScreen } from '../screen.ts'
import { industryNames } from '../example/industries.ts'
import { markdown } from '../text/markdown.ts'
import { GRADE_BANDS } from './grade-bands.ts'

const ICONS: Record<'lesson' | 'lab' | 'assessment', IconName> = {
  lesson: 'book',
  lab: 'tool',
  assessment: 'star',
}
const PLACES: Record<CourseCard['environment']['kind'], string> = {
  book: 'Classroom or your own space',
  trade: 'Workshop',
  science: 'Science lab',
  history: 'Museum',
  geography: 'Places around the world',
}

const ROOMS: Record<NonNullable<CourseCard['environment']['room']>, string> = {
  workshop: 'Workshop',
  'science-lab': 'Science lab',
  'field-station': 'Field station outdoors',
  'test-hall': 'Engineering test hall',
  'research-lab': 'Research lab',
}
const placeOf = ({ room, kind }: CourseCard['environment']) => (room ? ROOMS[room] : PLACES[kind])

const row = (route: Route, name: IconName, title: string, detail: string) =>
  el(
    'li',
    {},
    el(
      'a',
      { href: hrefTo(route) },
      icon(name),
      el('span', {}, el('b', {}, title), el('small', {}, detail)),
    ),
  )

/** One course, or the list of them. Nothing is locked (docs/design/flows.md, 7). */
export const course: ShowScreen<{ name: 'course'; course?: string }> = async ({ content }, route) => {
  const { courses, subjects } = await content.index()
  if (!route.course) return list(courses, new Map(subjects.map(({ id, title }) => [id, title])))
  const card = courses.find(({ id }) => id === route.course)
  if (!card) throw new NotFoundError(route.course)
  const names = card.examples ? await industryNames(content) : new Map<string, string>()
  return {
    title: card.title,
    content: [
      el(
        'small',
        {},
        `${placeOf(card.environment)}. ${GRADE_BANDS[card.gradeBand]}. About ${card.minutes} minutes.`,
      ),
      ...markdown(card.summary),
      el(
        'ol',
        { class: 'link-list' },
        ...card.activities.map(({ type, id, title, minutes }) =>
          row(
            { name: type, course: card.id, id },
            ICONS[type],
            title,
            `${type[0].toUpperCase()}${type.slice(1)}, ${minutes} min`,
          ),
        ),
      ),
      el('p', {}, 'Already know this? Take the assessment first.'),
      ...(card.examples
        ? [
            el('h2', {}, 'Where people use this'),
            el(
              'ul',
              { class: 'link-list' },
              ...card.examples.map(({ id, title, industry }) =>
                row(
                  { name: 'example', course: card.id, id },
                  'globe',
                  title,
                  names.get(industry) ?? 'At work',
                ),
              ),
            ),
          ]
        : []),
      card.environment.kind === 'trade' &&
        note('stop', 'Practice here teaches steps and safety. It does not replace hands-on training.'),
    ],
    tab: 'courses',
    back: { name: 'course' },
  }
}

function list(courses: readonly CourseCard[], subjects: ReadonlyMap<string, string>): Screen {
  const groups = [...new Set(courses.map(({ subject }) => subject))].map((subject) => ({
    title: subjects.get(subject) ?? subject,
    group: courses.filter((card) => card.subject === subject),
  }))
  return {
    title: 'Courses',
    content:
      courses.length === 0
        ? [el('p', {}, 'The first courses are being written. Come back soon.')]
        : groups.flatMap(({ title, group }) => [
            el('h2', {}, title),
            el(
              'ul',
              { class: 'link-list' },
              ...group.map(({ id, title, gradeBand, status }) =>
                row(
                  { name: 'course', course: id },
                  'book',
                  title,
                  `${GRADE_BANDS[gradeBand]}${status === 'draft' ? '. Draft' : ''}`,
                ),
              ),
            ),
          ]),
    tab: 'courses',
  }
}
