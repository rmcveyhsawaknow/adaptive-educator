// All fields or industries at once, as tiles or as a list. Both hold the same links in the same order.
import { button, choices, el, icon, type Child } from '../../../ui'
import { hrefTo } from '../../router.ts'
import type { Need } from '../../../engine/need.ts'
import { CHOOSE, markElement } from './need.ts'
import { captionOf, markOf, PLACES, WHENS, type Place, type When } from './need-words.ts'
import { fitLine, fitName } from './fit.ts'
import {
  fitOf,
  grouped,
  routeOf,
  skillWords,
  type Entry,
  type FitsOf,
  type Kind,
  type ProgressOf,
} from './load.ts'

export type View = 'names' | 'progress' | 'need'
export type Layout = 'map' | 'list'

const KINDS: Record<Kind, string> = { fields: 'Fields', industries: 'Industries' }
const VIEWS: Record<View, string> = { names: 'Names', progress: 'My progress', need: 'Need' }

export interface Shown {
  kind: Kind
  view: View
  layout: Layout
  place: Place
  when: When
}

export interface MapOptions {
  entries: Record<Kind, Entry[]>
  /** Without it there are only names. */
  progress?: ProgressOf
  /** Left out for young learners, who see no numbers about jobs. */
  needOf?: (entry: Entry, place: Place) => Need | undefined
  /** Left out for young learners and before anyone is set up. */
  fits?: FitsOf
  grownUps: boolean
  /** What is shown. The map changes it, and it lasts as long as the visit. */
  shown: Shown
  /** The learner chose map or list. */
  onLayout: (layout: Layout) => void
}

export function createMap({
  entries,
  progress,
  needOf,
  fits,
  grownUps,
  shown,
  onLayout,
}: MapOptions): Child[] {
  const box = el('div', { class: 'field-groups' })
  const status = el('p', { role: 'status', class: 'only-read' })

  /** A view that is not on offer here falls back to one that is, and stays chosen for later. */
  const view = (): View =>
    (shown.view === 'progress' && !progress) || (shown.view === 'need' && !needOf) ? 'names' : shown.view
  const tile = (entry: Entry) => {
    const { place, kind } = entry
    const now = view()
    const made = now === 'progress' ? progress?.(entry) : undefined
    const mark = now === 'need' && markOf(needOf?.(entry, shown.place), shown.when)
    const words = mark
      ? mark.word
      : now === 'progress' && (made ? skillWords(made) : 'Courses are being written')
    const fit = now !== 'names' && fitOf(fits, entry) && fitName(grownUps)
    const inList = shown.layout === 'list'
    return el(
      'li',
      {},
      el(
        'a',
        {
          class: 'card',
          href: hrefTo(routeOf(kind, place.id, grownUps)),
          // A tile shows the count as a bar, and here it is in words.
          'aria-label': !inList && words && [place.title, fit, words].filter(Boolean).join(', '),
        },
        icon(place.icon),
        el('span', { class: 'field-name' }, place.title),
        // The space keeps the words apart for whoever compares them with the label.
        fit && ' ',
        fit && el('span', { class: 'field-words fit' }, icon('star'), fit),
        inList && !mark && words && el('span', { class: 'field-words' }, words),
        mark && el('span', { class: 'field-words' }, markElement(mark)),
        inList && !words && el('span', { class: 'field-words' }, place.summary),
        !inList &&
          made &&
          el(
            'span',
            { class: 'track', 'aria-hidden': 'true' },
            el('span', { class: 'fill', style: `inline-size: ${(made.have / made.of) * 100}%` }),
          ),
      ),
    )
  }
  const draw = () => {
    box.classList.toggle('as-list', shown.layout === 'list')
    box.replaceChildren(
      ...grouped(entries[shown.kind]).flatMap(({ title, entries }) => [
        el('h2', {}, title),
        el('ul', {}, ...entries.map(tile)),
      ]),
    )
  }
  const caption = el('p')
  const line = el('div')
  const setLines = () => {
    need.hidden = caption.hidden = choose.hidden = view() !== 'need'
    caption.textContent = captionOf(shown.kind, shown.place, shown.when)
    line.replaceChildren(
      ...[fits && view() !== 'names' && fitLine(entries[shown.kind], fits, grownUps)].filter(
        (child) => child instanceof Node,
      ),
    )
  }
  const change = () => {
    draw()
    setLines()
    status.textContent = `${KINDS[shown.kind]}, ${VIEWS[view()]}, as ${shown.layout === 'list' ? 'a list' : 'tiles'}.${view() === 'need' ? ` ${captionOf(shown.kind, shown.place, shown.when)}` : ''}`
  }
  const pick = <T extends string>(
    question: string,
    names: Record<T, string>,
    now: T,
    onChange: (value: T) => void,
  ) => {
    const values = Object.keys(names) as T[]
    return choices(
      question,
      values.map((value) => ({ value, label: names[value] })),
      {
        chosen: [now],
        columns: values.length,
        hideLegend: true,
        onChange([value]) {
          onChange(value)
          change()
        },
      },
    )
  }
  const layout = button('', {
    kind: 'quiet',
    onPress() {
      shown.layout = shown.layout === 'map' ? 'list' : 'map'
      name()
      change()
      onLayout(shown.layout)
    },
  })
  const name = () => {
    const inList = shown.layout === 'list'
    layout.replaceChildren(inList ? 'Show as tiles' : 'Show as a list')
  }
  const choose = el('p', {}, CHOOSE)
  const need = el(
    'div',
    { class: 'need-switches' },
    pick('Where', PLACES, shown.place, (place) => (shown.place = place)),
    pick('When', WHENS, shown.when, (when) => (shown.when = when)),
  )
  const views = (Object.keys(VIEWS) as View[]).filter(
    (name) => name === 'names' || (name === 'progress' ? progress : needOf),
  )
  name()
  draw()
  setLines()
  return [
    pick('Fields or industries', KINDS, shown.kind, (kind) => (shown.kind = kind)),
    views.length > 1 &&
      pick(
        'What to show',
        Object.fromEntries(views.map((name) => [name, VIEWS[name]])) as Record<View, string>,
        view(),
        (view) => (shown.view = view),
      ),
    need,
    caption,
    line,
    el('div', {}, layout),
    status,
    box,
    choose,
    el('p', {}, 'All of them are open to you.'),
  ]
}
