import { describe, expect, it } from 'vitest'
import model from '../../content/models/crank-generator.json'
import {
  RATIO,
  TEETH,
  crankAt,
  fieldAt,
  lightAt,
  magnetAt,
  shiftAt,
  voltageAt,
} from '../../art/study/crank-generator-motion'

const { PI } = Math
const moments = Array.from({ length: 101 }, (_, i) => i / 100)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the hand-crank generator', () => {
  it('moves as many teeth on the large gear as on the small one, the other way around', () => {
    for (const phase of moments) {
      const small = (magnetAt(phase) - magnetAt(0)) * TEETH.small
      expect(crankAt(phase) * TEETH.large).toBeCloseTo(-small, 9)
    }
  })

  it('ends a cycle where it began', () => {
    expect(fieldAt(1)).toBeCloseTo(fieldAt(0), 9)
    expect(voltageAt(1)).toBeCloseTo(voltageAt(0), 9)
  })

  it('has a voltage only while the field changes, and as large as it changes quickly', () => {
    const [step, turn] = [1e-5, 2 * PI * RATIO]
    for (const phase of moments) {
      const change = (fieldAt(phase + step) - fieldAt(phase - step)) / (2 * step)
      expect(voltageAt(phase)).toBeCloseTo(-change / turn, 5)
      const moved = (shiftAt(phase + step) - shiftAt(phase - step)) / (2 * step)
      expect(moved / turn).toBeCloseTo(voltageAt(phase), 5)
    }
  })

  it('is dark in the steps with the strongest field, and brightest in those with none', () => {
    expect(fieldAt(at('across'))).toBeCloseTo(1, 3)
    expect(fieldAt(at('turned'))).toBeCloseTo(-1, 3)
    for (const id of ['across', 'turned']) expect(lightAt(at(id))).toBeLessThan(0.01)
    for (const id of ['upright', 'back']) expect(lightAt(at(id))).toBeGreaterThan(0.99)
    expect(voltageAt(at('upright')) * voltageAt(at('back'))).toBeLessThan(0)
  })

  it('gives readings that fit the gears', () => {
    const [speed, , frequency] = [model.settings[0]!, ...model.readings]
    expect(frequency!.from).toBe(speed.min * RATIO)
    expect(frequency!.to).toBe(speed.max * RATIO)
  })
})
