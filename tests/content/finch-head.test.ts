import { describe, expect, it } from 'vitest'
import {
  ASIDE,
  follows,
  HOLDS,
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

  it('takes the halves of the shell out past the beak before they drop, and closes the beak on nothing', () => {
    for (let phase = 0; phase <= 1; phase += 0.005) {
      const { aside, drop, shell, kernel } = seed(phase)
      // The beak is less than 2 cm wide to each side, and a half with its spines reaches 2.2 cm.
      if (drop > 0) expect(aside).toBeGreaterThan(0.042)
      if (phase > at('hold') && jaw(phase).down < TOUCH - 0.001) {
        expect(kernel).toBeCloseTo(0)
        if (shell > 0) expect(aside).toBeGreaterThan(0.042)
      }
    }
  })

  it('keeps the closing muscle away from the eye', () => {
    const eye = [-0.022, 0.146, 0.0375]
    for (const { at: phase } of model.steps) {
      const { way } = muscle(phase)
      for (let t = 0; t <= 1; t += 0.05) {
        const place = [HOLDS[0] + way[0] * t, HOLDS[1] + way[1] * t, ASIDE.skull + way[2] * t]
        expect(Math.hypot(...place.map((v, i) => v - eye[i]!))).toBeGreaterThan(0.0245)
      }
    }
  })

  it('moves the skin of the chin, but not of the head and neck', () => {
    expect(follows(0.01, 0.09)).toBe(1)
    expect(follows(0.01, 0.14)).toBe(0)
    expect(follows(-0.03, 0.03)).toBe(0)
  })
})
