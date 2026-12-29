import { describe, expect, it } from 'vitest'
import {
  CORE,
  deepest,
  INNER,
  QUAKE,
  R,
  SHADOW,
  shown,
  SLAB,
  STATIONS,
  WAYS,
} from '../../art/study/inside-the-earth-motion'
import model from '../../content/models/inside-the-earth.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const angle = ([x, y]: readonly [number, number]) => ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360

describe('the Earth, cut open', () => {
  it('draws the core with its real size', () => {
    expect(CORE / R).toBeCloseTo(3450 / 6350)
    expect(INNER / R).toBeCloseTo(1250 / 6350)
  })

  it('shows the waves first, and then the flow', () => {
    for (const id of ['quake', 'push', 'stop']) {
      expect(shown('p-waves', at(id)) && shown('s-waves', at(id))).toBe(true)
      expect(shown('mantle-flow', at(id))).toBe(false)
    }
    for (const id of ['rise', 'spread', 'sink']) {
      expect(shown('mantle-flow', at(id))).toBe(true)
      expect(shown('p-waves', at(id))).toBe(false)
    }
  })

  it('lets P waves through the core, and stops S waves at its edge', () => {
    expect(Math.min(...WAYS['p-waves']!.map(deepest))).toBeLessThan(INNER)
    for (const way of WAYS['s-waves']!) expect(deepest(way)).toBeGreaterThan(CORE)
  })

  it('sends no P wave into the shadow zone, but there is a station', () => {
    for (const { line } of WAYS['p-waves']!) {
      const far = Math.abs(((QUAKE.angle - angle(line.at(-1)!) + 540) % 360) - 180)
      expect(far < SHADOW[0] || far > SHADOW[1]).toBe(true)
    }
    expect(STATIONS.up.some((far) => far > SHADOW[0] && far < SHADOW[1])).toBe(true)
  })

  it('takes the waves that stay in the mantle from the earthquake to their stations at the ground', () => {
    for (const [part, side] of [
      ['p-waves', 1],
      ['s-waves', -1],
    ] as const)
      for (const [i, far] of [30, 60, 95].entries()) {
        const { line } = WAYS[part]![i]!
        const [first, second, last] = [line[0]!, line[1]!, line.at(-1)!]
        expect(Math.hypot(...last)).toBeCloseTo(R * 0.997, 4)
        expect(((angle(last) - (QUAKE.angle - side * far) + 540) % 360) - 180).toBeCloseTo(0, 1)
        // The line begins near the earthquake, and goes away from it
        const away = ([x, y]: readonly [number, number]) => Math.hypot(x - QUAKE.at[0], y - QUAKE.at[1])
        expect(away(first)).toBeLessThan(0.0065)
        expect(away(second)).toBeGreaterThan(away(first))
      }
  })

  it('puts the earthquake where the two plates touch', () => {
    const near = Math.min(...SLAB.map(([x, y]) => Math.hypot(x - QUAKE.at[0], y - QUAKE.at[1])))
    expect(near).toBeLessThan(0.0045)
  })

  it('takes the plate down into the mantle, but not into the core', () => {
    const depths = SLAB.map(([x, y]) => Math.hypot(x, y))
    expect(depths.at(-1)!).toBeLessThan(depths[0]!)
    expect(depths.at(-1)!).toBeGreaterThan(CORE)
  })

  it('moves the mantle in closed loops that stay in the mantle', () => {
    for (const way of WAYS['mantle-flow']!) {
      expect(way.closed).toBe(true)
      expect(deepest(way)).toBeGreaterThan(CORE)
    }
  })
})
