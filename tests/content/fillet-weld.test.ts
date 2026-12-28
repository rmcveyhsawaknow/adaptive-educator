import { describe, expect, it } from 'vitest'
import model from '../../content/models/fillet-weld.json'
import { arcAt, firstAt, leanAt, marksAt, secondAt, tacksAt } from '../../art/study/fillet-weld-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 1001 }, (_, i) => i / 1000)

describe('the fillet weld', () => {
  it('ends a cycle as it began, with two loose plates', () => {
    for (const phase of [0, 1]) {
      for (const value of [tacksAt, firstAt, secondAt, leanAt, marksAt])
        expect(value(phase)).toBeCloseTo(0, 9)
      expect(arcAt(phase)).toBe(0)
    }
  })

  it('holds the upright with tacks before the first weld', () => {
    expect(tacksAt(at('tack'))).toBe(1)
    expect(firstAt(at('tack'))).toBe(0)
    expect(leanAt(at('tack'))).toBe(0)
  })

  it('has an arc on the side that is being welded', () => {
    expect(arcAt(at('first'))).toBe(-1)
    expect(firstAt(at('first'))).toBeGreaterThan(0.5)
    expect(arcAt(at('second'))).toBe(1)
    expect(secondAt(at('second'))).toBeGreaterThan(0.8)
  })

  it('leans to the first weld while it cools, and the second one pulls it only part of the way back', () => {
    expect(firstAt(at('pull'))).toBe(1)
    expect(secondAt(at('pull'))).toBe(0)
    expect(arcAt(at('pull'))).toBe(0)
    expect(leanAt(at('pull'))).toBeCloseTo(4, 6)
    expect(leanAt(at('second'))).toBeLessThan(3)
    expect(leanAt(at('size'))).toBeCloseTo(1, 6)
  })

  it('never leans to the side of the second weld', () => {
    for (const phase of phases) expect(leanAt(phase)).toBeGreaterThanOrEqual(0)
  })

  it('shows the lines for the size only on finished welds', () => {
    expect(marksAt(at('size'))).toBe(1)
    for (const phase of phases)
      if (marksAt(phase) > 0 && phase < 0.95) expect(firstAt(phase) + secondAt(phase)).toBe(2)
  })
})
