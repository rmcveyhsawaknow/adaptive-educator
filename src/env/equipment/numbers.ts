import type { NumberControl } from '../interaction/world'
import type { Values } from './outfit'

// Steps and labels of number lines and graphs.

export const number = (
  property: string,
  name: string,
  range: Pick<NumberControl, 'min' | 'max' | 'value'> & Partial<NumberControl>,
): NumberControl => ({ type: 'number', property, name, step: 1, ...range })

/** Without the crumbs of adding tenths. */
export const tidy = (value: number) => Number(value.toFixed(6))

/** What the number line runs over. It ends on a step, and the marker starts on one. */
export function lineOf({ from = 0, to = 10, step = 1, parts, start = from }: Values = {}) {
  const each = parts && parts >= 1 ? 1 / Math.round(parts) : step > 0 ? step : 1
  const count = Math.max(1, Math.round((to > from ? to - from : 10 * each) / each))
  const first = Math.min(count, Math.max(0, Math.round((start - from) / each)))
  return { from, to: tidy(from + count * each), step: each, count, start: tidy(from + first * each) }
}

/** A number on the line. With `parts` it is written as a fraction, such as 1 2/3. */
export function written(value: number, { parts }: Values = {}): string {
  const sign = value < 0 ? '−' : ''
  if (!parts || parts < 2) return `${sign}${Math.abs(value)}`
  const of = Math.round(parts)
  const count = Math.round(Math.abs(value) * of)
  const [whole, rest] = [Math.floor(count / of), count % of]
  return `${sign}${[whole || !rest ? whole : '', rest ? `${rest}/${of}` : ''].filter((part) => part !== '').join(' ')}`
}

/** The numbers that are written on a number line. At most 11 fit. */
export function labelsOf(values?: Values): number[] {
  const { from, to, step } = lineOf(values)
  const asked = values?.['label-every'] ?? 0
  const every = asked > 0 ? asked : step
  const gaps = (times: number) => (to - from) / (every * times)
  const fits = (times: number) => gaps(times) <= 10 + 1e-9
  // Counting by twos, fives and tens is easiest to read. Best is when the end of the line gets its number too.
  const round = [1, 10, 100, 1000, 10_000].flatMap((ten) => [ten, 2 * ten, 5 * ten])
  const times =
    [...round, 3, 4, 6, 25].find(
      (many) => fits(many) && gaps(many) >= 2 && Math.abs(gaps(many) - Math.round(gaps(many))) < 1e-6,
    ) ??
    round.find(fits) ??
    Math.ceil(gaps(10))
  const gap = every * times
  return Array.from({ length: Math.floor((to - from) / gap + 1e-9) + 1 }, (_, i) => tidy(from + i * gap))
}

/** With more steps, the marks would run together. */
export const MOST_MARKS = 200

/** Numbers from 0 to below 1 by chance. The same seed always gives the same ones. */
export function chanceOf(seed: number): () => number {
  let state = Math.round(seed) | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** "A1, B2 and C3" */
export const tidyList = (items: readonly string[]): string =>
  items.length < 2 ? items.join() : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
