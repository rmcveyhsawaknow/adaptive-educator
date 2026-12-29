import { describe, expect, it } from 'vitest'
import model from '../../content/models/sewing-machine.json'
import {
  barAt,
  BEFORE,
  BEHIND,
  CATCH,
  clothAt,
  dogAt,
  eyeAt,
  HOOK,
  hookAt,
  LEVER,
  leverAt,
  loopAt,
  NEEDLE,
  NEEDLE_R,
  pinAt,
  RING,
  ROUND,
  SHAFT,
  shaftAt,
  STITCH,
  TIGHT,
  TOOTH,
  TOP,
} from '../../art/study/sewing-machine-motion'

const every = Array.from({ length: 201 }, (_, i) => i / 200)
const step = (id: string) => model.steps.find((one) => one.id === id)!.at
/** The top of the two layers of cloth. */
const CLOTH = TOP + 0.0024

describe('the sewing machine', () => {
  it('keeps the link between crank and needle bar at one length', () => {
    for (const phase of every) {
      const [x, y] = pinAt(phase)
      expect(Math.hypot(x, y - barAt(phase))).toBeCloseTo(SHAFT.link, 9)
    }
  })

  it('catches the loop just after the needle has begun to rise', () => {
    expect(eyeAt(CATCH)).toBeGreaterThan(Math.min(...every.map(eyeAt)))
    expect(eyeAt(CATCH + 0.01)).toBeGreaterThan(eyeAt(CATCH))
    // The point of the hook passes a little above the eye
    const point = HOOK.y + HOOK.r
    expect(point - eyeAt(CATCH)).toBeGreaterThan(0)
    expect(point - eyeAt(CATCH)).toBeLessThan(0.004)
    expect(Math.cos(hookAt(CATCH))).toBeCloseTo(1, 9)
  })

  it('takes the loop around the bobbin and back up to the cloth', () => {
    const [x, y] = loopAt(ROUND)!
    expect(y).toBeLessThan(HOOK.y - HOOK.bobbin)
    expect(Math.abs(x)).toBeLessThan(0.001)
    for (const phase of every) {
      const loop = loopAt(phase)
      if (loop && phase < ROUND) expect(Math.hypot(loop[0], loop[1] - HOOK.y)).toBeGreaterThan(HOOK.bobbin)
    }
    expect(loopAt(TIGHT)![1]).toBeCloseTo(TOP, 4)
    expect(loopAt(0.1)).toBeNull()
  })

  it('turns the hook behind the needle, with the loop on both sides of the bobbin', () => {
    expect(RING.front).toBeLessThan(-NEEDLE_R)
    expect(BEFORE).toBeGreaterThan(NEEDLE_R)
    expect(BEHIND).toBeLessThan(RING.back)
  })

  it('gives thread to the hook, and then pulls it back', () => {
    expect(leverAt(ROUND)).toBeCloseTo(LEVER.low, 3)
    expect(leverAt(0.95)).toBeCloseTo(LEVER.high, 6)
  })

  it('moves the cloth only while the needle is out of it and the teeth push from below', () => {
    for (const phase of every) {
      const moves = Math.abs(clothAt(phase + 0.002) - clothAt(phase - 0.002)) > 1e-7
      if (!moves) continue
      expect(eyeAt(phase) - NEEDLE.tip).toBeGreaterThan(CLOTH)
      expect(dogAt(phase)[1] + TOOTH).toBeGreaterThan(0)
      // The teeth press on the lower cloth, but do not go through it
      expect(dogAt(phase)[1] + TOOTH).toBeLessThan(0.0011)
    }
    expect(clothAt(1)).toBeCloseTo(-STITCH, 9)
  })

  it('shows in each step what its text says', () => {
    expect(eyeAt(step('down'))).toBeLessThan(TOP)
    expect(eyeAt(step('down') + 0.01)).toBeLessThan(eyeAt(step('down')))
    expect(Math.abs(step('catch') - CATCH)).toBeLessThan(0.03)
    expect(loopAt(step('around'))![1]).toBeLessThan(HOOK.y)
    expect(leverAt(step('tight'))).toBeGreaterThan((LEVER.low + LEVER.high) / 2)
    expect(clothAt(step('feed'))).toBeLessThan(-STITCH / 4)
  })

  it('ends the cycle as it began, with the hook turning twice', () => {
    expect(eyeAt(1)).toBeCloseTo(eyeAt(0), 9)
    expect(leverAt(1)).toBeCloseTo(leverAt(0), 6)
    expect(dogAt(1)[0]).toBeCloseTo(dogAt(0)[0], 6)
    expect(hookAt(1) - hookAt(0)).toBeCloseTo(2 * (shaftAt(1) - shaftAt(0)), 9)
  })
})
