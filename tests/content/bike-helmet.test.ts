import { describe, expect, it } from 'vitest'
import {
  CROWN,
  CRUSH,
  FOAM,
  HOLLOW,
  STOP,
  TOUCH,
  crushAt,
  forceAt,
  heightAt,
  momentumAt,
  pressed,
} from '../../art/study/bike-helmet-motion'

const moments = Array.from({ length: 101 }, (_, i) => i / 100)

describe('the bike helmet in the drop test', () => {
  it('rests on the anvil while the foam is crushed, and never sinks into it', () => {
    for (const phase of moments) {
      const lowest = heightAt(phase) - CROWN + CRUSH * crushAt(phase)
      if (phase >= TOUCH && phase <= STOP) expect(lowest).toBeCloseTo(0, 9)
      else expect(lowest).toBeGreaterThanOrEqual(-1e-9)
    }
  })

  it('loses its momentum only while the anvil pushes, and evenly', () => {
    for (let i = 1; i < moments.length; i += 1) {
      const [before, now] = [moments[i - 1]!, moments[i]!]
      const change = momentumAt(now) - momentumAt(before)
      if (before >= TOUCH && now < STOP) {
        expect(forceAt(before)).toBe(1)
        expect(change).toBeCloseTo(-0.01 / (STOP - TOUCH), 6)
      } else if (now < TOUCH) {
        expect(forceAt(now)).toBe(0)
        expect(change).toBeGreaterThan(0)
      }
    }
    expect(momentumAt(STOP)).toBe(0)
  })

  it('keeps the crushed foam flat, and the side toward the head as it was', () => {
    for (const phase of moments.filter((one) => one >= STOP)) expect(crushAt(phase)).toBe(1)
    expect(pressed(0, -HOLLOW.y, 0, FOAM)).toBeCloseTo(-HOLLOW.y, 9)
    expect(pressed(0, -HOLLOW.y - FOAM, 0, FOAM)).toBeCloseTo(-HOLLOW.y - FOAM + CRUSH, 9)
    expect(pressed(0.12, -0.03, 0, FOAM)).toBe(-0.03)
  })
})
