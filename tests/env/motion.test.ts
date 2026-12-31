import { describe, expect, it } from 'vitest'
import { MotionTeller, stepAt } from '../../src/env/study/motion'
import type { StudyModel } from '../../src/schema/content'

const steps = [
  { id: 'fill', name: 'Fill', body: 'Blood flows in.', at: 0.9, parts: [] },
  { id: 'squeeze', name: 'Squeeze', body: 'The walls press.', at: 0.3, parts: [] },
  { id: 'rest', body: 'All is still.', at: 0.6, parts: [] },
]
const model = { steps } as unknown as StudyModel

describe('the words while a study model runs', () => {
  it('finds the step that began last, also around the end of a cycle', () => {
    expect([0.95, 0, 0.29, 0.3, 0.59, 0.7].map((phase) => stepAt(model, phase))).toEqual([0, 0, 0, 1, 1, 2])
    expect(stepAt({}, 0.5)).toBeUndefined()
  })

  it('says what happens when there is time to read it', () => {
    const teller = new MotionTeller(model)
    expect(teller.at(0.95, 0.1, 0.05)).toEqual({ title: 'Moving, 1 of 3: Fill', body: 'Blood flows in.' })
    // A step without a name keeps it to itself.
    expect(teller.at(0.7, 5, 0.05)).toEqual({ title: 'Moving, 3 of 3', body: 'All is still.' })
  })

  it('leaves out the long words when the steps go by fast, and never flickers', () => {
    const teller = new MotionTeller(model)
    const first = teller.at(0.95, 0.1, 1)
    expect(first).toEqual({ title: 'Moving, 1 of 3: Fill' })
    expect(teller.at(0.35, 0.4, 1)).toBe(first)
    expect(teller.at(0.75, 0.4, 1)).toBe(first)
    expect(teller.at(0.35, 0.6, 1)).toEqual({ title: 'Moving, 2 of 3: Squeeze' })
  })

  it('starts anew after a rest', () => {
    const teller = new MotionTeller(model)
    teller.at(0.95, 0.1, 1)
    teller.rest()
    expect(teller.at(0.35, 0.1, 1)).toEqual({ title: 'Moving, 2 of 3: Squeeze' })
  })
})
