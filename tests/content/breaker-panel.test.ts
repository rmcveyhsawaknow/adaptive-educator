import { describe, expect, it } from 'vitest'
import model from '../../content/models/breaker-panel.json'
import {
  barOf,
  CIRCUITS,
  flowAt,
  FRAMES,
  handleAt,
  lengthOf,
  liveAt,
  mainAt,
  pointAt,
  rounded,
  WAYS,
  WHEN,
  type Circuit,
  type Way,
} from '../../art/study/breaker-panel-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const ends = (way: Way) => [WAYS[way][0]!, WAYS[way].at(-1)!].map(([x]) => x)

describe('the breaker panel', () => {
  it('ends a cycle where it began, with all switches on and nothing in use', () => {
    for (const phase of [0, 1]) {
      expect([mainAt(phase), handleAt(phase)]).toEqual([1, 1])
      expect(liveAt(phase)).toEqual({ service: true, bars: true, eight: true })
      expect(flowAt(phase)).toBeUndefined()
    }
  })

  it('shows in each step the way of the current that its text describes', () => {
    expect(['live', 'one', 'both', 'even', 'fault', 'main-off'].map((id) => flowAt(at(id)))).toEqual([
      undefined,
      'one',
      'both',
      'even',
      'fault',
      undefined,
    ])
  })

  it('uses the neutral wire to the meter only when one side carries more', () => {
    const neutral = 0.065
    expect(ends('one')).toEqual([-0.025, neutral])
    expect(ends('fault')).toEqual([0.025, neutral])
    for (const way of ['both', 'even'] as const) expect(ends(way)).toEqual([-0.025, 0.025])
  })

  it('gives a double breaker both bars, and a pair of loads one bar each', () => {
    const bars = (circuit: Circuit) => circuit.rows.map(barOf).sort()
    expect(bars(CIRCUITS[3])).toEqual(['one', 'two'])
    expect([...bars(CIRCUITS[1]), ...bars(CIRCUITS[4])]).toEqual(['one', 'two'])
    for (const [number, { side }] of Object.entries(CIRCUITS))
      expect(side).toBe(Number(number) % 2 ? -1 : 1)
  })

  it('trips breaker 8 at the end of the fault, and stays off until a person resets it', () => {
    const [from, to] = WHEN.fault
    expect(handleAt(from)).toBe(1)
    expect(handleAt(to + 0.006)).toBeCloseTo(0, 9)
    expect(liveAt(to).eight).toBe(false)
    expect(liveAt(to).bars).toBe(true)
    expect(handleAt(0.75)).toBeCloseTo(-1, 9)
  })

  it('keeps the wires from the meter live when the main breaker is off', () => {
    const phase = at('main-off')
    expect(mainAt(phase)).toBeCloseTo(-1, 9)
    expect(liveAt(phase)).toEqual({ service: true, bars: false, eight: false })
  })

  it('has no gap on any way, and changes only on a frame', () => {
    for (const line of Object.values(WAYS)) {
      const round = rounded(line, 0.009, 6)
      const full = lengthOf(round)
      for (let far = 0.004; far < full; far += 0.004) {
        const [a, b] = [pointAt(round, far - 0.004), pointAt(round, far)]
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThanOrEqual(0.0040001)
      }
    }
    for (const moment of [
      ...WHEN.one,
      ...WHEN.both,
      ...WHEN.even,
      ...WHEN.fault,
      WHEN.reset,
      ...WHEN.mainOff,
    ])
      expect((moment * FRAMES) % 1).toBeCloseTo(0, 6)
  })
})
