import { describe, expect, it } from 'vitest'
import model from '../../content/models/compass.json'
import { arrowsAt, FAR, magnetAt, NEAR, needleAt, turnAt } from '../../art/study/compass-motion'

const { PI, cos } = Math
const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the compass', () => {
  it('points north while the magnet is far away', () => {
    for (const id of ['balance', 'north', 'back']) {
      expect(magnetAt(at(id)), id).toBeCloseTo(FAR, 4)
      expect(cos(needleAt(at(id))), id).toBeGreaterThan(0.999)
    }
  })

  it('turns the end to the magnet that is different from the near end of the magnet', () => {
    // The south end of the magnet faces the compass, so the red north end of the needle turns to it
    expect(magnetAt(at('swing'))).toBeCloseTo(NEAR, 4)
    expect(cos(turnAt(at('swing')))).toBeCloseTo(1, 6)
    expect(cos(needleAt(at('swing')))).toBeLessThan(-0.999)
    // The north end of the magnet faces the compass, and the gray south end of the needle is there already
    expect(magnetAt(at('stay'))).toBeCloseTo(NEAR, 4)
    expect(cos(turnAt(at('stay')))).toBeCloseTo(-1, 6)
    expect(cos(needleAt(at('stay')))).toBeGreaterThan(0.999)
  })

  it('shows the two forces only in the first step, and ends as it began', () => {
    for (const { id, at: phase } of model.steps) expect(arrowsAt(phase), id).toBe(id === 'balance' ? 1 : 0)
    expect(magnetAt(1)).toBeCloseTo(magnetAt(0), 9)
    expect(cos(turnAt(1))).toBeCloseTo(cos(turnAt(0)), 9)
    expect(needleAt(1)).toBeCloseTo(needleAt(0), 6)
  })
})
