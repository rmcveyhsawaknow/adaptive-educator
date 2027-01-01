// Draws one item and reads the learner's answer. Used by assessments, placement and quick checks.
// Everything is a native control or a button, so touch, mouse, keyboard and screen readers all work.
import type { Item } from '../../schema/content.ts'
import { button, el, uniqueId, type Child } from '../../ui'
import { imageElement, largerButton, pictureElement } from '../picture.ts'
import { reasonFor } from './task-reasons.ts'
import { inlineMarkdown, markdown } from '../text/markdown.ts'
import './assessment.css'
import { feedbackFor, parseNumber, type Response } from './score.ts'
import { shuffle, shuffleEntries, shuffleOptions } from './shuffle.ts'

type Of<T extends Item['type']> = Extract<Item, { type: T }>
type Given<T extends Item['type']> = Extract<Response, { type: T }>

export type TaskAnswer = Given<'task'>

export interface TaskView {
  element: Node
  /** Frees the scene. Called when the learner moves on. */
  destroy(): void
}

/**
 * Runs a practical task in the scene or in 2D (`task-view.ts`). `before` is the answer of an earlier visit.
 */
export type RenderTask = (
  item: Of<'task'>,
  before: TaskAnswer | undefined,
  onChange: (answer: TaskAnswer) => void,
) => TaskView

export interface ItemViewOptions {
  item: Item
  seed: number
  /** Turns a media path from the content file into a URL. */
  media: (src: string) => string
  response?: Response
  /** Called when the learner changes the answer, and with undefined when they clear it. */
  onChange?: (response: Response | undefined) => void
  /** Shows the answer given beside the right one, with nothing left to change. */
  review?: boolean
  renderTask?: RenderTask
}

export interface ItemView {
  element: HTMLElement
  destroy(): void
}

interface Context<T extends Item['type']> extends Omit<ItemViewOptions, 'item' | 'response'> {
  item: Of<T>
  given: Given<T> | undefined
  change: (response: Response | undefined) => void
  /** Id of the prompt, which names the controls. */
  promptId: string
}

export function createItemView(options: ItemViewOptions): ItemView {
  const { item, media, response } = options
  const promptId = uniqueId('prompt')
  const context = { ...options, given: response, change: options.onChange ?? (() => {}), promptId }
  const body = draw(context as never)
  return {
    element: el(
      'div',
      { class: 'item' },
      el('div', { class: 'item-prompt', id: promptId }, ...promptBlocks(item.prompt)),
      item.type !== 'hotspot' && item.image && pictureElement(item.image, media),
      'destroy' in body ? body.element : body,
    ),
    destroy: 'destroy' in body ? body.destroy : () => {},
  }
}

/**
 * The prompt, with the question marked so that it stands out from a text above it. The question is the last
 * block. Where that is not a sentence, such as the last line of a worked solution, the question came first.
 */
function promptBlocks(prompt: string): HTMLElement[] {
  const blocks = markdown(prompt)
  const sentence = /[.?!:…][”’")]*$/.test(blocks.at(-1)?.textContent?.trim() ?? '')
  blocks.at(sentence ? -1 : 0)?.classList.add('item-question')
  return blocks
}

function draw(context: Context<Item['type']>): Node | TaskView {
  switch (context.item.type) {
    case 'choice':
      return drawOptions(context as Context<'choice'>)
    case 'multi':
      return drawOptions(context as Context<'multi'>)
    case 'numeric':
      return drawNumeric(context as Context<'numeric'>)
    case 'order':
      return drawOrder(context as Context<'order'>)
    case 'match':
      return drawMatch(context as Context<'match'>)
    case 'hotspot':
      return drawHotspot(context as Context<'hotspot'>)
    case 'task':
      return drawTask(context as Context<'task'>)
  }
}

const mark = (...text: Child[]) => el('span', { class: 'item-mark' }, ...text)

/** Words as well as looks, so the review does not depend on color. */
const marks = (picked: boolean, right: boolean) =>
  (picked || right) &&
  mark(picked && right ? 'Your answer, and right' : right ? 'Right answer' : 'Your answer')

function drawOptions(context: Context<'choice'> | Context<'multi'>): Node {
  const { item, seed, media, review, given, change, promptId } = context
  const many = item.type === 'multi'
  const answers = many ? item.answers : [item.answer]
  const picked = new Set(given ? [given.picked].flat() : [])
  const name = uniqueId('item')
  const tiles = shuffleOptions(item.options, seed, item.id).map((option) => {
    const input = el('input', {
      type: many ? 'checkbox' : 'radio',
      name,
      value: option.id,
      checked: picked.has(option.id),
      disabled: review,
    })
    input.addEventListener('change', () => {
      if (!many) return change({ type: 'choice', picked: option.id })
      if (input.checked) picked.add(option.id)
      else picked.delete(option.id)
      change(picked.size > 0 ? { type: 'multi', picked: [...picked] } : undefined)
    })
    return el(
      'label',
      { class: 'tile' },
      input,
      option.image && imageElement(option.image, media),
      el('span', {}, ...inlineMarkdown(option.text)),
      review && marks(picked.has(option.id), answers.includes(option.id)),
      review &&
        picked.has(option.id) &&
        option.feedback &&
        el('span', {}, ...inlineMarkdown(option.feedback)),
    )
  })
  const columns = item.options.some((option) => option.image) ? 2 : 1
  return el(
    'div',
    {
      class: 'choices',
      style: `--columns: ${columns}`,
      role: many ? 'group' : 'radiogroup',
      'aria-labelledby': promptId,
    },
    ...tiles,
  )
}

const NOT_A_NUMBER = 'Write a number, such as 12, 0.5 or 3/4.'

function drawNumeric({ item, given, change, review, promptId }: Context<'numeric'>): Node {
  const unit = item.unit && el('span', { id: uniqueId('unit') }, item.unit)
  const help = el('p', { class: 'hint', id: uniqueId('help'), role: 'status' })
  const input = el('input', {
    // The number keypads of some phones have no minus sign and no slash, so this uses the full keyboard.
    type: 'text',
    autocomplete: 'off',
    value: given?.text,
    disabled: review,
    'aria-labelledby': promptId,
    'aria-describedby': unit ? `${unit.id} ${help.id}` : help.id,
  })
  const check = () => {
    const text = input.value.trim()
    help.textContent = text && parseNumber(text) === undefined ? NOT_A_NUMBER : ''
  }
  input.addEventListener('input', () => {
    check()
    // Text that is not a number is kept, so the learner finds it when they come back. It counts as blank.
    change(input.value.trim() ? { type: 'numeric', text: input.value } : undefined)
  })
  if (!review) check()
  const mistake = review && feedbackFor(item, given)
  return el(
    'div',
    { class: 'field' },
    el('div', { class: 'item-number' }, input, unit),
    help,
    mistake && el('p', {}, ...inlineMarkdown(mistake)),
    review && el('p', {}, mark(`Right answer: ${item.answer}${item.unit ? ` ${item.unit}` : ''}`)),
  )
}

function drawOrder({ item, seed, given, change, review, promptId }: Context<'order'>): Node {
  const byId = new Map(item.entries.map((entry) => [entry.id, entry]))
  const text = (id: string) => el('span', { id: uniqueId('entry') }, ...inlineMarkdown(byId.get(id)!.text))
  if (review) {
    const list = (ids: readonly string[]) =>
      el('ol', { class: 'item-order' }, ...ids.map((id) => el('li', {}, text(id))))
    return el(
      'div',
      {},
      given && mark('Your order'),
      given && list(given.order),
      mark('Right order'),
      list(item.entries.map(({ id }) => id)),
    )
  }
  const order = given ? [...given.order] : shuffleEntries(item.entries, seed, item.id).map(({ id }) => id)
  const status = el('p', { class: 'hint', role: 'status' })
  const settle = (message: string) => {
    status.textContent = message
    change({ type: 'order', order: [...order] })
  }
  const rows = new Map(
    order.map((id) => {
      const name = text(id)
      const move = (by: -1 | 1) => {
        const control = button(by < 0 ? 'Up' : 'Down', {
          onPress() {
            const from = order.indexOf(id)
            const to = from + by
            if (!order[to]) return
            ;[order[from], order[to]] = [order[to], order[from]]
            arrange()
            control.focus()
            settle(`Moved to place ${to + 1} of ${order.length}.`)
          },
        })
        control.setAttribute('aria-describedby', name.id)
        return control
      }
      return [id, el('li', {}, name, el('span', { class: 'item-moves' }, move(-1), move(1)))]
    }),
  )
  const list = el('ol', { class: 'item-order', 'aria-labelledby': promptId })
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
  // Until the learner moves something or agrees, the list on screen is not their answer.
  const agree = button('This order is right', {
    kind: 'quiet',
    onPress: () => settle('This is your answer.'),
  })
  return el('div', {}, list, agree, status)
}

function drawMatch({ item, seed, given, change, review, promptId }: Context<'match'>): Node {
  const pairs: Record<string, string> = { ...given?.pairs }
  const byId = new Map(item.pairs.map((pair) => [pair.id, pair]))
  if (review)
    return el(
      'ul',
      {},
      ...item.pairs.map((pair) => {
        const chosen = byId.get(pairs[pair.id])
        return el(
          'li',
          {},
          el('span', {}, ...inlineMarkdown(pair.left), ': ', ...inlineMarkdown(pair.right), '. '),
          chosen === pair
            ? mark('Your answer, and right')
            : chosen
              ? mark('Your answer: ', ...inlineMarkdown(chosen.right))
              : mark('Not matched'),
        )
      }),
    )
  // One question for each left side. Two of them may share an answer for a while, because taking it from
  // the other would silently undo an answer.
  const choices = shuffle(item.pairs, seed, item.id)
  return el(
    'div',
    { class: 'item-match', role: 'group', 'aria-labelledby': promptId },
    ...item.pairs.map((pair) => {
      const name = uniqueId('match')
      const tiles = choices.map((choice) => {
        const input = el('input', {
          type: 'radio',
          name,
          value: choice.id,
          checked: pairs[pair.id] === choice.id,
        })
        input.addEventListener('change', () => {
          pairs[pair.id] = choice.id
          change({ type: 'match', pairs: { ...pairs } })
        })
        return el('label', { class: 'tile' }, input, el('span', {}, ...inlineMarkdown(choice.right)))
      })
      return el(
        'fieldset',
        { class: 'choices', style: `--columns: ${Math.min(3, choices.length)}` },
        el('legend', {}, ...inlineMarkdown(pair.left)),
        ...tiles,
      )
    }),
  )
}

function drawHotspot({ item, media, given, change, review, promptId }: Context<'hotspot'>): Node {
  const picked = new Set(given?.picked)
  const single = item.answers.length === 1
  const controls: { id: string; element: HTMLButtonElement }[] = []
  const refresh = () => {
    for (const { id, element } of controls) element.setAttribute('aria-pressed', `${picked.has(id)}`)
  }
  const control = (id: string, element: HTMLButtonElement) => {
    element.disabled = !!review
    element.addEventListener('click', () => {
      const was = picked.has(id)
      if (single) picked.clear()
      if (was) picked.delete(id)
      else picked.add(id)
      refresh()
      change(picked.size > 0 ? { type: 'hotspot', picked: [...picked] } : undefined)
    })
    controls.push({ id, element })
    return element
  }
  const percent = (share: number) => `${share * 100}%`
  const picture = el('img', { src: media(item.image.src), alt: item.image.alt })
  const element = el(
    'div',
    { role: 'group', 'aria-labelledby': promptId },
    el(
      'div',
      { class: 'item-hotspot' },
      picture,
      ...item.regions.map(({ id, label, x, y, width, height }) => {
        const area = el('button', { type: 'button', class: 'item-region', 'aria-label': label })
        Object.assign(area.style, {
          left: percent(x),
          top: percent(y),
          width: percent(width),
          height: percent(height),
        })
        return control(id, area)
      }),
    ),
    largerButton(item.image, media, picture),
    review
      ? el(
          'ul',
          {},
          ...item.regions
            .filter(({ id }) => picked.has(id) || item.answers.includes(id))
            .map(({ id, label }) =>
              el('li', {}, `${label}. `, marks(picked.has(id), item.answers.includes(id))),
            ),
        )
      : el(
          'details',
          { class: 'item-list' },
          el('summary', {}, 'Pick from a list instead'),
          ...item.regions.map(({ id, label }) => control(id, button(label))),
        ),
  )
  refresh()
  return element
}

function drawTask({ item, given, change, review, renderTask }: Context<'task'>): Node | TaskView {
  if (review)
    return el(
      'div',
      {},
      el('p', {}, ...inlineMarkdown(item.goal)),
      el(
        'ul',
        {},
        ...item.stages
          .flatMap(({ steps }) => steps)
          .map(({ id, instruction }) => {
            const right = given?.passed.includes(id)
            const why = reasonFor(item, id, given)
            return el(
              'li',
              {},
              ...inlineMarkdown(instruction),
              ' ',
              mark(right ? 'Right' : 'Not yet'),
              why && el('span', {}, ' ', ...inlineMarkdown(why)),
            )
          }),
      ),
    )
  if (!renderTask) return el('p', {}, ...inlineMarkdown(item.goal))
  return renderTask(item, given, change)
}
