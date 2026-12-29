import type { CourseCard } from '../../schema/content-index.ts'
import { el, icon, note, type IconName } from '../../ui'
import { NotFoundError } from '../content.ts'
import { hrefTo, type Route } from '../router.ts'
import type { Screen, ShowScreen } from '../screen.ts'
import { industriesOf } from '../example/industries.ts'
import { Narrator } from '../narrator.ts'
import { findSpeaker } from '../speech.ts'
import { routeOf } from './fields/load.ts'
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
  'grid-control': 'Grid control room',
  cleanroom: 'Pharmaceutical cleanroom',
  clinic: 'Clinic room',
  'hydro-station': 'Hydropower station',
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
  const { people = [], examples = [] } = card
  const atWork = people.length + examples.length > 0
  const industries = atWork ? await industriesOf(content) : undefined
  const narrator = new Narrator(people.length ? await findSpeaker() : undefined)
  const listen = narrator.can()
    ? narrator.button(() => ({ words: people.map(({ who, does }) => `${who}. ${does}`).join(' ') }))
    : undefined
  const person = ({ industry: id, who, does }: (typeof people)[number]) => {
    const industry = industries?.get(id)
    return el(
      'li',
      { class: 'card' },
      el('b', {}, icon(industry?.icon ?? 'people'), ' ', who),
      el('p', {}, does),
      // The youngest stay inside the course.
      industry &&
        card.gradeBand !== 'k-2' &&
        el('a', { href: hrefTo(routeOf('industries', id)) }, industry.title),
    )
  }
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
      atWork && el('h2', {}, 'Where people use this'),
      listen && el('div', {}, listen.element),
      people.length > 0 && el('ul', { class: 'people-list' }, ...people.map(person)),
      examples.length > 0 &&
        el(
          'ul',
          { class: 'link-list' },
          ...examples.map(({ id, title, industry }) =>
            row(
              { name: 'example', course: card.id, id },
              'globe',
              title,
              industries?.get(industry)?.title ?? 'At work',
            ),
          ),
        ),
      card.environment.kind === 'trade' &&
        note('stop', 'Practice here teaches steps and safety. It does not replace hands-on training.'),
    ],
    tab: 'courses',
    back: { name: 'course' },
    destroy() {
      narrator.stop()
      listen?.release()
    },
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
