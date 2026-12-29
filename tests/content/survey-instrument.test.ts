import { expect, it } from 'vitest'
import model from '../../content/models/survey-instrument.json'
import {
  besideAt,
  dotAt,
  DOTS,
  DROP,
  isShown,
  leanAt,
  RISE,
  riseAt,
  turnAt,
} from '../../art/study/survey-instrument-motion'

const step = (id: string) => model.steps.find((one) => one.id === id)!
const dots = (phase: number) =>
  Array.from({ length: DOTS }, (_, i) => dotAt(i, phase)).filter(({ seen }) => seen)

it('shows at each step what its text says', () => {
  // The beam comes from a leaning instrument, so the plate must stand beside the point for it to hit the nail
  const lands = (phase: number) => besideAt(phase) + DROP * Math.tan((leanAt(phase) * Math.PI) / 180)
  expect(Math.abs(lands(0))).toBeGreaterThan(0.006)
  for (const { at } of model.steps) expect(lands(at)).toBeCloseTo(0, 4)
  expect(besideAt(step('level').at)).toBeCloseTo(0, 4)
  expect(leanAt(step('center').at)).toBeGreaterThan(2)
  expect(leanAt(step('level').at)).toBeCloseTo(0)
  expect(turnAt(0.355)).toBeCloseTo(60)
  expect(turnAt(step('turn').at)).toBeCloseTo(0)
  expect(riseAt(step('turn').at)).toBe(0)
  expect(riseAt(step('tilt').at)).toBeCloseTo(RISE)
  expect(step('tilt').body).toContain(`${RISE} degrees`)
  // Some light is on its way out, and some on its way back
  expect(dots(step('tilt').at)).toHaveLength(0)
  expect(dots(step('light').at).some(({ along }) => along < 1)).toBe(true)
  expect(dots(step('light').at).some(({ along }) => along > 1)).toBe(true)
  expect(isShown(step('light').at)).toBe(false)
  expect(isShown(step('read').at)).toBe(true)
  expect(dots(step('read').at)).toHaveLength(0)
})

it('ends as it began', () => {
  for (const now of [besideAt, leanAt, turnAt, riseAt]) expect(now(0.999)).toBeCloseTo(now(0), 2)
  expect(dots(0)).toHaveLength(0)
  expect(isShown(0.99)).toBe(false)
})

it('works out the level distance and the rise', () => {
  const [{ max }] = [model.settings[0]!]
  const angle = (RISE * Math.PI) / 180
  expect(model.readings[0]!.to).toBeCloseTo(max * Math.cos(angle), 1)
  expect(model.readings[1]!.to).toBeCloseTo(max * Math.sin(angle), 1)
})
