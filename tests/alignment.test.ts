import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  buildAlignment,
  buildLeft,
  MAIN_SUBJECTS,
  middle,
  sum,
  today,
  within,
} from '../scripts/alignment.ts'
import type { Report } from '../scripts/build-state-report.ts'
import { STATES, type StateCode } from '../src/schema/state-names.ts'

const states = Object.keys(STATES) as StateCode[]
/** Every state has 100 codes for math. The first covers 1 in full and 50 in part, the next 2 and 50, and so on. */
const report = {
  written: '2026-12-30',
  published: 2,
  evaluated: 3,
  outdated: [],
  programs: 41,
  groups: [
    {
      name: 'Trades',
      page: 'trades',
      courses: 3,
      published: 2,
      wrong: 0,
      stops: 0,
      gap: 0,
      full: 1,
      codes: 4,
    },
  ],
  states: Object.fromEntries(
    states.map((state, index) => [
      state,
      {
        today: { math: { 'K-2': [index + 1, 20, 40], '3-5': [0, 30, 50] } },
        all: { math: { 'K-2': [index + 1, 20, 40], '3-5': [9, 30, 60] }, science: { 'K-2': [1, 1, 9] } },
        compared: 0,
      },
    ]),
  ),
} as unknown as Report

it('adds up the grades, out of all codes of the state', () => {
  expect(today(report, states[0]!, 'math')).toEqual([1, 50, 100])
  expect(today(report, states[0]!, 'science')).toEqual([0, 0, 9])
  expect(today(report, states[0]!, 'ela')).toBeUndefined()
})

it('counts what a helper checks by itself, and only where there is something', () => {
  expect(sum({ 'K-2': [1, 2, 10, 3], '3-5': [1, 0, 5] })).toEqual([2, 2, 15, 3])
  expect(sum({ 'K-2': [1, 2, 10] })).toEqual([1, 2, 10])
  expect(within([1, 2, 9, 3], [4, 4, 10])).toEqual([1, 2, 10, 3])
})

it('says how many standards need what, without their codes', () => {
  const grades = [{ grades: [4], full: ['a'], deepen: { b: 'x', c: 'y' }, 'full-helper': { d: 'x' } }]
  expect(buildLeft([{ id: 'de', subjects: { math: { grades: grades as never } } }])).toEqual({
    de: { math: [{ grades: [4], total: 4, left: { deepen: 2 } }] },
  })
})

it('gives every state the same total in the ledger as on the page', () => {
  const folder = 'docs/quality/state-alignment'
  const short = buildAlignment(JSON.parse(readFileSync(`${folder}/report.json`, 'utf8')))
  const left = buildLeft(
    states.map((state) => JSON.parse(readFileSync(`${folder}/gaps/${state}.json`, 'utf8'))),
  )
  for (const { id, counts } of short.states)
    MAIN_SUBJECTS.forEach((subject, index) => {
      // The page does not count a list whose official document nobody found. The ledger does, from the public data set.
      const facts = JSON.parse(readFileSync(`content/standards/states/${id}.json`, 'utf8'))
      if (facts.standards[subject].status !== 'found') return expect(counts[index]).toBeNull()
      const groups = left[id]?.[subject] ?? []
      const total = groups.reduce((all, group) => all + group.total, 0)
      const open = groups.flatMap((group) => Object.values(group.left)).reduce((all, one) => all + one, 0)
      const [full, , all, helper = 0] = counts[index] ?? [0, 0, 0]
      expect([total, total - open], `${id} ${subject}`).toEqual([all, full + helper])
    })
})

it('takes the shares of the state in the middle', () => {
  expect(states).toHaveLength(51)
  expect(middle(report, 'math')).toEqual({ full: 26, helper: 0, part: 50 })
})

it('gives the page what it shows, and null for what was not compared', () => {
  const short = buildAlignment(report)
  expect(short.groups).toEqual([{ name: 'Trades', courses: 3, full: 1, codes: 4 }])
  expect(short.states[0]).toEqual({ id: states[0], counts: [[1, 50, 100], null, [0, 0, 9], null] })
})

it('says the same as the report', () => {
  const folder = 'docs/quality/state-alignment'
  const real = JSON.parse(readFileSync(`${folder}/report.json`, 'utf8')) as Report
  const text = readFileSync(`${folder}/report.md`, 'utf8')
  const short = buildAlignment(real)
  expect(short.middle.map(({ subject }) => subject)).toEqual(MAIN_SUBJECTS)
  for (const { full, helper, part } of short.middle)
    expect(text).toMatch(
      new RegExp(
        `${full} percent of the codes for [\\w ]+ in full${helper > 0 ? `, ${helper} percent with a helper` : ''} and ${part} percent in part`,
      ),
    )
  for (const { id, counts } of short.states)
    for (const count of counts)
      if (count)
        expect(
          text
            .split('\n')
            .some(
              (line) =>
                line.includes(`states/${id}.md`) &&
                line.includes(`${count[0]} + ${count[1]} of ${count[2]}`),
            ),
          id,
        ).toBe(true)
})
