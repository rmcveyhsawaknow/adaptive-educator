import { describe, expect, it } from 'vitest'
import { randomTraits } from './learner'
import { SimulatedEngine } from './engine'
import { report } from './report'
import { Rng } from './rng'
import { measure, population, simulate, SKILLS } from './run'
import type { FieldProfile } from '../../../src/engine/fit'
import { DIMENSIONS, PATHWAYS } from './world'

/** Thresholds from docs/adaptive/model.md. Change them there first. */

type Metrics = ReturnType<typeof measure>
const check = report('Simulated learners')

describe('simulated learners', { timeout: 60_000 }, () => {
  let term: Metrics | undefined
  const twelveWeeks = () => (term ??= measure(population(200, 12)))

  it('are placed accurately within the item limit', () => {
    const m = twelveWeeks()
    check('Placement error (RMSE, logits)', m.placementRmse, { max: 0.75 })
    check('Placement bias (logits)', m.placementBias, { min: -0.2, max: 0.2 })
    check('Placements within one logit', m.placementWithinOne, { min: 0.8 })
    check('Placements that reach the confidence target', m.placementConfident, { min: 0.85 })
  })

  it('work in the target success band', () => {
    const m = twelveWeeks()
    check('Mean success rate', m.successMean, { min: 0.7, max: 0.85 })
    check('Learner-weeks inside the band', m.successInBand, { min: 0.8 })
    const fixed = measure(population(100, 12, { itemsPerCheck: 3 }))
    check('Learner-weeks inside the band, three fixed items per check', fixed.successInBand, { min: 0.8 })
  })

  it('are called proficient only when they are', () => {
    check('Proficient claims that are true', twelveWeeks().proficientClaimsTrue, { min: 0.9 })
    check('Already known claims that are true', twelveWeeks().alreadyKnownTrue, { min: 0.95 })
  })

  it('are guaranteed the baseline and stretched beyond their grade', () => {
    const m = twelveWeeks()
    check('Lowest baseline share while it is unfinished', m.baselineShareLowest, { min: 0.5 })
    check('Baseline coverage gained in 12 weeks, 10th percentile', m.coverageGainLow, { min: 0.1 })
    check('Baseline share once 80% is secure', m.baselineShareSecured, { min: 0.35 })
    check('Stretch work above grade', m.stretchAbove, { min: 0.4 })
    const year = measure(population(60, 36))
    check('Baseline truly known after 36 weeks', year.coverageTrueEnd, { min: 0.8 })
    check('The same as estimated by the engine', year.coverageEnd, { min: 0.8 })
  })

  it('have their strengths ranked correctly', () => {
    const m = twelveWeeks()
    check('Rank correlation with true aptitudes', m.strengthCorrelation, { min: 0.65 })
    check('True top strength in the top three', m.topStrengthInTopThree, { min: 0.8 })
    check('Named strengths that are real', m.strengthClaimsTrue, { min: 0.85 })
  })

  it('get interests and pathways that fit', () => {
    const m = twelveWeeks()
    check('Rank correlation with true interests', m.interestCorrelation, { min: 0.75 })
    check('Best pathway in the top three', m.bestPathwayInTopThree, { min: 0.8 })
  })
})

describe('the engine', { timeout: 60_000 }, () => {
  const typical = (strong: string[], interest: number[]) => ({
    ...randomTraits(new Rng(3)),
    grade: 8,
    general: 0,
    aptitude: DIMENSIONS.map((d) => (strong.includes(d) ? 1.2 : -0.5)),
    interest,
    readingDifficulty: 0,
  })

  /** The best pathway family for a learner strong in the given dimensions with the given interests. */
  const families = (strong: string[], interest: number[]) => {
    const traits = typical(strong, interest)
    return Array.from(
      { length: 10 },
      (_, i) => simulate(traits, 50 + i, 12).engine.pathways()[0].pathway.family,
    )
  }
  const share = (list: string[], family: string) => list.filter((f) => f === family).length / list.length

  it('leads mechanical and spatial learners to trades', () => {
    const list = families(['mechanical', 'spatial'], [1.5, 0, 0, -0.5, -0.5, -0.5])
    expect(share(list, 'trade')).toBeGreaterThanOrEqual(0.9)
  })

  it('leads verbal and quantitative learners to advanced study', () => {
    const list = families(['verbal', 'quantitative'], [-1, 1.5, 0, 0, 0, -0.5])
    expect(share(list, 'advanced')).toBeGreaterThanOrEqual(0.9)
  })

  it('names different fields of study for different strengths, each with a reason', () => {
    const fields = PATHWAYS.map((path): FieldProfile => ({
      ...path,
      kind: 'field',
      title: path.id,
      families: [path.family],
      skills: [],
      fields: [],
    }))
    const best = (strong: string[], interest: number[]) =>
      Array.from({ length: 10 }, (_, i) => {
        const { engine } = simulate(typical(strong, interest), 50 + i, 12)
        const { fits } = engine.fields(fields)
        for (const { reason } of fits) expect(reason).toMatch(/^You (are strong in|like) /)
        return fits[0]?.profile.id
      })
    const often = (list: unknown[], ...ids: string[]) =>
      list.filter((id) => ids.includes(String(id))).length / list.length
    const maker = best(['mechanical', 'spatial'], [1.5, 0, 0, -0.5, -0.5, -0.5])
    const thinker = best(['verbal', 'social'], [-1, 0, 0, 0.5, 1.5, -0.5])
    const scientist = best(['scientific', 'quantitative'], [-0.5, 1.5, 0, 0, -0.5, 0])
    expect(often(maker, 'welding', 'electrical', 'carpentry')).toBeGreaterThanOrEqual(0.9)
    expect(often(thinker, 'law and humanities')).toBeGreaterThanOrEqual(0.9)
    expect(often(scientist, 'mathematics and physics', 'life sciences')).toBeGreaterThanOrEqual(0.9)
  })

  it('recommends no pathway and names no strength before there is evidence', () => {
    const engine = new SimulatedEngine(SKILLS, 6)
    expect(engine.pathways()).toEqual([])
    expect(engine.strengths().every((s) => s.confidence < 0.8)).toBe(true)
    for (const r of population(20, 0)) expect(r.engine.pathways()).toEqual([])
  })

  it('gives the same result for the same learner and seed', () => {
    const run = () => simulate(randomTraits(new Rng(9)), 4, 3).engine
    expect(run().mastery.changes()).toEqual(run().mastery.changes())
  })
})
