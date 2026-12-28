import { describe, expect, it } from 'vitest'
import model from '../../content/models/clubhouse.json'
import {
  CUT,
  DOOR,
  DOORS,
  HOUSE,
  linesAt,
  roofAt,
  signsAt,
  sizesAt,
  solids,
  TOP,
  upperAt,
  WALLS,
} from '../../art/study/clubhouse-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the clubhouse', () => {
  it('ends a cycle where it began, as a whole house in front of an empty sheet', () => {
    for (const phase of [0, 1]) {
      for (const lift of [roofAt, upperAt]) expect(lift(phase)).toEqual({ up: 0, size: 1 })
      for (const drawn of [linesAt, signsAt, sizesAt]) expect(drawn(phase)).toBe(0)
    }
  })

  it('takes off the roof, then the upper walls, and only then draws', () => {
    expect(roofAt(at('roof-off')).up).toBeGreaterThan(3)
    expect(upperAt(at('roof-off')).up).toBe(0)
    expect(roofAt(at('cut-walls')).size).toBe(0)
    expect(upperAt(at('cut-walls')).up).toBeGreaterThan(3)
    expect(linesAt(at('cut-walls'))).toBe(0)
    expect(upperAt(at('draw-walls')).size).toBe(0)
    expect(linesAt(at('draw-walls'))).toBe(1)
    expect(signsAt(at('draw-walls'))).toBe(0)
    expect([signsAt(at('add-signs')), sizesAt(at('add-signs'))]).toEqual([1, 1])
  })

  it('cuts at 4 feet, through every door and window', () => {
    expect(model.cut.at).toBeCloseTo(CUT * 0.05, 6)
    for (const { openings } of WALLS)
      for (const { low, high } of openings) {
        expect(low).toBeLessThan(CUT)
        expect(high).toBeGreaterThan(CUT)
        expect(high).toBeLessThan(TOP)
      }
  })

  it('leaves a gap at the cut for each opening, and wall everywhere else', () => {
    for (const wall of WALLS) {
      const cut = solids(wall, CUT, CUT + 0.01).filter(([from, to]) => to > from)
      const length = cut.reduce((sum, [from, to]) => sum + to - from, 0)
      const open = wall.openings.reduce((sum, { from, to }) => sum + to - from, 0)
      expect(length + open).toBeCloseTo(wall.to - wall.from, 6)
      expect(cut).toHaveLength(wall.openings.length + 1)
    }
  })

  it('hangs each door at the edge of its opening and keeps it inside the house', () => {
    for (const { hinge, wall, open } of DOORS) {
      const end = [hinge[0] + open[0] * DOOR, hinge[1] + open[1] * DOOR] as const
      expect(end[0]).toBeGreaterThan(HOUSE.left)
      expect(end[0]).toBeLessThan(HOUSE.right)
      expect(end[1]).toBeGreaterThan(HOUSE.back)
      expect(end[1]).toBeLessThan(HOUSE.front)
      const along = wall[0] ? 0 : 1
      const line = WALLS.find((one) => one.along === (wall[0] ? 'x' : 'z') && one.at === hinge[1 - along])!
      const gap = line.openings.find(({ from }) => from === hinge[along])!
      expect(gap.to - gap.from).toBe(DOOR)
    }
  })
})
