import { expect, it } from 'vitest'
import { buildIndex, buildStates, isShipped, readContentFolder } from '../scripts/content-files'
import { validateContent } from '../src/schema/validate'

const files = readContentFolder('content')
const { library } = validateContent(files)
const sample = 'courses/sample-fractions/lessons/one-part.json'

it('lists drafts only when asked', () => {
  const drafts = buildIndex(library, true).courses.map(({ id }) => id)
  expect(drafts).toContain('sample-fractions')
  expect(buildIndex(library, false).courses.map(({ id }) => id)).not.toContain('sample-fractions')
})

it('gives each activity its title, length and skills, in order', () => {
  const card = buildIndex(library, true).courses.find(({ id }) => id === 'sample-fractions')!
  expect(card.activities.map(({ type, id }) => `${type}/${id}`)).toEqual([
    'lesson/one-part',
    'lab/fraction-strips',
    'assessment/unit-check',
    'lesson/tell-a-helper',
  ])
  // The page of the course says so before anyone opens it.
  expect(card.activities.map(({ helper }) => helper)).toEqual([undefined, undefined, undefined, true])
  for (const { title, minutes, skills } of card.activities) {
    expect(skills).not.toHaveLength(0)
    expect(title).not.toBe('')
    expect(minutes).toBeGreaterThan(0)
  }
})

it('says which task for a helper a family may leave out', () => {
  const course = library.courses.get('sample-fractions')!
  const lesson = course.lessons.get('tell-a-helper')!
  const steps = lesson.steps.map((step) =>
    step.type === 'helper' ? { ...step, optional: true as const } : step,
  )
  const lessons = new Map(course.lessons).set('tell-a-helper', { ...lesson, steps })
  const courses = new Map([['sample-fractions', { ...course, lessons }]])
  const { activities } = buildIndex({ ...library, courses }, true).courses[0]
  expect(activities.map(({ optional }) => optional)).toEqual([undefined, undefined, undefined, true])
})

it('puts the skill that most questions are about first', () => {
  const course = library.courses.get('sample-fractions')!
  const [[id, assessment]] = course.assessments
  const items = ['a', 'b', 'b'].map((skill) => ({ ...assessment.items[0], skills: [skill, 'shared'] }))
  const assessments = new Map(course.assessments).set(id, { ...assessment, items })
  const courses = new Map([['sample-fractions', { ...course, assessments }]])
  const { activities } = buildIndex({ ...library, courses }, true).courses[0]
  expect(activities.find((activity) => activity.id === id)!.skills[0]).toBe('b')
})

it('ships published courses and shared files, and nothing else', () => {
  expect(isShipped(sample, buildIndex(library, true), library)).toBe(true)
  expect(isShipped(sample, buildIndex(library, false), library)).toBe(false)
  expect(isShipped('subjects/math.json', buildIndex(library, false), library)).toBe(true)
  expect(isShipped('standards/ccss-math.json', buildIndex(library, true), library)).toBe(false)
})

it('joins the placement banks of a subject from the lowest grades up', () => {
  const { placements } = buildIndex(library, false)
  expect(placements.map(({ subject }) => subject)).toContain('ela')
  expect(placements.find(({ subject }) => subject === 'math')!.banks).toEqual(
    ['k-2', '3-5', '6-8', '9-12', 'college-career'].map((band) => `placement-math-${band}`),
  )
})

it('puts the facts of all states in one file, with shared standards by name', () => {
  const text = JSON.stringify(buildStates(library, files.get('standards/sources.json')))
  const list = JSON.parse(text) as ReturnType<typeof buildStates>
  expect(Object.keys(list)).toEqual([...library.states.keys()])
  expect(text).not.toContain('moreSources')
  const { math } = list.ca!.standards
  expect(math.status === 'found' && math.documents[0].basedOn).toEqual([
    'Common Core State Standards for Mathematics',
  ])
  expect(math.status === 'found' && math.documents[0].source).toMatch(/^https:/)
})

it('counts what is covered and names what is missing and the courses', () => {
  const { course } = library.courses.get('fractions')!
  const entry = {
    grades: [4],
    document: { title: 'Math' },
    total: 5,
    covered: ['a', 'b'],
    part: ['c'],
    missing: ['d'],
  }
  const coverage = new Map([
    [
      'ca',
      {
        id: 'ca' as const,
        compared: '2026-12-28',
        subjects: { math: [{ ...entry, courses: [course.id] }] },
      },
    ],
  ])
  const list = buildStates({ ...library, coverage })
  expect(list.ca!.coverage).toEqual({
    compared: '2026-12-28',
    subjects: {
      math: [{ ...entry, covered: 2, part: 1, courses: [{ id: course.id, title: course.title }] }],
    },
  })
  expect(list.tx).not.toHaveProperty('coverage')
})
