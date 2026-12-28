import { describe, expect, it } from 'vitest'
import model from '../../content/models/the-moon.json'
import {
  BASINS,
  basinAt,
  CORE,
  craterAt,
  CRATERS,
  crustAt,
  crustNow,
  crystalsAt,
  FAR_CRUST,
  fullAt,
  INNER_CORE,
  meltAt,
  NEAR_CRUST,
  piecesAt,
  RINGS,
  rockAt,
  SOLID,
  SOFT,
  wayUpAt,
} from '../../art/study/moon-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const rings = Array.from({ length: RINGS }, (_, ring) => ring)

describe('the Moon', () => {
  it('has layers as thick as its sources say', () => {
    const km = (share: number) => Math.round(share * 1740)
    expect([INNER_CORE, CORE - INNER_CORE, NEAR_CRUST, FAR_CRUST].map(km)).toEqual([240, 90, 40, 60])
    expect(crustAt([1, 0, 0])).toBeCloseTo(NEAR_CRUST)
    expect(crustAt([-1, 0, 0])).toBeCloseTo(FAR_CRUST)
    expect(SOFT).toBeGreaterThan(CORE)
  })

  it('never has a hole through its crust', () => {
    for (const { at: way } of [...BASINS, ...CRATERS])
      expect(basinAt(way) + craterAt(way)).toBeLessThan(crustAt(way))
  })

  it('has most of its plains on the side that faces Earth', () => {
    expect(BASINS.filter((basin) => basin.at[0] > 0).length).toBeGreaterThan(BASINS.length / 2)
  })

  it('lets light crystals rise before there is a crust', () => {
    const now = at('melted')
    expect(meltAt(now)).toBeLessThan(0.1)
    expect(crustNow(now).there).toBe(false)
    expect(rings.filter((ring) => crystalsAt(ring, now)).length).toBeGreaterThan(1)
    for (const ring of rings) {
      const way = Array.from({ length: 100 }, (_, i) => crystalsAt(ring, i / 100)).filter(
        (one) => one !== undefined,
      )
      expect(way).toEqual([...way].sort((a, b) => a - b))
    }
  })

  it('has a crust over the melted rock, and no basin yet', () => {
    const now = crustNow(at('crust-forms'))
    expect(now.there).toBe(true)
    expect(now.noBasin).toBe(1)
    expect(now.grown).toBeGreaterThan(0.5)
    expect(meltAt(at('crust-forms'))).toBeLessThan(1)
  })

  it('has no melted rock left from the moment on when the shapes change over', () => {
    expect(meltAt(SOLID)).toBe(1)
    expect(meltAt(SOLID - 0.001)).toBeLessThan(1)
  })

  it('has a basin after the hit, and lava only later', () => {
    const now = at('hit')
    expect(rockAt(now)).toBeUndefined()
    expect(piecesAt(now)).toBeGreaterThan(0)
    expect(crustNow(now).noBasin).toBe(0)
    expect(fullAt(now)).toBe(0)
    expect(wayUpAt(now)).toBe(0)
    expect(crustNow(at('lava-rises')).noCraters).toBe(0)
    expect(fullAt(at('lava-rises'))).toBe(1)
    expect(wayUpAt(at('lava-rises'))).toBeGreaterThan(0.9)
  })

  it('ends and starts with the Moon of today', () => {
    for (const phase of [0, at('today'), 1]) {
      expect(crustNow(phase)).toEqual({ there: true, grown: 1, noBasin: 0, noCraters: 0 })
      expect(meltAt(phase)).toBe(1)
      expect(wayUpAt(phase)).toBe(0)
    }
  })
})
