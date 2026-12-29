import { describe, expect, it } from 'vitest'
import model from '../../content/models/wind-turbine.json'
import {
  AIR,
  airAt,
  anglesAt,
  arrowSize,
  featherAt,
  RATIO,
  speedAt,
  TEETH,
  turnsAt,
} from '../../art/study/wind-turbine-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the wind turbine', () => {
  it('ends a cycle where it began', () => {
    expect(turnsAt(0)).toBe(0)
    expect(turnsAt(1)).toBeCloseTo(1, 9)
    expect(Number.isInteger(RATIO)).toBe(true)
    expect(featherAt(0)).toBe(0)
    expect(featherAt(1)).toBe(0)
    expect(arrowSize(0)).toBeLessThan(0.05)
    expect(arrowSize(1)).toBeLessThan(0.05)
  })

  it('has gears that fit into each other', () => {
    expect(TEETH.ring).toBe(TEETH.sun + 2 * TEETH.planet)
    // Three planets fit at equal distances
    expect((TEETH.ring + TEETH.sun) % 3).toBe(0)
  })

  it('moves teeth at the same speed where two gears touch', () => {
    const { arms, planet, sun, pinion } = anglesAt(0.3)
    const middle = (arms * (TEETH.sun + TEETH.planet)) / 2
    expect(middle - (planet * TEETH.planet) / 2).toBeCloseTo((sun * TEETH.sun) / 2, 9)
    // The ring stands still
    expect(middle + (planet * TEETH.planet) / 2).toBeCloseTo(0, 9)
    expect(sun * TEETH.wheel).toBeCloseTo(-pinion * TEETH.pinion, 9)
  })

  it('makes the generator turn 12 times as fast, as the text says', () => {
    expect(RATIO).toBe(12)
    expect(anglesAt(0.4).pinion / anglesAt(0.4).arms).toBeCloseTo(-12, 9)
  })

  it('runs at full speed at each step but the storm, where it stands still', () => {
    for (const id of ['push', 'turn', 'speed-up', 'generate']) expect(speedAt(at(id))).toBe(1)
    expect(featherAt(at('storm'))).toBe(1)
    expect(speedAt(at('storm'))).toBe(0)
  })

  it('slows the air at the blades', () => {
    const pace = (part: number) => airAt(part + 0.01) - airAt(part)
    expect(airAt(0)).toBe(AIR.from)
    expect(pace(0.02)).toBeGreaterThan(1.8 * pace(0.9))
  })
})
