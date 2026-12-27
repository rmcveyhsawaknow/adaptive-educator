// Draws one item and reads the learner's answer. Used by assessments, placement and quick checks.
// Everything is a native control or a button, so touch, mouse, keyboard and screen readers all work.
import type { ContentImage, Item } from '../../schema/content.ts'
import { h } from '../dom.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import './assessment.css'
import { parseNumber, type Response } from './score.ts'
import { shuffle, shuffleEntries, shuffleOptions } from './shuffle.ts'

export interface ItemViewOptions {
  item: Item
  seed: number
  /** Turns a media path from the content file into a URL. */
  media: (src: string) => string
  response?: Response
  /** Called after every change. */
  onChange?: (response: Response | undefined) => void
  /** Shows the answer given beside the right one, with nothing left to change. */
  review?: boolean
  /** Runs a practical task in the scene or in 2D. The lab framework provides it (#40). */
  renderTask?: (item: Extract<Item, { type: 'task' }>, onChange: (passed: string[]) => void) => Node
}

export interface ItemView {
  element: HTMLElement
  /** Undefined while the learner has given no answer. */
  response(): Response | undefined
}

type Of<T extends Item['type']> = Extract<Item, { type: T }>

interface Context<T extends Item['type']> extends Omit<ItemViewOptions, 'item' | 'response'> {
  item: Of<T>
  given: Extract<Response, { type: T }> | undefined
  change: (response: Response | undefined) => void
}

let counter = 0

export function imageElement(image: ContentImage, media: (src: string) => string): HTMLElement {
  return h(
    'figure',
    { class: 'content-image' },
    h('img', { src: media(image.src), alt: image.alt }),
    image.caption && h('figcaption', {}, image.caption),
  )
}

export function createItemView(options: ItemViewOptions): ItemView {
  const { item } = options
  let current = options.response
  const context = {
    ...options,
    given: options.response,
    change(response: Response | undefined) {
      current = response
      options.onChange?.(response)
    },
  }
  // An order is an answer as soon as it is shown: the learner may agree with it.
  if (item.type === 'order' && !current && !options.review)
    current = {
      type: 'order',
      order: shuffleEntries(item.entries, options.seed, item.id).map(({ id }) => id),
    }
  context.given = current
  const prompt = h('div', { class: 'item-prompt', id: `prompt-${++counter}` }, markdown(item.prompt))
  const labelledBy = prompt.id
  const image = item.type !== 'hotspot' && item.image && imageElement(item.image, options.media)
  return {
    element: h(
      'div',
      { class: `item item-${item.type}` },
      prompt,
      image,
      draw(context as never, labelledBy),
    ),
    response: () => current,
  }
}

function draw(context: Context<Item['type']>, labelledBy: string): Node {
  switch (context.item.type) {
    case 'choice':
      return drawOptions(context as Context<'choice'>, labelledBy)
    case 'multi':
      return drawOptions(context as Context<'multi'>, labelledBy)
    case 'numeric':
      return drawNumeric(context as Context<'numeric'>, labelledBy)
    case 'order':
      return drawOrder(context as Context<'order'>, labelledBy)
    case 'match':
      return drawMatch(context as Context<'match'>, labelledBy)
    case 'hotspot':
      return drawHotspot(context as Context<'hotspot'>, labelledBy)
    case 'task':
      return drawTask(context as Context<'task'>)
  }
}

/** Words as well as looks, so the review does not depend on color. */
const marks = (picked: boolean, right: boolean) =>
  (picked || right) &&
  h(
    'span',
    { class: 'item-mark' },
    picked && right ? 'Your answer, and right' : right ? 'Right answer' : 'Your answer',
  )

function drawOptions(context: Context<'choice'> | Context<'multi'>, labelledBy: string): Node {
  const { item, seed, media, review, given, change } = context
  const many = item.type === 'multi'
  const answers = many ? item.answers : [item.answer]
  const picked = new Set(given ? [given.picked].flat() : [])
  const name = `item-${++counter}`
  return h(
    'div',
    { class: 'item-options', role: many ? 'group' : 'radiogroup', 'aria-labelledby': labelledBy },
    shuffleOptions(item.options, seed, item.id).map((option) => {
      const input = h('input', {
        type: many ? 'checkbox' : 'radio',
        name,
        value: option.id,
        checked: picked.has(option.id),
        disabled: review,
        onchange() {
          if (!many) return change({ type: 'choice', picked: option.id })
          if (input.checked) picked.add(option.id)
          else picked.delete(option.id)
          change(picked.size > 0 ? { type: 'multi', picked: [...picked] } : undefined)
        },
      })
      return h(
        'label',
        { class: 'item-option' },
        input,
        h(
          'span',
          { class: 'item-option-body' },
          option.image && imageElement(option.image, media),
          h('span', {}, inlineMarkdown(option.text)),
          review && marks(picked.has(option.id), answers.includes(option.id)),
          review &&
            picked.has(option.id) &&
            option.feedback &&
            h('span', { class: 'item-feedback' }, inlineMarkdown(option.feedback)),
        ),
      )
    }),
  )
}

function drawNumeric({ item, given, change, review }: Context<'numeric'>, labelledBy: string): Node {
  const help = h('p', { class: 'item-help', id: `help-${++counter}`, role: 'status' })
  const input = h('input', {
    type: 'text',
    // The number keypad on phones has no slash, so fractions use the full keyboard.
    inputmode: typeof item.answer === 'string' ? 'text' : 'decimal',
    autocomplete: 'off',
    value: given?.text,
    disabled: review,
    'aria-labelledby': labelledBy,
    'aria-describedby': help.id,
    oninput() {
      const known = parseNumber(input.value) !== undefined
      help.textContent = input.value.trim() && !known ? 'Write a number, such as 12, 0.5 or 3/4.' : ''
      change(known ? { type: 'numeric', text: input.value } : undefined)
    },
  })
  return h(
    'div',
    { class: 'item-numeric' },
    h('span', {}, input, item.unit && h('span', { class: 'item-unit' }, item.unit)),
    help,
    review &&
      h('p', { class: 'item-mark' }, `Right answer: ${item.answer}${item.unit ? ` ${item.unit}` : ''}`),
  )
}

function drawOrder({ item, given, change, review }: Context<'order'>, labelledBy: string): Node {
  const byId = new Map(item.entries.map((entry) => [entry.id, entry]))
  const order = [...(given?.order ?? [])]
  const status = h('p', { class: 'visually-hidden', role: 'status' })
  const list = h('ol', { class: 'item-order', 'aria-labelledby': labelledBy })
  if (review) {
    const row = (ids: readonly string[]) =>
      ids.map((id) => h('li', {}, h('span', {}, inlineMarkdown(byId.get(id)!.text))))
    list.append(...row(item.entries.map(({ id }) => id)))
    if (order.length === 0) return h('div', {}, h('p', { class: 'item-mark' }, 'Right order'), list)
    const yours = h('ol', { class: 'item-order' }, row(order))
    return h(
      'div',
      {},
      h('p', { class: 'item-mark' }, 'Your order'),
      yours,
      h('p', { class: 'item-mark' }, 'Right order'),
      list,
    )
  }
  const rows = new Map(
    order.map((id) => {
      const text = h('span', { id: `entry-${++counter}` }, inlineMarkdown(byId.get(id)!.text))
      const move = (by: -1 | 1, label: string) => {
        const button = h(
          'button',
          {
            type: 'button',
            'aria-label': label,
            'aria-describedby': text.id,
            onclick() {
              const from = order.indexOf(id)
              const to = from + by
              if (!order[to]) return
              ;[order[from], order[to]] = [order[to], order[from]]
              arrange()
              button.focus()
              status.textContent = `Moved to place ${to + 1} of ${order.length}`
              change({ type: 'order', order: [...order] })
            },
          },
          by < 0 ? 'Up' : 'Down',
        )
        return button
      }
      return [
        id,
        h('li', {}, text, h('span', { class: 'item-moves' }, move(-1, 'Move up'), move(1, 'Move down'))),
      ]
    }),
  )
  const arrange = () => {
    list.append(...order.map((id) => rows.get(id)!))
    order.forEach((id, i) => {
      const [up, down] = rows.get(id)!.querySelectorAll('button')
      // Not disabled, because a disabled button would lose the keyboard focus.
      up.setAttribute('aria-disabled', `${i === 0}`)
      down.setAttribute('aria-disabled', `${i === order.length - 1}`)
    })
  }
  arrange()
  return h('div', {}, list, status)
}

function drawMatch({ item, seed, given, change, review }: Context<'match'>, labelledBy: string): Node {
  const pairs: Record<string, string> = { ...given?.pairs }
  const right = new Map(item.pairs.map((pair) => [pair.id, pair]))
  if (review)
    return h(
      'ul',
      { class: 'item-match-review' },
      item.pairs.map((pair) => {
        const chosen = right.get(pairs[pair.id])
        return h(
          'li',
          {},
          h('span', {}, inlineMarkdown(pair.left), ': ', inlineMarkdown(pair.right)),
          chosen === pair
            ? h('span', { class: 'item-mark' }, 'Your answer, and right')
            : h(
                'span',
                { class: 'item-mark' },
                chosen ? ['Your answer: ', ...inlineMarkdown(chosen.right)] : 'Not matched',
              ),
        )
      }),
    )
  // One question for each left side, with every right side to pick from.
  const choices = shuffle(item.pairs, seed, item.id)
  const inputs: HTMLInputElement[] = []
  return h(
    'div',
    { class: 'item-match', role: 'group', 'aria-labelledby': labelledBy },
    item.pairs.map((pair) => {
      const name = `match-${++counter}`
      return h(
        'fieldset',
        {},
        h('legend', {}, inlineMarkdown(pair.left)),
        choices.map((choice) => {
          const input = h('input', {
            type: 'radio',
            name,
            value: choice.id,
            checked: pairs[pair.id] === choice.id,
            onchange() {
              // Each right side fits one left side, so taking it here frees it there.
              for (const [left, taken] of Object.entries(pairs)) if (taken === choice.id) delete pairs[left]
              pairs[pair.id] = choice.id
              for (const other of inputs)
                if (other !== input && other.value === choice.id) other.checked = false
              change({ type: 'match', pairs: { ...pairs } })
            },
          })
          inputs.push(input)
          return h('label', { class: 'item-option' }, input, h('span', {}, inlineMarkdown(choice.right)))
        }),
      )
    }),
  )
}

function drawHotspot({ item, media, given, change, review }: Context<'hotspot'>, labelledBy: string): Node {
  const picked = new Set(given?.picked)
  const single = item.answers.length === 1
  const buttons = new Map<string, HTMLButtonElement[]>()
  const pick = (id: string) => {
    const was = picked.has(id)
    if (single) picked.clear()
    if (was) picked.delete(id)
    else picked.add(id)
    refresh()
    change(picked.size > 0 ? { type: 'hotspot', picked: [...picked] } : undefined)
  }
  const refresh = () => {
    for (const [id, both] of buttons)
      for (const button of both) button.setAttribute('aria-pressed', `${picked.has(id)}`)
  }
  const button = (
    region: (typeof item.regions)[number],
    attributes: Record<string, string>,
    text?: string,
  ) => {
    const element = h(
      'button',
      { type: 'button', ...attributes, disabled: review, onclick: () => pick(region.id) },
      text,
    )
    buttons.set(region.id, [...(buttons.get(region.id) ?? []), element])
    return element
  }
  const percent = (share: number) => `${share * 100}%`
  const element = h(
    'div',
    { class: 'item-hotspot', role: 'group', 'aria-labelledby': labelledBy },
    h(
      'div',
      { class: 'item-hotspot-image' },
      h('img', { src: media(item.image.src), alt: item.image.alt }),
      item.regions.map((region) => {
        const { x, y, width, height } = region
        const place = { left: percent(x), top: percent(y), width: percent(width), height: percent(height) }
        const area = button(region, { class: 'item-region', 'aria-label': region.label })
        Object.assign(area.style, place)
        return area
      }),
    ),
    review
      ? h(
          'ul',
          {},
          item.regions
            .filter(({ id }) => picked.has(id) || item.answers.includes(id))
            .map(({ id, label }) =>
              h('li', {}, `${label} `, marks(picked.has(id), item.answers.includes(id))),
            ),
        )
      : h(
          'details',
          {},
          h('summary', {}, 'Pick from a list instead'),
          item.regions.map((region) => button(region, { class: 'item-list-button' }, region.label)),
        ),
  )
  refresh()
  return element
}

function drawTask({ item, change, review, renderTask }: Context<'task'>): Node {
  if (review || !renderTask) return h('p', {}, inlineMarkdown(item.goal))
  return renderTask(item, (passed) => change({ type: 'task', passed }))
}
