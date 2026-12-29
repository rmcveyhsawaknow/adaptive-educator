import { describe, expect, it } from 'vitest'
import {
  lampAt,
  length,
  lightAt,
  LOWER,
  PLACES,
  plateAt,
  TURN,
  UPPER,
} from '../../art/study/photon-interferometer-motion'
import model from '../../content/models/photon-interferometer.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 1000 }, (_, i) => i / 1000)

describe('the photon in the interferometer', () => {
  it('has two paths of the same length', () => {
    expect(length(UPPER)).toBeCloseTo(length(LOWER), 9)
  })

  it('is in one place, or on both paths, and never both', () => {
    for (const t of moments) {
      const { whole, upper, lower } = lightAt(t)
      expect(Boolean(upper)).toBe(Boolean(lower))
      expect(Boolean(whole) && Boolean(upper)).toBe(false)
      if (lampAt(t)) expect(whole ?? upper).toBeNull()
    }
  })

  it('does at each step what the text says', () => {
    const { whole } = lightAt(at('send'))
    expect(whole!.x).toBeGreaterThan(PLACES.source.x)
    expect(whole!.x).toBeLessThan(PLACES.first.x)
    expect(lightAt(at('both')).upper).not.toBeNull()
    expect(Math.abs(lightAt(at('glass')).upper!.x - PLACES.plate.x)).toBeLessThan(0.003)
    expect(plateAt(at('glass'))).toBe(0)
    expect(lampAt(at('first-click'))).toBe('one')
    expect(plateAt(at('turn'))).toBe(TURN.angle)
    expect(lampAt(at('second-click'))).toBe('two')
    expect(plateAt(at('second-click'))).toBe(TURN.angle)
  })

  it('ends as it began', () => {
    expect(plateAt(0)).toBe(0)
    expect(plateAt(1)).toBe(0)
    expect(lightAt(0.999)).toEqual(lightAt(0))
    expect(lampAt(0.999)).toBeNull()
  })
})
