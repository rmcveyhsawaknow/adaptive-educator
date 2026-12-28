import { describe, expect, it } from 'vitest'
import model from '../../content/models/starter-motor.json'
import { isClosed, motorAt, pinionAt, pulledAt, ringAt, TEETH } from '../../art/study/starter-motor-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const speed = (turns: (phase: number) => number, phase: number) =>
  (turns(phase + 0.001) - turns(phase - 0.001)) / 0.002

describe('the starter motor', () => {
  it('ends a cycle as it began', () => {
    expect(pulledAt(0)).toBe(0)
    expect(pulledAt(1)).toBe(0)
    expect(motorAt(1)).toBeCloseTo(4, 9)
    expect(pinionAt(1)).toBeCloseTo(6, 9)
    expect(ringAt(1)).toBeCloseTo(-1, 9)
  })

  it('pushes the gear out before the motor turns', () => {
    expect(pulledAt(at('rest'))).toBe(0)
    expect(pulledAt(at('pull'))).toBeGreaterThan(0.3)
    expect(isClosed(at('pull'))).toBe(false)
    expect(motorAt(at('pull'))).toBe(0)
    expect(isClosed(at('contact'))).toBe(true)
    for (let phase = 0; phase < 0.8; phase += 0.005) if (motorAt(phase) > 0) expect(pulledAt(phase)).toBe(1)
  })

  it('keeps the teeth of the pinion and the ring gear together while they touch', () => {
    for (let phase = 0; phase <= 0.88; phase += 0.005)
      expect(-ringAt(phase) * TEETH.ring).toBeCloseTo(pinionAt(phase) * TEETH.pinion, 6)
  })

  it('drives the engine first, and lets the pinion run ahead when the engine runs', () => {
    expect(speed(pinionAt, at('crank'))).toBeCloseTo(speed(motorAt, at('crank')), 6)
    expect(speed(ringAt, at('crank'))).toBeCloseTo(-speed(motorAt, at('crank')) / 6, 6)
    expect(speed(pinionAt, at('fires'))).toBeGreaterThan(speed(motorAt, at('fires')) * 1.5)
  })

  it('lets go when the key is off', () => {
    expect(pulledAt(at('back'))).toBe(0)
    expect(speed(motorAt, at('back'))).toBe(0)
  })
})
