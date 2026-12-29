import { expect, it } from 'vitest'
import {
  ADDRESS,
  clockLit,
  dotAt,
  DOTS,
  FIRST,
  isLit,
  LIT,
  ORDER,
  SECOND,
  SUM,
  TICKS,
} from '../../art/study/processor-board-motion.ts'
import model from '../../content/models/processor-board.json'

const step = (id: string) => model.steps.find((one) => one.id === id)!
const running = (phase: number) =>
  new Set(
    Array.from({ length: DOTS }, (_, i) => dotAt(i, phase)).flatMap(({ id, seen }) => (seen ? id : [])),
  )
const bits = (value: number, count = 4) => value.toString(2).padStart(count, '0')

it('says the numbers that its lamps show', () => {
  expect(step('point').body).toContain(bits(ADDRESS))
  expect(step('fetch').body).toContain(bits(ORDER, 8).replace(/(.{4})/, '$1 '))
  for (const value of [FIRST, SECOND, SUM]) expect(step('add').body).toContain(bits(value))
  expect(step('store').body).toContain(bits(SUM))
  expect(step('count').body).toContain(bits(ADDRESS + 1))
})

it('shows at each step what its text says', () => {
  expect([...running(step('point').at)]).toEqual(['point'])
  expect([...running(step('fetch').at)]).toEqual(['fetch'])
  expect(isLit('order', step('point').at)).toBe(false)
  expect(isLit('order', step('fetch').at)).toBe(true)
  expect(isLit('control', step('decode').at)).toBe(true)
  expect(running(step('decode').at).size).toBe(0)
  expect(running(step('add').at)).toEqual(new Set(['first', 'second']))
  expect(isLit('sum', step('add').at)).toBe(true)
  expect(isLit('result', step('add').at)).toBe(false)
  expect([...running(step('store').at)]).toEqual(['store'])
  expect(isLit('result', step('store').at)).toBe(true)
  expect(isLit('next', step('store').at)).toBe(false)
  expect(isLit('next', step('count').at)).toBe(true)
})

it('ends as it began', () => {
  expect(running(0).size).toBe(0)
  expect(running(0.999).size).toBe(0)
  for (const row of Object.keys(LIT) as (keyof typeof LIT)[]) {
    expect(isLit(row, 0)).toBe(false)
    expect(isLit(row, 0.99)).toBe(false)
  }
  expect(clockLit(0)).toBe(true)
})

it('carries out one order in six ticks', () => {
  const [{ max }, { to }] = [model.settings[0]!, model.readings[0]!]
  expect(to * TICKS).toBe(max)
})
