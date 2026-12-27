// Screens that other issues build. Each says so plainly and leads to something that works. Replace one by
// pointing its route in ./index.ts at the real screen.
import { el } from '../../ui'
import { settingOf } from '../place.ts'
import { hrefTo, type ActivityRoute, type Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

const link = (label: string, route: Route, kind = 'main') =>
  el('a', { class: `button ${kind}`, href: hrefTo(route) }, label)

/** #40. Shows the place already, so rooms can be tried from a link. */
export const lab: ShowScreen<ActivityRoute> = async ({ content }, { course: courseId, id }) => {
  const course = await content.course(courseId)
  const { title, place } = await content.lab(courseId, id)
  return {
    title,
    content: [
      el('p', {}, 'This lab cannot be played yet.'),
      link('Back to the course', { name: 'course', course: courseId }),
    ],
    back: { name: 'course', course: courseId },
    scene: settingOf(content, course, place),
  }
}
