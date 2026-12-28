import { describe, expect, it } from 'vitest'
import model from '../../content/models/felt-tent.json'
import {
  bedsAt,
  crownAt,
  polesAt,
  roofFeltAt,
  smokeAt,
  wallAt,
  wallFeltAt,
} from '../../art/study/felt-tent-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
/** Which of felt, poles, crown and wall stand in their place. */
const stands = (id: string) =>
  [roofFeltAt, wallFeltAt, polesAt, crownAt, wallAt].map((part) => Number(part(at(id)).toFixed(6)))

describe('the ger', () => {
  it('comes down from the outside to the inside, and the wall comes last', () => {
    expect(stands('home')).toEqual([1, 1, 1, 1, 1])
    expect(stands('felt-off')).toEqual([0, 0, 1, 1, 1])
    expect(stands('roof-down')).toEqual([0, 0, 0, 0, 1])
    expect(stands('packed')).toEqual([0, 0, 0, 0, 0])
  })

  it('goes up again with the frame first and the felt last', () => {
    expect(stands('up-again')).toEqual([0, 0, 1, 1, 1])
    const moments = Array.from({ length: 101 }, (_, i) => 0.7 + i * 0.003)
    // The poles never hang in the air, and the felt never lies on nothing
    for (const phase of moments) {
      if (polesAt(phase) > 0.01) expect(crownAt(phase)).toBeCloseTo(1, 6)
      if (crownAt(phase) > 0.01) expect(wallAt(phase)).toBeCloseTo(1, 6)
      if (wallFeltAt(phase) > 0.01) expect(polesAt(phase)).toBeCloseTo(1, 6)
    }
  })

  it('smokes only while the felt is on', () => {
    expect(smokeAt(at('home'))).toBe(1)
    for (const id of ['felt-off', 'roof-down', 'packed', 'up-again'])
      expect(smokeAt(at(id))).toBeCloseTo(0, 9)
  })

  it('ends the cycle as it began', () => {
    for (const part of [bedsAt, crownAt, polesAt, roofFeltAt, smokeAt, wallAt, wallFeltAt])
      expect(part(1)).toBeCloseTo(part(0), 9)
  })
})
