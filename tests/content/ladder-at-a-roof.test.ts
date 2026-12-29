import { describe, expect, it } from 'vitest'
import model from '../../content/models/ladder-at-a-roof.json'
import {
  climberAt,
  groundStripAt,
  heightStripAt,
  leanAt,
  lengthAt,
  LIMBS,
  NEAR,
  outAt,
  RIGHT,
  ropeAt,
  rungAt,
  TOTAL,
  WORKING,
} from '../../art/study/ladder-at-a-roof-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 401 }, (_, i) => i / 400)

describe('the ladder at a roof', () => {
  it('ends a cycle where it began, too close and without marks', () => {
    for (const phase of [0, 1]) {
      expect(outAt(phase)).toBeCloseTo(NEAR, 9)
      for (const size of [groundStripAt, heightStripAt, ropeAt, climberAt]) expect(size(phase)).toBe(0)
    }
    expect(outAt(at('too-steep'))).toBeCloseTo(1.5, 9)
  })

  it('stands out by a quarter of its working length from the second step on', () => {
    for (const { id } of model.steps.slice(1)) {
      expect(outAt(at(id))).toBeCloseTo(RIGHT, 9)
      expect(lengthAt(at(id)) / outAt(at(id))).toBeCloseTo(4, 9)
    }
    const [length] = model.settings
    const [out] = model.readings
    expect(length!.value).toBe(WORKING)
    expect([out!.from, out!.to]).toEqual([length!.min / 4, length!.max / 4])
  })

  it('ends three feet above the roof edge', () => {
    expect((TOTAL - WORKING) * Math.cos(leanAt(at('above-roof')))).toBeCloseTo(3, 9)
  })

  it('shows each mark at its step', () => {
    expect(groundStripAt(at('quarter'))).toBe(1)
    expect(heightStripAt(at('above-roof'))).toBe(1)
    expect(ropeAt(at('tied'))).toBe(1)
    expect(climberAt(at('climb'))).toBe(1)
  })

  it('moves one hand or foot at a time, and only when the ladder is tied', () => {
    phases.slice(1).forEach((phase, i) => {
      const moving = LIMBS.filter((limb) => rungAt(limb, phase) > rungAt(limb, phases[i]!) + 1e-9)
      expect(moving.length).toBeLessThanOrEqual(1)
      if (moving.length) expect(ropeAt(phase)).toBe(1)
    })
  })
})
