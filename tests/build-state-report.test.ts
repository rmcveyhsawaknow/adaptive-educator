import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { countsOf, pages, type Report } from '../scripts/build-state-report.ts'
import { STATES, type StateCode } from '../src/schema/state-names.ts'

const FOLDER = join(import.meta.dirname, '../docs/quality/state-alignment')
const report = JSON.parse(readFileSync(join(FOLDER, 'report.json'), 'utf8')) as Report

describe('the counts by grade band', () => {
  const entry = (grades: number[], covered: number, part: number, total: number) => ({
    grades,
    document: { title: 'x' },
    total,
    covered: Array.from({ length: covered }, (_, n) => `c${n}`),
    part: Array.from({ length: part }, (_, n) => `p${n}`),
    missing: [],
  })

  test('add up the grades of a band, and count what reaches beyond it by itself', () => {
    const math = [
      entry([3], 1, 2, 10),
      entry([4, 5], 2, 0, 5),
      entry([5, 6], 4, 4, 8),
      entry([9, 10, 11, 12], 0, 1, 3),
    ]
    expect(countsOf({ id: 'tx', compared: '2026-12-29', subjects: { math } })).toEqual({
      math: { '3-5': [3, 2, 15], '9-12': [0, 1, 3], 'More than one band': [4, 4, 8] },
    })
  })

  test('are empty when nothing was compared', () => expect(countsOf(undefined)).toEqual({}))
})

test('the report says what the data says', async () => {
  const all = await pages(report)
  expect(readdirSync(join(FOLDER, 'states')).length).toBe(Object.keys(STATES).length)
  for (const [path, text] of all)
    expect(
      readFileSync(join(FOLDER, path), 'utf8') === text,
      `${path}: run node scripts/build-state-report.ts`,
    ).toBe(true)
})

test('no count is larger than the number of codes, and publishing can only add', () => {
  for (const state of Object.keys(STATES) as StateCode[]) {
    const { today, all } = report.states[state]
    for (const [subject, bands] of Object.entries(all))
      for (const [band, [covered, part, total, helped = 0]] of Object.entries(bands)) {
        // What a helper checks is counted apart, and publishing can move a standard there.
        const reached = covered + part + helped
        expect(reached, `${state} ${subject} ${band}`).toBeLessThanOrEqual(total)
        const now = today[subject as 'math']?.[band as 'K-2'] ?? [0, 0, 0]
        expect(now[0] + now[1] + (now[3] ?? 0), `${state} ${subject} ${band}`).toBeLessThanOrEqual(reached)
      }
  }
})
