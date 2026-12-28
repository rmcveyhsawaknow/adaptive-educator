// The years in which a learner will work, from a rough age. Rules: docs/privacy.md, P13. Pure, so it runs in tests.
import type { Learner } from '../../screen.ts'

/** The groups an adult may pick, with the ages in them. The ids are saved, so they never change their meaning. */
export const AGE_GROUPS = {
  'under-20': { label: 'Under 20', from: 18, to: 19 },
  '20s': { label: '20s', from: 20, to: 29 },
  '30s': { label: '30s', from: 30, to: 39 },
  '40s': { label: '40s', from: 40, to: 49 },
  '50s': { label: '50s', from: 50, to: 59 },
  '60-and-up': { label: '60 and up', from: 60, to: 69 },
} as const
export type AgeGroup = keyof typeof AGE_GROUPS

/** When full Social Security benefits start for people born in 1960 or later. Only an end for the bar. */
export const RETIRES = 67
const GROWN = 18
/** The age at which grade 0, kindergarten, usually starts. */
const STARTS_SCHOOL = 5
/** A school year is counted from July, before the first schools open. */
const JULY = 6

const schoolYearOf = (date: Date) => date.getFullYear() - (date.getMonth() < JULY ? 1 : 0)

export interface AgeRange {
  /** The year they hold for. For a learner in school, the one in which the school year started. */
  year: number
  from: number
  to: number
}

/**
 * A learner in school: two years, from the grade given at setup and how long ago that was. An adult: the group they
 * picked. An adult's saved grade is only where the work starts, so it never counts. Undefined when nobody said.
 */
export function ageOf(
  learner: Learner | undefined,
  grade: number | undefined,
  now: Date,
): AgeRange | undefined {
  if (!learner) return undefined
  const { profile, preferences } = learner
  if (profile.ageBand === 'adult') {
    const group = preferences.ageGroup && AGE_GROUPS[preferences.ageGroup]
    return group ? { year: now.getFullYear(), from: group.from, to: group.to } : undefined
  }
  if (grade === undefined) return undefined
  const years = Math.max(0, schoolYearOf(now) - schoolYearOf(new Date(profile.created)))
  const from = STARTS_SCHOOL + grade + years
  return { year: schoolYearOf(now), from, to: from + 1 }
}

export interface WorkingYears {
  /** The first and the last year of the bar. */
  start: number
  end: number
  /** The last year that official numbers reach, when some look ahead. */
  counted?: number
  /** About the year of turning 18, when that is ahead. */
  grown?: number
  /** All of it in words. */
  words: string
}

const span = (from: number, to: number) => (from === to ? `${from}` : `${from} or ${to}`)

/**
 * @param counted The last year of the official numbers about this field, when there are some.
 * @param about Who is meant: the reader, or the child of a grown-up who reads this.
 */
export function workingYears(
  age: AgeRange | undefined,
  counted: number | undefined,
  year: number,
  about: 'you' | 'them' = 'you',
): WorkingYears {
  const reach = counted
    ? `The official numbers reach ${counted}.`
    : 'No official numbers for all of it look ahead.'
  const after = 'Nobody has counted the years after that, so there is only a direction.'
  const ahead = counted ? { counted } : {}
  if (!age) {
    // About as long as a working life.
    return {
      start: year,
      end: year + RETIRES - GROWN,
      ...ahead,
      words: `A working life is often 40 years or more. ${reach}${counted ? ` ${after}` : ''}`,
    }
  }
  const last = [age.to, age.from].map((years) => Math.max(year, age.year + RETIRES - years))
  const grown = [age.to, age.from].map((years) => age.year + GROWN - years)
  const young = age.to < GROWN
  const end = Math.max(...last, counted ?? 0, year + 1)
  const range =
    last[0] === last[1] || age.to - age.from > 1
      ? `between ${last[0]} and ${last[1]}`
      : span(last[0]!, last[1]!)
  const words = [
    young ? `${about === 'you' ? 'You' : 'They'} turn 18 in about ${span(grown[0]!, grown[1]!)}.` : '',
    last[1]! <= year
      ? 'Many people your age choose how long they go on working.'
      : `Many people work until about ${RETIRES}. For ${about} that is ${last[0]! <= year ? `up to ${last[1]}` : range}.`,
    reach,
    counted ? after : '',
  ]
  return {
    start: year,
    end,
    ...ahead,
    ...(young && { grown: grown[1]! }),
    words: words.filter(Boolean).join(' '),
  }
}
