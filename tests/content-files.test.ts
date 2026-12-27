import { expect, it } from 'vitest'
import { buildIndex, isShipped, readContentFolder } from '../scripts/content-files'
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
  ])
  for (const { title, minutes, skills } of card.activities) {
    expect(skills).not.toHaveLength(0)
    expect(title).not.toBe('')
    expect(minutes).toBeGreaterThan(0)
  }
})

it('ships published courses and shared files, and nothing else', () => {
  expect(isShipped(sample, buildIndex(library, true), library)).toBe(true)
  expect(isShipped(sample, buildIndex(library, false), library)).toBe(false)
  expect(isShipped('subjects/math.json', buildIndex(library, false), library)).toBe(true)
  expect(isShipped('standards/ccss-math.json', buildIndex(library, true), library)).toBe(false)
})
