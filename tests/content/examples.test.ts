import { describe, expect, it } from 'vitest'
import { validateContent } from '../../src/schema/validate.ts'
import { readContentFolder } from '../../scripts/content-files.ts'
import { readingGrade, sentencesOf } from '../../scripts/reading.ts'

const { library } = validateContent(readContentFolder('content'))
const courses = [...library.courses.values()].filter(({ examples }) => examples.size > 0)
const examples = courses.flatMap(({ course, examples }) =>
  [...examples.values()].map((example) => [`${course.id}/${example.id}`, example] as const),
)

describe('industry examples', () => {
  it('of one course come from different industries', () => {
    for (const { course, examples } of courses) {
      const industries = [...examples.values()].map(({ industry }) => industry)
      expect(new Set(industries).size, course.id).toBe(industries.length)
    }
  })

  it.each(examples)(
    '%s compares two ways that differ and lets the learner see the numbers',
    (_, example) => {
      const { options } = example.input
      expect(options.some(({ result, familiar }) => result !== familiar)).toBe(true)
      for (const { label, result, familiar, says } of options)
        for (const value of [result, familiar].filter((number) => number > 12))
          expect(says.replaceAll(',', ''), label).not.toMatch(
            new RegExp(`(?<![\\d.])${value}(?![\\d.]*\\d)`),
          )
    },
  )

  // Two bare dollar signs make the text between them a formula.
  it.each(examples)('%s has no two bare dollar signs in its scenario', (_, example) => {
    expect(example.scenario).not.toMatch(/(?<!\\)\$.*(?<!\\)\$/s)
  })

  it.each(examples)('%s reads at grade 7 or below', (_, example) => {
    const { title, scenario, input, method, familiar, leavesOut } = example
    const says = input.options.map((option) => option.says)
    const text = [title, scenario, input.ask, method.about, familiar.about, ...says, ...leavesOut]
    expect(readingGrade(sentencesOf(text.join('\n')))).toBeLessThanOrEqual(7)
  })
})
