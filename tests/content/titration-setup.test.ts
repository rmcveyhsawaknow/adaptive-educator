import { describe, expect, it } from 'vitest'
import model from '../../content/models/titration-setup.json'
import {
  baseAt,
  cloudAt,
  dropAt,
  FULL,
  isPink,
  LEFT,
  sampleAt,
  spinAt,
  tapAt,
} from '../../art/study/titration-setup-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 101 }, (_, i) => i / 100)

describe('the titration set-up', () => {
  it('lets base run only while the tap is open', () => {
    for (const phase of moments.slice(1)) {
      const before = phase - 0.01
      expect(baseAt(phase)).toBeLessThanOrEqual(baseAt(before))
      expect(sampleAt(phase)).toBeGreaterThanOrEqual(sampleAt(before))
      if (baseAt(phase) < baseAt(before)) expect(tapAt(phase), `${phase}`).toBeGreaterThan(0)
      if (dropAt(phase) !== undefined) expect(tapAt(phase), `${phase}`).toBeCloseTo(Math.PI / 2, 5)
    }
  })

  it('starts full, clear and shut', () => {
    const phase = at('ready')
    expect(baseAt(phase)).toBe(FULL)
    expect(tapAt(phase)).toBe(0)
    expect(isPink(phase)).toBe(false)
  })

  it('shows a drop in the second step and a pink cloud in the third', () => {
    expect(dropAt(at('run'))).toBeGreaterThan(0.2)
    expect(dropAt(at('run'))).toBeLessThan(0.9)
    expect(cloudAt(at('near'))).toBeGreaterThan(0.4)
    expect(isPink(at('near'))).toBe(false)
  })

  it('turns pink for good, and is then shut with half of the base used', () => {
    for (const phase of moments) expect(isPink(phase)).toBe(phase >= 0.84)
    expect(isPink(at('turn'))).toBe(true)
    expect(tapAt(at('read'))).toBe(0)
    expect(baseAt(at('read')) / FULL).toBeCloseTo(LEFT, 9)
  })

  it('turns the bar in whole turns, and reads the amount of a 0.100 mol/L base', () => {
    expect((spinAt(1) / (2 * Math.PI)) % 1).toBe(0)
    expect(model.readings[0]!.to).toBeCloseTo(model.settings[0]!.max * 0.1, 9)
  })
})
