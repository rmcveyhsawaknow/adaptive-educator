import { expect, it } from 'vitest'
import model from '../../content/models/earth-dam.json'
import {
  arrowAt,
  ARROWS,
  CORE,
  DRAIN,
  dropAt,
  DROPS,
  FILTER,
  FRAMES,
  FULL,
  GRAIN,
  grainsAt,
  HIGH,
  isCarried,
  isWeight,
  JUMPS,
  lakeAt,
  lakeSide,
  LOW,
  OUT,
  shareOf,
  TOE,
  TOP,
  valleySide,
  WAYS,
  wetAt,
} from '../../art/study/earth-dam-motion'
import { chosen, damBase } from './engineering-station'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

it('has the sizes of the dam of the power station', () => {
  expect(TOE.valley - TOE.lake).toBe(173)
  expect(HIGH).toBe(chosen.damHeight)
  expect(FULL).toBe(chosen.waterDepth)
  expect(2 * TOP).toBe(8)
  expect(2 * CORE.half).toBe(chosen.coreWidth)
  expect(FULL - LOW).toBe(8)
  expect(damBase).toBe(TOE.valley - TOE.lake)
})

it('leads the water through the core, down in the drain and out', () => {
  for (const [way] of WAYS.entries()) {
    const spots = Array.from({ length: 1001 }, (_, i) => dropAt(way, i / 1000))
    for (const [x, y] of spots) {
      if (x > lakeSide(y) && x < CORE.half) expect(y).toBeLessThan(LOW)
      // In the core it stays below the falling water level
      if (Math.abs(x) < CORE.half)
        expect(y).toBeLessThan(FULL + ((x + CORE.half) / (2 * CORE.half)) * (OUT - FULL))
      if (x > DRAIN.to && x < valleySide(DRAIN.flat)) expect(y).toBeLessThan(DRAIN.flat)
    }
    for (let i = 1; i < spots.length; i++) expect(spots[i]![0]).toBeGreaterThanOrEqual(spots[i - 1]![0])
    expect(spots.at(-1)![0]).toBeGreaterThan(TOE.valley)
  }
  for (let i = 0; i < DROPS; i++) expect(shareOf(1, i, 0.37)).toBeLessThan(1)
})

it('shows at each step what its text says', () => {
  expect(model.steps.filter((step) => isWeight(step.at)).map(({ id }) => id)).toEqual(['push-and-weight'])
  expect(arrowAt(ARROWS[2], 0)).toBeGreaterThan(arrowAt(ARROWS[0], 0))
  // The grains have stopped at the filter
  expect(isCarried(at('stopped-by-sand'))).toBe(true)
  expect(grainsAt(at('stopped-by-sand'))).toBeCloseTo(0)
  expect(CORE.half - GRAIN).toBeLessThan(FILTER.from)
  // The lake has fallen, and the soil is still wet far above it
  expect(lakeAt(at('the-lake-falls'))).toBe(LOW)
  expect(wetAt(at('the-lake-falls'))).toBeGreaterThan(LOW + 4)
  for (const id of ['push-and-weight', 'through-the-core', 'stopped-by-sand', 'count-the-water'])
    expect(lakeAt(at(id))).toBe(FULL)
})

it('ends as it starts, and jumps on frames only', () => {
  expect(lakeAt(1)).toBe(lakeAt(0))
  expect(wetAt(1)).toBe(wetAt(0))
  for (let t = 0; t <= 1; t += 1 / FRAMES) expect(wetAt(t)).toBeGreaterThanOrEqual(lakeAt(t) - 1e-9)
  for (const jump of JUMPS) expect(Math.abs(jump * FRAMES - Math.round(jump * FRAMES))).toBeLessThan(1e-6)
})
