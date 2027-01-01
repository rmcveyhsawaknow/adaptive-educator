import type { ContentIndex, CourseCard } from '../../schema/content-index.ts'
import { el, icon, note, type IconName } from '../../ui'
import { NotFoundError } from '../content.ts'
import { hrefTo, type Route } from '../router.ts'
import type { AppContext, Screen, ShowScreen } from '../screen.ts'
import { industriesOf } from '../example/industries.ts'
import { EXAMPLES_SHOWN, orderExamples } from '../example/order.ts'
import { Narrator } from '../narrator.ts'
import { findSpeaker } from '../speech.ts'
import { createBrowser, createMemory, loadPlaces } from './browse/view.ts'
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
export const course: ShowScreen<{ name: 'course'; course?: string }> = async (context, route) => {
  const { content } = context
  const index = await content.index()
  if (!route.course) return list(context, index)
  const { courses } = index
  const card = courses.find(({ id }) => id === route.course)
  if (!card) throw new NotFoundError(route.course)
  const { people = [], examples = [] } = card
  const atWork = people.length + examples.length > 0
  const industries = atWork ? await industriesOf(content) : undefined
  const { shown, folded } = orderExamples(
    examples,
    industries ?? new Map(),
    examples.length > EXAMPLES_SHOWN ? await chosenFields(context) : [],
  )
  const exampleList = (some: typeof examples) =>
    el(
      'ul',
      { class: 'link-list' },
      ...some.map(({ id, title, industry }) =>
        row(
          { name: 'example', course: card.id, id },
          'globe',
          title,
          industries?.get(industry)?.title ?? 'At work',
        ),
      ),
    )
  const { needed, free } = await helperTasks(context, card)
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
        ...card.activities.map(({ type, id, title, minutes, helper, optional }) =>
          row(
            { name: type, course: card.id, id },
            ICONS[type],
            title,
            `${type[0].toUpperCase()}${type.slice(1)}, ${minutes} min${helper ? (optional ? '. With a helper, or leave it out' : '. You need a helper') : ''}`,
          ),
        ),
      ),
      needed > 0 &&
        el(
          'p',
          {},
          `Someone beside you checks ${needed === 1 ? 'one task' : `${needed} tasks`} of this course. The course is not finished before that. You can do everything else first.`,
        ),
      free > 0 &&
        el(
          'p',
          {},
          `${free === 1 ? 'One task' : `${free} tasks`} with a helper may be left out if your family says no. The course can be finished without ${free === 1 ? 'it' : 'them'}.`,
        ),
      el('p', {}, 'Already know this? Take the assessment first.'),
      atWork && el('h2', {}, 'Where people use this'),
      listen && el('div', {}, listen.element),
      people.length > 0 && el('ul', { class: 'people-list' }, ...people.map(person)),
      shown.length > 0 && exampleList(shown),
      folded.length > 0 &&
        el('details', {}, el('summary', {}, `${folded.length} more examples`), exampleList(folded)),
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

/** How many lessons that end with a task for a helper are not finished yet: those needed, and those a family may leave out. */
async function helperTasks({ store, learner, saved }: AppContext, { id: course, activities }: CourseCard) {
  const tasks = activities.filter(({ helper }) => helper)
  const count = (open: typeof tasks) => {
    const free = open.filter(({ optional }) => optional).length
    return { needed: open.length - free, free }
  }
  if (!tasks.length || !learner) return count(tasks)
  try {
    // A learner who comes straight from the lesson sees it finished.
    await saved()
    const { finished = {} } = await store.records(learner.profile.id)
    return count(tasks.filter(({ id }) => !finished[`${course}.${id}`]))
  } catch (error) {
    console.warn('What is finished did not load, so every task for a helper is named.', error)
    return count(tasks)
  }
}

/** The fields the learner wants to learn toward. None when they cannot be read, because they only change the order. */
async function chosenFields({ content, store, learner }: AppContext) {
  if (!learner) return []
  try {
    const [{ fields }, records] = await Promise.all([content.fields(), store.records(learner.profile.id)])
    return fields.filter(({ id }) => records.fields?.[id]?.choice === 'followed')
  } catch (error) {
    console.warn('The chosen fields did not load, so the examples go by name.', error)
    return []
  }
}

const memory = createMemory()

async function list({ content, learner }: AppContext, index: ContentIndex): Promise<Screen> {
  return {
    title: 'Courses',
    content: index.courses.length
      ? createBrowser({
          index,
          list: await loadPlaces(content),
          noun: ['course', 'courses'],
          rowsOf: ({ id, title, gradeBand, status, activities }) => [
            {
              route: { name: 'course', course: id },
              icon: 'book',
              title,
              detail: `${GRADE_BANDS[gradeBand]}${status === 'draft' ? '. Draft' : ''}`,
              more: activities.map((activity) => activity.title).join(' '),
            },
          ],
          shown: memory(learner),
        })
      : [el('p', {}, 'The first courses are being written. Come back soon.')],
    tab: 'courses',
  }
}
