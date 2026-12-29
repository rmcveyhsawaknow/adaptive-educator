import { describe, expect, it } from 'vitest'
import model from '../../content/models/pole-top-transformer.json'
import {
  dropAt,
  FRAMES,
  FUSE,
  lengthOf,
  LINE,
  pointAt,
  rounded,
  stateAt,
  WAYS,
  WHEN,
} from '../../art/study/pole-top-transformer-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the transformer on a pole', () => {
  it('ends a cycle where it began', () => {
    expect(dropAt(0)).toBe(0)
    expect(dropAt(1)).toBeCloseTo(0, 9)
    expect(stateAt(1)).toBe(stateAt(0))
  })

  it('shows in each step what its text says', () => {
    expect(model.steps.map(({ id }) => stateAt(at(id)))).toEqual([
      'normal',
      'normal',
      'surge',
      'backfeed',
      'open',
    ])
    expect(dropAt(at('fuse-open'))).toBeCloseTo(1, 9)
  })

  it('leads nothing through the transformer while the fuse is open or falling', () => {
    for (let i = 0; i <= FRAMES; i++) {
      const phase = i / FRAMES
      if (dropAt(phase) > 1e-9) expect(stateAt(phase)).toBe('open')
    }
    for (const [, y] of WAYS.waiting[0]!) expect(y).toBeGreaterThan(FUSE.clip)
  })

  it('runs the other way from a generator, up to the line', () => {
    expect(WAYS.backLow[0]).toEqual([...WAYS.low[0]!].reverse())
    expect(WAYS.backHigh[0]).toEqual([...WAYS.high[0]!].reverse())
    for (const way of WAYS.backLine) expect(way[0]![1]).toBe(LINE.y)
    expect(new Set(WAYS.backLine.map((way) => Math.sign(way[1]![0] - way[0]![0]))).size).toBe(2)
  })

  it('leads lightning into the soil, and not through the coils', () => {
    expect(WAYS.surge[1]!.at(-1)![1]).toBeLessThan(0)
    for (const way of WAYS.surge) expect(way).not.toEqual(expect.arrayContaining([WAYS.high[0]!.at(-1)]))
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
    for (const moment of Object.values(WHEN)) expect(((moment * FRAMES) % 1) % 1).toBeCloseTo(0, 6)
  })
})
