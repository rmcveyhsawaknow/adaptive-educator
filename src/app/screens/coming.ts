// Screens that other issues build. Each says so plainly and leads to something that works. Replace one by
// pointing its route in ./index.ts at the real screen.
import { el } from '../../ui'
import { hrefTo, type Route } from '../router.ts'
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
/** #21 */
export const placement = coming(
  'What do you know?',
  'Soon a short check will find the best place to start.',
  {
    back: home,
  },
)
