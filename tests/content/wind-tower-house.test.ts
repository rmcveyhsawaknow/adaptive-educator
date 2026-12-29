import { describe, expect, it } from 'vitest'
import model from '../../content/models/wind-tower-house.json'
import {
  ARROWS,
  arrowAt,
  CANAL,
  CELLAR,
  dayAt,
  GRATE,
  HOUSE,
  nightAt,
  onWay,
  TOWER,
  WAYS,
  WELL,
  type Way,
} from '../../art/study/wind-tower-house-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const ways = Object.keys(WAYS) as Way[]
const within = (n: number, [from, to]: readonly [number, number]) => n > from && n < to
const along = (way: Way) => Array.from({ length: 401 }, (_, i) => onWay(way, i / 400).place)

describe('the house with a wind tower', () => {
  it('has wind by day and cool air at night, never both', () => {
    for (const id of ['catch', 'cool', 'leave']) {
      expect(dayAt(at(id))).toBeCloseTo(1, 9)
      expect(nightAt(at(id))).toBe(0)
    }
    expect(nightAt(at('night'))).toBeCloseTo(1, 9)
    for (let phase = 0; phase <= 1; phase += 0.001) expect(dayAt(phase) * nightAt(phase)).toBe(0)
    // The first step shows the house alone
    expect(dayAt(at('shade')) + nightAt(at('shade'))).toBe(0)
  })

  it('brings the air in at the top of the tower and lets it into the cellar', () => {
    for (const [x, y] of along('wind')) {
      if (x < TOWER.left) expect(within(y, TOWER.vent)).toBe(true)
      else if (y < TOWER.vent[0]) expect(within(x, [TOWER.left + 0.007, TOWER.middle[0]])).toBe(true)
    }
    const [end, start] = [onWay('wind', 1).place, onWay('cool', 0).place]
    expect(Math.hypot(...end.map((n, i) => n - start[i]!))).toBeLessThan(0.003)
    expect(within(end[1], CELLAR.y)).toBe(true)
  })

  it('leads the cool air over the well and up through the opening in the floor', () => {
    const cool = along('cool')
    expect(cool.some(([x, y]) => within(x, WELL.x) && y < CELLAR.y[0] + 0.012)).toBe(true)
    for (const [x, y] of cool) if (within(y, [CELLAR.y[1], 0])) expect(within(x, GRATE.x)).toBe(true)
    expect(CANAL.y[1]).toBeLessThan(CELLAR.y[0])
  })

  it('lets the warm air out through the other shaft', () => {
    for (const [x, y] of along('warm')) {
      if (within(y, [HOUSE.roof[0], TOWER.vent[0]]))
        expect(within(x, [TOWER.middle[1], TOWER.right - 0.007])).toBe(true)
      if (x > TOWER.right && y > HOUSE.roof[1]) expect(within(y, TOWER.vent)).toBe(true)
    }
  })

  it('keeps all arrows behind the cut, and hides them at both ends of their way', () => {
    for (const way of ways) for (const [, , z] of along(way)) expect(z).toBeLessThan(-0.0036)
    for (const way of ways)
      for (let i = 0; i < ARROWS[way]; i++)
        for (let phase = 0; phase <= 1; phase += 0.003) {
          const { share, size } = arrowAt(way, i, phase)
          expect(size).toBeLessThanOrEqual(1)
          if (share < 0.01 || share > 0.99) expect(size).toBeLessThan(0.1)
        }
  })
})
