// The numbers of an industry example in words, for the page and for the ear. Pure, so it runs in tests.
import type { Example } from '../../schema/fields.ts'

const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })

/** A number with its unit, as people write it: $5, 5%, 5 min. */
export function amount(value: number, unit = ''): string {
  const number = NUMBER.format(value)
  if (unit === '$') return `$${number}`
  return unit === '%' ? `${number}%` : `${number} ${unit}`.trim()
}

/** The way that does better at a setting. Undefined when they are equal, or when neither end is better. */
export function winner({ outcome, input }: Example, chosen: number): 'method' | 'familiar' | undefined {
  const { result, familiar } = input.options[chosen]
  if (!outcome.better || result === familiar) return undefined
  return result > familiar === (outcome.better === 'more') ? 'method' : 'familiar'
}

/** What the page shows for a setting. All of it is plain text, so a $ is a dollar and not a formula. */
export function resultWords(example: Example, chosen: number): string {
  const { outcome, method, familiar, input } = example
  const option = input.options[chosen]
  const better = winner(example, chosen)
  return [
    `${outcome.name}. ${method.name}: ${amount(option.result, outcome.unit)}.`,
    `${familiar.name}: ${amount(option.familiar, outcome.unit)}.`,
    better ? `Better here: ${example[better].name}.` : '',
    option.says,
  ]
    .filter((sentence) => sentence !== '')
    .join(' ')
}
