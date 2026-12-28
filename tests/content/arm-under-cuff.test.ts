import { describe, expect, it } from 'vitest'
import model from '../../content/models/arm-under-cuff.json'
import {
  bloodAt,
  cuffAt,
  dropAt,
  DROPS,
  flowAt,
  LOWER,
  openAt,
  PINCH,
  soundAt,
  swellAt,
  UPPER,
} from '../../art/study/arm-under-cuff-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** Every moment while the air is let out, from the closed artery to an almost empty cuff. */
const falling = Array.from({ length: 2000 }, (_, i) => at('closed') + (i / 2000) * (0.86 - at('closed')))

describe('the arm under a cuff', () => {
  it('ends a cycle where it began', () => {
    for (const value of [cuffAt, bloodAt, openAt, soundAt, swellAt])
      expect(value(1)).toBeCloseTo(value(0), 6)
    for (let i = 0; i < DROPS; i++) expect(dropAt(i, 1).along).toBeCloseTo(dropAt(i, 0).along, 6)
  })

  it('shuts the artery and stops the blood when the cuff presses harder', () => {
    expect(cuffAt(at('closed'))).toBeGreaterThan(UPPER)
    expect(openAt(at('closed'))).toBe(0)
    expect(soundAt(at('closed'))).toBe(0)
    expect(flowAt(at('closed') + 0.02)).toBeCloseTo(flowAt(at('closed')), 6)
    for (let i = 0; i < DROPS; i++) {
      const { along, size } = dropAt(i, at('closed'))
      if (along > PINCH.from + 0.05 && along < PINCH.to - 0.05) expect(size).toBe(0)
    }
  })

  it('gives the first tap at the upper number', () => {
    expect(Math.abs(cuffAt(at('first')) - UPPER)).toBeLessThan(2)
    expect(soundAt(at('first'))).toBeGreaterThan(0.9)
    const first = falling.find((phase) => soundAt(phase) > 0.1)!
    expect(Math.abs(cuffAt(first) - UPPER)).toBeLessThan(5)
  })

  it('shuts it again between the beats', () => {
    expect(openAt(at('between'))).toBe(0)
    expect(soundAt(at('between'))).toBe(0)
    expect(cuffAt(at('between'))).toBeGreaterThan(LOWER)
    expect(cuffAt(at('between'))).toBeLessThan(UPPER)
  })

  it('gives the last tap at the lower number, and stays open after it', () => {
    const last = falling.findLast((phase) => soundAt(phase) > 0.1)!
    expect(Math.abs(cuffAt(last) - LOWER)).toBeLessThan(3)
    expect(cuffAt(at('silent'))).toBeLessThan(LOWER)
    for (const phase of falling.filter((phase) => cuffAt(phase) < LOWER - 0.2)) {
      expect(openAt(phase)).toBeGreaterThan(0.95)
      expect(soundAt(phase)).toBe(0)
    }
  })
})
