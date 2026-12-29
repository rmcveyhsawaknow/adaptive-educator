import { describe, expect, it } from 'vitest'
import model from '../../content/models/heat-pump.json'
import {
  along,
  EXPANSION,
  orbitAt,
  PIPES,
  REVERSER,
  SCROLL,
  sizeAt,
  wallAt,
  WAYS,
} from '../../art/study/heat-pump-motion'

describe('the heat pump', () => {
  it('ends a cycle where it began', () => {
    const [start, end] = [orbitAt(0), orbitAt(1)]
    expect(end.x).toBeCloseTo(start.x, 9)
    expect(end.z).toBeCloseTo(start.z, 9)
    expect(sizeAt(0)).toBeLessThan(0.1)
    expect(sizeAt(1)).toBeLessThan(0.1)
  })

  it('joins the pipes to one round trip', () => {
    const start = (name: keyof typeof PIPES) => PIPES[name][0]
    const end = (name: keyof typeof PIPES) => PIPES[name].at(-1)
    expect(end('outdoor-coil')).toEqual(start('cold'))
    expect(end('hot')).toEqual(start('indoor-coil'))
    expect(end('indoor-coil')).toEqual(start('liquid'))
    // The cold vapor goes through the slide to the middle pipe, and the hot vapor to the right one
    expect(end('cold')![0]).toBeCloseTo(REVERSER.x - REVERSER.port, 9)
    expect(start('suction')[0]).toBe(REVERSER.x)
    expect(start('hot')[0]).toBeCloseTo(REVERSER.x + REVERSER.port, 9)
    // Both halves meet in the expansion valve
    expect(along(WAYS.hot, 1)[0]).toBeCloseTo(EXPANSION.x, 9)
    expect(along(WAYS.cold, 0)[0]).toBeCloseTo(EXPANSION.x, 9)
  })

  it('has scrolls that touch but never cross', () => {
    const { from, to } = SCROLL
    const steps = Array.from({ length: 1500 }, (_, i) => from + ((to - from) * i) / 1499)
    const fixed = steps.map((roll) => wallAt(roll, 0))
    for (const phase of [0, 0.07, 0.15, 0.24]) {
      const { x, z } = orbitAt(phase)
      let least = Infinity
      for (const roll of steps) {
        const [u, v] = wallAt(roll, 0)
        for (const [a, b] of fixed) least = Math.min(least, Math.hypot(a - x + u, b - z + v))
      }
      // The middles of two walls that touch are one wall apart
      expect(least).toBeGreaterThan(0.9 * SCROLL.wall)
      expect(least).toBeLessThan(1.01 * SCROLL.wall)
    }
  })

  it('squeezes the vapor toward the middle', () => {
    const { from, to } = SCROLL
    const steps = Array.from({ length: 1500 }, (_, i) => from + ((to - from) * i) / 1499)
    /** Where the two walls touch at a moment: angles along the wall that stands still. */
    const touches = (phase: number) => {
      const { x, z } = orbitAt(phase)
      const gaps = steps.map((roll) => {
        const [a, b] = wallAt(roll, 0)
        return Math.min(
          ...steps.map((other) => {
            const [u, v] = wallAt(other, 0)
            return Math.hypot(a - x + u, b - z + v)
          }),
        )
      })
      return steps.filter(
        (_, i) =>
          i > 5 &&
          i < 1494 &&
          gaps[i]! < 1.01 * SCROLL.wall &&
          gaps[i]! <= Math.min(...gaps.slice(i - 5, i + 6)),
      )
    }
    const before = touches(0.01)
    const after = touches(0.02)
    const moved = before.map(
      (roll) => after.reduce((a, b) => (Math.abs(b - roll) < Math.abs(a - roll) ? b : a)) - roll,
    )
    expect(moved.length).toBeGreaterThan(0)
    for (const step of moved) expect(step).toBeLessThan(0)
  })

  it('has readings that add up', () => {
    const at = (id: string) => model.readings.find((one) => one.property === id)!
    for (const end of ['from', 'to'] as const)
      expect(at('power')[end] + at('taken')[end]).toBe(at('heat')[end])
  })
})
