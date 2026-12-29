import { describe, expect, it } from 'vitest'
import model from '../../content/models/knee-mill.json'
import {
  CUTTER,
  kneeAt,
  PITCH,
  RISE,
  saddleAt,
  screwAt,
  stripAt,
  tableAt,
  threadAt,
  WORK,
} from '../../art/study/knee-mill-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the milling machine', () => {
  it('ends a round where it began', () => {
    for (const phase of [0, 1]) {
      for (const move of [tableAt, saddleAt, kneeAt]) expect(move(phase)).toBeCloseTo(0)
      expect(stripAt(phase)).toBe(1)
    }
  })

  it('moves one part at a time, as each step says', () => {
    const speed = (move: (phase: number) => number, id: string) =>
      Math.abs(move(at(id) + 0.01) - move(at(id) - 0.01))
    expect(speed(tableAt, 'left-right')).toBeGreaterThan(0.1)
    expect(speed(saddleAt, 'left-right')).toBe(0)
    expect(saddleAt(at('front-back'))).toBeGreaterThan(1)
    expect(speed(tableAt, 'front-back')).toBe(0)
    expect(kneeAt(at('up'))).toBe(RISE)
    expect(speed(tableAt, 'cut-slot')).toBeGreaterThan(0.1)
  })

  it('never lets the cutter pass through steel that is still there', () => {
    for (let phase = 0; phase <= 1; phase += 0.002) {
      if (kneeAt(phase) < RISE - 0.01) continue
      // The left end of the strip, seen from the cutter, which stands at 0
      const end = tableAt(phase) + WORK - 2 * WORK * stripAt(phase)
      if (stripAt(phase) > 0) expect(end, `${phase}`).toBeGreaterThanOrEqual(CUTTER - 1e-6)
    }
  })

  it('turns each screw the way its thread winds, so that the nut can hold it', () => {
    for (const moved of [0.1, 0.3, 0.7, -0.4]) {
      // A point of the thread, turned with its screw around y, and moved along
      const [x, y, z] = threadAt(1, 2)
      const a = screwAt(moved)
      const [px, pz] = [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)]
      // Where the thread passed the same height before
      const [bx, , bz] = threadAt(1, (y + moved) / PITCH)
      expect(px).toBeCloseTo(bx)
      expect(pz).toBeCloseTo(bz)
    }
  })

  it('has a slider that tells the right speed of the table', () => {
    const [speed] = model.settings
    const [feed] = model.readings
    const inches = (turns: number) => turns * 4 * 0.002
    expect(feed!.from).toBeCloseTo(inches(speed!.min))
    expect(feed!.to).toBeCloseTo(inches(speed!.max))
  })
})
