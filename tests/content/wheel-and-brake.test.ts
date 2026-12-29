import { describe, expect, it } from 'vitest'
import model from '../../content/models/wheel-and-brake.json'
import { awayAt, looseAt, pressedAt, STAR, turnsAt, WHEN } from '../../art/study/wheel-and-brake-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const speed = (phase: number) => (turnsAt(phase + 0.0005) - turnsAt(phase - 0.0005)) / 0.001
const NUTS = [0, 1, 2, 3, 4]
const PHASES = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the car wheel', () => {
  it('ends a cycle as it began', () => {
    expect(turnsAt(1)).toBeCloseTo(3, 9)
    expect(speed(0.999)).toBeCloseTo(speed(0.001), 0)
    for (const phase of [0, 1]) {
      expect(pressedAt(phase)).toBe(0)
      expect(awayAt(phase)).toBe(0)
      for (const nut of NUTS) expect(looseAt(phase, nut)).toBeCloseTo(0, 9)
    }
  })

  it('slows down only while the pads are pressed, and stands still after it', () => {
    expect(pressedAt(at('rolling'))).toBe(0)
    expect(pressedAt(at('braking'))).toBe(1)
    expect(speed(at('braking'))).toBeLessThan(speed(at('rolling')))
    expect(speed(at('braking'))).toBeGreaterThan(0)
    expect(speed(WHEN.released)).toBeCloseTo(0, 9)
  })

  it('never turns with a loose nut, and takes the wheel off only when all nuts are off', () => {
    for (const phase of PHASES) {
      const loose = NUTS.map((nut) => looseAt(phase, nut))
      if (loose.some((one) => one > 1e-9)) expect(speed(phase), `${phase}`).toBeCloseTo(0, 6)
      if (awayAt(phase) > 0) expect(Math.min(...loose), `${phase}`).toBe(1)
    }
    expect(awayAt(at('off'))).toBe(1)
  })

  it('never tightens two nuts in a row that are neighbors', () => {
    expect([...STAR].sort()).toEqual(NUTS)
    STAR.slice(1).forEach((nut, i) => expect([2, 3]).toContain((nut - STAR[i]! + 5) % 5))
    const tight = NUTS.filter((nut) => looseAt(at('star'), nut) < 1e-9)
    expect(tight).toEqual([0, 2])
    for (const nut of NUTS) expect(looseAt(at('tight'), nut)).toBeCloseTo(0, 9)
  })
})
