import { describe, expect, it } from 'vitest'
import model from '../../content/models/wall-thermometer.json'
import { degreesAt, FOOT, heightOf, lengthAt, SCALE } from '../../art/study/wall-thermometer-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the wall thermometer', () => {
  it('shows the degrees that the steps name', () => {
    expect(degreesAt(at('morning'))).toBeCloseTo(50, 6)
    expect(degreesAt(at('noon'))).toBeCloseTo(80, 6)
    expect(model.steps.find(({ id }) => id === 'morning')!.body).toContain('50')
    expect(model.steps.find(({ id }) => id === 'noon')!.body).toContain('80')
  })

  it('goes up before noon and down after it', () => {
    expect(degreesAt(at('up') + 0.01)).toBeGreaterThan(degreesAt(at('up')))
    expect(degreesAt(at('down') + 0.01)).toBeLessThan(degreesAt(at('down')))
    expect(degreesAt(1)).toBeCloseTo(degreesAt(0), 6)
  })

  it('ends the red line at its place on the scale', () => {
    for (const phase of [0, 0.25, 0.5, 0.75])
      expect(FOOT + lengthAt(phase)).toBeCloseTo(heightOf(degreesAt(phase)), 9)
    expect(heightOf(SCALE.from)).toBeGreaterThan(FOOT)
  })
})
