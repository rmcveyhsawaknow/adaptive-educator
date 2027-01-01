import { describe, expect, test } from 'vitest'
import { coverageFor, coverageOfState, evaluatedCourses, readLinks } from '../scripts/build-coverage.ts'
import type { Evaluated, ReadLinks } from '../scripts/state-links.ts'
import type { Crosswalk } from '../scripts/build-crosswalk.ts'
import { coverageSchema } from '../src/schema/coverage.ts'
import { STATES, type StateCode } from '../src/schema/state-names.ts'

const crosswalk: Crosswalk = {
  id: 'tx',
  subjects: {
    math: {
      shared: 'ccss-math',
      documents: ['State math'],
      same: { A: ['1.a', '1.b'], C: ['1.r'] },
      part: { B: ['1.b', '2.a'] },
      standards: {
        '1': { total: 5, codes: ['1.a', '1.b', '1.c', '1.r'], repeated: ['1.r'] },
        '2': { total: 2, codes: ['1.a', '2.a'] },
      },
    },
  },
}
const facts = {
  standards: { math: { status: 'found', documents: [{ title: 'State Math', link: 'https://x.gov/' }] } },
} as unknown as Parameters<typeof coverageOfState>[1]
const course = (id: string, codes: Record<string, 'full' | 'part' | 'none'>, date = '2026-12-28') =>
  ({
    course: id,
    date,
    coverage: Object.entries(codes).map(([code, coverage]) => ({ framework: 'ccss-math', code, coverage })),
  }) satisfies Evaluated
const math = (evaluated: Evaluated[], read: ReadLinks[] = []) =>
  coverageOfState(crosswalk, facts, evaluated, read)?.subjects.math

describe('the counts for a state', () => {
  test('are covered only for a full standard with the same link', () => {
    const [one, two] = math([course('x', { A: 'full', B: 'full' })])!
    expect(one).toMatchObject({
      grades: [1],
      covered: ['1.a', '1.b'],
      part: [],
      missing: [],
      courses: ['x'],
    })
    expect(two).toMatchObject({ grades: [2], covered: [], part: ['2.a'] })
  })

  test('add up several courses, and count a code of two grades once', () => {
    const [one, two] = math([course('x', { A: 'part' }), course('y', { A: 'full' })])!
    expect(one).toMatchObject({ covered: ['1.a', '1.b'], courses: ['x', 'y'], total: 4 })
    // Linked, and no course names it.
    expect(two).toMatchObject({ covered: [], missing: [], untaught: 1 })
  })

  test('do not call something missing while a changed course waits', () => {
    const only = (changed: Evaluated[]) =>
      coverageOfState(crosswalk, facts, [course('x', { A: 'full' })], [], {}, changed)!.subjects.math!
    const count = (changed: Evaluated[]) => only(changed).reduce((all, one) => all + (one.untaught ?? 0), 0)
    expect(count([course('y', { B: 'full', C: 'full' })])).toBeLessThan(count([]))
  })

  test('keep the standards nobody read for a grade that was compared', () => {
    const wide = structuredClone(crosswalk)
    wide.subjects.math!.standards = {
      ...wide.subjects.math!.standards,
      '1,2': { total: 2, codes: ['w.a', 'w.b'] },
      '3,4': { total: 1, codes: ['w.c'] },
      '2,3': { total: 1, codes: ['w.a'] },
    }
    const entries = coverageOfState(wide, facts, [course('x', { A: 'full' })])!.subjects.math!
    expect(entries.map(({ grades }) => grades)).toEqual([[1], [2], [1, 2]])
    expect(entries[2]).toMatchObject({ total: 2, covered: [], part: [], missing: [] })
    expect(entries[2]).not.toHaveProperty('courses')
    expect(entries[2]).not.toHaveProperty('untaught')
  })

  test('say missing only for a standard that was compared and is not taught', () => {
    const [one] = math([course('x', { A: 'none' })])!
    expect(one).toMatchObject({ covered: [], part: [], missing: ['1.a', '1.b'] })
    expect(one).not.toHaveProperty('courses')
  })

  test('never call a repeated code covered', () => {
    const [one] = math([course('x', { C: 'full' })])!
    expect(one).toMatchObject({ covered: [], part: ['1.r'] })
    expect(one!.note).toBeDefined()
  })

  test('use what a reviewer read, and leave out "none" and unknown codes', () => {
    const read = (level: 'same' | 'none', codes: string[]): ReadLinks => ({
      read: '2026-12-28',
      by: 'ai',
      states: { tx: { 'ccss-math': { D: { level, codes } } } },
    })
    expect(math([course('x', { D: 'full' })], [read('same', ['1.c'])])![0]!.covered).toEqual(['1.c'])
    expect(math([course('x', { D: 'full' })], [read('none', [])])).toBeUndefined()
    expect(math([course('x', { E: 'full' })])).toBeUndefined()
  })

  test('name the oldest evaluation and the link of the same document', () => {
    const all = [course('x', { A: 'full' }, '2026-12-30'), course('y', { B: 'part' }, '2026-12-28')]
    const coverage = coverageOfState(crosswalk, facts, all)!
    expect(coverage.compared).toBe('2026-12-28')
    expect(coverage.subjects.math![0]!.document).toEqual({ title: 'State math', link: 'https://x.gov/' })
  })
})

test('every state gets a valid file from all evaluations, drafts included', () => {
  const evaluated = evaluatedCourses(true)
  const read = readLinks()
  for (const state of Object.keys(STATES) as StateCode[]) {
    const coverage = coverageFor(state, evaluated, read)
    if (coverage) expect(coverageSchema.safeParse(coverage).error?.issues, state).toBeUndefined()
  }
})

test('what a reviewer read names codes that the state has', () => {
  for (const { states } of readLinks())
    for (const links of Object.values(states))
      for (const byCode of Object.values(links))
        for (const { level, codes } of Object.values(byCode))
          expect(codes.length > 0).toBe(level !== 'none')
})
