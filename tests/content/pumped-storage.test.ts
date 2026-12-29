import { expect, it } from 'vitest'
import model from '../../content/models/pumped-storage.json'
import {
  FRAMES,
  isLost,
  isMaking,
  isPumping,
  JUMPS,
  LAKE,
  lapAt,
  levelAt,
  openAt,
  POLES,
  speedAt,
  surgeAt,
  turnsAt,
  wayAt,
} from '../../art/study/pumped-storage-motion'
import { chosen, rpm } from './engineering-station'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const frames = Array.from({ length: FRAMES }, (_, i) => i / FRAMES)

it('has the poles and the dam of the station', () => {
  expect(POLES).toBe(chosen.poles)
  expect(7200 / POLES).toBeCloseTo(rpm)
  // 1 m is 4/3 mm in the upper lake
  expect(LAKE.full - LAKE.floor).toBeCloseTo((chosen.waterDepth * 4) / 3)
  expect(LAKE.full - LAKE.low).toBeCloseTo((8 * 4) / 3)
})

it('closes the round', () => {
  expect(levelAt(0)).toBeCloseTo(LAKE.full)
  expect(levelAt(1)).toBeCloseTo(LAKE.full)
  expect(turnsAt(1)).toBeCloseTo(turnsAt(0))
  expect(wayAt(1)).toBeCloseTo(0)
})

it('makes power in the evening, with the level falling', () => {
  for (const id of ['evening', 'the-store', 'through-the-machine', 'to-the-grid']) {
    expect(isMaking(at(id))).toBe(true)
    expect(openAt(at(id))).toBe(1)
    expect(speedAt(at(id))).toBeCloseTo(1)
    expect(levelAt(at(id) + 0.01)).toBeLessThan(levelAt(at(id)))
  }
})

it('runs too fast when the line is lost, while the gates close', () => {
  const lost = at('line-lost')
  expect(isLost(lost)).toBe(true)
  expect(speedAt(lost)).toBeGreaterThan(1.2)
  expect(openAt(lost)).toBeGreaterThan(0.2)
  expect(openAt(lost)).toBeLessThan(0.9)
  expect(surgeAt(lost)).toBe(1)
  expect(Math.max(...frames.map(speedAt))).toBeLessThanOrEqual(1.7)
  // Shut before the machine has come to rest
  expect(openAt(0.45)).toBe(0)
})

it('pumps at night, turning the other way', () => {
  const night = at('night')
  expect(isPumping(night)).toBe(true)
  expect(speedAt(night)).toBeLessThan(-0.8)
  expect(levelAt(night + 0.01)).toBeGreaterThan(levelAt(night))
})

it('moves its chains on without a jump back that shows', () => {
  for (const [i, phase] of frames.entries()) {
    const lap = lapAt(wayAt, phase)
    expect(lap).toBeGreaterThanOrEqual(-1e-6)
    expect(lap).toBeLessThan(1)
    if (!i || JUMPS.includes(phase)) continue
    expect(Math.abs(lap - lapAt(wayAt, frames[i - 1]!))).toBeLessThan(0.5)
  }
})
