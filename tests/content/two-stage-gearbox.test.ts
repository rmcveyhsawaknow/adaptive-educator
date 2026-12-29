import { describe, expect, it } from 'vitest'
import {
  apart,
  ballTurns,
  DROPS,
  halfTooth,
  OIL,
  ROOM,
  SHAFTS,
  STAGES,
  TURNS,
  type ShaftId,
} from '../../art/study/two-stage-gearbox-motion.ts'
import model from '../../content/models/two-stage-gearbox.json' with { type: 'json' }

const [first, second] = STAGES
const reach = ({ module, teeth }: (typeof STAGES)[number], which: 0 | 1) => (module * teeth[which]) / 2

describe('two-stage gearbox', () => {
  it('turns each pair of gears in opposite directions, by the ratio of their teeth', () => {
    for (const [driver, driven, stage] of [
      ['fast', 'middle', first],
      ['middle', 'slow', second],
    ] as const)
      expect(TURNS[driver] / TURNS[driven]).toBe(-stage.teeth[1] / stage.teeth[0])
    expect(TURNS.fast / TURNS.slow).toBe(9)
    expect(model.steps.find(({ id }) => id === 'fast-in-slow-out')!.body).toContain('nine times')
  })
  it('puts the shafts so far apart that the gears just meet', () => {
    expect(SHAFTS.fast.y - SHAFTS.middle.y).toBeCloseTo(apart(first))
    expect(SHAFTS.middle.y - SHAFTS.slow.y).toBeCloseTo(reach(second, 0) + reach(second, 1))
  })
  it('has teeth that get thinner outward and leave a gap for those of the other gear', () => {
    for (const stage of STAGES)
      for (const teeth of stage.teeth) {
        const pitch = (teeth * stage.module) / 2
        const wide = (r: number) => 2 * r * halfTooth(teeth, stage.module, r)
        expect(wide(pitch + stage.module)).toBeGreaterThan(0)
        expect(wide(pitch + stage.module)).toBeLessThan(wide(pitch))
        expect(wide(pitch)).toBeLessThan((Math.PI * stage.module) / 2)
      }
  })
  it('ends where it starts', () => {
    for (const id of Object.keys(SHAFTS) as ShaftId[]) {
      expect(Number.isInteger(TURNS[id])).toBe(true)
      expect((ballTurns(id) * SHAFTS[id].bearing.balls) % 1).toBeCloseTo(0)
      expect(ballTurns(id) / TURNS[id]).toBeGreaterThan(0.3)
      expect(ballTurns(id) / TURNS[id]).toBeLessThan(0.5)
    }
  })
  it('dips only the green gear into the oil, and keeps all inside the housing', () => {
    const tip = reach(second, 1) + second.module
    expect(-tip).toBeLessThan(OIL)
    expect(-tip).toBeGreaterThan(ROOM.low)
    expect(SHAFTS.middle.y - reach(first, 1) - first.module).toBeGreaterThan(OIL)
    expect(SHAFTS.fast.y + reach(first, 0) + first.module).toBeLessThan(ROOM.high)
    for (const { r, x } of DROPS) {
      expect(r + 2.6).toBeLessThan(-ROOM.low)
      expect(Math.abs(x)).toBeLessThan(ROOM.x)
    }
    // The large orange gear passes beside the slow shaft without touching it
    expect(SHAFTS.middle.y - reach(first, 1) - first.module).toBeGreaterThan(SHAFTS.slow.r + 3)
  })
})
