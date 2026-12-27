import { describe, expect, it } from 'vitest'
import {
  earnedPoints,
  fits,
  guessChance,
  isEmpty,
  feedbackFor,
  parseNumber,
  scoreItem,
} from '../../src/app/assessment/score'
import { shuffle, shuffleEntries, shuffleOptions } from '../../src/app/assessment/shuffle'
import type { Item } from '../../src/schema/content'

type Of<T extends Item['type']> = Extract<Item, { type: T }>
const base = { id: 'item', skills: ['a.b'], prompt: 'Q', explanation: 'E', difficulty: 0 }
const texts = (...ids: string[]) => ids.map((id) => ({ id, text: id }))

const choice: Of<'choice'> = { ...base, type: 'choice', options: texts('a', 'b', 'c', 'd'), answer: 'b' }
const multi: Of<'multi'> = {
  ...base,
  type: 'multi',
  options: texts('a', 'b', 'c', 'd'),
  answers: ['a', 'c'],
}
const numeric: Of<'numeric'> = { ...base, type: 'numeric', answer: 0.75 }
const order: Of<'order'> = { ...base, type: 'order', entries: texts('a', 'b', 'c', 'd') }
const match: Of<'match'> = {
  ...base,
  type: 'match',
  pairs: ['a', 'b', 'c', 'd'].map((id) => ({ id, left: id, right: id })),
}
const hotspot: Of<'hotspot'> = {
  ...base,
  type: 'hotspot',
  image: { src: 'media/a.svg', alt: 'A' },
  regions: ['a', 'b', 'c'].map((id) => ({ id, label: id, x: 0, y: 0, width: 1, height: 1 })),
  answers: ['a'],
}
const step = (id: string) => ({
  id,
  instruction: id,
  action: 'place' as const,
  target: 'm',
  check: { type: 'done' as const },
})
const task: Of<'task'> = {
  ...base,
  type: 'task',
  goal: 'G',
  materials: [{ id: 'm', name: 'M', equipment: 'm' }],
  stages: [{ id: 's', title: 'S', ordered: true, steps: [step('a'), step('b'), step('c'), step('d')] }],
  hazards: [],
}

describe('scoring', () => {
  it('scores multiple choice', () => {
    expect(scoreItem(choice, { type: 'choice', picked: 'b' })).toBe(1)
    expect(scoreItem(choice, { type: 'choice', picked: 'a' })).toBe(0)
  })

  it.each([
    [['a', 'c'], 1],
    [['a'], 0.5],
    [['a', 'b', 'c'], 0.5],
    [['a', 'b'], 0],
    [['b', 'd'], 0],
    [['a', 'b', 'c', 'd'], 0],
    [['a', 'a', 'c'], 1],
  ])('scores multi-select %j as %d', (picked, score) => {
    expect(scoreItem(multi, { type: 'multi', picked })).toBe(score)
  })

  it.each([
    [0.75, undefined, '0.75', 1],
    [0.75, undefined, '3/4', 1],
    [0.75, undefined, '0.7', 0],
    [0.75, 0.05, '0.7', 1],
    ['1/3', undefined, '2/6', 1],
    ['1/3', undefined, '0.33', 0],
    ['-3/2', undefined, '-1 1/2', 1],
    [1250, undefined, '1,250', 1],
    [5, undefined, 'five', 0],
  ] as const)('scores numeric %s within %s given "%s" as %d', (answer, tolerance, text, score) => {
    expect(scoreItem({ ...numeric, answer, tolerance }, { type: 'numeric', text })).toBe(score)
  })

  it.each([
    [['a', 'b', 'c', 'd'], 1],
    [['b', 'a', 'c', 'd'], 2 / 3],
    [['d', 'c', 'b', 'a'], 0],
    [['b', 'a', 'd', 'c'], 1 / 3],
  ])('scores the order %j as %d', (given, score) => {
    expect(scoreItem(order, { type: 'order', order: given })).toBeCloseTo(score)
  })

  it('scores matches by the share that is right', () => {
    expect(scoreItem(match, { type: 'match', pairs: { a: 'a', b: 'b', c: 'd' } })).toBe(0.5)
    expect(scoreItem(match, { type: 'match', pairs: { a: 'a', b: 'b', c: 'c', d: 'd' } })).toBe(1)
  })

  it('scores hotspots', () => {
    expect(scoreItem(hotspot, { type: 'hotspot', picked: ['a'] })).toBe(1)
    expect(scoreItem(hotspot, { type: 'hotspot', picked: ['a', 'b'] })).toBe(0)
    expect(scoreItem(hotspot, { type: 'hotspot', picked: ['c'] })).toBe(0)
  })

  it('scores practical tasks by the steps that passed', () => {
    expect(scoreItem(task, { type: 'task', passed: ['a', 'b', 'd', 'unknown'] })).toBe(0.75)
  })

  it('gives nothing for a blank, and refuses an answer of another type', () => {
    expect(scoreItem(choice, undefined)).toBe(0)
    expect(() => scoreItem(choice, { type: 'multi', picked: ['b'] })).toThrow('does not fit')
  })

  it('takes the cost of the opened hints from the points', () => {
    const item = { ...choice, points: 4, hints: [0.25, 0.5].map((cost) => ({ text: 'H', cost })) }
    expect([0, 1, 2].map((hints) => earnedPoints(item, 1, hints))).toEqual([4, 3, 1])
    expect(earnedPoints(item, 0.5, 2)).toBe(0)
  })

  it('gives a guessing chance only where one answer is picked', () => {
    const items = [choice, multi, numeric, order, match, hotspot, task]
    expect(items.map(guessChance)).toEqual([0.25, 0, 0, 0, 0, 1 / 3, 0])
    expect(guessChance({ ...hotspot, answers: ['a', 'b'] })).toBe(0)
  })

  it('counts text that is not a number as empty', () => {
    expect(isEmpty({ type: 'numeric', text: 'five' })).toBe(true)
    expect(isEmpty({ type: 'numeric', text: '5' })).toBe(false)
    expect(isEmpty(undefined)).toBe(true)
  })

  it('knows whether a saved answer still fits the item', () => {
    expect(fits(choice, { type: 'choice', picked: 'b' })).toBe(true)
    expect(fits(choice, { type: 'choice', picked: 'gone' })).toBe(false)
    expect(fits(choice, { type: 'multi', picked: ['b'] })).toBe(false)
    expect(fits(multi, { type: 'multi', picked: ['a', 'gone'] })).toBe(false)
    expect(fits(order, { type: 'order', order: ['d', 'c', 'b', 'a'] })).toBe(true)
    expect(fits(order, { type: 'order', order: ['a', 'b', 'c'] })).toBe(false)
    expect(fits(order, { type: 'order', order: ['a', 'a', 'b', 'c'] })).toBe(false)
    expect(fits(match, { type: 'match', pairs: { a: 'b' } })).toBe(true)
    expect(fits(match, { type: 'match', pairs: { a: 'gone' } })).toBe(false)
    expect(fits(task, { type: 'task', passed: ['a'] })).toBe(true)
  })
})

it.each([
  ['12', 12],
  [' -2.5 ', -2.5],
  ['.30', 0.3],
  ['\u22122', -2],
  ['1 1/2', 1.5],
  ['3 / 4', 0.75],
  ['1,250,000', 1250000],
  ['1,25', undefined],
  ['1/0', undefined],
  ['', undefined],
  ['.', undefined],
  ['-', undefined],
  ['1e5', undefined],
])('reads "%s" as %s', (text, value) => {
  expect(parseNumber(text)).toBe(value)
})

describe('feedback on a typed answer', () => {
  const item = { ...numeric, answer: '3/4', mistakes: [{ answer: '2/8', feedback: 'Bottoms added.' }] }
  it.each([
    ['2/8', 'Bottoms added.'],
    ['1/4', 'Bottoms added.'],
    [' 0.25 ', 'Bottoms added.'],
    ['0.26', undefined],
    ['3/4', undefined],
    ['two', undefined],
  ])('for "%s" is %s', (text, expected) => {
    expect(feedbackFor(item, { type: 'numeric', text })).toBe(expected)
  })
})

it('never calls an answer that counts as right a mistake', () => {
  const mistakes = [{ answer: 8_000_000_005, feedback: 'Too many.' }]
  const item = { ...numeric, answer: 8_000_000_000, mistakes }
  const response = { type: 'numeric', text: '8,000,000,005' } as const
  expect([scoreItem(item, response), feedbackFor(item, response)]).toEqual([1, undefined])
})

describe('shuffling', () => {
  it('repeats for the same seed and differs between items', () => {
    const list = Array.from({ length: 8 }, (_, i) => i)
    expect(shuffle(list, 7, 'a')).toEqual(shuffle(list, 7, 'a'))
    expect(shuffle(list, 7, 'a')).not.toEqual(shuffle(list, 7, 'b'))
    expect(shuffle(list, 7, 'a').sort()).toEqual(list)
  })

  it('puts the first entry in every place about equally often', () => {
    const counts = [0, 0, 0, 0]
    for (let seed = 0; seed < 4000; seed++) counts[shuffle([0, 1, 2, 3], seed, 'item').indexOf(0)]++
    for (const count of counts) expect(Math.abs(count - 1000)).toBeLessThan(150)
  })

  it('leaves numbers in the order the author gave', () => {
    const numbers = [{ text: '3' }, { text: '4' }, { text: '1/2' }]
    for (let seed = 0; seed < 20; seed++) expect(shuffleOptions(numbers, seed, 'a')).toEqual(numbers)
  })

  it('never shows an order that is already right', () => {
    for (let seed = 0; seed < 200; seed++)
      expect(shuffleEntries([1, 2, 3], seed, 'a')).not.toEqual([1, 2, 3])
  })
})

it('keeps the letters of a picture in order, with what comes after them', () => {
  const texts = (...list: string[]) => list.map((text) => ({ text }))
  for (let seed = 0; seed < 20; seed++)
    for (const options of [texts('A', 'B', 'C'), texts('A goes down', 'B goes down', 'It stays level')])
      expect(shuffleOptions(options, seed, 'a')).toEqual(options)
  const words = texts('A pear', 'Bread', 'Milk')
  expect(Array.from({ length: 20 }, (_, seed) => shuffleOptions(words, seed, 'a')[0])).not.toEqual(
    Array.from({ length: 20 }, () => words[0]),
  )
})
