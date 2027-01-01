import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { courseFiles, fingerprint } from '../scripts/check-reviews.ts'

// The results of the review panel. docs/quality/state-alignment.md explains every field.
const ROOT = join(import.meta.dirname, '..')
const RESULTS = join(ROOT, 'docs/quality/state-alignment/courses')
const QUESTIONS = {
  subject: ['S1', 'S2', 'S3', 'S4'],
  teacher: ['T1', 'T2', 'T3', 'T4', 'T5'],
  standards: ['C1', 'C2', 'C3'],
  tests: ['X1', 'X2', 'X3'],
}
const ROLES = Object.keys(QUESTIONS) as (keyof typeof QUESTIONS)[]

const text = z.string().trim().min(1)
const place = z.string().regex(/^(course|(lessons|examples|labs|assessments|media)\/[^#]+)(#.+)?$/)
const places = z.array(place)
const grades = z.array(z.number().int().min(0).max(12)).min(1)
const compared = z.strictObject({ state: z.string().length(2), url: z.url(), note: text })
const code = { framework: text, code: text }

const resultSchema = z.strictObject({
  course: text,
  fingerprint: z.string().regex(/^[0-9a-f]{16}$/),
  guide: z.union([z.literal('trial'), z.iso.date()]),
  reviewers: z.array(
    z.strictObject({ role: z.enum(ROLES), by: z.enum(['ai', 'person']), date: z.iso.date() }),
  ),
  ratings: z.array(
    z.strictObject({
      question: text,
      rating: z.number().int().min(0).max(3).nullable(),
      evidence: z.array(z.strictObject({ place, note: text })).min(1),
      improve: z.string(),
    }),
  ),
  coverage: z.array(
    z.strictObject({
      ...code,
      coverage: z.enum(['full', 'part', 'none']),
      // The learner shows it to a helper. Only what is full can say so.
      helper: z.literal(true).optional(),
      taught: places,
      practiced: places,
      tested: places,
      missing: z.string(),
    }),
  ),
  alsoTeaches: z.array(
    z.strictObject({
      ...code,
      coverage: z.enum(['full', 'part']),
      helper: z.literal(true).optional(),
      where: places.min(1),
      note: text,
    }),
  ),
  tests: z.array(compared.extend({ name: text, grades })),
  notCompared: z.array(compared),
  mistakes: z.array(
    z.strictObject({
      role: z.enum(ROLES),
      place,
      what: text,
      evidence: text,
      serious: z.enum(['stops release', 'fix first', 'can wait']),
    }),
  ),
  disagreements: z.array(z.strictObject({ about: text, views: z.array(text).min(2), ended: text })),
  issues: z.array(z.url()),
})
type Result = z.infer<typeof resultSchema>

const placesOf = (result: Result) => [
  ...result.ratings.flatMap(({ evidence }) => evidence.map((item) => item.place)),
  ...result.coverage.flatMap(({ taught, practiced, tested }) => [...taught, ...practiced, ...tested]),
  ...result.alsoTeaches.flatMap(({ where }) => where),
  ...result.mistakes.map((mistake) => mistake.place),
]

/** Whether a file of the course has this place, such as `lessons/same-amount#rule`. */
function exists(course: string, name: string) {
  const [file, id] = name.split('#')
  const path = join(ROOT, 'content/courses', course, file.startsWith('media/') ? file : `${file}.json`)
  if (!existsSync(path)) return false
  return id === undefined || readFileSync(path, 'utf8').includes(`"id": "${id}"`)
}

describe.each(readdirSync(RESULTS))('evaluation %s', (file) => {
  const result = resultSchema.parse(JSON.parse(readFileSync(join(RESULTS, file), 'utf8')))

  test('answers every question once, in all four roles', () => {
    expect(file).toBe(`${result.course}.json`)
    expect(result.reviewers.map(({ role }) => role).sort()).toEqual([...ROLES].sort())
    // T5 was added after the trial.
    const asked = Object.values(QUESTIONS)
      .flat()
      .filter((question) => result.guide !== 'trial' || question !== 'T5')
    expect(result.ratings.map(({ question }) => question).sort()).toEqual(asked.sort())
  })

  test('says what is missing when a standard is not fully covered', () => {
    for (const { code, coverage, helper } of [...result.coverage, ...result.alsoTeaches])
      if (helper) expect(coverage, `${code} with a helper`).toBe('full')
    for (const { code, coverage, taught, practiced, tested, missing } of result.coverage) {
      if (coverage === 'full')
        expect(
          [taught, practiced, tested].every(({ length }) => length > 0),
          code,
        ).toBe(true)
      else expect(missing.trim(), code).not.toBe('')
    }
  })

  // A later change to the course makes a result out of date. That is no mistake in the course, so nothing fails.
  const current = fingerprint(courseFiles(result.course)) === result.fingerprint
  test.runIf(current)('names places and standards that the course has', () => {
    expect(placesOf(result).filter((name) => !exists(result.course, name))).toEqual([])
    const course = JSON.parse(
      readFileSync(join(ROOT, 'content/courses', result.course, 'course.json'), 'utf8'),
    ) as { standards?: { framework: string; code: string }[] }
    const covered = result.coverage.map(({ framework, code }) => `${framework} ${code}`)
    for (const { framework, code } of course.standards ?? [])
      expect(
        covered.some((item) => item.startsWith(`${framework} ${code}`)),
        code,
      ).toBe(true)
  })
})
