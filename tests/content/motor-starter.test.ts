import { describe, expect, it } from 'vitest'
import model from '../../content/models/motor-starter.json'
import {
  bentAt,
  coilAt,
  FRAMES,
  isClosed,
  isTooMuch,
  isTripped,
  openAt,
  pulledAt,
  TRIP,
  WHEN,
} from '../../art/study/motor-starter-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const all = Array.from({ length: FRAMES + 1 }, (_, i) => i / FRAMES)

describe('the motor starter', () => {
  it('closes its contacts only while the coil has current', () => {
    for (const phase of all) if (isClosed(phase) && phase !== WHEN.trip) expect(coilAt(phase)).toBe(true)
  })

  it('takes the current of the coil away when the relay trips, and lets go', () => {
    expect(coilAt(WHEN.trip)).toBe(false)
    expect(pulledAt(WHEN.trip + 0.03)).toBeCloseTo(0, 9)
    for (const phase of all) if (isTripped(phase)) expect(coilAt(phase)).toBe(false)
  })

  it('bends the strips only after too much current, and opens the small contact when they are far enough', () => {
    expect(bentAt(WHEN.tooMuch)).toBe(0)
    expect(bentAt(WHEN.trip)).toBeCloseTo(TRIP, 9)
    for (const phase of all) if (bentAt(phase) > 0) expect(phase).toBeGreaterThan(WHEN.tooMuch)
  })

  it('keeps the small trip contact closed while the coil has current', () => {
    for (const phase of all) expect(openAt(phase)).toBe(isTripped(phase) ? 1 : 0)
    for (const phase of all) if (coilAt(phase)) expect(openAt(phase)).toBe(0)
  })

  it('stays off after the trip until it is reset, also when the strips are straight again', () => {
    expect(bentAt(WHEN.reset - 1 / FRAMES)).toBeLessThan(0.01)
    expect(isTripped(WHEN.reset - 1 / FRAMES)).toBe(true)
    expect(coilAt(WHEN.reset)).toBe(false)
  })

  it('ends a cycle in the state in which it began', () => {
    expect([pulledAt(1), bentAt(1), isTripped(1)]).toEqual([pulledAt(0), bentAt(0), isTripped(0)])
  })

  it('shows in each step what its text says', () => {
    const seen = (id: string) => {
      const phase = at(id)
      return [coilAt(phase), isClosed(phase), isTooMuch(phase), isTripped(phase)]
    }
    expect(seen('springs-hold-off')).toEqual([false, false, false, false])
    expect(seen('magnet-pulls')).toEqual([true, true, false, false])
    expect(seen('holds-itself')).toEqual([true, true, false, false])
    expect(seen('too-much-current')).toEqual([true, true, true, false])
    expect(seen('relay-trips')).toEqual([false, false, false, true])
  })

  it('changes at once only on a frame', () => {
    for (const moment of Object.values(WHEN)) expect((moment * FRAMES) % 1).toBeCloseTo(0, 6)
  })
})
