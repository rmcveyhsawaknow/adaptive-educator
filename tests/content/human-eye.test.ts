import { describe, expect, it } from 'vitest'
import model from '../../content/models/human-eye.json'
import {
  lampAt,
  OUTER,
  outerAt,
  PUPIL,
  pupilAt,
  signalAt,
  SIGNALS,
  strongAt,
  toAppleAt,
  toIrisAt,
  toRetinaAt,
} from '../../art/study/human-eye-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const signals = (phase: number) =>
  Array.from({ length: SIGNALS }, (_, i) => signalAt(i, phase)).filter((place) => place >= 0).length

describe('the human eye', () => {
  it('sends the light from the lamp to the apple and only then to the eye', () => {
    const order = [lampAt, toAppleAt, toIrisAt, toRetinaAt]
    for (let n = 0; n <= 900; n++)
      for (let i = 1; i < order.length; i++)
        if (order[i]!(n / 1000) > 0) expect(order[i - 1]!(n / 1000)).toBeCloseTo(1, 2)
    expect(toIrisAt(at('bounce'))).toBe(1)
    expect(toRetinaAt(at('in'))).toBe(0)
    expect(toRetinaAt(at('focus'))).toBe(1)
    expect(outerAt(at('focus'))).toBe(1)
  })

  it('sends a message only after the light is on the retina', () => {
    for (let n = 0; n <= 1000; n++)
      if (signals(n / 1000) > 0) expect(toRetinaAt(n / 1000)).toBeGreaterThan(0.99)
    expect(signals(at('message'))).toBe(SIGNALS)
  })

  it('makes the pupil small in strong light, so that the outer light stops at the iris', () => {
    expect(PUPIL.small).toBeLessThan(OUTER)
    expect(PUPIL.wide).toBeGreaterThan(OUTER)
    expect(strongAt(at('bright'))).toBe(1)
    expect(pupilAt(at('bright'))).toBeCloseTo(PUPIL.small, 9)
    expect([toRetinaAt(at('bright')), outerAt(at('bright'))]).toEqual([1, 0])
  })

  it('ends the cycle as it began', () => {
    expect(pupilAt(1)).toBeCloseTo(pupilAt(0), 9)
    for (const amount of [lampAt, toAppleAt, toIrisAt, toRetinaAt, strongAt]) expect(amount(1)).toBe(0)
  })
})
