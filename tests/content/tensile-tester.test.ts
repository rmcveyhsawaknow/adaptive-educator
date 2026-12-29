import { expect, it } from 'vitest'
import {
  BREAKS_AT,
  FRAMES,
  JUMPS,
  NECKS_AT,
  stressAt,
  test,
} from '../../art/study/tensile-tester-motion.ts'
import model from '../../content/models/tensile-tester.json'
import { SAMPLES } from '../../src/env/rigs/materials.ts'

const at = (id: string) => test(model.steps.find((step) => step.id === id)!.at)

it('follows the curve of the steel in the load frame', () => {
  const steel = SAMPLES[0]!
  expect(BREAKS_AT).toBe(steel.breaks)
  for (const strain of [0, 0.05, 0.12, 0.5, 2, 5, 12, NECKS_AT, 25, BREAKS_AT])
    expect(stressAt(strain)).toBeCloseTo(steel.stress(strain))
})

it('shows at each step what its text says', () => {
  expect(at('hold')).toMatchObject({ strain: 0, stress: 0, broken: false, gauges: true })
  // An eighth of a millimeter on 100 millimeters, and still springy
  expect(at('spring').strain).toBeCloseTo(0.12)
  expect(at('spring').stress).toBeLessThan(250)
  expect(at('yield')).toMatchObject({ stress: 250, neck: 0, gauges: true })
  expect(at('yield').strain).toBeGreaterThan(1)
  expect(at('harden').stress).toBeCloseTo(400)
  expect(at('harden')).toMatchObject({ even: 1, neck: 0 })
  expect(at('neck').neck).toBeCloseTo(1)
  expect(at('neck').stress).toBeLessThan(400)
  expect(at('neck')).toMatchObject({ gauges: false, broken: false })
  expect(at('break')).toMatchObject({ broken: true, stress: 0 })
  expect(at('break').apart).toBeGreaterThan(3)
})

it('stretches further all the time, and starts again with a new sample', () => {
  let before = 0
  for (let i = 0; i < JUMPS[1] * FRAMES; i++) {
    const { strain } = test(i / FRAMES)
    expect(strain).toBeGreaterThanOrEqual(before)
    before = strain
  }
  for (const jump of JUMPS) expect(Number.isInteger(Math.round(jump * FRAMES * 1e6) / 1e6)).toBe(true)
  expect(test(1)).toEqual(test(0))
  expect(test(0.99)).toEqual(test(0))
})

it('gives the slider the stress and stretch of steel', () => {
  const [stress, stretch] = model.readings
  // On 100 square millimeters and 100 millimeters of length
  expect(stress!.to).toBeCloseTo((model.settings[0]!.max * 1000) / 100)
  expect(stretch!.to).toBeCloseTo((stress!.to / 200_000) * 100)
})
