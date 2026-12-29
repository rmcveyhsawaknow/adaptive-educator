import { describe, expect, it } from 'vitest'
import model from '../../content/models/sink-trap.json'
import {
  bowlAt,
  frostAt,
  leakAt,
  looseAt,
  loweredAt,
  missingAt,
  runningAt,
  spiltAt,
} from '../../art/study/sink-trap-motion'

const at = (id: string) => model.steps.find((step) => step.id === id)!.at
const PHASES = Array.from({ length: 201 }, (_, i) => i / 200)

describe('the sink trap', () => {
  it('ends a cycle as it began, with a full sink and a closed bend', () => {
    for (const phase of [0, 1]) {
      expect(bowlAt(phase)).toBeCloseTo(1, 9)
      for (const still of [runningAt, missingAt, spiltAt, frostAt, leakAt, looseAt, loweredAt])
        expect(still(phase)).toBeCloseTo(0, 9)
    }
  })

  it('lets gas through only when the water is gone from the bend', () => {
    for (const phase of PHASES)
      if (leakAt(phase) > 0) expect(missingAt(phase), `${phase}`).toBeCloseTo(1, 9)
    expect(leakAt(at('empty'))).toBe(1)
    expect(leakAt(at('sealed'))).toBe(0)
    expect(leakAt(at('draining'))).toBe(0)
  })

  it('loses its water only while the vent is closed', () => {
    for (const phase of PHASES)
      if (missingAt(phase) > missingAt(phase - 0.005)) expect(frostAt(phase), `${phase}`).toBe(1)
    expect(runningAt(at('draining'))).toBe(1)
    expect(frostAt(at('draining'))).toBe(0)
  })

  it('takes the bend down only with loose nuts, no running water and its water in the bucket', () => {
    for (const phase of PHASES)
      if (loweredAt(phase) > 0) {
        expect(looseAt(phase), `${phase}`).toBe(1)
        expect(runningAt(phase), `${phase}`).toBe(0)
        expect(spiltAt(phase), `${phase}`).toBeCloseTo(1, 9)
      }
    expect(loweredAt(at('open'))).toBe(1)
  })
})
