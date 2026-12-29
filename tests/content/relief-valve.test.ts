import { describe, expect, it } from 'vitest'
import model from '../../content/models/relief-valve.json'
import {
  coldTo,
  flows,
  FRAMES,
  isCapped,
  isHeating,
  isPressing,
  JUMPS,
  lift,
  TANK,
  WAYS,
} from '../../art/study/relief-valve-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: FRAMES }, (_, i) => i / FRAMES)

describe('the water heater with its relief valve', () => {
  it('shows in each step what its text says', () => {
    const seen = (id: string) => {
      const phase = at(id)
      return [isHeating(phase), flows('cold', phase), isPressing(phase), lift(phase), isCapped(phase)]
    }
    expect(seen('heat')).toEqual([true, false, false, 0, false])
    expect(seen('use')).toEqual([false, true, false, 0, false])
    expect(seen('too-hot')).toEqual([true, false, true, 0, false])
    expect(seen('opens')).toEqual([true, false, false, 1, false])
    expect(seen('capped')).toEqual([true, false, true, 1, true])
  })

  it('heats from the top down, and fills with cold water from below', () => {
    expect(coldTo(0.18)).toBeLessThan(coldTo(0.05))
    expect(coldTo(0.38)).toBeGreaterThan(coldTo(0.27))
    for (const phase of phases) {
      expect(coldTo(phase)).toBeGreaterThan(TANK.low)
      expect(coldTo(phase)).toBeLessThan(TANK.high)
    }
  })

  it('lets water out only through an open valve and an open pipe', () => {
    for (const phase of phases) {
      if (lift(phase) > 0) expect(flows('relief', phase), `${phase}`).toBe(!isCapped(phase))
      if (isCapped(phase)) expect(flows('relief', phase), `${phase}`).toBe(false)
      if (flows('relief', phase)) expect(isPressing(phase), `${phase}`).toBe(false)
    }
    expect(WAYS.relief.at(-1)![1]).toBeLessThan(1)
  })

  it('ends a round as it began, and changes at once on a frame', () => {
    expect([coldTo(1), lift(1), isCapped(1)]).toEqual([coldTo(0), lift(0), isCapped(0)])
    for (const jump of JUMPS) expect((jump * FRAMES) % 1, `${jump}`).toBeCloseTo(0)
  })
})
