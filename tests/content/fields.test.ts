import { describe, expect, it } from 'vitest'
import { needRecords } from '../../src/schema/fields.ts'
import { validateContent } from '../../src/schema/validate.ts'
import { readContentFolder } from '../../scripts/content-files.ts'
import { readingGrade, sentencesOf } from '../../scripts/reading.ts'
import hosts from '../../scripts/outbound-hosts.json' with { type: 'json' }

const { library } = validateContent(readContentFolder('content'))
const fields = [...library.fields.values()]
const industries = [...library.industries.values()]
const places = [...fields, ...industries]
const need = [...library.need.values()]
const numbers = need.flatMap(needRecords)

describe('fields and industries', () => {
  it('give every published course and every pathway a field', () => {
    const courses = new Set(fields.flatMap(({ courses = [] }) => courses))
    const pathways = new Set(fields.flatMap(({ pathways = [] }) => pathways))
    const published = [...library.courses.values()].filter(({ course }) => course.status === 'published')
    expect(published.map(({ course }) => course.id).filter((id) => !courses.has(id))).toEqual([])
    expect([...library.pathways.keys()].filter((id) => !pathways.has(id))).toEqual([])
  })

  it('show a way in at every level, each with a day', () => {
    for (const { id, days } of places) expect(Object.keys(days), id).toHaveLength(3)
  })

  it('put a job at the same level everywhere', () => {
    const levels = new Map<string, Set<string>>()
    for (const { code, level } of places.flatMap(({ jobs }) => jobs))
      levels.set(code, (levels.get(code) ?? new Set()).add(level))
    expect([...levels].filter(([, found]) => found.size > 1).map(([code]) => code)).toEqual([])
  })

  it.each(places.map((place) => [place.id, place] as const))('%s reads at grade 6 or below', (_, place) => {
    const text = [place.summary, ...Object.values(place.days)].join('\n')
    expect(readingGrade(sentencesOf(text))).toBeLessThanOrEqual(6)
  })

  it('address the learner, so no job is told as the work of one kind of person', () => {
    for (const { id, days } of places)
      for (const day of Object.values(days))
        expect(day, id).not.toMatch(/\b(he|she|his|hers|himself|herself)\b/i)
  })
})

describe('the need data', () => {
  it('have numbers for every job in a field or an industry', () => {
    const known = new Set(numbers.map(({ about }) => about.occupation))
    expect(
      places.flatMap(({ jobs }) => jobs.map(({ code }) => code)).filter((code) => !known.has(code)),
    ).toEqual([])
  })

  it('have the growth of all jobs over the same years to compare with', () => {
    const all = numbers.find(
      ({ about, measure }) => about.group === 'all-work' && measure === 'change-percent',
    )
    const changes = numbers.filter(({ about, measure }) => about.occupation && measure === 'change-percent')
    for (const change of changes) expect(change.when, change.id).toEqual(all!.when)
  })

  it('link only to hosts that the app may link to', () => {
    const linked = need.flatMap(({ sources }) => sources.map(({ url }) => new URL(url).hostname))
    expect([...new Set(linked)].filter((host) => !Object.hasOwn(hosts.links, host))).toEqual([])
  })
})
