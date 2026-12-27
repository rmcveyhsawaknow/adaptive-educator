import { describe, it } from 'vitest'
import { report } from './report'
import { measure, population, readingPenalty } from './run'

// Learners and content that are harder than the engine expects. In a file of its own so it runs in parallel.
const check = report('Simulated learners in harder conditions')

describe('simulated learners in harder conditions', { timeout: 60_000 }, () => {
  it('show their interests through choices when their inventory answers are random', () => {
    const unreliable = measure(population(100, 12, { randomInventory: true }))
    check('Interest correlation from choices alone', unreliable.interestCorrelation, { min: 0.3 })
  })

  it('are not marked down in hands-on skills for weak reading', () => {
    check('Hands-on level lost to reading difficulty (logits)', readingPenalty(80, 12), {
      min: -0.3,
      max: 0.3,
    })
  })

  it('are still served when authors misjudge the aptitudes a skill needs', () => {
    const m = measure(population(100, 12, { weightError: 1 }))
    check('Rank correlation with true aptitudes, wrong weights', m.strengthCorrelation, { min: 0.55 })
    check('Named strengths that are real, wrong weights', m.strengthClaimsTrue, { min: 0.8 })
  })

  it('are still served when authors misjudge whole subjects', () => {
    const m = measure(population(100, 12, { subjectBias: 0.6 }))
    check('Named strengths that are real, biased difficulty', m.strengthClaimsTrue, { min: 0.75 })
    check('Proficient claims that are true, biased difficulty', m.proficientClaimsTrue, { min: 0.85 })
  })
})
