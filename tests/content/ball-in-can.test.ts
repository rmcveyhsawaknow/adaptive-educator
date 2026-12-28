import { describe, expect, it } from 'vitest'
import model from '../../content/models/ball-in-can.json'
import {
  BALL,
  coneAt,
  coneLevelAt,
  DISH,
  dishAt,
  FULL,
  HIGH,
  levelAt,
  liftAt,
  R,
  spilledAt,
  waterAt,
} from '../../art/study/ball-in-can-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the ball in the can', () => {
  it('starts with a full can and an empty dish and cone', () => {
    expect(levelAt(at('full'))).toBeCloseTo(HIGH, 5)
    expect(liftAt(at('full'))).toBeGreaterThan(HIGH)
    expect(dishAt(at('full'))).toBeCloseTo(0, 6)
    expect(coneAt(at('full'))).toBe(0)
  })

  it('pushes out as much water as the ball takes up', () => {
    const lift = liftAt(at('in'))
    expect(lift).toBeGreaterThan(0.3 * R)
    expect(lift).toBeLessThan(1.7 * R)
    expect(levelAt(at('in'))).toBeCloseTo(HIGH, 5)
    expect(spilledAt(at('in'))).toBeGreaterThan(0.1 * BALL)
    expect(liftAt(at('fits'))).toBe(0)
    expect(spilledAt(at('fits')) / BALL).toBeCloseTo(1, 6)
    expect(dishAt(at('fits'))).toBeLessThan(DISH.wall)
  })

  it('leaves one third of the water, and that fills the cone', () => {
    expect(liftAt(at('out'))).toBeGreaterThan(HIGH)
    expect(levelAt(at('out')) / HIGH).toBeCloseTo(1 / 3, 4)
    expect(waterAt(at('cone'))).toBeCloseTo(0, 9)
    expect(coneAt(at('cone')) / FULL).toBeCloseTo(1 / 3, 6)
    expect(coneLevelAt(at('cone'))).toBeCloseTo(HIGH, 6)
  })

  it('loses no water before everything starts over', () => {
    for (let phase = 0; phase < 0.9; phase += 0.01)
      expect((waterAt(phase) + spilledAt(phase) + coneAt(phase)) / FULL).toBeCloseTo(1, 6)
  })

  it('ends as it starts', () => {
    for (const value of [levelAt, liftAt, dishAt, coneLevelAt]) expect(value(1)).toBeCloseTo(value(0), 5)
  })
})
