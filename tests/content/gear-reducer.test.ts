import { describe, expect, it } from 'vitest'
import model from '../../content/models/gear-reducer.json'
import {
  BALLS,
  cageAt,
  FRAMES,
  HIGH,
  largeAt,
  LOW,
  MODULE,
  OIL,
  PITCH,
  smallAt,
  stateAt,
  TEETH,
  WAYS,
  WHEN,
} from '../../art/study/gear-reducer-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** How far a wheel is from the place of its next tooth, from 0 to 1. */
const within = (turns: number, teeth: number) => (((turns * teeth) % 1) + 1) % 1

describe('the gearbox', () => {
  it('turns the large wheel once while the small one turns three times, the other way', () => {
    expect(TEETH.large / TEETH.small).toBe(3)
    expect(smallAt(1) - smallAt(0)).toBeCloseTo(-3 * (largeAt(1) - largeAt(0)), 9)
    expect(HIGH - LOW).toBeCloseTo(PITCH.small + PITCH.large, 9)
  })

  it('keeps a tooth of one wheel in a gap of the other', () => {
    // Where they meet, the large wheel points up and the small one down, so both have to count from there.
    for (let i = 0; i <= FRAMES; i++) {
      const phase = i / FRAMES
      const large = within(largeAt(phase), TEETH.large)
      const small = within(smallAt(phase) - 0.5, TEETH.small)
      const apart = (((large + small) % 1) + 1) % 1
      expect(Math.min(apart, 1 - apart)).toBeCloseTo(0, 6)
    }
  })

  it('ends a cycle with each ball in the place of another one', () => {
    for (const row of ['high', 'low'] as const)
      expect(Math.abs((cageAt(1)[row] * BALLS) % 1)).toBeCloseTo(0, 9)
  })

  it('dips the large wheel into the oil, and not the small one', () => {
    expect(LOW - PITCH.large - MODULE).toBeLessThan(OIL)
    expect(HIGH - PITCH.small - MODULE).toBeGreaterThan(OIL)
    for (const way of WAYS.splash) {
      expect(way[0]![1]).toBeLessThan(OIL)
      expect(way.at(-1)![1]).toBeGreaterThan(LOW)
    }
  })

  it('shows in each step what its text says', () => {
    expect(model.steps.map(({ id }) => stateAt(at(id)))).toEqual([
      'good',
      'good',
      'good',
      'clogged',
      'worn',
    ])
  })

  it('changes at once only on a frame', () => {
    for (const moment of Object.values(WHEN)) expect((moment * FRAMES) % 1).toBeCloseTo(0, 6)
  })
})
