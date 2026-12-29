import { describe, expect, it } from 'vitest'
import model from '../../content/models/oil-lamp.json'
import { dropAt, DROPS, flameAt, isPouring, LEFT, oilAt } from '../../art/study/oil-lamp-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 1001 }, (_, i) => i / 1000)
const climbing = (phase: number) =>
  Array.from({ length: DROPS }, (_, i) => dropAt(phase, i)).filter((way) => way !== undefined).length

describe('the oil lamp', () => {
  it('starts and ends empty, with no flame', () => {
    for (const phase of [0, at('empty'), 1]) {
      expect(oilAt(phase)).toBe(0)
      expect(flameAt(phase)).toBe(0)
      expect(climbing(phase)).toBe(0)
    }
  })

  it('gets fuller only while oil is poured in', () => {
    expect(isPouring(at('fill'))).toBe(true)
    for (const [i, phase] of moments.entries())
      if (i && oilAt(phase) > oilAt(moments[i - 1]!)) expect(isPouring(moments[i - 1]!)).toBe(true)
  })

  it('soaks the wick before the flame burns', () => {
    expect(oilAt(at('soak'))).toBe(1)
    expect(climbing(at('soak'))).toBeGreaterThan(0)
    expect(flameAt(at('soak'))).toBe(0)
    expect(flameAt(at('light'))).toBeGreaterThan(0.8)
  })

  it('uses up oil while it burns, and never burns without oil', () => {
    expect(oilAt(at('low'))).toBeLessThan(oilAt(at('light')) - 0.4)
    for (const phase of moments) if (flameAt(phase) > 0) expect(oilAt(phase)).toBeGreaterThanOrEqual(LEFT)
  })
})
