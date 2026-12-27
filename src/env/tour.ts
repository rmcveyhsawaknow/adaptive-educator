import { markdown } from '../app/text/markdown'
import type { Course, Exhibit } from '../schema/content'
import { el, type Child } from '../ui'
import type { World } from './interaction/world'
import './tour.css'

/** One place on a tour, with its words. */
export interface Stop {
  /**
   * The things or stations it is about. The tour goes to the first one. Looking closely at any of them, or going
   * there, opens it.
   */
  ids: string[]
  title: string
  build: () => Child[]
}

export interface Tour {
  /** For screen readers, such as "Museum tour". */
  label: string
  /** Shown before the tour starts. */
  title: string
  summary: string
  stops: Stop[]
}

/** What a label says about a thing. */
export type Story = Pick<Exhibit, 'story' | 'date' | 'origin' | 'image' | 'sources'>

/** The words of one label: where and when, a picture, the story and its sources. */
export function storyWords(
  { story, date, origin, image, sources }: Story,
  from: Course['sources'],
  media?: (src: string) => string,
): Child[] {
  const ids = [...sources, ...(image?.source ? [image.source] : [])]
  const used = from.filter(({ id }) => ids.includes(id))
  return [
    (date || origin) && el('p', { class: 'tour-facts' }, [origin, date].filter(Boolean).join(', ')),
    image &&
      media &&
      el(
        'figure',
        {},
        el('img', { src: media(image.src), alt: image.alt }),
        image.caption && el('figcaption', {}, image.caption),
      ),
    ...markdown(story),
    used.length > 0 &&
      el(
        'p',
        { class: 'tour-sources' },
        'Sources: ',
        ...used.flatMap(({ title, publisher, url }, i) => [
          i > 0 && '; ',
          el('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, title),
          `, ${publisher}`,
        ]),
      ),
  ]
}

/**
 * The words of a place: the label of what the learner is looking at, and a tour of everything there. It stands
 * beside the 3D and the flat view alike. A learner can follow the tour or walk around freely, and a lesson leads
 * the way with its scene steps. Returns a function that removes it.
 */
export function mountTour(
  root: HTMLElement,
  world: World,
  { label, title: name, summary, stops }: Tour,
): () => void {
  let at = -1

  const title = el('h3', { tabindex: '-1' })
  const words = el('div')
  const position = el('p', { class: 'tour-position' })
  const previous = el('button', { type: 'button' }, 'Previous')
  const next = el('button', { type: 'button' })
  const section = el(
    'section',
    { class: 'tour-words', 'aria-label': label },
    el('div', { class: 'tour-steps' }, previous, next, position),
    title,
    words,
  )

  const render = () => {
    const stop = stops[at]
    title.textContent = stop?.title ?? name
    words.replaceChildren(
      ...(stop ? stop.build() : [el('p', {}, summary)]).filter((part) => part instanceof Node),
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

  // Looking closely at something opens its label, and so does a lesson that points at it. The tour goes on there.
  let { pointed } = world
  const unsubscribe = world.subscribe((outcome) => {
    const isPointed = world.pointed !== pointed
    pointed = world.pointed
    const subject = isPointed
      ? world.focus
      : outcome?.done && ['inspect', 'travel'].includes(outcome.deed.action)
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
