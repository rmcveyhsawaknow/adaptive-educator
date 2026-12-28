import { describe, expect, it } from 'vitest'
import model from '../../content/models/bean-plant.json'
import {
  dropAt,
  BLADES,
  dropSize,
  SPLIT,
  stalkOf,
  shareAt,
  STEM,
  TUBES,
  tubeAt,
  vaporSize,
  WAYS,
} from '../../art/study/bean-plant-motion'

const drops = WAYS.map((_, i) => i)
const moments = Array.from({ length: 201 }, (_, i) => i / 200)
const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const where = (id: string) => drops.map((i) => dropAt(i, at(id)).in)

describe('the way of water through the bean plant', () => {
  it('is at each step where its text says', () => {
    expect(new Set(where('soil'))).toEqual(new Set(['soil']))
    expect(new Set(where('roots'))).toEqual(new Set(['root']))
    expect(new Set(where('stem'))).toEqual(new Set(['stem']))
    expect(new Set(where('leaves'))).toEqual(new Set(['inLeaf']))
    expect(new Set(where('out'))).toEqual(new Set(['air']))
  })

  it('never jumps, and never runs back', () => {
    for (const drop of drops)
      for (const phase of moments.slice(0, -1)) {
        expect(shareAt(drop, phase + 0.005)).toBeGreaterThan(shareAt(drop, phase))
        const [a, b] = [dropAt(drop, phase).at, dropAt(drop, Math.min(phase + 0.005, 0.9999)).at]
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(0.012)
      }
  })

  it('stays inside the stem on its way up', () => {
    for (const drop of drops)
      for (const phase of moments) {
        const { in: part, at } = dropAt(drop, phase)
        if (part === 'stem') expect(Math.hypot(at[0], at[2])).toBeLessThan(STEM.inner)
      }
  })

  it('is a drop in the plant and vapor in the air, and neither when a cycle ends', () => {
    for (const drop of drops) {
      expect(dropSize(drop, at('leaves'))).toBe(1)
      expect(vaporSize(drop, at('leaves'))).toBe(0)
      expect(dropSize(drop, at('out'))).toBe(0)
      expect(vaporSize(drop, at('out'))).toBeGreaterThan(0.9)
      for (const end of [0, 1]) expect(dropSize(drop, end) + vaporSize(drop, end)).toBeCloseTo(0, 6)
    }
  })

  it('has tubes that are joined all the way from the root to each leaf', () => {
    const ring = Array.from({ length: TUBES }, (_, i) => tubeAt(i, 0))
    BLADES.forEach(({ at }, leaf) => {
      const stalk = stalkOf(leaf)
      const [x, y, z] = stalk[0]!
      expect(ring.some(([rx, , rz]) => Math.hypot(rx - x, rz - z) < 1e-9)).toBe(true)
      expect(y).toBeLessThan(STEM.top - 0.008 + 0.002)
      expect(stalk.at(-1)).toEqual(at)
    })
    expect(Math.hypot(SPLIT[0], SPLIT[2])).toBeLessThan(0.001)
  })

  it('has every drop out of the stalks and in the leaves when the text says so', () => {
    drops.forEach((drop) => {
      const { at: tip } = BLADES[WAYS[drop]!.leaf]!
      const [x, y] = dropAt(drop, at('leaves')).at
      expect(Math.hypot(x - tip[0], y - tip[1])).toBeGreaterThan(0.012)
    })
  })

  it('brings water to every leaf', () => {
    expect(new Set(WAYS.map(({ leaf }) => leaf)).size).toBe(5)
  })
})
