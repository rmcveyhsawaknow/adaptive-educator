import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { coverageOfState, stateReadings } from '../scripts/build-coverage.ts'
import type { Crosswalk } from '../scripts/build-crosswalk.ts'
import { ledgerOf } from '../scripts/standards-gaps.ts'
import {
  ownCodeProblems,
  ownCodes,
  readTargets,
  targetCodes,
  unknownCodes,
} from '../scripts/state-codes.ts'
import { frameworkOf, reachedBy, TARGET, type Evaluated, type Readings } from '../scripts/state-links.ts'
import { standardSchema } from '../src/schema/content.ts'

const ROOT = join(import.meta.dirname, '..')
const read = (path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
const SHARED = ['ccss-math', 'ccss-ela', 'ngss', 'c3', 'csta-2017', 'npfe-2021']
const codesOf = (shared: string): string[] =>
  read(`content/standards/${shared}.json`).sets.flatMap(({ codes }: { codes: string[] }) => codes)

const crosswalk: Crosswalk = {
  id: 'tx',
  subjects: {
    math: {
      shared: 'ccss-math',
      documents: ['State math'],
      same: { '1.G.A.1': ['1.a', '1.r'] },
      part: { '1.G.A.2': ['1.b'] },
      standards: { '1': { total: 7, codes: ['1.a', '1.b', '1.c', '1.d', '1.r'], repeated: ['1.r'] } },
    },
  },
}
const facts = {
  standards: { math: { status: 'found', documents: [{ title: 'State math', link: 'https://x.gov/' }] } },
} as unknown as Parameters<typeof coverageOfState>[1]
const course = (standards: [framework: string, code: string][]): Evaluated => ({
  course: 'x',
  date: '2026-12-31',
  coverage: standards.map(([framework, code]) => ({ framework, code, coverage: 'full' })),
})
const SHARED_FULL: [string, string][] = [
  ['ccss-math', '1.G.A.1'],
  ['ccss-math', '1.G.A.2'],
]
const ledger = (standards: [string, string][], readings: Readings = {}) =>
  Object.fromEntries(
    ledgerOf(crosswalk, reachedBy([course(standards)]), [], {}, readings).math![0]!.rows.map(
      ({ code, status }) => [code, status],
    ),
  )
const readings: Readings = {
  tx: {
    id: 'tx',
    read: '2026-12-31',
    by: 'ai',
    subjects: {
      math: {
        '1.a': { part: ['1.G.A.1'], adds: 'also in the head' },
        '1.b': { same: ['1.G.A.2', 'math/double-in-the-head'] },
        '1.c': { only: 'tell the story of the state fair' },
        '1.r': { same: ['1.G.A.1'] },
      },
    },
  },
}

describe('a state’s own standard', () => {
  test('counts when a course names it, alone or through a target', () => {
    expect(ledger([['state.tx.math', '1.d']])).toMatchObject({ '1.d': 'full', '1.c': 'unlinked' })
    expect(ledger([...SHARED_FULL, [TARGET, 'math/double-in-the-head']], readings)['1.b']).toBe('full')
    const coverage = coverageOfState(crosswalk, facts, [course([['state.tx.math', '1.d']])])!
    expect(coverage.subjects.math![0]).toMatchObject({ covered: ['1.d'], courses: ['x'], total: 5 })
  })

  test('follows what was read, over the link of the script', () => {
    expect(ledger(SHARED_FULL)).toEqual({
      '1.a': 'full',
      '1.b': 'state-adds',
      '1.c': 'unlinked',
      '1.d': 'unlinked',
      '1.r': 'repeated',
    })
    expect(ledger(SHARED_FULL, readings)).toEqual({
      '1.a': 'state-adds',
      '1.b': 'deepen',
      '1.c': 'state-only',
      '1.d': 'unlinked',
      '1.r': 'full',
    })
  })

  test('that only this state asks for is covered by a course that names it', () => {
    expect(ledger([['state.tx.math', '1.c']], readings)['1.c']).toBe('full')
  })

  test('says in our words what the state adds', () => {
    const rows = ledgerOf(crosswalk, reachedBy([course(SHARED_FULL)]), [], {}, readings).math![0]!.rows
    expect(rows[0]).toMatchObject({ code: '1.a', adds: 'also in the head' })
    expect(rows[2]).toMatchObject({ code: '1.c', adds: 'tell the story of the state fair' })
  })
})

describe('names in content', () => {
  test('may be a state framework, and nothing with other dots', () => {
    const valid = (framework: string) => standardSchema.safeParse({ framework, code: '1.a' }).success
    expect(['state.tx.math', 'target', 'ccss-math'].map(valid)).toEqual([true, true, true])
    expect(['state.tx', 'state.tx.cooking', 'a.b'].map(valid)).toEqual([false, false, false])
  })

  test('are known to the content check', () => {
    const known = ownCodes()
    const named = (framework: string, code: string) => ({ framework, code })
    expect(
      unknownCodes(
        [
          named('state.tx.math', '111.6.b.2.A'),
          named('state.tx.math', '999'),
          named('target', 'math/no-such-thing'),
          named('ccss-math', 'not ours to check'),
        ],
        known,
      ).map(({ code }) => code),
    ).toEqual(['999', 'math/no-such-thing'])
    const skills = new Map([['math', { skills: [{ standards: [named('state.tx.math', '999')] }] }]])
    expect(ownCodeProblems({ courses: new Map(), skills: skills as never }, known)).toMatchObject([
      { file: 'skills/math.json' },
    ])
  })

  test('of an evaluation are known too', () => {
    const known = ownCodes()
    const folder = 'docs/quality/state-alignment/courses'
    for (const file of readdirSync(join(ROOT, folder))) {
      const { coverage, alsoTeaches } = read(`${folder}/${file}`)
      expect(unknownCodes([...coverage, ...alsoTeaches], known), file).toEqual([])
    }
  })
})

test.each(SHARED)('a code of %s is told apart from the other sets', (shared) => {
  expect(codesOf(shared).filter((code) => frameworkOf(code) !== shared)).toEqual([])
})

test('targets have one id each, and stand in the file of their subject', () => {
  const targets = readTargets()
  const codes = targetCodes(targets)
  expect(new Set(codes).size).toBe(codes.length)
  if (targets.length > 0)
    expect(readdirSync(join(ROOT, 'content/standards/targets')).sort()).toEqual(
      targets.map(({ subject }) => `${subject}.json`).sort(),
    )
})

const words = z.string().trim().min(3).max(300)
const readingSchema = z.strictObject({
  id: z.string().length(2),
  read: z.iso.date(),
  by: z.enum(['ai', 'person']),
  subjects: z.partialRecord(
    z.enum(['math', 'ela', 'science', 'social-studies', 'computing', 'personal-finance']),
    z.record(
      z.string(),
      z.union([
        z.strictObject({ same: z.array(z.string()).min(1) }),
        z.strictObject({ part: z.array(z.string()).min(1), adds: words }),
        z.strictObject({ only: words }),
      ]),
    ),
  ),
})
const FOLDER = join(ROOT, 'docs/quality/state-alignment/read/states')
const files = existsSync(FOLDER) ? readdirSync(FOLDER) : []

test('what was read for the ledger names codes that exist', () => {
  const known = new Set([...SHARED.flatMap(codesOf), ...targetCodes(readTargets())])
  for (const file of files) {
    const { id, subjects } = readingSchema.parse(stateReadings()[file.slice(0, 2) as 'tx'])
    expect(file).toBe(`${id}.json`)
    const { subjects: links }: Crosswalk = read(`docs/quality/state-alignment/crosswalk/${id}.json`)
    for (const [subject, entries] of Object.entries(subjects)) {
      const own = new Set(Object.values(links[subject as 'math']!.standards).flatMap(({ codes }) => codes))
      expect(Object.keys(entries).filter((code) => !own.has(code))).toEqual([])
      const named = Object.values(entries).flatMap((entry) =>
        'same' in entry ? entry.same : 'part' in entry ? entry.part : [],
      )
      expect([...new Set(named)].filter((code) => !known.has(code))).toEqual([])
    }
  }
})

const count = z.number().int().min(0)
const checksSchema = z.strictObject({
  rounds: z.array(
    z.strictObject({
      date: z.iso.date(),
      by: z.enum(['ai', 'person']),
      reviewers: z.number().int().min(2),
      states: z.record(
        z.string(),
        z.record(z.string(), z.strictObject({ links: count, tooMuch: count, tooLittle: count })),
      ),
    }),
  ),
})

test('every round of reading has a sample, and at most 2 in 100 links claimed too much', () => {
  const { rounds } = checksSchema.parse(read('docs/quality/state-alignment/read/checks.json'))
  for (const { states } of rounds) {
    const all = Object.values(states).flatMap((subjects) => Object.values(subjects))
    const sum = (key: 'links' | 'tooMuch') => all.reduce((total, one) => total + one[key], 0)
    expect(sum('tooMuch') / sum('links')).toBeLessThanOrEqual(0.02)
  }
  for (const file of files) {
    const { id, read: date, subjects } = readingSchema.parse(stateReadings()[file.slice(0, 2) as 'tx'])
    const mine = rounds.filter((one) => one.date === date)
    for (const [subject, entries] of Object.entries(subjects)) {
      const links = Object.values(entries).filter((entry) => !('only' in entry)).length
      // A handful of links was corrected by hand and is not a round.
      if (links <= 3) continue
      const judged = mine.reduce((sum, { states }) => sum + (states[id]?.[subject]?.links ?? 0), 0)
      expect(judged, `${id} ${subject}`).toBeGreaterThanOrEqual(Math.min(30, links - 3))
    }
  }
})
