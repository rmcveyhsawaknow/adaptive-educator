import { markdown } from '../app/text/markdown'
import { speakable } from '../app/text/speakable'
import type { Course, Exhibit } from '../schema/content'
import { el, type Child } from '../ui'
import type { World } from './interaction/world'
import type { Listen, Voice } from './registry'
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
  /** What is read aloud after the title, in Markdown. */
  say: string
}

export interface Tour {
  /** For screen readers, such as "Museum tour". */
  label: string
  /** Shown before the tour starts. */
  title: string
  summary: string
  stops: Stop[]
  listen?: Listen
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
  { label, title: name, summary, stops, listen }: Tour,
): () => void {
  let open: Stop | undefined
  /** Without what a lesson has hidden for now. */
  const seen = () => stops.filter(({ ids }) => !world.isHidden(ids[0]))

  const title = el('h3', { tabindex: '-1' })
  const words = el('div')
  const position = el('p', { class: 'tour-position' })
  const previous = el('button', { type: 'button' }, 'Previous')
  const next = el('button', { type: 'button' })
  const steps = el('div', { class: 'tour-steps' }, previous, next, position)
  const section = el('section', { class: 'tour-words', 'aria-label': label }, steps, title, words)

  let voice: Voice | undefined
  let isGone = false
  listen?.(() => `${open?.title ?? name}. ${speakable(open?.say ?? summary)}`).then(
    (found) => {
      if (isGone) return found?.release()
      voice = found
      if (found) steps.append(found.element)
    },
    () => {}, // the label is still there to read
  )

  const render = () => {
    // The words change, so the voice must not go on with the old ones.
    voice?.stop()
    const tour = seen()
    const at = open ? tour.indexOf(open) : -1
    title.textContent = open?.title ?? name
    words.replaceChildren(
      ...(open ? open.build() : [el('p', {}, summary)]).filter((part) => part instanceof Node),
    )
    showPosition(tour, at)
  }
  const showPosition = (tour: Stop[], at: number) => {
    position.textContent = open ? `Stop ${at + 1} of ${tour.length}` : ''
    next.textContent = at < 0 ? 'Start the tour' : 'Next'
    previous.hidden = at < 0
    // They stay in reach of the keyboard at either end, so the focus is never lost.
    previous.setAttribute('aria-disabled', String(at === 0))
    next.setAttribute('aria-disabled', String(at === tour.length - 1))
    next.hidden = tour.length === 0
  }
  const go = (step: 1 | -1) => {
    const tour = seen()
    const to = tour[(open ? tour.indexOf(open) : -1) + step]
    if (!to || to === open) return
    open = to
    render()
    world.pointAt(to.ids[0])
    title.focus()
  }
  previous.addEventListener('click', () => go(-1))
  next.addEventListener('click', () => go(1))

  // Looking closely at something opens its label, and so does a lesson that points at it. The tour goes on there.
  let { pointed, tidied } = world
  let count = seen().length
  const unsubscribe = world.subscribe((outcome) => {
    const isPointed = world.pointed !== pointed
    pointed = world.pointed
    const tour = seen()
    if (world.tidied !== tidied || (open && !tour.includes(open))) {
      tidied = world.tidied
      count = tour.length
      open = undefined
      return render()
    }
    if (tour.length !== count) {
      count = tour.length
      showPosition(tour, open ? tour.indexOf(open) : -1)
    }
    const subject = isPointed
      ? world.focus
      : outcome?.done && ['inspect', 'travel'].includes(outcome.deed.action)
        ? outcome.deed.target
        : null
    const stop = tour.find(({ ids }) => subject !== null && ids.includes(subject))
    if (!stop || stop === open) return
    open = stop
    render()
  })
  render()
  root.append(section)
  return () => {
    unsubscribe()
    isGone = true
    voice?.stop()
    voice?.release()
    section.remove()
  }
}
