import { describe, expect, it } from 'vitest'
import {
  aboutDocument,
  comparedOnly,
  coverageInWords,
  coverageWord,
  gradesNotCompared,
  reachesBeyond,
  fitsGrades,
  endOfTest,
  gradesInWords,
  groupTests,
  isOld,
  leftFor,
  oldestDay,
  notFoundInWords,
  notSetInWords,
  testRule,
  whoGraduates,
  whoTakes,
  type Diploma,
  type StateDocument,
  type StateTest,
} from '../../src/app/screens/states/words'

const read = { source: 'https://a.example.gov/', checked: '2026-12-27' }
const test = (over: Partial<StateTest>): StateTest => ({
  id: 'a',
  name: 'A',
  link: 'https://a.example.gov/',
  subjects: ['math'],
  ...read,
  ...over,
})

describe('state facts in words', () => {
  it.each([
    [[3], 'grade 3'],
    [[0], 'kindergarten'],
    [[5, 8], 'grades 5 and 8'],
    [[7, 8], 'grades 7 and 8'],
    [[11, 3, 4, 5, 6, 7, 8], 'grades 3 to 8 and 11'],
    [[0, 1, 2], 'kindergarten to grade 2'],
    [[0, 1], 'kindergarten to grade 1'],
    [[0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12], 'kindergarten to grade 8 and grades 10 to 12'],
    [[0, 4], 'kindergarten and grade 4'],
  ])('names the grades %j', (grades, words) => expect(gradesInWords(grades)).toBe(words))

  it('says who takes a test', () => {
    expect(whoTakes(test({ subjects: ['math', 'ela'], grades: [3, 4, 5] }))).toBe(
      'Math and English: grades 3 to 5',
    )
    expect(whoTakes(test({ grades: [10, 11, 12], once: true }))).toBe('Math: once, in grade 10, 11 or 12')
    expect(whoTakes(test({ courses: ['Algebra I', 'Geometry'] }))).toBe(
      'Math: at the end of Algebra I or Geometry',
    )
  })

  it('says what a document is and leaves out what is not known', () => {
    const facts = { title: 'T', link: 'https://a.example.gov/', ...read } satisfies StateDocument
    expect(aboutDocument(facts)).toEqual([])
    expect(
      aboutDocument(
        {
          ...facts,
          grades: [0, 1],
          relation: 'adapted',
          basedOn: ['Shared'],
          basedOnOther: ['Other'],
          adopted: 2020,
          inUse: 2022,
          until: 2030,
          codeExample: '1.A',
        },
        new Date('2026-12-27T09:00'),
      ),
    ).toEqual([
      'Kindergarten to grade 1.',
      'Based on: Shared and Other. The state made changes.',
      'Adopted in 2020.',
      'Schools have used it since fall 2022.',
      'Its use ends in spring 2030.',
      'A code looks like this: 1.A',
    ])
  })

  it('tells what is still to come from what is over', () => {
    const now = new Date('2026-12-27T09:00')
    const facts = { title: 'T', link: 'https://a.example.gov/', ...read }
    expect(aboutDocument({ ...facts, inUse: 2030 }, now)).toEqual(['Schools start to use it in fall 2030.'])
    expect(aboutDocument({ ...facts, until: 2026 }, now)).toEqual(['Its use ended in spring 2026.'])
    expect(endOfTest(test({}), now)).toBeUndefined()
    expect(endOfTest(test({ until: 2027 }), now)).toBe('Given for the last time in spring 2027.')
    expect(endOfTest(test({ until: 2026 }), now)).toMatch(/^This test has ended\./)
  })

  it('names what was not found', () => {
    expect(notFoundInWords(undefined)).toBeUndefined()
    expect(notSetInWords(['test'])).toBe(
      'The state gives no single answer for: whether a test has to be passed. Ask your school.',
    )
    expect(notFoundInWords(['inUse', 'grades'])).toBe(
      'We did not find on the state’s pages: when schools have to use it and the grades.',
    )
  })

  it('says whom a diploma is for and what its tests are', () => {
    const rules: Diploma = { name: 'D', decidedBy: 'state', ...read }
    expect(whoGraduates(rules)).toBeUndefined()
    expect(testRule(rules)).toBeUndefined()
    expect(whoGraduates({ ...rules, classOf: 2030 })).toBe(
      'The first students with these rules graduate in 2030.',
    )
    expect(whoGraduates({ ...rules, classOf: 2030, enteringGrade9: 2026 })).toBe(
      'The first students with these rules start grade 9 in fall 2026. Most of them graduate in 2030.',
    )
    expect(testRule({ ...rules, test: 'none', testNote: 'It ended.' })).toBe(
      'No test has to be passed. It ended.',
    )
  })
})

it('filters by grades, and keeps what has none', () => {
  expect(fitsGrades([3, 4], 'all')).toBe(true)
  expect(fitsGrades([5, 6], '3-5')).toBe(true)
  expect(fitsGrades([5, 6], '9-12')).toBe(false)
  expect(fitsGrades([0], 'K-2')).toBe(true)
  expect(fitsGrades(undefined, 'K-2')).toBe(true)
})

it('calls a fact old after a year', () => {
  expect(isOld('2026-12-27', new Date('2027-12-27T09:00'))).toBe(false)
  expect(isOld('2026-12-27', new Date('2027-12-28T09:00'))).toBe(true)
})

it('names the oldest fact only when it is older than a year', () => {
  const facts = { agency: { checked: '2026-12-27' }, tests: { tests: [{ checked: '2026-11-02' }] } }
  const on = (day: string) => oldestDay(facts as never, new Date(`${day}T12:30`))
  expect(on('2027-11-01')).toBeUndefined()
  expect(on('2027-11-03')).toBe('2026-11-02')
})

it('puts tests together only when everything said about them is the same', () => {
  const groups = groupTests([
    test({ id: 'a' }),
    test({ id: 'b', note: 'New.' }),
    test({ id: 'c' }),
    test({ id: 'd', until: 2027 }),
  ])
  expect(groups.map((group) => group.map(({ id }) => id))).toEqual([['a', 'c'], ['b'], ['d']])
})

describe('coverage', () => {
  const sum = (total: number, covered = 0, part = 0, missing = 0) => ({ total, covered, part, missing })
  it.each([
    ['covered', sum(3, 3)],
    ['missing', sum(3, 0, 0, 3)],
    ['part', sum(3, 2)],
    ['part', sum(3, 0, 1, 2)],
    ['part', sum(3, 1, 0, 2)],
    ['unchecked', sum(3)],
    ['unchecked', sum(3, 0, 0, 2)],
    ['unchecked', sum(0)],
  ])('is "%s" for %j', (word, counts) => expect(coverageWord(counts)).toBe(word))

  it('never counts what nobody compared as missing', () => {
    expect(coverageInWords(sum(10, 3, 2, 1))).toBe(
      '3 of 10 state standards covered, 2 in part, 1 not covered yet, 4 not checked yet.',
    )
    expect(coverageInWords(sum(2, 2))).toBe('2 of 2 state standards covered.')
    expect(coverageInWords(sum(4))).toBe('We have not compared this yet.')
  })

  it('calls nothing wholly covered or missing while some grades were not compared', () => {
    expect(coverageWord(sum(3, 3), false)).toBe('part')
    expect(coverageWord(sum(3, 0, 0, 3), false)).toBe('unchecked')
    const documents = [{ grades: [0, 1, 2, 3, 4] }]
    expect(gradesNotCompared(documents, [{ grades: [3] }], 'all')).toEqual([0, 1, 2, 4])
    expect(gradesNotCompared(documents, [{ grades: [3] }], '3-5')).toEqual([4])
    expect(gradesNotCompared(documents, [{ grades: [3] }], '9-12')).toEqual([])
    expect(gradesNotCompared([{}], [{ grades: [9, 10] }], '9-12')).toEqual([11, 12])
  })

  it('does not take a group for compared when it only counts standards nobody compared', () => {
    const counts = [
      { grades: [2], ...sum(3, 1), missing: [] },
      { grades: [0, 1, 2], ...sum(88), missing: [] },
    ]
    expect(gradesNotCompared([{ grades: [0, 1, 2] }], comparedOnly(counts), 'all')).toEqual([0, 1])
  })

  it('knows standards that are for other grades as well', () => {
    expect(reachesBeyond([{ grades: [0, 1, 2, 3] }], 'K-2')).toBe(true)
    expect(reachesBeyond([{ grades: [0, 1, 2] }], 'K-2')).toBe(false)
    expect(reachesBeyond([{ grades: [0, 1, 2, 3] }], 'all')).toBe(false)
  })
})

describe('what is left', () => {
  const groups = [
    { grades: [3], total: 10, left: { deepen: 3, 'no-course': 1 } },
    { grades: [6, 7, 8], total: 5, left: { deepen: 1, 'state-only': 4 } },
  ]

  it('adds up the needs of all grades, the largest first', () =>
    expect(leftFor(groups, 'all', 'Utah')).toEqual({
      total: 15,
      left: 9,
      needs: [
        '4 need a course that goes deeper',
        '4 are asked by Utah in its own way and need a lesson for it',
        '1 needs a new course',
      ],
    }))

  it('keeps to the chosen grades', () =>
    expect(leftFor(groups, '3-5', 'Utah')).toMatchObject({ total: 10, left: 4 }))
})
