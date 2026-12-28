import { describe, expect, it } from 'vitest'
import model from '../../content/models/ball-pump.json'
import {
  DOTS,
  DOWN,
  flapsAt,
  flatAt,
  FLOOR,
  freshAt,
  HALF,
  heightAt,
  inBallAt,
  inPumpAt,
  pistonAt,
  UP,
  valveAt,
} from '../../art/study/ball-pump-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const moments = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the ball pump', () => {
  it('squeezes the same dots into half the space, with both doors shut', () => {
    for (const id of ['up', 'squeeze']) {
      expect(inPumpAt(at(id)), id).toBe(DOTS)
      expect(inBallAt(at(id)), id).toBe(DOTS)
      expect(valveAt(at(id)) + flapsAt(at(id)), id).toBe(0)
    }
    expect(pistonAt(at('up'))).toBe(UP)
    expect(pistonAt(at('squeeze'))).toBeCloseTo(HALF, 9)
    expect((HALF - FLOOR) * 2).toBeCloseTo(UP - FLOOR, 9)
  })

  it('lets dots out only while the valve is open, and all of them get into the ball', () => {
    for (let n = 1; n < moments.length; n++)
      if (moments[n]! < 0.7 && inPumpAt(moments[n]!) < inPumpAt(moments[n - 1]!))
        expect(valveAt(moments[n]!)).toBe(1)
    expect(inPumpAt(at('out'))).toBeGreaterThan(0)
    expect(inPumpAt(at('out'))).toBeLessThan(DOTS)
    expect(inBallAt(at('firm'))).toBe(2 * DOTS)
    expect(flatAt(at('firm'))).toBe(0)
    expect(pistonAt(at('firm'))).toBeCloseTo(DOWN, 9)
  })

  it('takes in new air on the way up, with the valve shut', () => {
    expect(flapsAt(at('pull'))).toBe(1)
    expect(valveAt(at('pull'))).toBe(0)
    expect(inPumpAt(0.93)).toBe(DOTS)
    // The open flaps hang down 8.2 mm. They must not go into the floor
    for (const phase of moments.filter((moment) => flapsAt(moment) > 0))
      expect(pistonAt(phase) - 0.0082).toBeGreaterThan(FLOOR)
  })

  it('lets new dots pass beside the open flaps, never through one', () => {
    // A flap is 8.2 mm long and hangs from a point 11.7 mm from the middle. A dot has a radius of 3 mm, and
    // its way is 7.5 mm from the middle
    const [long, hinge, way, dot] = [0.0082, 0.0117, 0.0075, 0.003]
    for (const phase of Array.from({ length: 1200 }, (_, i) => 0.7 + i / 4000)) {
      const turn = flapsAt(phase) * 1.5
      const [x, y] = [-Math.cos(turn), -Math.sin(turn)]
      for (let i = 0; i < DOTS; i++) {
        const [dx, dy] = [way - hinge, freshAt(i, phase, 0.2) - (pistonAt(phase) - 0.0005)]
        const along = Math.min(Math.max(dx * x + dy * y, 0), long)
        const far = Math.hypot(dx - along * x, dy - along * y)
        expect(far, `dot ${i} at ${phase}`).toBeGreaterThan(dot)
      }
    }
    for (let i = 0; i < DOTS; i++) expect(freshAt(i, 1, 0.2)).toBeCloseTo(heightAt(i, 0), 9)
  })

  it('keeps the dots below the piston, and ends the cycle as it began', () => {
    for (const phase of moments.filter((moment) => moment < 0.7))
      expect(heightAt(DOTS - 1, phase)).toBeLessThan(pistonAt(phase))
    expect(pistonAt(1)).toBeCloseTo(pistonAt(0), 9)
    expect(flatAt(1)).toBe(flatAt(0))
  })
})
