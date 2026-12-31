import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import {
  ADDED_SUBJECTS,
  FIRST_SUBJECTS,
  outOfCount,
  readHistory,
  countOf,
  covered,
  dropsBetween,
  ledgerOf,
  listOf,
  missingOf,
  nextHistory,
  rowOf,
  STATE_CODES,
  workOf,
  type HistoryLine,
} from '../scripts/standards-gaps.ts'
import { reachedBy, type Evaluated, type ReadLinks, type Way } from '../scripts/state-links.ts'
import type { Crosswalk } from '../scripts/build-crosswalk.ts'
import type { Coverage } from '../src/schema/coverage.ts'

const FOLDER = join(import.meta.dirname, '../docs/quality/state-alignment')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

const evaluated: Evaluated[] = [
  {
    course: 'x',
    date: '2026-12-31',
    coverage: [
      { framework: 'm', code: 'FULL', coverage: 'full' },
      { framework: 'm', code: 'HELP', coverage: 'full', helper: true },
      { framework: 'm', code: 'PART', coverage: 'part' },
      { framework: 'm', code: 'NONE', coverage: 'none' },
    ],
  },
]
const reached = reachedBy(evaluated)
const same = (...codes: string[]): Way => ({ level: 'same', shared: codes.map((code) => `m ${code}`) })
const part = (...codes: string[]): Way => ({ ...same(...codes), level: 'part' })
const status = (ways: Way[], repeated = false) => rowOf('1', ways, reached, repeated).status

describe('the status of a standard', () => {
  test.each([
    ['full', [same('FULL')]],
    ['full-helper', [same('HELP')]],
    ['full-helper', [same('FULL', 'HELP')]],
    ['deepen', [same('PART')]],
    ['deepen', [same('FULL', 'NEW')]],
    ['state-adds', [part('FULL')]],
    ['state-adds', [part('HELP')]],
    ['both', [part('PART')]],
    ['no-course', [same('NEW')]],
    ['no-course', [part('NONE')]],
    ['unlinked', []],
  ] as const)('is %s', (wanted, ways) => expect(status([...ways])).toBe(wanted))

  test('follows the way with the least work left', () => {
    expect(status([part('FULL'), same('PART')])).toBe('deepen')
    expect(status([same('NEW'), part('PART')])).toBe('both')
    expect(status([same('PART'), same('FULL')])).toBe('full')
  })

  test('is "repeated" where one of several standards with the code is covered', () => {
    expect(status([same('FULL')], true)).toBe('repeated')
    expect(status([same('PART')], true)).toBe('deepen')
  })
})

const crosswalk: Crosswalk = {
  id: 'tx',
  subjects: {
    math: {
      shared: 'm',
      documents: ['State math'],
      same: { FULL: ['1.a'], PART: ['1.b', '2.a'] },
      part: { NEW: ['1.c'] },
      standards: {
        '1': { total: 4, codes: ['1.a', '1.b', '1.c', '1.d'] },
        '2': { total: 3, codes: ['1.a', '2.a', '2.b'] },
      },
    },
  },
}

describe('the ledger of a state', () => {
  const reading: ReadLinks = {
    read: '2026-12-31',
    by: 'ai',
    states: { tx: { m: { FULL: { level: 'none', codes: [] }, HELP: { level: 'same', codes: ['1.d'] } } } },
  }
  const ledger = ledgerOf(crosswalk, reached, [reading], { tx: { math: { '2.b': 'Withdrawn' } } })

  test('has every standard once, with one status', () => {
    expect(ledger.math!.map(({ rows }) => rows.map(({ code, status }) => `${code} ${status}`))).toEqual([
      ['1.a full', '1.b deepen', '1.c no-course', '1.d full-helper'],
      ['2.a deepen', '2.b out'],
    ])
    expect(countOf(ledger.math!)).toEqual({ full: 1, 'full-helper': 1, deepen: 2, 'no-course': 1, out: 1 })
  })

  test('turns into work, the widest first', () => {
    expect(workOf(new Map([['tx', ledger]]), reached)).toEqual([
      { shared: 'm PART', now: 'part', courses: ['x'], closes: 2, states: 1, helps: 0 },
      { shared: 'm NEW', now: 'nothing', courses: [], closes: 0, states: 0, helps: 1 },
    ])
  })

  test('prints what is open for one grade', () => {
    const lines = listOf(ledger, reached, 'math', 1).join('\n')
    expect(lines).toContain('Grade 1: 2 of 4 open')
    expect(lines).toMatch(/deepen +1\.b {2}m PART \| x/)
    expect(lines).toMatch(/no-course +1\.c {2}m NEW \+ more/)
    expect(lines).not.toContain('2.a')
  })
})

type File = {
  subjects: Record<
    string,
    { total: number; counts: Record<string, number>; grades: Record<string, object>[] }
  >
}
const AGAIN = 'run node scripts/build-coverage.ts and node scripts/build-state-report.ts'

test.each(STATE_CODES)('the files of %s add up, and say the same as the page', (state) => {
  const file: File = read(join(FOLDER, `gaps/${state}.json`))
  const page: Coverage = read(join(FOLDER, `../../../content/standards/coverage/${state}.json`))
  const crosswalk: Crosswalk = read(join(FOLDER, `crosswalk/${state}.json`))
  expect(Object.keys(file.subjects)).toEqual(Object.keys(crosswalk.subjects))
  for (const [subject, { total, counts, grades }] of Object.entries(file.subjects)) {
    const where = `${state} ${subject}: ${AGAIN}`
    const codes = Object.values(crosswalk.subjects[subject as 'math']!.standards).flatMap(
      ({ codes }) => codes,
    )
    expect(total, where).toBe(new Set(codes).size)
    expect(
      Object.values(counts).reduce((sum, count) => sum + count, 0),
      where,
    ).toBe(total)
    const listed = grades.flatMap(({ grades: _, ...lists }) =>
      Object.values(lists).flatMap((list) => (Array.isArray(list) ? list : Object.keys(list))),
    )
    expect(new Set(listed).size, where).toBe(total)

    // The page leaves out a subject for which the state facts name no document.
    const entries = page.subjects[subject as 'math']
    if (!entries) continue
    const sum = (list: 'covered' | 'helper' | 'part') =>
      entries.reduce((all, entry) => all + (entry[list]?.length ?? 0), 0)
    const { full = 0, 'full-helper': helper = 0, deepen = 0, both = 0, repeated = 0 } = counts
    expect([full, helper], where).toEqual([sum('covered'), sum('helper')])
    const part = deepen + (counts['state-adds'] ?? 0) + both + repeated
    // A standard that waits for a new evaluation may still be covered in part, or not at all.
    expect(sum('part'), where).toBeGreaterThanOrEqual(part)
    expect(sum('part'), where).toBeLessThanOrEqual(part + (counts.waiting ?? 0) + (counts.written ?? 0))
  }
})

test('a standard leaves the count only with a reason, and only when the state has it', () => {
  for (const [state, subjects] of Object.entries(outOfCount()))
    for (const [subject, reasons] of Object.entries(subjects)) {
      const { subjects: links }: Crosswalk = read(join(FOLDER, `crosswalk/${state}.json`))
      const codes = new Set(
        Object.values(links[subject as 'math']?.standards ?? {}).flatMap(({ codes }) => codes),
      )
      for (const [code, reason] of Object.entries(reasons)) {
        expect(codes.has(code), `${state} ${code}`).toBe(true)
        expect(reason.trim().length, `${state} ${code}`).toBeGreaterThan(10)
      }
    }
})

describe('the history', () => {
  const line = (date: string, full: number, waiting = 0): HistoryLine => ({
    date,
    states: { tx: { full, ...(waiting && { waiting }), unlinked: 10 } },
  })
  const start = [line('2026-12-30', 5)]

  test('gets a line for a day on which a count changed', () => {
    expect(nextHistory([], line('2026-12-30', 5))).toHaveLength(1)
    expect(nextHistory(start, line('2026-12-31', 5))).toHaveLength(1)
    const next = nextHistory(start, line('2026-12-31', 6))
    expect(next).toHaveLength(2)
    expect(nextHistory(next, line('2026-12-31', 7)).map(({ states }) => states.tx!.full)).toEqual([5, 7])
  })

  test('refuses a drop that nobody explains', () => {
    expect(() => nextHistory(start, line('2026-12-31', 4))).toThrow(/tx.*--why/)
    expect(nextHistory(start, line('2026-12-31', 4), [], 'A link was wrong').at(-1)!.why).toBe(
      'A link was wrong',
    )
  })

  test('refuses a drop in a subject that joined later', () => {
    const more = (full: number) => ({ ...line('2026-12-31', 5), added: { computing: { tx: { full } } } })
    expect(nextHistory(start, more(4))).toHaveLength(2)
    expect(() => nextHistory([more(4)], more(3))).toThrow(/tx.*--why/)
  })

  test('names the changed courses by itself, when they are the whole reason', () => {
    expect(nextHistory(start, line('2026-12-31', 3, 2), ['x']).at(-1)!.why).toContain('x')
    expect(() => nextHistory(start, line('2026-12-31', 2, 2), ['x'])).toThrow()
  })

  test('ends with the ledger as it is now, and explains every drop', () => {
    const lines = readHistory()
    lines.slice(1).forEach((now, i) => {
      if (dropsBetween(lines[i]!, now).length > 0) expect(now.why?.length, now.date).toBeGreaterThan(10)
    })
    for (const state of STATE_CODES) {
      const { subjects }: File = read(join(FOLDER, `gaps/${state}.json`))
      const sums: Record<string, number> = {}
      for (const subject of ADDED_SUBJECTS)
        expect(lines.at(-1)!.added?.[subject]?.[state], `${state} ${subject}: ${AGAIN}`).toEqual(
          subjects[subject]?.counts,
        )
      for (const counts of FIRST_SUBJECTS.map((subject) => subjects[subject]?.counts ?? {}))
        for (const [status, count] of Object.entries(counts)) sums[status] = (sums[status] ?? 0) + count
      expect(lines.at(-1)!.states[state], `${state}: ${AGAIN}`).toEqual(sums)
    }
  })
})

test('a standard whose course was changed waits for its evaluation', () => {
  const changed = reachedBy([
    ...evaluated,
    { course: 'y', date: '2026-12-30', coverage: [{ framework: 'm', code: 'PART', coverage: 'full' }] },
  ])
  const rows = ledgerOf(crosswalk, reached, [], {}, {}, changed).math!.flatMap(({ rows }) => rows)
  expect(rows.find(({ code }) => code === '1.b')).toEqual({
    code: '1.b',
    status: 'waiting',
    shared: ['m PART'],
    waiting: ['y'],
  })
  expect(rows.find(({ code }) => code === '1.a')!.status).toBe('full')
})

test('a standard that a course names is written until its evaluation, and does not count', () => {
  const named = reachedBy([
    ...evaluated,
    { course: 'z', date: '', coverage: [{ framework: 'm', code: 'PART', coverage: 'full' }] },
  ])
  const rows = ledgerOf(crosswalk, reached, [], {}, {}, reached, named).math!.flatMap(({ rows }) => rows)
  expect(rows.find(({ code }) => code === '1.b')).toEqual({
    code: '1.b',
    status: 'written',
    shared: ['m PART'],
    waiting: ['z'],
  })
  expect(covered(countOf(ledgerOf(crosswalk, reached, [], {}, {}, reached, named).math!))).toBe(
    covered(countOf(ledgerOf(crosswalk, reached).math!)),
  )
})

test('the list says what each course lacks, in the words of its evaluation', () => {
  const missing = missingOf([
    {
      course: 'one',
      coverage: [
        { framework: 'ccss-math', code: '1.OA.A.1', coverage: 'part', missing: 'No test item' },
        { framework: 'ccss-math', code: '1.OA.A.2', coverage: 'full', missing: '' },
      ],
      alsoTeaches: [{ framework: 'ccss-math', code: '1.OA.A.1', coverage: 'part', note: 'Only shown' }],
    },
  ])
  expect([...missing]).toEqual([['ccss-math 1.OA.A.1', ['one: No test item', 'one: Only shown']]])
})
