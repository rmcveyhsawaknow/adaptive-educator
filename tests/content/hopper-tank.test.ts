import { describe, expect, it } from 'vitest'
import model from '../../content/models/hopper-tank.json'
import {
  CONE,
  FILL,
  FULL,
  levelAt,
  openAt,
  radiusAt,
  runsIn,
  TANK,
  waterAt,
} from '../../art/study/hopper-tank-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the tank with a cone', () => {
  it('stands at the heights that the steps name', () => {
    expect(levelAt(at('empty'))).toBe(0)
    expect(levelAt(at('low'))).toBeCloseTo(0.75, 3)
    expect(radiusAt(levelAt(at('low')))).toBeCloseTo(TANK.r / 2, 3)
    expect(levelAt(at('cone-full'))).toBeCloseTo(1.5, 3)
    expect(radiusAt(levelAt(at('cone-full')))).toBeCloseTo(TANK.r, 3)
    expect(levelAt(at('middle'))).toBeCloseTo(2.5, 3)
    expect(levelAt(at('full'))).toBeCloseTo(3.5, 5)
  })

  it('holds an eighth of the cone at half its height', () => {
    expect(waterAt(at('low')) / CONE).toBeCloseTo(1 / 8, 4)
    expect(CONE).toBeCloseTo(Math.PI / 2, 9)
    expect(FULL).toBeCloseTo(2.5 * Math.PI, 9)
  })

  it('fills by the same amount in each second', () => {
    const step = (waterAt(0.3) - waterAt(0.2)) / 0.1
    expect((waterAt(0.8) - waterAt(0.6)) / 0.2).toBeCloseTo(step, 6)
    expect(runsIn(at('low'))).toBe(true)
    expect(runsIn(at('empty'))).toBe(false)
    expect(runsIn(at('full'))).toBe(false)
    expect(at('full')).toBeGreaterThan(FILL.to)
  })

  it('drains through the open tap and ends as it starts', () => {
    for (const step of model.steps) expect(openAt(step.at)).toBe(0)
    expect(openAt(0.95)).toBe(1)
    expect(waterAt(1)).toBe(0)
    expect(openAt(1)).toBe(0)
  })
})
