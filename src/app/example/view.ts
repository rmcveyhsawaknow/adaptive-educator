// An industry example: a question from work, one thing to change, and the way this course teaches beside a familiar
// one. The format is in docs/content/fields.md.
import type { Source } from '../../schema/content.ts'
import type { Example } from '../../schema/fields.ts'
import { choices, el, icon, note, type Child } from '../../ui'
import type { Narrator } from '../narrator.ts'
import { markdown } from '../text/markdown.ts'
import { speakable } from '../text/speakable.ts'
import { amount, barOf, resultWords, winner } from './words.ts'
import './example.css'

export interface ExampleViewOptions {
  example: Example
  /** Those of the course. Only the ones the example names are shown. */
  sources: readonly Source[]
  narrator: Narrator
  /** Read the example aloud when it opens, and each result after a change. */
  narrate?: boolean
  /** The first change of the input. */
  onTry?: () => void
}

export interface ExampleView {
  content: Child[]
  /** Call it once the content is on the page. */
  enter(): void
  destroy(): void
}

export function createExampleView({
  example,
  sources,
  narrator,
  narrate = false,
  onTry,
}: ExampleViewOptions): ExampleView {
  const { title, scenario, input, outcome, method, familiar, leavesOut, numbers } = example
  // The same scale for every setting, so that a longer bar always means more.
  const all = input.options.flatMap((option) => [option.result, option.familiar])
  const hasLess = all.some((number) => number < 0)
  let chosen = 0
  let tried = false

  const bar = (name: string, className: string) => {
    const value = el('b')
    const fill = el('span', { class: className })
    const zero = el('span', { class: 'example-zero' })
    zero.style.insetInlineStart = `${barOf(0, all).zero}%`
    const better = el('span', { class: 'example-better', hidden: true }, icon('check'), 'Better here')
    return {
      element: el(
        'div',
        { class: 'example-way' },
        el('p', {}, `${name}: `, value, ' ', better),
        el('div', { class: 'example-bar', 'aria-hidden': 'true' }, fill, hasLess && zero),
      ),
      set(number: number, wins: boolean) {
        value.textContent = amount(number, outcome.unit)
        const { start, length } = barOf(number, all)
        fill.style.marginInlineStart = `${start}%`
        fill.style.inlineSize = `${length}%`
        better.hidden = !wins
      },
    }
  }
  const taught = bar(method.name, 'taught')
  const known = bar(familiar.name, 'known')
  const says = el('p')

  const show = () => {
    const option = input.options[chosen]
    const better = winner(example, chosen)
    taught.set(option.result, better === 'method')
    known.set(option.familiar, better === 'familiar')
    says.textContent = option.says
  }
  show()

  const madeUp = 'The numbers are made up to show the idea.'
  const everything = () =>
    [
      title,
      speakable(scenario),
      `${input.ask} ${input.options[chosen].label}.`,
      resultWords(example, chosen),
      `${method.name}. ${method.about} ${familiar.name}. ${familiar.about}`,
      `What this leaves out. ${leavesOut.join(' ')}`,
      numbers === 'made-up' ? madeUp : '',
    ].join(' ')
  const listen = narrator.can({ words: title })
    ? narrator.button(() => ({ words: everything() }))
    : undefined
  const cited = sources.filter(({ id }) => example.sources?.includes(id))

  return {
    content: [
      listen && el('div', {}, listen.element),
      ...markdown(scenario),
      choices(
        input.ask,
        input.options.map(({ label }, i) => ({ value: `${i}`, label })),
        {
          chosen: ['0'],
          columns: Math.min(input.options.length, 3),
          onChange([value]) {
            chosen = Number(value)
            show()
            if (!tried) onTry?.()
            tried = true
            if (narrate) narrator.play({ words: resultWords(example, chosen) })
            else narrator.stop()
          },
        },
      ),
      el(
        'section',
        // A screen reader reads all of it after a change, because one number means little without the other.
        { class: 'example-result', role: 'status', 'aria-atomic': 'true' },
        el('h2', {}, outcome.name),
        taught.element,
        known.element,
        says,
      ),
      el('h2', {}, 'The two ways'),
      el(
        'dl',
        { class: 'example-ways' },
        ...[method, familiar].flatMap(({ name, about }) => [el('dt', {}, name), el('dd', {}, about)]),
      ),
      el('h2', {}, 'What this leaves out'),
      el('ul', {}, ...leavesOut.map((text) => el('li', {}, text))),
      numbers === 'made-up' && note('info', madeUp),
      cited.length > 0 &&
        el(
          'details',
          {},
          el('summary', {}, 'Sources'),
          el(
            'ul',
            {},
            ...cited.map(({ title, publisher, url }) =>
              el(
                'li',
                {},
                el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, title),
                `, ${publisher}`,
              ),
            ),
          ),
        ),
    ],
    enter() {
      if (narrate) narrator.playByItself({ words: everything() })
    },
    destroy() {
      narrator.stop()
      listen?.release()
    },
  }
}
