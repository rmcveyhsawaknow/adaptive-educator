import { describe, expect, it } from 'vitest'
import { logistic } from '../../src/engine/evidence'
import {
  covers,
  partsSummary,
  scoreParts,
  toStrengthen,
  type Part,
  type Scored,
} from '../../src/engine/parts'
import { Rng } from './sim/rng'

const NAMES = ['mechanical', 'electrical', 'fluids', 'civil', 'computer'] as const
type Name = (typeof NAMES)[number]
const parts: Part[] = NAMES.map((id) => ({ id, title: id, domains: [`engineering.${id}`], floor: 0.6 }))
const answer = (score: number, ...skills: string[]): Scored => ({
  skills: skills.map((skill) => `engineering.${skill}`),
  earned: score,
  possible: 1,
})

describe('a result for each discipline', () => {
  it('counts a task in every discipline it needs, and others in none', () => {
    const results = scoreParts(parts, [
      answer(1, 'fluids.pipe', 'civil.dam'),
      answer(0, 'civil.ground'),
      answer(1, 'systems.whole'),
    ])
    const of = (id: Name) => results.find(({ part }) => part.id === id)!
    expect(of('fluids')).toMatchObject({ earned: 1, possible: 1, score: 1, reached: true, review: [] })
    expect(of('civil')).toMatchObject({ score: 0.5, reached: false, review: ['engineering.civil.ground'] })
    expect(of('computer')).toMatchObject({ score: undefined, reached: false })
  })

  it('does not take one domain for another that starts the same way', () => {
    expect(covers({ domains: ['engineering.civil'] }, 'engineering.civil.dam')).toBe(true)
    expect(covers({ domains: ['engineering.civil'] }, 'engineering.civil-law.dam')).toBe(false)
  })

  it('names what to review, the weakest skill first', () => {
    const [mechanical] = scoreParts(parts, [
      answer(0.5, 'mechanical.shaft'),
      answer(1, 'mechanical.gear'),
      answer(0, 'mechanical.seal'),
      answer(0.7, 'mechanical.bearing'),
      answer(0.8, 'mechanical.balance'),
    ])
    expect(mechanical!.review).toEqual(
      ['seal', 'shaft', 'bearing'].map((id) => `engineering.mechanical.${id}`),
    )
  })

  it('reaches a floor exactly, also when a sum is not exact for a computer', () => {
    const [mechanical] = scoreParts(
      parts,
      [0.1, 0.7, 1].map((score) => answer(score, 'mechanical.gear')),
    )
    expect(mechanical!.reached).toBe(true)
  })

  it('is said in plain words', () => {
    const said = (...low: Name[]) =>
      partsSummary(
        scoreParts(
          parts,
          NAMES.map((name) => answer(low.includes(name) ? 0 : 1, `${name}.x`)),
        ),
      )
    expect(said()).toBe('You reached the goal in all 5 parts.')
    expect(said('civil')).toBe(
      'You reached the goal in mechanical, electrical, fluids and computer. Strengthen civil before you try again.',
    )
    expect(said(...NAMES)).toBe(
      'Strengthen mechanical, electrical, fluids, civil and computer before you try again.',
    )
  })
})

describe('simulated learners in the capstone', () => {
  const RUNS = 400
  const TASKS = 8
  const PASS = 0.7
  /** Tasks in steps, as in a lab: each has five checks. Ability is relative to the difficulty of the test. */
  function take(ability: (name: Name) => number, seed: number) {
    const rng = new Rng(seed)
    const answers = NAMES.flatMap((name) =>
      Array.from({ length: TASKS }, (_, i) => {
        const chance = logistic(ability(name) - (i - (TASKS - 1) / 2) * 0.15)
        const steps = Array.from({ length: 5 }, () => Number(rng.next() < chance))
        return answer(steps.reduce((a, b) => a + b) / 5, `${name}.skill-${i % 4}`)
      }),
    )
    const results = scoreParts(parts, answers)
    const share = answers.reduce((sum, { earned }) => sum + earned, 0) / answers.length
    return { results, passed: share >= PASS && results.every(({ reached }) => reached) }
  }
  const runs = (ability: (name: Name) => number) =>
    Array.from({ length: RUNS }, (_, i) => take(ability, i + 1))
  const often = (list: readonly boolean[]) => list.filter(Boolean).length / list.length

  it.each(NAMES)('who are strong only in %s are told to strengthen each of the others', (strong) => {
    const all = runs((name) => (name === strong ? 2 : -0.5))
    expect(all.some(({ passed }) => passed)).toBe(false)
    for (const name of NAMES) {
      const told = often(
        all.map(({ results }) => toStrengthen(results).some(({ part }) => part.id === name)),
      )
      if (name === strong) expect(told).toBeLessThanOrEqual(0.05)
      else expect(told).toBeGreaterThanOrEqual(0.9)
    }
    for (const { results } of all)
      for (const { review } of toStrengthen(results)) expect(review.length).toBeGreaterThan(0)
  })

  it('who are weak in one do not pass, although their points would be enough', () => {
    const all = runs((name) => (name === 'civil' ? -0.5 : 2.5))
    expect(often(all.map(({ passed }) => passed))).toBeLessThanOrEqual(0.1)
  })

  it('who are strong in all pass', () => {
    expect(often(runs(() => 2).map(({ passed }) => passed))).toBeGreaterThanOrEqual(0.9)
  })
})
