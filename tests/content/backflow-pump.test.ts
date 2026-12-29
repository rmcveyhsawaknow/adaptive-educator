import { describe, expect, it } from 'vitest'
import model from '../../content/models/backflow-pump.json'
import {
  FRAMES,
  gaugesAt,
  lengthOf,
  oneAt,
  pointAt,
  PRESSURE,
  RELIEF,
  reliefAt,
  rounded,
  SEAT,
  stateAt,
  TURNS,
  twoAt,
  WAYS,
  WHEN,
  wheelAt,
} from '../../art/study/backflow-pump-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the backflow preventer with its pump', () => {
  it('ends a cycle where it began', () => {
    for (const phase of [0, 1]) {
      expect(oneAt(phase)).toBeCloseTo(1, 9)
      expect(twoAt(phase)).toBeCloseTo(1, 9)
      expect(reliefAt(phase)).toBeCloseTo(0, 9)
      expect(wheelAt(phase) % 1).toBeCloseTo(0, 9)
    }
    expect(Number.isInteger(TURNS)).toBe(true)
    expect(gaugesAt(0)).toEqual(gaugesAt(1))
  })

  it('shows in each step what its text says', () => {
    expect(['flow', 'pump', 'rest', 'burst', 'leak'].map((id) => stateAt(at(id)))).toEqual([
      'flow',
      'flow',
      'rest',
      'empty',
      'leak',
    ])
    expect(wheelAt(at('pump'))).toBeGreaterThan(wheelAt(at('flow')))
    expect([oneAt, twoAt, reliefAt].map((open) => open(at('rest')))).toEqual([0, 0, 0])
    expect(reliefAt(at('burst'))).toBeCloseTo(1, 9)
    expect(twoAt(at('leak'))).toBeGreaterThan(0.1)
  })

  it('never opens a way from the building to the street', () => {
    for (let i = 0; i <= FRAMES; i++) {
      const phase = i / FRAMES
      if (stateAt(phase) === 'flow') continue
      if (reliefAt(phase) > 0.001) expect(oneAt(phase)).toBeCloseTo(0, 9)
    }
    for (const way of [...WAYS.leak, ...WAYS.drain])
      for (const [x] of way) expect(x).toBeGreaterThan(SEAT.one)
  })

  it('opens the relief valve only when the zone has less than 2 psi of difference, or a valve leaks', () => {
    for (const [state, [street, zone]] of Object.entries(PRESSURE))
      if (state === 'flow' || state === 'rest') expect(street - zone).toBeGreaterThanOrEqual(5)
    expect(PRESSURE.leak[2]).toBeGreaterThan(PRESSURE.leak[0])
    expect(PRESSURE.empty[0]).toBe(0)
  })

  it('lets the water of the relief valve fall beside its housing', () => {
    for (const way of WAYS.drain) expect(Math.abs(way.at(-1)![0] - RELIEF.x)).toBeGreaterThan(0.036)
  })

  it('never jumps along a way', () => {
    for (const way of Object.values(WAYS).flat()) {
      const line = rounded(way, 0.012, 5)
      for (let s = 0.004; s < lengthOf(line); s += 0.004) {
        const [a, b] = [pointAt(line, s - 0.004), pointAt(line, s)]
        expect(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])).toBeLessThanOrEqual(0.0040001)
      }
    }
  })

  it('changes at once only on a frame', () => {
    for (const moment of Object.values(WHEN)) expect((moment * FRAMES) % 1).toBeCloseTo(0, 6)
  })
})
