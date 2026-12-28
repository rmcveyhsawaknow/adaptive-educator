import { describe, expect, it } from 'vitest'
import {
  BARREL,
  COOL,
  CORE,
  DROPS,
  HOT,
  NEUTRONS,
  RODS,
  SPLITS,
  VESSEL,
  dropAt,
  neutronAt,
  pieceAt,
  wholeAt,
} from '../../art/study/reactor-vessel-motion'

const moments = Array.from({ length: 200 }, (_, i) => i / 200)

describe('the particles in the reactor vessel', () => {
  it('keep every proton and neutron when a nucleus splits', () => {
    for (const split of SPLITS) {
      const free = NEUTRONS.filter(({ from }) => from === split).length
      const sum = (of: 'protons' | 'mass') => split.pieces.reduce((all, one) => all + one[of], 0)
      expect(sum('protons')).toBe(split.uranium.protons)
      expect(sum('mass') + free).toBe(split.uranium.mass + 1)
    }
  })

  it('split a nucleus only when a neutron has reached it', () => {
    for (const split of SPLITS) {
      const hit = NEUTRONS.filter(({ path }) => path.at(-1)!.at === split.at)
      expect(hit).toHaveLength(1)
      const place = neutronAt(hit[0]!, split.at - 1e-6)!
      expect(place.x).toBeCloseTo(split.place.x, 4)
      expect(place.y).toBeCloseTo(split.place.y, 4)
      expect(wholeAt(split, split.at - 1e-6)).toBeGreaterThan(0.99)
      expect(wholeAt(split, split.at)).toBe(0)
      expect(pieceAt(split, split.pieces[0]!.to, split.at - 1e-6)).toBeNull()
    }
  })

  it('show a neutron that gets slower in the water and one that ends in a control rod', () => {
    const { path } = NEUTRONS.find(({ name }) => name === 'neutron-slowed')!
    const speeds = path
      .slice(1)
      .map((to, i) => Math.hypot(to.x - path[i]!.x, to.y - path[i]!.y) / (to.at - path[i]!.at))
    expect(speeds).toEqual([...speeds].sort((a, b) => b - a))
    const caught = NEUTRONS.find(({ name }) => name === 'neutron-caught')!.path.at(-1)!
    expect(caught.y).toBeGreaterThan(RODS)
  })

  it('lead cool water down outside the barrel and hot water up inside it', () => {
    for (let i = 0; i < DROPS; i++)
      for (const phase of moments) {
        const cool = dropAt(COOL, i, phase)
        if (cool.y < 0.07 && cool.y > CORE.from) {
          expect(-cool.x).toBeGreaterThan(BARREL)
          expect(-cool.x).toBeLessThan(VESSEL)
        }
        const hot = dropAt(HOT, i, phase)
        if (hot.y < CORE.to) expect(Math.abs(hot.x)).toBeLessThan(BARREL)
      }
  })
})
