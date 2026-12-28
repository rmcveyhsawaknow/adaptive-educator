import { describe, expect, it } from 'vitest'
import model from '../../content/models/mig-gun.json'
import {
  arcAt,
  END,
  flowAt,
  gunAt,
  onGun,
  pressedAt,
  puddleAt,
  rippleAt,
  RIPPLES,
  rippleX,
  START,
} from '../../art/study/mig-gun-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const solid = (phase: number) =>
  Array.from({ length: RIPPLES }, (_, i) => rippleAt(i, phase)).filter((n) => n > 0.9)

describe('the MIG gun', () => {
  it('ends a cycle where it began', () => {
    for (const phase of [0, 1]) {
      for (const value of [pressedAt, flowAt, arcAt, puddleAt]) expect(value(phase)).toBeCloseTo(0, 6)
      expect(gunAt(phase).x).toBeCloseTo(START, 6)
      expect(gunAt(phase).lift).toBeCloseTo(0, 6)
      expect(solid(phase)).toHaveLength(0)
    }
  })

  it('brings wire and gas before the arc, and the arc before the puddle', () => {
    expect([pressedAt(at('press')), flowAt(at('press')), arcAt(at('press'))]).toEqual([1, 1, 0])
    expect(arcAt(at('arc'))).toBe(1)
    expect(puddleAt(at('arc'))).toBeLessThan(0.2)
    expect(puddleAt(at('melt'))).toBe(1)
    expect(solid(at('melt'))).toHaveLength(0)
  })

  it('travels away from the bead, and leaves ripples only behind the arc', () => {
    const { x } = gunAt(at('travel'))
    expect(x).toBeLessThan(START)
    expect(x).toBeGreaterThan(END)
    const count = solid(at('travel')).length
    expect(count).toBeGreaterThan(2)
    expect(count).toBeLessThan(RIPPLES - 2)
    for (let i = 0; i < RIPPLES; i++)
      if (rippleAt(i, at('travel')) > 0) expect(rippleX(i)).toBeGreaterThan(x)
    // The top of the gun leans back over the bead
    expect(onGun([0, 0.1, 0], at('travel'))[0]).toBeGreaterThan(x)
  })

  it('stops everything when the trigger is let go, and leaves a whole bead', () => {
    const now = at('stop')
    for (const value of [pressedAt, flowAt, arcAt, puddleAt]) expect(value(now)).toBe(0)
    expect(solid(now)).toHaveLength(RIPPLES)
  })
})
