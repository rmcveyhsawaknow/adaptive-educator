// The numbers of an industry example in words, for the page and for the ear. Pure, so it runs in tests.
import type { Example } from '../../schema/fields.ts'

const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })

/** A number with its unit, as people write it: $5, 5%, 5 min, −3 °C. */
export function amount(value: number, unit = ''): string {
  const number = NUMBER.format(Math.abs(value))
  const sign = value < 0 ? '−' : ''
  if (unit === '$') return `${sign}$${number}`
  return `${sign}${unit === '%' ? `${number}%` : `${number} ${unit}`.trim()}`
}
/** The same for a voice, which may leave out the sign. */
const aloud = (value: number, unit?: string) => amount(value, unit).replace('−', 'minus ')

/** Where the bar of an amount starts and how long it is, in percent, when all amounts share one scale that has 0. */
export function barOf(
  value: number,
  all: readonly number[],
): { start: number; length: number; zero: number } {
  const low = Math.min(0, ...all)
  const span = Math.max(0, ...all) - low
  const at = (one: number) => (span > 0 ? ((one - low) / span) * 100 : 0)
  const start = at(Math.min(0, value))
  return { start, length: at(Math.max(0, value)) - start, zero: at(0) }
}

/** The way that does better at a setting. Undefined when they are equal, or when neither end is better. */
export function winner({ outcome, input }: Example, chosen: number): 'method' | 'familiar' | undefined {
  const { result, familiar } = input.options[chosen]
  if (!outcome.better || result === familiar) return undefined
  return result > familiar === (outcome.better === 'more') ? 'method' : 'familiar'
}

/** What the page shows for a setting, for the ear. All of it is plain text, so a $ is a dollar and not a formula. */
export function resultWords(example: Example, chosen: number): string {
  const { outcome, method, familiar, input } = example
  const option = input.options[chosen]
  const better = winner(example, chosen)
  return [
    `${outcome.name}. ${method.name}: ${aloud(option.result, outcome.unit)}.`,
    `${familiar.name}: ${aloud(option.familiar, outcome.unit)}.`,
    better ? `Better here: ${example[better].name}.` : '',
    option.says,
  ]
    .filter((sentence) => sentence !== '')
    .join(' ')
}
