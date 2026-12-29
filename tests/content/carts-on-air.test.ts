import { describe, expect, it } from 'vitest'
import { build } from '../../art/study/carts-on-air'
import {
  backSpringAt,
  blueAt,
  CART,
  END,
  GATES,
  isBroken,
  LAUNCH,
  momentum,
  redAt,
  SPEED,
  SQUEEZE,
  squeezeAt,
  START,
  TIMES,
  TOUCH,
} from '../../art/study/carts-on-air-motion'
import model from '../../content/models/carts-on-air.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const speed = (where: (phase: number) => number, phase: number) =>
  (where(phase + 1e-6) - where(phase - 1e-6)) / 2e-6

describe('the carts on air', () => {
  it('keeps the momentum the same while the carts meet, and the energy before and after', () => {
    const { loose, meets, parts, brakes } = TIMES
    for (let phase = loose + 0.002; phase < brakes; phase += 0.002)
      expect(speed(redAt, phase) + speed(blueAt, phase), `${phase}`).toBeCloseTo(SPEED, 2)
    for (const phase of [loose + 0.01, meets - 0.001]) {
      expect(speed(redAt, phase)).toBeCloseTo(SPEED, 5)
      expect(speed(blueAt, phase)).toBe(0)
    }
    expect(speed(redAt, parts + 0.001)).toBe(0)
    expect(speed(blueAt, parts + 0.001)).toBeCloseTo(SPEED, 5)
  })

  it('presses the springs by as much as the carts come closer', () => {
    for (let phase = TIMES.meets; phase < TIMES.parts; phase += 0.004)
      expect(blueAt(phase) - redAt(phase)).toBeCloseTo(TOUCH - squeezeAt(phase), 9)
    expect(squeezeAt((TIMES.meets + TIMES.parts) / 2)).toBeCloseTo(SQUEEZE, 9)
    expect(backSpringAt(0)).toBe(LAUNCH)
    expect(backSpringAt(TIMES.meets)).toBe(0)
  })

  it('moves without a jump, and ends as it began', () => {
    for (const where of [redAt, blueAt]) {
      for (let i = 1; i <= 1000; i++)
        expect(Math.abs(where(i / 1000) - where((i - 1) / 1000)), `${i}`).toBeLessThan(0.003)
      expect(where(1)).toBeCloseTo(where(0), 9)
    }
    expect(blueAt(TIMES.stands)).toBeCloseTo(END, 9)
  })

  it('shows at each step what its text says', () => {
    expect(redAt(at('float'))).toBe(START.red)
    expect(isBroken(at('first-gate'), GATES.red)).toBe(true)
    expect(squeezeAt(at('meet')) / SQUEEZE).toBeGreaterThan(0.95)
    expect(isBroken(at('second-gate'), GATES.blue)).toBe(true)
    expect(isBroken(at('second-gate'), GATES.red)).toBe(false)
    expect(speed(redAt, at('second-gate'))).toBe(0)
  })

  it('breaks each light for the same time', () => {
    const count = (gate: number) =>
      Array.from({ length: 9000 }, (_, i) => i / 10000).filter((phase) => isBroken(phase, gate)).length
    expect(Math.abs(count(GATES.red) - count(GATES.blue))).toBeLessThanOrEqual(2)
  })

  it('keeps the loose spring of the blue cart clear of the stop', () => {
    const stop = -START.red + CART.half + CART.spring - LAUNCH
    for (let i = 0; i <= 1000; i++) expect(blueAt(i / 1000) + CART.half + CART.spring).toBeLessThan(stop)
    expect(speed(blueAt, at('compare'))).toBeCloseTo(SPEED, 5)
    expect(isBroken(at('compare'), GATES.blue)).toBe(false)
  })

  it('never lets the carts touch each other', () => {
    const { pose } = build('low')
    for (let i = 0; i <= 200; i++) {
      const poses = pose!(i / 200)
      expect(poses['blue-cart']!.position!.x - poses['red-cart']!.position!.x).toBeGreaterThan(0.05)
    }
  })

  it('gives the momentum that its reading shows', () => {
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(reading.from).toBeCloseTo(momentum(setting.min), 6)
    expect(reading.to).toBeCloseTo(momentum(setting.max), 6)
  })
})
