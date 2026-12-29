import { describe, expect, it } from 'vitest'
import model from '../../content/models/solar-cell.json'
import {
  BORDER,
  electronAt,
  glowAt,
  HALF,
  holeAt,
  LAYERS,
  lightAt,
  SITES,
  weakAt,
} from '../../art/study/solar-cell-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const each = SITES.map((_, i) => i)
const heights = (phase: number) => each.map((i) => electronAt(phase, i)?.[1])

describe('the solar cell', () => {
  it('starts and ends a cycle with nothing on the way', () => {
    for (const phase of [0, 1])
      for (const i of each) {
        expect(electronAt(phase, i)).toBeUndefined()
        expect(holeAt(phase, i)).toBeUndefined()
        expect(lightAt(phase, i)).toBeUndefined()
      }
    expect(glowAt(0)).toBe(0)
    expect(glowAt(1)).toBe(0)
  })

  it('shows light and no electron at the first step', () => {
    for (const i of each) {
      expect(lightAt(at('shine'), i)).toBeDefined()
      expect(electronAt(at('shine'), i)).toBeUndefined()
    }
    expect(weakAt(at('shine'))).toBeDefined()
  })

  it('lets the weak light reach the metal at the back', () => {
    expect(weakAt(0.2399)![1]).toBeCloseTo(LAYERS.back[1], 3)
  })

  it('frees the electrons in the lower layer, and the border takes them up', () => {
    for (const y of heights(at('free'))) expect(y).toBeLessThan(BORDER)
    for (const i of each) expect(lightAt(at('free'), i)).toBeUndefined()
    for (const y of heights(at('sort'))) {
      expect(y).toBeGreaterThan(BORDER)
      expect(y).toBeLessThan(LAYERS.upper[1])
    }
    for (const i of each) expect(holeAt(at('sort'), i)![1]).toBeLessThan(BORDER)
  })

  it('has every electron in the wire or the lamp when the lamp glows', () => {
    for (const i of each) expect(electronAt(at('flow'), i)![0]).toBeGreaterThan(HALF.x)
    expect(glowAt(at('flow'))).toBe(1)
  })

  it('brings each electron back to its hole', () => {
    for (const i of each) {
      const [a, b] = [electronAt(at('meet'), i)!, holeAt(at('meet'), i)!]
      expect(Math.hypot(...a.map((n, k) => n - b[k]!))).toBeLessThan(0.012)
    }
  })
})
