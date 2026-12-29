import { expect, it } from 'vitest'
import model from '../../content/models/water-works.json'
import {
  along,
  BASINS,
  BED,
  cleanWays,
  fineWays,
  flocSize,
  flocWays,
  FRAMES,
  germSize,
  germWays,
  isWashing,
  JUMPS,
  mudAt,
  plateAt,
  swellAt,
  TURNS,
  washWays,
} from '../../art/study/water-works-motion'

it('grows the clumps in the slow basins and lets them sink into the mud', () => {
  for (const way of flocWays) {
    const spots = along(way, 0.002)
    const [first, last] = [spots[0]!, spots.at(-1)!]
    expect(first[0]).toBeLessThan(BASINS.mix.to)
    expect(last[0]).toBeGreaterThan(BASINS.settle.from)
    expect(last[0]).toBeLessThan(BASINS.settle.to)
    expect(last[1] - mudAt(last[0])).toBeLessThan(flocSize(last[0]))
    for (let i = 1; i < spots.length; i++)
      expect(flocSize(spots[i]![0])).toBeGreaterThanOrEqual(flocSize(spots[i - 1]![0]) - 1e-9)
  }
})

it('stops the specks in the coal, and lets clean water pass through the sand and the tank', () => {
  for (const way of fineWays) {
    const [x, y] = way.at(-1)!
    expect(x).toBeGreaterThan(BASINS.filter.from)
    expect(y).toBeGreaterThan(BED.sand)
    expect(y).toBeLessThan(BED.coal)
  }
  for (const way of cleanWays) expect(way.at(-1)![0]).toBeGreaterThan(BASINS.store.to)
  for (const way of germWays) expect(germSize(way.at(-1)![0])).toBe(0)
})

it('washes the filter upward at the last step only', () => {
  for (const step of model.steps) expect(isWashing(step.at)).toBe(step.id === 'wash-the-filter')
  expect(swellAt(model.steps.at(-1)!.at)).toBeGreaterThan(1.2)
  for (const way of washWays) expect(way[1]![1]).toBeGreaterThan(way[0]![1])
})

it('turns each wheel more slowly than the one before', () => {
  const { propeller, wheels } = TURNS
  expect(propeller).toBeGreaterThan(wheels[0])
  expect(wheels[0]).toBeGreaterThan(wheels[1])
  expect(wheels[1]).toBeGreaterThan(wheels[2])
})

it('ends as it starts, and jumps on frames only', () => {
  expect(plateAt(0)[0]).toBeCloseTo(plateAt(1)[0], 9)
  expect(swellAt(0)).toBe(swellAt(1))
  for (const t of JUMPS) expect(Math.abs(t * FRAMES - Math.round(t * FRAMES))).toBeLessThan(1e-9)
})
