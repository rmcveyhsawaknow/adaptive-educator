import { describe, expect, it } from 'vitest'
import {
  CARD,
  cardAt,
  countAt,
  currentAt,
  lidAt,
  openAt,
  PLATE,
  tipAt,
  touches,
} from '../../art/study/census-tabulator-motion.ts'
import model from '../../content/models/census-tabulator.json' with { type: 'json' }

const at = (step: string) => model.steps.find((s) => s.id === step)!.at

describe('the census machine of 1890', () => {
  it('starts with an open press and a card on the plate', () => {
    expect(openAt(at('card'))).toBeGreaterThan(0.02)
    expect(cardAt(at('card'))).toMatchObject({ x: PLATE.x, z: 0, turn: 0, size: 1 })
    expect(tipAt(at('card'), true)).toBeGreaterThan(CARD.thick)
  })

  it('lets only the pins over holes reach the mercury', () => {
    expect(openAt(at('press'))).toBe(0)
    expect(touches(at('press'))).toBe(true)
    expect(tipAt(at('press'), false)).toBeGreaterThan(CARD.thick)
    expect(currentAt(at('press'))).toBe(0)
  })

  it('counts and opens a lid while current flows', () => {
    expect(currentAt(at('count'))).toBe(1)
    expect(countAt(at('count'))).toBe(1)
    expect(lidAt(at('count'))).toBeGreaterThan(1)
  })

  it('brings the card to the open lid with the press up again', () => {
    expect(openAt(at('sort'))).toBeGreaterThan(0.02)
    expect(lidAt(at('sort'))).toBeGreaterThan(1)
    expect(cardAt(at('sort')).x).toBeGreaterThan(PLATE.x)
    expect(currentAt(at('sort'))).toBe(0)
  })

  it('has the next card on the plate, a shut lid and a number that stays', () => {
    expect(cardAt(at('next')).x).toBeCloseTo(PLATE.x, 5)
    expect(lidAt(at('next'))).toBeCloseTo(0, 5)
    expect(countAt(at('next'))).toBe(1)
  })

  it('ends as it began', () => {
    expect(cardAt(1)).toEqual(cardAt(0))
    expect(openAt(1)).toBeCloseTo(openAt(0), 6)
    expect(countAt(1)).toBe(0)
  })
})
