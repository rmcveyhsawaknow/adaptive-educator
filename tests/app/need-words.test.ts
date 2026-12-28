import { describe, expect, it } from 'vitest'
import { FIELDS } from '../../browser/fixtures/fields.ts'
import {
  countedUntil,
  figureWords,
  growthHeadline,
  markOf,
  percent,
} from '../../src/app/screens/fields/need-words.ts'
import { NeedModel, type Figure, type Need } from '../../src/engine/need.ts'

const model = new NeedModel(FIELDS, 2026)
const figure = (measure: Figure['measure'], value: number, exactness?: Figure['exactness']): Figure => ({
  names: ['Some'],
  measure,
  value,
  ...(exactness && { exactness }),
  place: 'us',
  when: { year: 2025 },
  kind: 'count',
  sources: ['a'],
  notes: [],
})

describe('need in words', () => {
  it('puts a word on a tile for each view', () => {
    const need = model.field('physics', 'us')
    expect(markOf(need, 'now')).toEqual({ arrow: '', word: '300K people' })
    expect(markOf(need, 'ten-years')).toEqual({ arrow: '↗', word: 'Faster' })
    expect(markOf(need, 'later')).toEqual({ arrow: '↗', word: 'Rising' })
  })

  it('says when there is no figure, and never shows it as low', () => {
    const need = model.field('physics', 'world')
    expect(markOf(need, 'now').word).toBe('No figure')
    expect(markOf(need, 'ten-years').word).toBe('No figure')
    expect(markOf(need, 'later').word).toBe('Not known')
    expect(markOf(undefined, 'now').word).toBe('No figure')
  })

  it('writes numbers as people read them', () => {
    expect(figureWords(figure('employed', 78_200_000))).toBe('78.2 million people')
    expect(figureWords(figure('employed', 368_900, 'at-least'))).toBe('At least 368,900 people')
    expect(figureWords(figure('change-count', -7800))).toBe('7,800 fewer people')
    expect(figureWords(figure('pay', 92_560))).toBe('$92,560 a year')
    expect([5, -4.2, 0].map(percent)).toEqual(['+5%', '−4.2%', '0%'])
  })

  it('rounds so that the words stay true', () => {
    const now = (value: number, exactness: Figure['exactness']) =>
      markOf({ now: figure('employed', value, exactness) } as Need, 'now').word
    expect(now(368_900, 'at-least')).toBe('At least 368K people')
    expect(now(368_100, 'up-to')).toBe('Up to 369K people')
    expect(figureWords(figure('employed', 3_460_000, 'more-than'))).toBe('More than 3.4 million people')
  })

  it('does not call it growth when there are fewer jobs, or the same', () => {
    const growth = (value: number) => ({
      percent: figure('change-percent', value),
      pace: 'slower' as const,
    })
    expect([1, 0, -0.5].map((value) => growthHeadline(growth(value)))).toEqual([
      'Growing slower than average',
      'As many jobs as now',
      'Fewer jobs than now',
    ])
  })

  it('counts only official projections as official', () => {
    const need = model.field('physics', 'us')!
    expect(countedUntil(need)).toBe(2035)
    const { growth, openings, ...rest } = need
    expect(countedUntil({ ...rest, openings: openings! })).toBe(2035)
    expect(
      countedUntil({ ...rest, growth: { percent: { ...growth!.percent, kind: 'survey' } } }),
    ).toBeUndefined()
  })
})
