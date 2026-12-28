// All fields or industries at once, as tiles or as a list. Both hold the same links in the same order.
import { button, choices, el, icon, type Child } from '../../../ui'
import { hrefTo } from '../../router.ts'
import { grouped, routeOf, skillWords, type Entry, type Kind, type ProgressOf } from './load.ts'

export type View = 'names' | 'progress'
export type Layout = 'map' | 'list'

const KINDS: Record<Kind, string> = { fields: 'Fields', industries: 'Industries' }
const VIEWS: Record<View, string> = { names: 'Names', progress: 'My progress' }

export interface MapOptions {
  entries: Record<Kind, Entry[]>
  /** Without it there are only names. */
  progress?: ProgressOf
  grownUps: boolean
  /** What is shown. The map changes it, and it lasts as long as the visit. */
  shown: { kind: Kind; view: View; layout: Layout }
  /** The learner chose map or list. */
  onLayout: (layout: Layout) => void
}

export function createMap({ entries, progress, grownUps, shown, onLayout }: MapOptions): Child[] {
  const box = el('div', { class: 'field-groups' })
  const status = el('p', { role: 'status', class: 'only-read' })

  const tile = (entry: Entry) => {
    const { place, kind } = entry
    const withProgress = !!progress && shown.view === 'progress'
    const made = withProgress ? progress(entry) : undefined
    const words = withProgress && (made ? skillWords(made) : 'Courses are being written')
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
          'aria-label': !inList && words && `${place.title}, ${words}`,
        },
        icon(place.icon),
        el('span', { class: 'field-name' }, place.title),
        inList && words && el('span', { class: 'field-words' }, words),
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
  const change = () => {
    draw()
    status.textContent = `${KINDS[shown.kind]}, ${VIEWS[progress ? shown.view : 'names']}, as ${shown.layout === 'list' ? 'a list' : 'tiles'}.`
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
  name()
  draw()
  return [
    pick('Fields or industries', KINDS, shown.kind, (kind) => (shown.kind = kind)),
    progress && pick('What to show', VIEWS, shown.view, (view) => (shown.view = view)),
    el('div', {}, layout),
    status,
    box,
    el('p', {}, 'All of them are open to you.'),
  ]
}
