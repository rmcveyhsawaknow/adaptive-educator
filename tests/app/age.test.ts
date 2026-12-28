import { describe, expect, it } from 'vitest'
import { AGE_GROUPS, ageOf, workingYears, type AgeGroup } from '../../src/app/screens/fields/age.ts'
import type { Learner } from '../../src/app/screen.ts'
import type { Profile } from '../../src/app/storage/schema.ts'

const learner = (ageBand: Profile['ageBand'], created: Date, ageGroup: AgeGroup | null = null) =>
  ({ profile: { ageBand, created: created.getTime() }, preferences: { ageGroup } }) as unknown as Learner
const NOW = new Date(2026, 11, 28)

describe('the age of a learner', () => {
  it('comes from the grade in school, as two years', () => {
    expect(ageOf(learner('k-2', NOW), 0, NOW)).toEqual({ year: 2026, from: 5, to: 6 })
    expect(ageOf(learner('9-12', NOW), 10, NOW)).toEqual({ year: 2026, from: 15, to: 16 })
  })

  it('grows with the school years since setup, not with the calendar', () => {
    const from = (setup: Date, now: Date) => ageOf(learner('6-8', setup), 6, now)?.from
    expect(from(new Date(2026, 8, 1), new Date(2027, 4, 1))).toBe(11)
    expect(from(new Date(2026, 8, 1), new Date(2027, 8, 1))).toBe(12)
    expect(from(new Date(2025, 4, 1), new Date(2026, 11, 1))).toBe(13)
    // A clock that was set back.
    expect(from(new Date(2030, 0, 1), NOW)).toBe(11)
  })

  it('never comes from the grade of an adult', () => {
    expect(ageOf(learner('adult', NOW), 8, NOW)).toBeUndefined()
    expect(ageOf(learner('adult', NOW, '30s'), 8, NOW)).toEqual({ year: 2026, from: 30, to: 39 })
    expect(ageOf(undefined, undefined, NOW)).toBeUndefined()
    expect(ageOf(learner('6-8', NOW), undefined, NOW)).toBeUndefined()
  })
})

describe('working years', () => {
  it('for a child', () => {
    const years = workingYears({ year: 2026, from: 7, to: 8 }, 2035, 2026)
    expect(years).toMatchObject({ start: 2026, end: 2086, counted: 2035, grown: 2037 })
    expect(years.words).toBe(
      'You turn 18 in about 2036 or 2037. Many people work until about 67. For you that is 2085 or 2086. The official numbers reach 2035. Nobody has counted the years after that, so there is only a direction.',
    )
  })

  it('says the same years to a pupil all through a school year', () => {
    const pupil = learner('9-12', new Date(2026, 8, 1))
    for (const now of [
      new Date(2026, 8, 1),
      NOW,
      new Date(2027, 0, 2),
      new Date(2027, 5, 30),
      new Date(2027, 6, 1),
    ]) {
      const { grown, words } = workingYears(ageOf(pupil, 10, now), 2035, now.getFullYear())
      expect(grown, String(now)).toBe(2029)
      expect(words).toContain('2077 or 2078')
    }
  })

  it('for an adult', () => {
    const years = workingYears({ year: 2026, from: 30, to: 39 }, 2035, 2026)
    expect(years).toMatchObject({ start: 2026, end: 2063 })
    expect(years.grown).toBeUndefined()
    expect(years.words).toContain('For you that is between 2054 and 2063.')
  })

  it('without an age, and without numbers', () => {
    const years = workingYears(undefined, undefined, 2026)
    expect(years).toEqual({
      start: 2026,
      end: 2075,
      words: 'A working life is often 40 years or more. No official numbers for all of it look ahead.',
    })
  })

  it('works for every group, and tells nobody that they are too old', () => {
    for (const { from, to } of Object.values(AGE_GROUPS)) {
      const { start, end, words } = workingYears({ year: 2026, from, to }, 2035, 2026)
      expect(end).toBeGreaterThan(start)
      expect(words).not.toMatch(/too |undefined|NaN/)
    }
    expect(workingYears({ year: 2026, from: 60, to: 69 }, 2035, 2026).words).toContain(
      'For you that is up to 2033.',
    )
  })
})
