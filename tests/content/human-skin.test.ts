import { describe, expect, it } from 'vitest'
import model from '../../content/models/human-skin.json'
import {
  gripAt,
  HAIR,
  heatAt,
  leanAt,
  messageAt,
  muscleLong,
  poolAt,
  puffAt,
  PUFFS,
  REST,
  risingAt,
  RISING,
  wideAt,
} from '../../art/study/human-skin-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const sizes = (count: number, of: (i: number, phase: number) => { size: number }, phase: number) =>
  Array.from({ length: count }, (_, i) => of(i, phase).size)

describe('the human skin', () => {
  it('ends a cycle where it began', () => {
    for (const value of [wideAt, heatAt, leanAt, muscleLong, poolAt])
      expect(value(1)).toBeCloseTo(value(0), 6)
    for (const phase of [0, 1]) expect(messageAt(0, phase).size + messageAt(1, phase).size).toBe(0)
  })

  it('sends a message before the vessels change', () => {
    expect(messageAt(0, at('sense')).size).toBe(1)
    expect(wideAt(at('sense'))).toBeCloseTo(REST, 6)
    expect(messageAt(1, 0.62).size).toBe(1)
    expect(wideAt(0.62)).toBeCloseTo(1, 6)
  })

  it('lets out more heat with wide vessels, and less with narrow ones', () => {
    expect(wideAt(at('open'))).toBeCloseTo(1, 6)
    expect(wideAt(at('narrow'))).toBeCloseTo(0, 6)
    expect(heatAt(at('open'))).toBeGreaterThan(heatAt(0) * 1.5)
    expect(heatAt(at('narrow'))).toBeLessThan(heatAt(0) / 2)
  })

  it('has sweat in the tube, on the skin and in the air while it dries, and none in the cold', () => {
    const now = at('sweat')
    expect(sizes(RISING, risingAt, now).some((size) => size > 0.5)).toBe(true)
    expect(poolAt(now)).toBeGreaterThan(0.9)
    expect(sizes(PUFFS, puffAt, now).some((size) => size > 0.5)).toBe(true)
    for (const id of ['narrow', 'upright']) {
      expect(poolAt(at(id))).toBe(0)
      expect(Math.max(...sizes(RISING, risingAt, at(id)), ...sizes(PUFFS, puffAt, at(id)))).toBe(0)
    }
  })

  it('pulls the hair upright when the muscle gets shorter, with the vessels still narrow', () => {
    expect(leanAt(at('narrow'))).toBeCloseTo(HAIR.lean, 6)
    expect(leanAt(at('upright'))).toBeCloseTo(HAIR.up, 6)
    expect(muscleLong(at('upright'))).toBeLessThan(muscleLong(0) * 0.8)
    expect(gripAt(at('upright'))[0]).toBeGreaterThan(gripAt(0)[0])
    expect(wideAt(at('upright'))).toBeCloseTo(0, 6)
  })
})
