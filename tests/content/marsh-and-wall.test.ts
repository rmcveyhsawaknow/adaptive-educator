import { describe, expect, it } from 'vitest'
import model from '../../content/models/marsh-and-wall.json'
import {
  aliveAt,
  BASE,
  bottomAt,
  CARBON,
  carbonWay,
  EDGE,
  GRAINS,
  grainWay,
  grownAt,
  GROWN,
  HIGH,
  LAND,
  leftAt,
  levelAt,
  LOW,
  MARSH,
  TOP,
  turnAt,
  WALL,
  wavesAt,
} from '../../art/study/marsh-and-wall-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const phases = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the coast with a marsh and a wall', () => {
  it('leaves the marsh dry at low tide and covers it at high tide', () => {
    expect(levelAt(at('low'))).toBeCloseTo(LOW, 6)
    expect(LOW).toBeLessThan(MARSH)
    expect(LOW).toBeGreaterThan(bottomAt(EDGE))
    expect(levelAt(at('high'))).toBeCloseTo(HIGH, 6)
    expect(HIGH).toBeGreaterThan(MARSH)
  })

  it('has mud and carbon on their way in their own steps', () => {
    const moving = (way: typeof grainWay, count: number, phase: number) =>
      Array.from({ length: count }, (_, i) => way(phase, i)).filter((value) => value > 0).length
    expect(moving(grainWay, GRAINS, at('high'))).toBeGreaterThan(4)
    expect(moving(carbonWay, CARBON, at('store'))).toBeGreaterThan(3)
    expect(moving(carbonWay, CARBON, at('storm')) + moving(grainWay, GRAINS, at('storm'))).toBe(0)
  })

  it('has its largest waves in the storm, and the green marsh makes them small', () => {
    const storm = at('storm')
    for (const phase of phases) expect(wavesAt(phase)).toBeLessThanOrEqual(wavesAt(storm) + 1e-9)
    expect(leftAt(WALL, true)).toBeLessThan(0.25)
    expect(leftAt(WALL, false)).toBeGreaterThan(3 * leftAt(WALL, true))
    expect(levelAt(storm)).toBeGreaterThan(LAND)
  })

  it('keeps the water behind the wall and above the ground of the sea', () => {
    for (const phase of phases) {
      const green = aliveAt(phase)
      const wave = wavesAt(phase) * (green * leftAt(WALL, true) + (1 - green) * leftAt(WALL, false))
      expect(levelAt(phase) + wave).toBeLessThan(TOP)
      expect(levelAt(phase) - wavesAt(phase)).toBeGreaterThan(BASE)
    }
  })

  it('lets the marsh keep up at first, and then drown', () => {
    const [slow, fast] = [at('slow'), at('fast')]
    expect(grownAt(slow)).toBeCloseTo(GROWN, 6)
    expect(levelAt(slow) - MARSH - grownAt(slow)).toBeCloseTo(HIGH - MARSH, 6)
    expect(aliveAt(slow)).toBe(1)
    expect(aliveAt(fast)).toBe(0)
    expect(levelAt(fast) - MARSH - grownAt(fast)).toBeGreaterThan(4 * (HIGH - MARSH))
  })

  it('ends the cycle as it began', () => {
    for (const read of [levelAt, wavesAt, grownAt, aliveAt]) expect(read(1)).toBeCloseTo(read(0), 9)
    turnAt(1).forEach((value, i) => expect(value).toBeCloseTo(turnAt(0)[i]!, 9))
  })
})
