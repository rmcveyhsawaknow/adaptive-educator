import { describe, expect, it } from 'vitest'
import model from '../../content/models/gas-furnace.json'
import {
  bigFan,
  flows,
  FRAMES,
  isBlocked,
  isBurning,
  isDusty,
  isGlowing,
  JUMPS,
  smallFan,
  TUBE,
  tubeLine,
  VENT,
  WALL,
  WAYS,
} from '../../art/study/gas-furnace-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: FRAMES }, (_, i) => i / FRAMES)

describe('the gas furnace', () => {
  it('shows in each step what its text says', () => {
    const seen = (id: string) => {
      const phase = at(id)
      return {
        draft: flows('draft', phase),
        flame: isBurning(phase),
        air: flows('warm', phase),
        nest: isBlocked(phase),
        dust: isDusty(phase),
      }
    }
    const nothing = { draft: false, flame: false, air: false, nest: false, dust: false }
    expect(seen('draft')).toEqual({ ...nothing, draft: true })
    expect(seen('flame')).toEqual({ ...nothing, flame: true })
    expect(seen('air')).toEqual({ ...nothing, flame: true, air: true })
    expect(seen('blocked')).toEqual({ ...nothing, nest: true })
    expect(seen('filter')).toEqual({ ...nothing, dust: true })
    expect(flows('thin', at('filter'))).toBe(true)
  })

  it('never burns before there is a draft, or while the vent is blocked', () => {
    expect(phases.find(isBurning)!).toBeGreaterThan(phases.find((phase) => flows('draft', phase))!)
    expect(phases.find(isGlowing)!).toBeLessThan(phases.find(isBurning)!)
    for (const phase of phases) {
      if (isBlocked(phase)) expect(isBurning(phase) || flows('fumes', phase), `${phase}`).toBe(false)
      expect(flows('gas', phase), `${phase}`).toBe(isBurning(phase))
      expect(flows('fumes', phase), `${phase}`).toBe(isBurning(phase))
    }
  })

  it('keeps the fumes in the tube, and the air of the house out of the burner side', () => {
    const line = tubeLine(8)
    expect([line[0]![1], line.at(-1)![1]]).toEqual([TUBE.rows[0], TUBE.rows[3]])
    for (const [x] of line) expect(x).toBeGreaterThan(WALL)
    expect(WAYS.fumes.at(-1)).toEqual([VENT.x, VENT.top + 2, 0])
    for (const way of ['cool', 'warm', 'warm-too', 'thin', 'thin-cool'] as const)
      for (const [x] of WAYS[way]) expect(x, way).toBeGreaterThan(WALL + 1)
  })

  it('makes the air warm at the tube, and not in the fan', () => {
    for (const way of ['warm', 'warm-too', 'thin'] as const)
      for (const [, y] of WAYS[way]) expect(y, way).toBeGreaterThan(TUBE.rows[0])
    for (const way of ['cool', 'thin-cool'] as const)
      expect(WAYS[way].at(-1)![1], way).toBeLessThanOrEqual(TUBE.rows[0])
  })

  it('turns the big fan only when the tube is warm', () => {
    expect(bigFan(at('flame'))).toBe(bigFan(at('draft')))
    expect(bigFan(at('air'))).toBeGreaterThan(bigFan(at('flame')))
    expect(bigFan(at('blocked') + 0.02)).toBe(bigFan(at('blocked')))
    expect(smallFan(at('blocked') + 0.02)).toBeGreaterThan(smallFan(at('blocked')))
  })

  it('ends a round as it began, and changes at once on a frame', () => {
    for (const turn of [bigFan, smallFan]) expect(((turn(1) - turn(0)) / (2 * Math.PI)) % 1).toBeCloseTo(0)
    for (const jump of JUMPS) expect((jump * FRAMES) % 1, `${jump}`).toBeCloseTo(0)
  })
})
