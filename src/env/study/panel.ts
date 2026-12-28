import { speakable } from '../../app/text/speakable'
import { button, el, type Child } from '../../ui'
import type { World } from '../interaction/world'
import type { Listen, Voice } from '../registry'
import { groupColor } from './labels'
import type { StudyRequest } from './world'
import './panel.css'

/**
 * The words about a study model, beside its picture in 3D and in the flat view: the step of its process, the part that
 * was picked, facts, what the model leaves out, and the sources with their quotes. Returns a function that removes it.
 */
export function mountPanel(
  root: HTMLElement,
  world: World,
  { id, model }: StudyRequest,
  listen?: Listen,
): () => void {
  const { name, summary, steps = [], parts, groups = [], facts = [], simplifies = [], sources } = model
  const step = () => Number(world.value(id, 'step') ?? 0)
  const sourcesOf = (ids: readonly string[] = []) => {
    const used = sources.filter((source) => ids.includes(source.id))
    return used.length > 0 && el('small', {}, ` (${used.map(({ publisher }) => publisher).join('; ')})`)
  }

  const position = el('strong')
  const body = el('p')
  const move = (by: number) => {
    const to = step() + by
    world.set(id, 'step', to < 1 ? steps.length : to > steps.length ? 1 : to)
  }
  const process =
    steps.length > 0 &&
    el(
      'div',
      { class: 'study-process' },
      el(
        'div',
        { class: 'study-moves' },
        button('Previous step', { onPress: () => move(-1) }),
        button('Next step', { onPress: () => move(1) }),
      ),
      el('p', {}, position),
      body,
    )
  const partName = el('strong')
  const partWords = el('span')
  const picked = el('p', { class: 'study-picked' }, partName, partWords)

  const more = (title: string, ...children: Child[]) =>
    el('details', {}, el('summary', {}, title), ...children)
  const dot = (group: string) => {
    const element = el('span', { class: 'study-dot', 'aria-hidden': 'true' })
    element.style.background = groupColor(model, group)!
    return element
  }
  const legend = groups.map((group) =>
    el(
      'li',
      {},
      dot(group.id),
      el('strong', {}, `${group.name}: `),
      parts
        .filter((part) => part.group === group.id)
        .map((part) => part.name)
        .join(', '),
    ),
  )
  const section = el(
    'section',
    { class: 'study-panel', 'aria-label': `About the model: ${name}` },
    el('h3', {}, name),
    el('p', {}, summary),
    process,
    picked,
    legend.length > 0 && more('What the parts do together', el('ul', { class: 'study-legend' }, ...legend)),
    facts.length > 0 &&
      more('Facts', el('ul', {}, ...facts.map((fact) => el('li', {}, fact.text, sourcesOf(fact.sources))))),
    simplifies.length > 0 &&
      more(
        'How the model differs from the real thing',
        el('ul', {}, ...simplifies.map((text) => el('li', {}, text))),
      ),
    more(
      'Sources',
      el(
        'ul',
        {},
        ...sources.map(({ title, publisher, url, quotes = [] }) =>
          el(
            'li',
            {},
            url ? el('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, title) : title,
            `, ${publisher}`,
            ...quotes.map((quote) => el('blockquote', {}, quote)),
          ),
        ),
      ),
    ),
  )

  /** What is new to read, for the voice. */
  let words = summary
  const render = () => {
    const at = step()
    const now = steps[at - 1]
    position.textContent = now ? `Step ${at} of ${steps.length}: ${now.name}` : ''
    body.replaceChildren(now?.body ?? `It works in ${steps.length} steps.`, sourcesOf(now?.sources) || '')
    const part = parts.find((part) => part.id === world.value(id, 'part'))
    picked.hidden = !part
    partName.textContent = part ? `${part.name}. ` : ''
    partWords.replaceChildren(part?.about ?? '', sourcesOf(part?.sources) || '')
    const latest = part ? `${part.name}. ${part.about}` : now ? `${now.name}. ${now.body}` : summary
    if (latest !== words) voice?.stop() // it must not go on with the old words
    words = latest
  }
  let voice: Voice | undefined
  let isGone = false
  listen?.(() => speakable(words)).then(
    (found) => {
      if (isGone) return found?.release()
      voice = found
      if (found) section.children[1].after(found.element)
    },
    () => {}, // the words are still there to read
  )
  render()
  const unsubscribe = world.subscribe(render)
  root.append(section)
  return () => {
    isGone = true
    voice?.release()
    unsubscribe()
    section.remove()
  }
}
