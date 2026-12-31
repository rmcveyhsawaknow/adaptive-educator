import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import {
  codeOf,
  gradesOfItem,
  isStandard,
  levelOf,
  linkOf,
  prepare,
  type Crosswalk,
} from '../scripts/build-crosswalk.ts'
import { STATES } from '../src/schema/state-names.ts'

const ROOT = join(import.meta.dirname, '..')
const FOLDER = join(ROOT, 'docs/quality/state-alignment/crosswalk')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

const standard = (text: string, grades = [4]) => prepare({ code: 'x', grades, text })
const level = (shared: string, state: string, grades = [4]) =>
  levelOf(standard(shared), standard(state, grades))
const count = 'Count the red and blue boxes on a shelf and write the number of each color in a table'

describe('the level of a link', () => {
  test('is "same" for the same wording in the same grade', () => {
    expect(level(count, `${count}.`)).toBe('same')
    expect(level(count, `Students who demonstrate understanding can: ${count}, e.g., in a shop`)).toBe(
      'same',
    )
    expect(level(`*Work with boxes, such as by* ${count}`, count)).toBe('same')
  })

  test('is "part" one grade away, and nothing further away', () => {
    expect(level(count, count, [5])).toBe('part')
    expect(level(count, count, [6])).toBeUndefined()
  })

  test('is "part" when the state asks for more or for other numbers', () => {
    expect(level(count, `${count}, and explain the result`)).toBe('part')
    expect(level(`${count} up to 20`, `${count} up to 100`)).toBe('part')
  })

  test('is missing when only a few words agree', () => {
    expect(level(count, 'Name the parts of a table')).toBeUndefined()
  })

  test('follows the skills in common when the wording differs', () => {
    const shared = standard('Compare two fractions with different denominators')
    const state = standard('Order and compare fractions with different denominators on a line')
    const far = standard('Use models')
    expect(levelOf(shared, state, { skills: 1, count: 3 })).toBe('same')
    expect(levelOf(shared, far, { skills: 1, count: 3 })).toBe('part')
    expect(levelOf(shared, far, { skills: 0.25, count: 3 })).toBe('part')
    expect(levelOf(shared, far, { skills: 0.1, count: 3 })).toBeUndefined()
  })
})

test('a wide span of grades is read from the code', () => {
  const all = Array.from({ length: 13 }, (_, grade) => grade)
  expect(gradesOfItem('3.OA.B.5', all, 'Oregon')).toEqual([3])
  expect(gradesOfItem('K.CC.1', all, 'Oregon')).toEqual([0])
  expect(gradesOfItem('BIO1.LS1.1', all, 'Tennessee')).toEqual([9, 10, 11, 12])
  expect(gradesOfItem('CCRA.R.1', all, 'Ohio')).toEqual([])
  expect(gradesOfItem('X.1', [3, 4], 'Ohio')).toEqual([3, 4])
})

describe('standards that the open data does not mark well', () => {
  const social = 'Social Studies'
  const item = (over: object) => ({ identifier: 'x', ...over })

  test('get a code made of the state’s own headings and numbers', () => {
    const above = [item({ description: '**Geography 1** Students understand maps' })]
    const grades = { gradeLevel: '["6","7","8"]' }
    expect(codeOf(item({ statementCode: 'F2', ...grades }), above, 'Maine', social)).toBe(
      '6-8 Geography 1 F2',
    )
    const own = { description: '**History 1** Students know their town', gradeLevel: '["K"]' }
    expect(codeOf(item(own), [], 'Maine', social)).toBe('K History 1')
    expect(codeOf(item({ description: '113.41.d.8.B describe it' }), [], 'Texas', social)).toBe(
      '113.41.d.8.B',
    )
    const course = [item({ description: 'Culture' }), item({ statementCode: '45.02100' })]
    const numbered = { description: '11. Tells where it began.', statementType: 'Standard' }
    expect(codeOf(item(numbered), course, 'Georgia', social)).toBe('45.02100.11')
  })

  test('keep the code they have, and get none where nothing names them', () => {
    expect(codeOf(item({ statementCode: 'C.3_5.1' }), [], 'North Dakota', social)).toBe('C.3_5.1')
    expect(codeOf(item({ description: 'Use maps' }), [], 'Texas', social)).toBeUndefined()
  })

  test('count where the state has nothing below them', () => {
    const heading = item({ statementType: 'Standard', normalizedStatementType: 'Standard Grouping' })
    expect(isStandard(heading, 'North Dakota', social, false)).toBe(true)
    expect(isStandard(heading, 'North Dakota', social, true)).toBe(false)
    expect(isStandard(heading, 'Ohio', social, false)).toBe(false)
  })
})

test('there is a file for every state', () => {
  expect(readdirSync(FOLDER).sort()).toEqual(
    Object.keys(STATES)
      .map((state) => `${state}.json`)
      .sort(),
  )
})

const known = (shared: string) =>
  new Set(
    (read(join(ROOT, `content/standards/${shared}.json`)).sets as { codes: string[] }[]).flatMap(
      (s) => s.codes,
    ),
  )
const CODES = Object.fromEntries(
  ['ccss-math', 'ccss-ela', 'ngss', 'c3', 'csta-2017', 'npfe-2021'].map((shared) => [shared, known(shared)]),
)

test.each(Object.keys(STATES))('the links of %s name known codes, each at one level', (state) => {
  const crosswalk: Crosswalk = read(join(FOLDER, `${state}.json`))
  expect(crosswalk.id).toBe(state)
  for (const { shared, same, part, standards, documents } of Object.values(crosswalk.subjects)) {
    expect(documents.length).toBeGreaterThan(0)
    const linked = [...Object.keys(same), ...Object.keys(part)]
    expect(linked.filter((code) => !CODES[shared]!.has(code))).toEqual([])
    expect(new Set(linked).size).toBe(linked.length)
    expect([...Object.values(same), ...Object.values(part)].filter((codes) => codes.length === 0)).toEqual(
      [],
    )
    for (const { total, codes } of Object.values(standards))
      expect(total).toBeGreaterThanOrEqual(codes.length)
  }
})

test('a code without a link is not checked, and never counts as missing', () => {
  const texas: Crosswalk = read(join(FOLDER, 'tx.json'))
  expect(linkOf(texas, 'ccss-math', '4.G.A.3')).toBe('same')
  expect(linkOf(texas, 'ccss-math', '3.G.A.1')).toBe('part')
  expect(linkOf(texas, 'csta', '2-AP-10')).toBe('not checked')
  expect(linkOf(texas, 'ccss-math', 'constructor')).toBe('not checked')
})
