import { describe, expect, it } from 'vitest'
import model from '../../content/models/pencil.json'
import {
  bandAway,
  bandPlace,
  coneAt,
  leadAway,
  paintedAt,
  PENCIL,
  placeOf,
  pointedAt,
  topAway,
} from '../../art/study/pencil-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const state = (phase: number) => ({
  lead: leadAway(phase),
  top: topAway(phase),
  paint: paintedAt(phase),
  band: bandAway(phase),
  point: pointedAt(phase),
})

describe('the pencil', () => {
  it('is whole at both ends of a cycle', () => {
    for (const phase of [0, 1])
      expect(state(phase)).toEqual({ lead: 0, top: 0, paint: 1, band: 0, point: 1 })
  })

  it('has at each step what its text says', () => {
    expect(state(at('parts'))).toEqual({ lead: 1, top: 1, paint: 0, band: 1, point: 0 })
    expect(state(at('core'))).toEqual({ lead: 0, top: 1, paint: 0, band: 1, point: 0 })
    expect(state(at('glue'))).toEqual({ lead: 0, top: 0, paint: 0, band: 1, point: 0 })
    expect(paintedAt(at('coat'))).toBeGreaterThan(0.3)
    expect(paintedAt(at('coat'))).toBeLessThan(0.8)
    expect(state(at('end'))).toEqual({ lead: 0, top: 0, paint: 1, band: 0, point: 0 })
    expect(state(at('point'))).toEqual({ lead: 0, top: 0, paint: 1, band: 0, point: 1 })
  })

  it('has a point that ends where the lead ends', () => {
    expect(coneAt(PENCIL.right)).toBe(0)
    expect(coneAt(PENCIL.slope)).toBeCloseTo(PENCIL.radius, 9)
    expect(placeOf(coneAt(0.12))).toBeCloseTo(0.12, 9)
  })

  it('takes the band around the wood, not through it', () => {
    for (let way = 0; way <= 1; way += 0.01) {
      const [x, y] = bandPlace(way, 0.045, 0.07)
      // The right edge of the band lies at -0.128 on the pencil, and the band is about 0.024 thick from its middle.
      const beside = x - 0.128 < PENCIL.left
      if (way > 0.4) expect(beside || y < -PENCIL.radius - 0.024).toBe(true)
    }
    expect(Math.hypot(...bandPlace(0, 0.045, 0.07))).toBe(0)
  })
})
