import { describe, expect, it } from 'vitest'
import model from '../../content/models/back-under-load.json'
import {
  aidAt,
  bentAt,
  liftAt,
  loadAt,
  placeAt,
  pressedAt,
  pullAt,
  REACH,
  reachAt,
  shapesAt,
} from '../../art/study/back-under-load-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const all = Array.from({ length: 1001 }, (_, i) => i / 1000)

describe('the lower back under a load', () => {
  it('ends a cycle where it began', () => {
    for (const value of [loadAt, aidAt, bentAt, pullAt, placeAt, pressedAt])
      expect(value(1)).toBeCloseTo(value(0), 6)
  })

  it('pulls with as many weights as the box is steps away', () => {
    expect(pullAt(at('rest'))).toBe(0)
    expect(pullAt(at('close'))).toBeCloseTo(REACH.close, 6)
    expect(pullAt(at('far'))).toBeCloseTo(REACH.far, 6)
    expect(model.steps.find(({ id }) => id === 'close')!.body).toContain(`${REACH.close} times`)
    expect(model.steps.find(({ id }) => id === 'far')!.body).toContain(`${REACH.far} times`)
    for (const phase of all.filter((phase) => loadAt(phase) === 1 && liftAt(phase) === 0))
      expect(pullAt(phase)).toBeCloseTo(reachAt(phase), 6)
  })

  it('presses the discs harder the farther away the box is, and most when bent', () => {
    const order = ['rest', 'close', 'far', 'bent'].map((id) => pressedAt(at(id)))
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(new Set(order).size).toBe(4)
    expect(bentAt(at('far'))).toBe(0)
    expect(bentAt(at('bent'))).toBe(1)
  })

  it('takes the load off the back before the trunk stands up', () => {
    const upAgain = all.find((phase) => phase > at('bent') && bentAt(phase) < 0.999)!
    expect(aidAt(upAgain)).toBe(1)
    expect(liftAt(upAgain)).toBeGreaterThan(0.99)
    expect(pullAt(at('lift'))).toBe(0)
    expect(bentAt(at('lift'))).toBe(0)
    expect(placeAt(at('lift'))).toBe(0)
  })

  it('moves without a jump', () => {
    for (let i = 1; i < all.length; i++) {
      expect(Math.abs(placeAt(all[i]!) - placeAt(all[i - 1]!))).toBeLessThan(0.08)
      expect(shapesAt(all[i]!).reduce((sum, n) => sum + n, 0)).toBeLessThanOrEqual(1.000001)
    }
  })
})
