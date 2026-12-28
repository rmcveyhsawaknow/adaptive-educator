import { expect, it } from 'vitest'
import {
  anchorAt,
  boatAt,
  crossed,
  drinkAt,
  insideAt,
  lateenAt,
  mainAt,
  mizzenAt,
  POOP,
  railAt,
  reportAt,
  seaAt,
  squareAt,
} from '../../art/study/caravel-nina-motion.ts'
import { build } from '../../art/study/caravel-nina.ts'
import model from '../../content/models/caravel-nina.json'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

it('ends the trip as it starts, with all sails up and the report on board', () => {
  for (const phase of [0, 0.03, 0.97, 1]) {
    expect([squareAt(phase), mainAt(phase), mizzenAt(phase), reportAt(phase), seaAt(phase)]).toEqual([
      1, 1, 1, 1, 1,
    ])
    expect([drinkAt(phase), lateenAt(phase), anchorAt(phase), boatAt(phase)]).toEqual([0, 0, 0, 0])
    expect(crossed(phase)).toBe(true)
  }
})

it('shows at each step what its text says', () => {
  expect(drinkAt(at('fill'))).toBe(1)
  expect(seaAt(at('fill'))).toBe(0)
  expect(crossed(at('fill'))).toBe(false)
  // The sails are changed before the second step stands still
  expect(lateenAt(0.255)).toBe(1)
  expect([squareAt(at('sails')), mainAt(at('sails')), lateenAt(at('sails'))]).toEqual([1, 1, 0])
  expect([anchorAt(at('island')), boatAt(at('island')), squareAt(at('island'))]).toEqual([1, 1, 0])
  // The barrels are empty before sea water goes into them
  expect(drinkAt(0.66)).toBeCloseTo(0)
  expect(seaAt(0.66)).toBe(0)
  expect([seaAt(at('storm')), reportAt(at('storm')), mainAt(at('storm'))]).toEqual([1, 1, 0])
})

it('is widest near the middle, and has room for a person below the deck at the stern', () => {
  expect(insideAt(0, 3)).toBeGreaterThan(insideAt(-8, 3))
  expect(insideAt(0, 3)).toBeGreaterThan(insideAt(7, 3))
  expect(railAt(-6)).toBeGreaterThan(POOP.y)
  expect(POOP.y - 3.8).toBeGreaterThan(1.8)
})

it('uses only parts that the model tells about', () => {
  const parts = new Set(build('low').bodies.map(({ part }) => part))
  expect([...parts].sort()).toEqual(model.parts.map(({ id }) => id).sort())
})
