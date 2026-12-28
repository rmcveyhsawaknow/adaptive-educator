import { describe, expect, it } from 'vitest'
import { FIELDS } from '../../browser/fixtures/fields.ts'
import { entriesOf, findEntry, grouped } from '../../src/app/screens/fields/load.ts'
import type { CourseCard, PathwayCard } from '../../src/schema/content-index.ts'

const course = (id: string, fields: string[], skills: string[], industry?: string) =>
  ({
    id,
    fields,
    skills,
    ...(industry && { examples: [{ id: 'one', title: 'One?', industry }] }),
  }) as unknown as CourseCard
const pathway = (id: string, fields: string[], skills: string[]) =>
  ({ id, fields, skills }) as unknown as PathwayCard

const all = entriesOf(FIELDS, {
  courses: [
    course('waves', ['physics'], ['a', 'b'], 'energy'),
    course('beams', ['civil-engineering', 'building-trades'], ['c'], 'construction'),
    course('poems', [], ['z']),
  ],
  pathways: [pathway('builder', ['building-trades'], ['c', 'd', 'e'])],
})
const entry = (id: string) => findEntry(all, id)!

describe('fields and industries', () => {
  it('counts the skills of the paths, or of the courses while there is no path', () => {
    expect(entry('building-trades').skills).toEqual(['c', 'd', 'e'])
    expect(entry('physics').skills).toEqual(['a', 'b'])
    expect(entry('chemistry').skills).toEqual([])
  })

  it('works out what belongs to an industry from its fields', () => {
    const energy = entry('industry.energy')
    expect(energy.joined.map(({ id }) => id)).toEqual(['civil-engineering', 'physics', 'chemistry'])
    expect(energy.courses.map(({ id }) => id)).toEqual(['waves', 'beams'])
    // An example belongs to one industry, whatever fields its course is in.
    expect(energy.examples).toEqual([{ course: 'waves', id: 'one', title: 'One?' }])
  })

  it('tells a field from an industry with the same id', () => {
    expect(findEntry(all, 'energy')).toBeUndefined()
    expect(findEntry(all, 'industry.physics')).toBeUndefined()
  })

  it('has one order', () => {
    expect(
      grouped(all.fields).map(({ title, entries }) => [title, entries.map(({ place }) => place.id)]),
    ).toEqual([
      ['Science', ['chemistry', 'physics']],
      ['Build and power', ['building-trades', 'civil-engineering']],
    ])
  })
})
