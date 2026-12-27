import { appendFileSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { randomTraits } from './learner'
import { evidence, ReferenceEngine } from './reference'
import { Rng } from './rng'
import { measure, population, readingPenalty, simulate, SKILLS } from './run'
import { DIMENSIONS } from './world'

/** Thresholds from docs/adaptive/model.md. Change them there first. */

type Metrics = ReturnType<typeof measure>
const rows: string[] = []

/** Checks one number against its limits and adds it to the report. */
function check(name: string, value: number, limit: { min?: number; max?: number }) {
  const { min = -Infinity, max = Infinity } = limit
  const text = [min > -Infinity ? `at least ${min}` : '', max < Infinity ? `at most ${max}` : '']
  const pass = value >= min && value <= max
  rows.push(
    `| ${name} | ${value.toFixed(3)} | ${text.filter(Boolean).join(', ')} | ${pass ? 'yes' : 'NO'} |`,
  )
  expect.soft(value, name).toBeGreaterThanOrEqual(min)
  expect.soft(value, name).toBeLessThanOrEqual(max)
}

afterAll(() => {
  const report = [
    '## Simulated learners',
    '',
    '| Measure | Result | Threshold | Met |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n')
  // GitHub shows this file on the run's summary page. SIM_REPORT writes the same report locally.
  const target = process.env.SIM_REPORT ?? process.env.GITHUB_STEP_SUMMARY
  if (target) appendFileSync(target, report)
})

describe('simulated learners', { timeout: 60_000 }, () => {
  let term: Metrics | undefined
  const twelveWeeks = () => (term ??= measure(population(200, 12)))

  it('are placed accurately within the item limit', () => {
    const m = twelveWeeks()
    check('Placement error (RMSE, logits)', m.placementRmse, { max: 0.75 })
    check('Placement bias (logits)', m.placementBias, { min: -0.2, max: 0.2 })
    check('Placements within one logit', m.placementWithinOne, { min: 0.8 })
    check('Placements that reach the confidence target', m.placementConfident, { min: 0.55 })
  })

  it('work in the target success band', () => {
    const m = twelveWeeks()
    check('Mean success rate', m.successMean, { min: 0.7, max: 0.85 })
    check('Learner-weeks inside the band', m.successInBand, { min: 0.8 })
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

describe('reference engine', { timeout: 60_000 }, () => {
  /** The best pathway family for a learner strong in the given dimensions with the given interests. */
  const families = (strong: string[], interest: number[]) => {
    const traits = {
      ...randomTraits(new Rng(3)),
      grade: 8,
      general: 0,
      aptitude: DIMENSIONS.map((d) => (strong.includes(d) ? 1.2 : -0.5)),
      interest,
      readingDifficulty: 0,
    }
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

  it('recommends no pathway and names no strength before there is evidence', () => {
    const engine = new ReferenceEngine(SKILLS, 6)
    expect(engine.pathways()).toEqual([])
    expect(engine.strengths().every((s) => s.confidence < 0.8)).toBe(true)
    for (const r of population(20, 0)) expect(r.engine.pathways()).toEqual([])
  })

  it('keeps serving the baseline after its share falls', () => {
    const engine = new ReferenceEngine(SKILLS, 6)
    const shares = { baseline: 0.7, stretch: 0.18, exploration: 0.12 }
    engine.shares = () => shares
    for (let i = 0; i < 500; i++) engine.nextTrack(0)
    Object.assign(shares, { baseline: 0.25, stretch: 0.55, exploration: 0.2 })
    const next = Array.from({ length: 40 }, () => engine.nextTrack(0))
    expect(next.filter((t) => t === 'baseline').length).toBeGreaterThanOrEqual(9)
  })

  it('ignores text the learner may not be able to read, but not in reading itself', () => {
    const engine = new ReferenceEngine(SKILLS, 6)
    const item = { skill: 0, level: 0, guess: 0, needsReading: false, readingLevel: 0 }
    const reading = SKILLS.find((s) => s.subject === 1)!.id
    const workshop = SKILLS.find((s) => s.subject === 4)!.id
    engine.observe({ ...item, skill: reading, needsReading: true }, 0, 1)
    expect(engine.state[reading].answers).toBe(1)
    const before = { ...engine.state[workshop] }
    engine.observe({ ...item, skill: workshop, needsReading: true, readingLevel: 9 }, 0, 1)
    expect(engine.state[workshop]).toEqual(before)
    engine.observe({ ...item, skill: workshop, readingLevel: 9 }, 0, 1)
    expect(engine.state[workshop].answers).toBe(1)
  })

  it('counts a success day once, even after a miss that day', () => {
    const engine = new ReferenceEngine(SKILLS, 6)
    const item = { skill: 0, level: 0, guess: 0, needsReading: false, readingLevel: 0 }
    for (const score of [0, 1, 1]) engine.observe(item, score, 1)
    expect(engine.state[0].goodDays).toBe(1)
    engine.observe(item, 1, 2)
    expect(engine.state[0].goodDays).toBe(2)
  })

  it('gives the same result for the same learner and seed', () => {
    const run = () => simulate(randomTraits(new Rng(9)), 4, 3).engine
    expect(run().state).toEqual(run().state)
  })

  it('learns less from a right answer that could be a guess', () => {
    const typed = evidence(0, 0, 0, 1)
    const chosen = evidence(0, 0, 0.25, 1)
    expect(typed.pull).toBeCloseTo(0.5)
    expect(typed.information).toBeCloseTo(0.25)
    expect(chosen.pull).toBeLessThan(typed.pull)
    expect(chosen.information).toBeLessThan(typed.information)
  })
})
