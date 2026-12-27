// Screens that other issues build. Each says so plainly and leads to something that works. Replace one by
// pointing its route in ./index.ts at the real screen.
import { el } from '../../ui'
import { NotFoundError } from '../content.ts'
import { hrefTo, type ActivityRoute, type Route } from '../router.ts'
import type { Screen, ShowScreen } from '../screen.ts'

const link = (label: string, route: Route, kind = 'main') =>
  el('a', { class: `button ${kind}`, href: hrefTo(route) }, label)

const coming =
  (title: string, text: string, more: Partial<Screen> = {}): ShowScreen =>
  () => ({
    title,
    content: [
      el('p', {}, text),
      el('p', {}, 'This page is still being built.'),
      link('Look at the courses', { name: 'course' }),
    ],
    ...more,
  })

const home: Route = { name: 'home' }
/** #18 */
export const onboarding = coming(
  'Set up',
  'Soon you can pick a nickname, your interests and a place to learn.',
  {
    back: home,
  },
)
/** #21 */
export const placement = coming(
  'What do you know?',
  'Soon a short check will find the best place to start.',
  {
    back: home,
  },
)
/** #19 and #25 */
export const plan = coming(
  'Today',
  'Soon your plan for the day will be here, with a reason for each step.',
  {
    tab: 'today',
  },
)
/** #19 and #23 */
export const strengths = coming(
  'Strengths',
  'Soon you can see here what you are good at, and how we know.',
  {
    tab: 'strengths',
  },
)
/** #27 */
export const pathway = coming('Paths', 'Soon you can compare trades, technical work and more study here.', {
  tab: 'paths',
})

/** Lessons (#16) and labs (#40). Shows the place already, so rooms can be tried from a link. */
export const activity: ShowScreen<ActivityRoute> = async ({ content }, { name, course: courseId, id }) => {
  const course = await content.course(courseId)
  if (name === 'assessment') throw new NotFoundError(name)
  const { title, place } = await content[name](courseId, id)
  return {
    title,
    content: [
      el('p', {}, `This ${name} cannot be played yet.`),
      link('Back to the course', { name: 'course', course: courseId }),
    ],
    back: { name: 'course', course: courseId },
    scene: { course, place },
  }
}
