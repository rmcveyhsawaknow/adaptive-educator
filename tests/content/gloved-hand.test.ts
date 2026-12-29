import { describe, expect, it } from 'vitest'
import model from '../../content/models/gloved-hand.json'
import {
  foldAt,
  germAt,
  goneAt,
  offAt,
  PEEL,
  rubAt,
  SHAPES,
  shapesAt,
  skinGermAt,
} from '../../art/study/gloved-hand-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const orders = [0, 0.2, 0.4, 0.6, 0.8]
const skin = (phase: number) => orders.map((order) => skinGermAt(phase, order))

describe('the hand in a dirty glove', () => {
  it('ends a cycle where it began', () => {
    for (const value of [offAt, goneAt, rubAt]) expect(value(1)).toBeCloseTo(value(0), 6)
    for (const order of orders) {
      expect(germAt(1, order)).toBeCloseTo(germAt(0, order), 6)
      expect(skinGermAt(1, order)).toBeCloseTo(skinGermAt(0, order), 6)
    }
  })

  it('has germs on the glove only, until it is pulled off', () => {
    expect(offAt(at('dirty'))).toBe(0)
    for (const order of orders) expect(germAt(at('dirty'), order)).toBe(1)
    expect(skin(at('dirty'))).toEqual([0, 0, 0, 0, 0])
  })

  it('turns the glove over, and leaves some germs on the skin', () => {
    expect(offAt(at('turn'))).toBeGreaterThan(0.4)
    expect(offAt(at('turn'))).toBeLessThan(0.6)
    expect(offAt(at('off'))).toBe(1)
    expect(goneAt(at('off'))).toBe(0)
    expect(skin(at('off'))).toEqual([1, 1, 1, 1, 1])
    for (const order of orders) expect(germAt(at('off'), order)).toBe(1)
  })

  it('covers the hand with rub before the germs go', () => {
    expect(rubAt(at('rub'))).toBe(1)
    expect(goneAt(at('rub'))).toBe(1)
    expect(Math.max(...skin(at('rub')))).toBe(1)
    expect(skin(at('clean'))).toEqual([0, 0, 0, 0, 0])
    expect(rubAt(at('clean'))).toBe(0)
    expect(goneAt(at('clean'))).toBe(1)
  })

  it('moves through its stored shapes without a gap', () => {
    expect(foldAt(0)).toBe(PEEL.from)
    expect(foldAt(SHAPES - 1)).toBeCloseTo(PEEL.to, 9)
    for (let phase = 0; phase <= 1; phase += 0.01) {
      const sum = shapesAt(phase).reduce((all, one) => all + one, 0)
      expect(sum).toBeCloseTo(Math.min(1, offAt(phase) * (SHAPES - 1)), 6)
    }
  })
})
