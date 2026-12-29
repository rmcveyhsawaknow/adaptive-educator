import { describe, expect, it } from 'vitest'
import {
  above,
  ANCHORS,
  FASTEST,
  HOOK,
  pointsTo,
  ROD,
  SCREW,
  screwAt,
  SKINS,
  tumble,
  turnsAt,
} from '../../art/study/bacterium-motion'
import model from '../../content/models/bacterium.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const speed = (phase: number) => turnsAt(phase + 0.001) - turnsAt(phase - 0.001)

describe('the bacterium', () => {
  it('has three skins that do not touch', () => {
    expect(SKINS.outer.thick).toBeLessThan(SKINS.wall.from)
    expect(SKINS.wall.from + SKINS.wall.thick).toBeLessThan(SKINS.inner.from)
  })

  it('starts each flagellum outside of the cell', () => {
    for (const anchor of ANCHORS) {
      expect(Math.hypot(...anchor)).toBeCloseTo(1, 9)
      expect(above(anchor, HOOK)[0]).toBeLessThan(ROD.x - ROD.half)
    }
  })

  it('turns one way in a run, and the other way in a tumble', () => {
    expect(tumble(at('run'))).toBe(0)
    expect(speed(at('run'))).toBeGreaterThan(0)
    expect(tumble(at('tumble'))).toBe(1)
    expect(speed(at('tumble'))).toBeLessThan(0)
  })

  it('keeps the bundle together in a run, and spreads it in a tumble', () => {
    const apart = (phase: number) => {
      const tip = (k: number) => {
        const way = pointsTo(ANCHORS[k]!, phase)
        return above(ANCHORS[k]!, HOOK).map((v, i) => v + way[i]! * SCREW.long)
      }
      return Math.hypot(...tip(1).map((v, i) => v - tip(2)[i]!))
    }
    expect(apart(at('run'))).toBeLessThan(2 * ROD.r)
    expect(apart(at('tumble'))).toBeGreaterThan(3 * ROD.r)
  })

  it('has filaments that are left-handed screws', () => {
    // Away from the cell, a left-handed screw winds clockwise, seen from its tip.
    const [a, b] = [screwAt(0.08, 0), screwAt(0.081, 0)]
    expect(a[0] * b[1] - a[1] * b[0]).toBeLessThan(0)
  })

  it('ends as it starts', () => {
    expect(turnsAt(0)).toBe(0)
    expect(turnsAt(1) % 1).toBeCloseTo(0, 9)
    expect(tumble(1)).toBe(0)
  })

  it('counts the turns at top speed', () => {
    expect(model.readings[0]!.to).toBe(FASTEST * model.settings[0]!.max)
  })
})
