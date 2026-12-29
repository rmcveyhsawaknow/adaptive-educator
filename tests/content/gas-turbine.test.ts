import { describe, expect, it } from 'vitest'
import model from '../../content/models/gas-turbine.json'
import {
  ANGLES,
  areaAt,
  arrowSize,
  COMPRESSOR,
  EXIT,
  flameAt,
  flowAt,
  innerAt,
  outerAt,
  pushOn,
  TURBINE,
  turnAt,
  WAYS,
} from '../../art/study/gas-turbine-motion'

describe('the gas turbine', () => {
  it('ends a cycle where it began', () => {
    expect(turnAt(1)).toBeCloseTo(2 * Math.PI, 9)
    expect(flameAt(1)).toBeCloseTo(flameAt(0), 9)
    expect(arrowSize(0)).toBeLessThan(0.05)
    expect(arrowSize(1)).toBeLessThan(0.05)
  })

  it('gives squeezed air less room and hot gas more', () => {
    expect(areaAt(COMPRESSOR.to)).toBeLessThan(0.6 * areaAt(COMPRESSOR.from))
    expect(areaAt(TURBINE.to)).toBeGreaterThan(1.5 * areaAt(TURBINE.from))
    expect(areaAt(EXIT)).toBeGreaterThan(areaAt(TURBINE.to))
  })

  it('pushes the turbine the way it turns, and holds the compressor back', () => {
    expect(pushOn('bucket')).toBe(1)
    expect(pushOn('rotor')).toBe(-1)
    // Each fixed row hands the flow on: the compressor's straightens it, the turbine's aims it
    expect(Math.abs(ANGLES.stator[1])).toBeLessThan(Math.abs(ANGLES.stator[0]))
    expect(ANGLES.nozzle[1]).toBeGreaterThan(ANGLES.nozzle[0])
  })

  it('keeps the flow inside the ring', () => {
    for (const [way, x0, x1] of [
      ['cold', COMPRESSOR.from, COMPRESSOR.to],
      ['hot', TURBINE.from, EXIT],
    ] as const)
      for (let part = 0; part <= 1; part += 0.01) {
        const [x, r] = flowAt(way, part)
        if (x < x0 || x > x1) continue
        expect(r).toBeGreaterThan(innerAt(x))
        expect(r).toBeLessThan(outerAt(x))
      }
    expect(flowAt('hot', 1)[0]).toBeCloseTo(WAYS.hot.at(-1)![0], 9)
  })

  it('has readings that add up', () => {
    const at = (id: string) => model.readings.find((one) => one.property === id)!
    const { min, max } = model.settings[0]!
    for (const [end, fuel] of [
      ['from', min],
      ['to', max],
    ] as const) {
      expect(at('compressor')[end] + at('generator')[end]).toBe(at('turbine')[end])
      expect(at('generator')[end] + at('exhaust')[end]).toBe(fuel)
    }
  })
})
