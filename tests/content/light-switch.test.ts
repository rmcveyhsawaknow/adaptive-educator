import { describe, expect, it } from 'vitest'
import model from '../../content/models/light-switch.json'
import {
  armAt,
  between,
  handleAt,
  lightAt,
  MEET,
  onArm,
  THICK,
  TIP,
  tipAt,
} from '../../art/study/light-switch-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 101 }, (_, i) => i / 100)
const gap = (phase: number) => onArm([MEET[0], MEET[1]], armAt(phase))[0] - MEET[0]

describe('the light switch', () => {
  it('ends a cycle where it began, with the handle down and the lamp dark', () => {
    for (const phase of [0, 1]) {
      expect(handleAt(phase)).toBe(-1)
      expect(lightAt(phase)).toBe(0)
    }
    expect(armAt(0)).toBe(armAt(1))
  })

  it('has a gap when it is off, a smaller one on the way, and none when it is on', () => {
    expect(gap(at('off'))).toBeGreaterThan(0.003)
    expect(gap(at('flip'))).toBeGreaterThan(0.0005)
    expect(gap(at('flip'))).toBeLessThan(gap(at('off')) * 0.8)
    for (const id of ['on', 'loop']) {
      expect(gap(at(id))).toBe(0)
      expect(lightAt(at(id))).toBe(1)
    }
    expect(gap(at('open'))).toBeCloseTo(gap(at('off')), 5)
  })

  it('lights the lamp only while the contacts touch', () => {
    for (const phase of phases) expect(lightAt(phase) === 1).toBe(gap(phase) < 1e-9)
  })

  it('never pushes the tip of the handle through the strip', () => {
    for (const phase of phases)
      expect(between(armAt(phase), tipAt(phase))).toBeGreaterThanOrEqual(TIP + THICK / 2 - 1e-9)
  })
})
