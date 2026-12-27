import { markdown } from '../../app/text/markdown'
import type { World } from '../interaction/world'
import type { RoomRequest } from '../registry'
import { el } from '../../ui'
import './label.css'
import { EMPTY_WING, wallIds, yearName, type Exhibit, type WingRoom } from './wing'

/**
 * The words of the museum: the label of the exhibit the learner is looking at, and a tour through the wing. It
 * stands beside the 3D and the flat view alike. A learner can follow the tour or walk around freely, and a lesson
 * leads the way with its scene steps. Returns a function that removes it.
 */
export function mountWords(
  root: HTMLElement,
  world: World,
  { wing = EMPTY_WING, media }: RoomRequest,
): () => void {
  const stops = wing.rooms.flatMap((room) => {
    const ids = wallIds(wing, room)
    const wall = [room.panel && ids.panel, room.timeline?.length && ids.timeline].filter(
      (id) => !!id,
    ) as string[]
    return [
      ...(wall.length ? [{ ids: wall, title: room.title, build: () => panelWords(room) }] : []),
      ...room.exhibits.map((exhibit) => ({
        ids: [exhibit.id],
        title: exhibit.name,
        build: () => exhibitWords(exhibit),
      })),
    ]
  })
  let at = -1

  const sourceList = (ids: readonly string[]) => {
    const used = wing.sources.filter(({ id }) => ids.includes(id))
    return (
      used.length > 0 &&
      el(
        'p',
        { class: 'museum-sources' },
        'Sources: ',
        ...used.flatMap(({ title, publisher, url }, i) => [
          i > 0 && '; ',
          el('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, title),
          `, ${publisher}`,
        ]),
      )
    )
  }
  const panelWords = ({ panel = '', timeline = [] }: WingRoom) => [
    ...markdown(panel),
    timeline.length > 0 &&
      el(
        'ol',
        { class: 'museum-timeline' },
        ...[...timeline]
          .sort((a, b) => a.year - b.year)
          .map(({ year, label }) => el('li', {}, el('strong', {}, yearName(year)), ` ${label}`)),
      ),
  ]
  const exhibitWords = ({ story, date, origin, image, sources }: Exhibit) => [
    (date || origin) && el('p', { class: 'museum-facts' }, [origin, date].filter(Boolean).join(', ')),
    image &&
      media &&
      el(
        'figure',
        {},
        el('img', { src: media(image.src), alt: image.alt }),
        image.caption && el('figcaption', {}, image.caption),
      ),
    ...markdown(story),
    sourceList([...sources, ...(image?.source ? [image.source] : [])]),
  ]

  const title = el('h3', { tabindex: '-1' })
  const words = el('div')
  const position = el('p', { class: 'museum-position' })
  const previous = el('button', { type: 'button' }, 'Previous')
  const next = el('button', { type: 'button' })
  const section = el(
    'section',
    { class: 'museum-words', 'aria-label': 'Museum tour' },
    el('div', { class: 'museum-tour' }, previous, next, position),
    title,
    words,
  )

  const render = () => {
    const stop = stops[at]
    title.textContent = stop?.title ?? wing.title
    words.replaceChildren(
      ...(stop ? stop.build() : [el('p', {}, wing.summary)]).filter((part) => part instanceof Node),
    )
    position.textContent = stop ? `Stop ${at + 1} of ${stops.length}` : ''
    next.textContent = at < 0 ? 'Start the tour' : 'Next'
    previous.hidden = at < 0
    // They stay in reach of the keyboard at either end, so the focus is never lost.
    previous.setAttribute('aria-disabled', String(at === 0))
    next.setAttribute('aria-disabled', String(at === stops.length - 1))
    next.hidden = stops.length === 0
  }
  const go = (to: number) => {
    if (to < 0 || to >= stops.length || to === at) return
    at = to
    render()
    world.pointAt(stops[at].ids[0])
    title.focus()
  }
  previous.addEventListener('click', () => go(at - 1))
  next.addEventListener('click', () => go(at + 1))

  // Looking closely at an exhibit opens its label, and so does a lesson that points at it. The tour goes on there.
  let { pointed } = world
  const unsubscribe = world.subscribe((outcome) => {
    const isPointed = world.pointed !== pointed
    pointed = world.pointed
    const subject = isPointed
      ? world.focus
      : outcome?.deed.action === 'inspect'
        ? outcome.deed.target
        : null
    const index = stops.findIndex(({ ids }) => subject !== null && ids.includes(subject))
    if (index === -1 || index === at) return
    at = index
    render()
  })
  render()
  root.append(section)
  return () => {
    unsubscribe()
    section.remove()
  }
}
