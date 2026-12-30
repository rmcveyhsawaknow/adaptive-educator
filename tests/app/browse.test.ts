import { describe, expect, it } from 'vitest'
import { buildFields, buildIndex, readContentFolder } from '../../scripts/content-files'
import {
  bandsOf,
  createSearch,
  firstOf,
  industriesFor,
  sectionsOf,
  startGrades,
  type Sort,
} from '../../src/app/screens/browse/groups'
import { labTries } from '../../src/app/screens/dashboard/work'
import { validateContent } from '../../src/schema/validate'

const { library } = validateContent(readContentFolder('content'))
const index = buildIndex(library, false)
const list = buildFields(library)
const all = (sort: Sort, courses = index.courses) => sectionsOf(courses, sort, index, list)
const idsIn = (sections: ReturnType<typeof all>) =>
  new Set(sections.flatMap(({ groups }) => groups.flatMap(({ courses }) => courses.map(({ id }) => id))))

describe('the first cards of a group', () => {
  it('take turns between grades, and end when there are no more', () => {
    const own = [
      ['k-2', ['a', 'b', 'c']],
      ['6-8', ['d']],
      ['k-2', ['e']],
    ] as const
    expect(firstOf(own, 3)).toEqual(['a', 'd', 'b'])
    expect(firstOf(own, 9)).toEqual(['a', 'd', 'b', 'c', 'e'])
    expect(firstOf([], 3)).toEqual([])
  })
})

describe('the groups of the course list', () => {
  it.each(['subject', 'industry', 'interest'] as const)('holds every published course by %s', (sort) => {
    expect(index.courses.length).toBeGreaterThan(200)
    const found = idsIn(all(sort))
    expect(index.courses.map(({ id }) => id).filter((id) => !found.has(id))).toEqual([])
  })

  it('leaves out empty groups and sorts each one from the lowest grades up', () => {
    const young = index.courses.filter(({ gradeBand }) => gradeBand === 'k-2')
    for (const sort of ['subject', 'industry', 'interest'] as const)
      for (const { groups } of all(sort, young)) {
        expect(groups.length).toBeGreaterThan(0)
        for (const { courses } of groups) expect(courses.length).toBeGreaterThan(0)
      }
    const [math] = all('subject')[0]!.groups.filter(({ id }) => id === 'math')
    expect(bandsOf(math!.courses)).toEqual([...new Set(math!.courses.map(({ gradeBand }) => gradeBand))])
  })

  it('takes the industries a course names, or else those of its fields', () => {
    const [course] = index.courses
    const fields = [
      { ...list.fields[0]!, id: 'one', industries: ['a', 'b', 'c'] },
      { ...list.fields[0]!, id: 'two', industries: ['b'] },
    ]
    const { people: _p, examples: _e, ...bare } = course!
    expect(industriesFor({ ...bare, fields: ['one', 'two'] }, { fields })).toEqual(['a', 'b'])
    const named = { ...bare, fields: ['one'], examples: [{ id: 'x', title: 'X', industry: 'z' }] }
    expect(industriesFor(named, { fields })).toEqual(['z'])
  })

  it('starts at the grades of the learner, and with everything for a guest or an adult', () => {
    expect(startGrades('3-5')).toBe('3-5')
    expect(startGrades('adult')).toBe('all')
    expect(startGrades(undefined)).toBe('all')
  })
})

describe('the search', () => {
  const search = createSearch(
    [
      { title: 'Heat a room', more: 'Pipes and air' },
      { title: 'Pipes that hold', more: 'Water' },
      { title: 'Café math', more: '' },
    ],
    (item) => item,
  )
  const titles = (words: string) => search(words).map(({ title }) => title)

  it('finds every word in any order, titles first', () => {
    expect(titles('pipes')).toEqual(['Pipes that hold', 'Heat a room'])
    expect(titles('AIR heat')).toEqual(['Heat a room'])
    expect(titles('pipes math')).toEqual([])
  })

  it('does not mind accents or a word that is half typed', () => {
    expect(titles('cafe ma')).toEqual(['Café math'])
  })
})

it('reads from what is saved how each lab went', () => {
  const activity = { title: 'x', minutes: 5, skills: [] }
  const activities = new Map([
    ['a.good', { ...activity, id: 'good', type: 'lab' as const, passScore: 0.7 }],
    ['a.hard', { ...activity, id: 'hard', type: 'lab' as const, passScore: 0.7 }],
    ['a.read', { ...activity, id: 'read', type: 'lesson' as const }],
  ])
  const finished = { 'a.good': 5, 'a.hard': 6, 'a.read': 7, 'b.gone': 8 }
  expect(
    labTries(
      activities,
      finished,
      new Map([
        ['a.good', 0.7],
        ['a.hard', 0.6],
      ]),
    ),
  ).toEqual(
    new Map([
      ['a.good', { time: 5, passed: true }],
      ['a.hard', { time: 6, passed: false }],
    ]),
  )
})
