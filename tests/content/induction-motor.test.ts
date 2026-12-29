import { describe, expect, it } from 'vitest'
import {
  BARS,
  fieldAt,
  fieldOf,
  isShown,
  MARK,
  POLES,
  RADIUS,
  rotorAt,
  SHOWN,
  SLIP,
  SLOTS,
  underPole,
} from '../../art/study/induction-motor-motion.ts'
import model from '../../content/models/induction-motor.json' with { type: 'json' }

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('induction motor', () => {
  it('turns the rotor the same way as the field, and more slowly', () => {
    for (let phase = 0.01; phase < 1; phase += 0.01) {
      expect(rotorAt(phase)).toBeGreaterThan(0)
      expect(rotorAt(phase)).toBeLessThan(fieldAt(phase))
    }
    expect(SLIP).toBeCloseTo(0.25)
  })
  it('ends where it starts', () => {
    for (const turns of [fieldAt(1), rotorAt(1)]) expect((turns / (2 * Math.PI)) % 1).toBeCloseTo(0)
  })
  it('pushes the bars with the turning under every pole, with currents that alternate', () => {
    for (let pole = 0; pole < POLES; pole++) {
      expect(underPole(pole).push).toBe(1)
      expect(fieldOf(pole)).toBe(-fieldOf(pole + 1))
      expect(underPole(pole).current).toBe(-underPole(pole + 1).current)
    }
  })
  it('shows at each step what its text says', () => {
    expect(isShown('field', at('field-turns'))).toBe(true)
    expect(isShown('currents', at('field-turns'))).toBe(false)
    expect(isShown('currents', at('bars-carry-current'))).toBe(true)
    expect(isShown('push', at('bars-carry-current'))).toBe(false)
    expect(isShown('push', at('bars-are-pushed'))).toBe(true)
    expect(isShown('field', at('falls-behind'))).toBe(true)
    // Long enough for a strip to pass the white mark
    expect(SHOWN.field[1] - at('falls-behind')).toBeGreaterThan(
      (2 * Math.PI) / (fieldAt(1) - rotorAt(1)) / POLES,
    )
    expect(isShown('air', at('stays-cool'))).toBe(true)
    for (const [from, to] of Object.values(SHOWN)) expect(from).toBeLessThan(to)
  })
  it('shows the white mark in front, clear of the strips, where the rotor falls behind', () => {
    const phase = at('falls-behind')
    const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
    const mark = rotorAt(phase) + MARK
    expect(apart(mark, 0)).toBeLessThan(0.6)
    for (let pole = 0; pole < POLES; pole++)
      expect(apart(mark, fieldAt(phase) + (2 * Math.PI * pole) / POLES)).toBeGreaterThan(0.38)
  })
  it('leaves room between rotor and stator, and fits its slots', () => {
    expect(RADIUS.bore - RADIUS.rotor).toBeGreaterThan(2)
    expect(SLOTS % (3 * POLES)).toBe(0)
    expect(BARS).not.toBe(SLOTS)
  })
  it('reads the speed of the field from the frequency and the poles', () => {
    const [setting] = model.settings
    const field = model.readings.find((r) => r.property === 'field-speed')!
    const rotor = model.readings.find((r) => r.property === 'rotor-speed')!
    expect(field.from).toBe((120 * setting!.min) / POLES)
    expect(field.to).toBe((120 * setting!.max) / POLES)
    expect(rotor.to / field.to).toBeCloseTo(0.97)
  })
})
