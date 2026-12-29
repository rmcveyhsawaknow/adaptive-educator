import { describe, expect, it } from 'vitest'
import model from '../../content/models/cooling-loop.json'
import { lengthOf, pistonAt, pointAt, PUMP, TURNS, VALVE, WAYS } from '../../art/study/cooling-loop-motion'

describe('the cooling loop', () => {
  it('is one closed way: valve, cold coil, compressor, hot coil and back', () => {
    const { cold, back, hot, warm } = WAYS
    expect(cold.at(-1)).toEqual(back[0])
    expect(hot.at(-1)).toEqual(warm[0])
    // The valve and the compressor fill the two gaps.
    for (const end of [warm.at(-1)!, cold[0]!]) {
      expect(end[1]).toBeCloseTo(VALVE[1], 9)
      expect(Math.abs(end[0] - VALVE[0])).toBeCloseTo(0.012, 9)
    }
    expect(back.at(-1)![1]).toBeCloseTo(PUMP.in, 9)
    expect(back.at(-1)![0]).toBeLessThan(PUMP.x)
    expect(hot[0]![0]).toBeCloseTo(PUMP.x, 9)
    expect(hot[0]![1]).toBeGreaterThan(PUMP.high)
  })

  it('never jumps along the way', () => {
    for (const line of Object.values(WAYS)) {
      const full = lengthOf(line)
      expect(pointAt(line, 0)).toEqual(line[0])
      for (let s = 0.005; s < full; s += 0.005) {
        const [a, b] = [pointAt(line, s - 0.005), pointAt(line, s)]
        expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThanOrEqual(0.0050001)
      }
    }
  })

  it('ends a cycle as it began', () => {
    for (const turns of Object.values(TURNS)) expect(Number.isInteger(turns)).toBe(true)
    expect(pistonAt(0)).toBeCloseTo(0, 9)
    expect(pistonAt(1)).toBeCloseTo(0, 9)
  })

  it('names the way of the heat in the order of the flow', () => {
    expect(model.steps.map(({ id }) => id)).toEqual(['absorb', 'squeeze', 'release', 'expand'])
  })
})
