import { describe, expect, it } from 'vitest'
import model from '../../content/models/coulomb-balance.json'
import {
  apartAt,
  chargedAt,
  knobAt,
  pushAt,
  TESTS,
  TOUCH,
  twistAt,
} from '../../art/study/coulomb-balance-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at

describe('the balance of Coulomb', () => {
  it('stands at the angles of his three tests', () => {
    ;(['first', 'second', 'third'] as const).forEach((id, i) => {
      expect(knobAt(at(id))).toBeCloseTo(TESTS[i]!.knob, 6)
      expect(apartAt(at(id))).toBeCloseTo(TESTS[i]!.apart, 6)
      expect(chargedAt(at(id))).toBe(true)
    })
    expect(twistAt(at('first'))).toBeCloseTo(36, 6)
    expect(twistAt(at('second'))).toBeCloseTo(144, 6)
    expect(twistAt(at('third'))).toBeCloseTo(575.5, 6)
  })

  it('draws four times the push at half the distance', () => {
    expect(pushAt(at('second')) / pushAt(at('first'))).toBeCloseTo(4, 6)
    expect(pushAt(at('third')) / pushAt(at('second'))).toBeCloseTo(4, 1)
  })

  it('touches without a charge at the start, and springs back when the knob is let go', () => {
    expect(chargedAt(at('touch'))).toBe(false)
    expect(apartAt(at('touch'))).toBeCloseTo(TOUCH, 6)
    expect(apartAt(at('back'))).toBeGreaterThan(apartAt(at('third')))
    expect(knobAt(at('back'))).toBeLessThan(TESTS[2].knob)
    expect(apartAt(at('back') + 0.02)).toBeGreaterThan(apartAt(at('back')))
  })

  it('ends as it starts', () => {
    expect(apartAt(1)).toBeCloseTo(apartAt(0), 6)
    expect(knobAt(1)).toBeCloseTo(knobAt(0), 6)
    expect(chargedAt(1)).toBe(false)
  })
})
