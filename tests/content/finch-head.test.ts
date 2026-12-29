import { describe, expect, it } from 'vitest'
import {
  follows,
  jaw,
  JOINT,
  muscle,
  onJaw,
  PULLS,
  REACH,
  seed,
  SEED,
  SEED_HALF,
  TOUCH,
  WIDE,
} from '../../art/study/finch-head-motion'
import model from '../../content/models/finch-head.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the head of the finch', () => {
  it('starts and ends with the beak closed', () => {
    expect(jaw(0)).toEqual({ down: 0, up: 0 })
    expect(jaw(1).down).toBeCloseTo(0)
  })

  it('is open widest before the seed is held', () => {
    expect(jaw(at('open')).down).toBeCloseTo(WIDE)
    expect(jaw(at('hold')).down).toBeCloseTo(TOUCH)
    expect(jaw(at('bite')).down).toBeCloseTo(TOUCH)
  })

  it('puts the seed twice as far from the joint as the pull, and shows half the force there', () => {
    expect(SEED[0] / PULLS[0]).toBe(REACH)
    const [setting, reading] = [model.settings[0]!, model.readings[0]!]
    expect(reading.to).toBe(setting.max / REACH)
  })

  it('lets the seed rest on the lower beak while it is held', () => {
    const [x, y] = onJaw([SEED[0], SEED[1] + SEED_HALF], TOUCH)
    expect(seed(at('hold')).at[0]).toBeCloseTo(x)
    expect(seed(at('hold')).at[1]).toBeCloseTo(y)
    expect(x).toBeGreaterThan(JOINT[0])
  })

  it('makes the muscle long when the beak is open, and thickest at the bite', () => {
    expect(muscle(at('open')).long).toBeGreaterThan(muscle(0).long)
    expect(muscle(at('bite')).thick).toBeGreaterThan(muscle(at('hold')).thick)
  })

  it('breaks the shell only after the bite', () => {
    expect(seed(at('bite')).apart).toBe(0)
    expect(seed(at('crack')).apart).toBeGreaterThan(0)
    expect(seed(at('crack')).kernel).toBe(1)
  })

  it('moves the skin of the chin, but not of the head and neck', () => {
    expect(follows(0.01, 0.09)).toBe(1)
    expect(follows(0.01, 0.14)).toBe(0)
    expect(follows(-0.03, 0.03)).toBe(0)
  })
})
