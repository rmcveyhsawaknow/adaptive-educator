import { describe, expect, it } from 'vitest'
import model from '../../content/models/hillside.json'
import {
  againAt,
  DEEPEST,
  groundAt,
  lostAt,
  RAIN,
  rainAt,
  SOIL,
  WATER,
  wornAt,
} from '../../art/study/hillside-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const slope = Array.from({ length: 81 }, (_, i) => i * 0.0025)
const across = Array.from({ length: 25 }, (_, i) => -0.06 + i * 0.005)
const lost = (side: number) =>
  slope.flatMap((x) => across.map((z) => lostAt(side * x, z))).reduce((sum, value) => sum + value, 0)

describe('the hill with two sides', () => {
  it('starts with two sides that are the same', () => {
    for (const x of slope) expect(groundAt(-x)).toBe(groundAt(x))
    expect(wornAt(0)).toBe(0)
  })

  it('takes much more soil from the bare side, but never more than there is', () => {
    expect(lost(-1)).toBeGreaterThan(10 * lost(1))
    for (const x of slope) for (const z of across) expect(lostAt(-x, z)).toBeLessThanOrEqual(DEEPEST)
    expect(DEEPEST).toBeLessThan(SOIL)
  })

  it('loses soil only while it rains', () => {
    expect(rainAt(at('rain'))).toBe(1)
    expect(wornAt(at('rain'))).toBeLessThan(0.01)
    expect(rainAt(at('after'))).toBe(0)
    expect(wornAt(at('after'))).toBe(1)
    for (const phase of [0.85, 0.9]) expect(againAt(phase, WATER.bare, 0, WATER.from, WATER.to)).toBe(-1)
    expect(WATER.bare).toBeGreaterThan(WATER.green)
  })

  it('ends the cycle as it began', () => {
    expect(wornAt(1)).toBeCloseTo(0, 9)
    expect([
      againAt(0, RAIN.laps, 0.3, RAIN.from, RAIN.to),
      againAt(1, RAIN.laps, 0.3, RAIN.from, RAIN.to),
    ]).toEqual([-1, -1])
  })
})
